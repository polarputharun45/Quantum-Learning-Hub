import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { FlaskConical, Play, Send, CheckCircle2, XCircle, Terminal } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { LoadingState, ErrorBanner, Badge } from '../components/StatusStates';

export function CodingLabPage() {
  const { theme } = useTheme();
  const [summary, setSummary] = useState({ total: 10, completed: 0, pending: 10, incorrect: 0, completion_pct: 0 });
  const [labs, setLabs] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [code, setCode] = useState('');
  const [runOut, setRunOut] = useState('');
  const [runErr, setRunErr] = useState('');
  const [valRes, setValRes] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (keepId?: number) => {
    try {
      const res = await api<any>('/platform/scipy-labs');
      setSummary(res.summary);
      setLabs(res.labs);
      const target = keepId ? res.labs.find((l: any) => l.id === keepId) : selected ? res.labs.find((l: any) => l.id === selected.id) : res.labs[0];
      if (target) {
        setSelected(target);
        if (!keepId && !selected) {
          setCode(target.last_code || target.minimal_template || '# Write your Python/NumPy/SciPy code here\n');
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectLab = (lab: any) => {
    setSelected(lab);
    // NEVER pre-fill a complete working solution — only student's previous attempt or minimal prompt!
    setCode(lab.last_code || lab.minimal_template || '# Write your Python/NumPy/SciPy code here\n');
    setRunOut(lab.last_output || '');
    setRunErr('');
    setValRes(null);
  };

  const runOnly = async () => {
    if (!selected) return;
    setBusy(true);
    setRunOut('');
    setRunErr('');
    setValRes(null);
    try {
      const res = await api<any>(`/platform/scipy-labs/${selected.id}/run`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setRunOut(res.stdout || '');
      setRunErr(res.stderr || '');
    } catch (err: any) {
      setRunErr(err.message);
    } finally {
      setBusy(false);
    }
  };

  const validateLab = async () => {
    if (!selected) return;
    setBusy(true);
    setRunErr('');
    try {
      const res = await api<any>(`/platform/scipy-labs/${selected.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setValRes(res);
      setRunOut(res.stdout || '');
      setRunErr(res.stderr || '');
      load(selected.id);
    } catch (err: any) {
      setRunErr(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading PythonSciPy Lab Experiments..." />;
  if (error && !labs.length) return <ErrorBanner message={error} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
            <FlaskConical className="h-4 w-4" /> PythonSciPy Lab • 10% of Course Progress • Write Code Independently
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Official CSE218 Practical Lab Experiments</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Solutions are never pre-filled. Write your own Python/NumPy/SciPy code matching the expected output to earn verified lab credit.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="glass-card px-3 py-2 text-center"><div className="text-[10px] text-slate-500">Completed</div><div className="font-mono font-extrabold text-emerald-500 text-base">{summary.completed}/{summary.total}</div></div>
          <div className="glass-card px-3 py-2 text-center"><div className="text-[10px] text-slate-500">Pending</div><div className="font-mono font-extrabold text-amber-500 text-base">{summary.pending}</div></div>
          <div className="glass-card px-3 py-2 text-center"><div className="text-[10px] text-slate-500">Incorrect</div><div className="font-mono font-extrabold text-rose-500 text-base">{summary.incorrect}</div></div>
          <div className="glass-card px-3 py-2 text-center"><div className="text-[10px] text-slate-500">Lab %</div><div className="font-mono font-extrabold text-quantum-500 text-base">{summary.completion_pct}%</div></div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <aside className="lg:col-span-4 space-y-2 max-h-[75vh] overflow-y-auto pr-1">
          {labs.map((lab) => (
            <button
              key={lab.id}
              onClick={() => selectLab(lab)}
              className={`w-full glass-card p-3.5 text-left text-xs transition ${selected?.id === lab.id ? 'ring-2 ring-amber-500' : 'hover:border-amber-400'}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <Badge tone="blue">Unit {lab.unit_number}</Badge>
                <Badge tone={lab.status === 'completed' ? 'green' : lab.status === 'incorrect' ? 'rose' : 'slate'}>
                  {lab.status === 'completed' ? 'Completed' : lab.status === 'incorrect' ? 'Retry' : 'Pending'}
                </Badge>
              </div>
              <div className="font-bold">{lab.title}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{lab.tools} • Attempts: {lab.attempts_count}</div>
            </button>
          ))}
        </aside>

        {selected && (
          <div className="lg:col-span-8 space-y-4">
            <div className="glass-card p-5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">{selected.title}</h2>
                <Badge tone="cyan">{selected.math_concept || selected.tools}</Badge>
              </div>
              <p><b>Objective:</b> {selected.objective}</p>
              <p><b>Instructions:</b> {selected.instructions}</p>
              <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3 font-mono">
                <span className="text-slate-500">Required Output (exact substring match):</span>{' '}
                <b className="text-emerald-500">{selected.expected_output}</b>
              </div>
            </div>

            <div className="glass-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs">
                <span className="font-mono font-bold text-amber-400">lab_experiment.py (NumPy • SciPy)</span>
                <div className="flex gap-2">
                  <button onClick={runOnly} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 font-bold text-white">
                    <Play className="h-3.5 w-3.5" /> Run
                  </button>
                  <button onClick={validateLab} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-1.5 font-bold text-white">
                    <Send className="h-3.5 w-3.5" /> Validate & Save
                  </button>
                </div>
              </div>
              <div className="h-72">
                <Editor
                  height="100%"
                  language="python"
                  value={code}
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  onChange={(v) => setCode(v || '')}
                  options={{ fontSize: 13, minimap: { enabled: false }, automaticLayout: true }}
                />
              </div>
            </div>

            <div className="glass-card p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5 text-slate-500"><Terminal className="h-4 w-4" /> Output & Validation</span>
                {valRes && (
                  <Badge tone={valRes.passed ? 'green' : 'rose'}>
                    {valRes.passed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />} {valRes.verdict} {valRes.xp_earned > 0 && `(+${valRes.xp_earned} XP)`}
                  </Badge>
                )}
              </div>
              {runErr && <pre className="rounded-xl bg-rose-950/60 border border-rose-800 p-3 font-mono text-rose-200 whitespace-pre-wrap">{runErr}</pre>}
              <pre className="min-h-[60px] rounded-xl bg-slate-950 p-3 font-mono text-emerald-300 whitespace-pre-wrap">{runOut || 'Run your code to see output.'}</pre>
              {(valRes?.explanation || selected.explanation) && (
                <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
                  <b>Explanation:</b> {valRes?.explanation || selected.explanation}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
