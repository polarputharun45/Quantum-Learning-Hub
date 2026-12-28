import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Code2, Play, Send, CheckCircle2, XCircle, Clock, History, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { LoadingState, ErrorBanner, Badge } from '../components/StatusStates';

export function CodeArenaPage() {
  const { theme } = useTheme();
  const [track, setTrack] = useState<'python' | 'java'>('python');
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [counts, setCounts] = useState({ java: { completed: 0, total: 30 }, python: { completed: 0, total: 30 } });
  const [problems, setProblems] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [runResult, setRunResult] = useState<any | null>(null);
  const [judgeResult, setJudgeResult] = useState<any | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [showSolution, setShowSolution] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProblems = async (lang: 'python' | 'java' = track, keepSelected = false) => {
    setLoading(true);
    try {
      const res = await api<{ counts: any; problems: any[] }>(`/platform/coding?language=${lang}`);
      setCounts(res.counts);
      setProblems(res.problems);
      if (!keepSelected && res.problems[0]) {
        selectProblem(res.problems[0], lang);
      } else if (keepSelected && selected) {
        const updated = res.problems.find((p) => p.c_code === selected.c_code);
        if (updated) setSelected(updated);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissions = async (cCode: string) => {
    try {
      const res = await api<{ submissions: any[] }>(`/platform/coding/${cCode}/submissions`);
      setSubmissions(res.submissions);
    } catch {
      setSubmissions([]);
    }
  };

  const selectProblem = (p: any, lang: 'python' | 'java' = track) => {
    setSelected(p);
    // Minimal empty template ONLY — never pre-fill working solution!
    setCode(lang === 'java' ? p.starter_java : p.starter_python);
    setCustomInput(p.sample_input);
    setRunResult(null);
    setJudgeResult(null);
    setShowSolution(false);
    loadSubmissions(p.c_code);
  };

  useEffect(() => {
    loadProblems(track, false);
  }, [track]);

  const runCode = async () => {
    if (!selected) return;
    setBusy(true);
    setRunResult(null);
    setJudgeResult(null);
    try {
      const res = await api<any>(`/platform/coding/${selected.c_code}/run`, {
        method: 'POST',
        body: JSON.stringify({ language: track, code, custom_input: customInput + '\n' }),
      });
      setRunResult(res);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async () => {
    if (!selected) return;
    setBusy(true);
    setRunResult(null);
    setJudgeResult(null);
    try {
      const res = await api<any>(`/platform/coding/${selected.c_code}/submit`, {
        method: 'POST',
        body: JSON.stringify({ language: track, code }),
      });
      setJudgeResult(res);
      loadSubmissions(selected.c_code);
      if (res.verdict === 'Accepted') loadProblems(track, true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = diffFilter === 'all' ? problems : problems.filter((p) => p.difficulty === diffFilter);
  const verdictTone = (v: string) => (v === 'Accepted' ? 'green' : v === 'Wrong Answer' ? 'rose' : 'amber');
  const unlockedSolution = judgeResult?.reference_solution || selected?.reference_solution;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-500">
            <Code2 className="h-4 w-4" /> Monaco Editor • 20% of Course Progress • Write Code Independently
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Code Arena — Java (30) & Python (30)</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Editors start with a minimal blank template — no pre-filled solutions! Reference solutions unlock strictly after passing all hidden test cases.
          </p>
        </div>

        {/* Separate Java & Python Progress Badges */}
        <div className="flex gap-3">
          <div className="glass-card px-4 py-2 text-xs text-center">
            <div className="text-slate-500 font-semibold">Python Track</div>
            <div className="font-mono text-lg font-extrabold text-amber-500">{counts.python.completed}/{counts.python.total}</div>
          </div>
          <div className="glass-card px-4 py-2 text-xs text-center">
            <div className="text-slate-500 font-semibold">Java Track</div>
            <div className="font-mono text-lg font-extrabold text-amber-500">{counts.java.completed}/{counts.java.total}</div>
          </div>
        </div>
      </div>

      {/* Track Tabs + Difficulty Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setTrack('python')} className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${track === 'python' ? 'bg-amber-600 text-white shadow' : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900'}`}>
          Python Programming ({counts.python.completed}/{counts.python.total})
        </button>
        <button onClick={() => setTrack('java')} className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${track === 'java' ? 'bg-amber-600 text-white shadow' : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900'}`}>
          Java Programming ({counts.java.completed}/{counts.java.total})
        </button>

        <div className="ml-auto flex gap-1.5 text-xs">
          {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
            <button key={d} onClick={() => setDiffFilter(d)} className={`rounded-lg px-2.5 py-1.5 font-bold capitalize ${diffFilter === d ? 'bg-quantum-400 text-neutral-950' : 'border border-slate-300 dark:border-slate-700'}`}>
              {d}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}
      {loading ? (
        <LoadingState label={`Loading 30 ${track.toUpperCase()} problems...`} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-12 items-start">
          {/* Problem List */}
          <aside className="xl:col-span-3 space-y-2 max-h-[75vh] overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p.c_code}
                onClick={() => selectProblem(p, track)}
                className={`w-full glass-card p-3 text-left text-xs transition ${selected?.c_code === p.c_code ? 'ring-2 ring-quantum-500' : 'hover:border-quantum-400'}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Badge tone="blue">{p.c_code}</Badge>
                  {p.solved ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Badge tone={p.difficulty === 'easy' ? 'green' : p.difficulty === 'hard' ? 'rose' : 'amber'}>{p.difficulty}</Badge>}
                </div>
                <div className="font-bold truncate">{p.title}</div>
                <div className="text-[10px] text-slate-500">Unit {p.unit_number}</div>
              </button>
            ))}
          </aside>

          {/* Problem & Monaco Editor */}
          {selected && (
            <div className="xl:col-span-9 space-y-4">
              <div className="glass-card p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">{selected.c_code}: {selected.title}</h2>
                  <div className="flex gap-2">
                    <Badge tone={selected.difficulty === 'easy' ? 'green' : selected.difficulty === 'hard' ? 'rose' : 'amber'}>{selected.difficulty}</Badge>
                    <Badge tone="cyan">Unit {selected.unit_number}</Badge>
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{selected.description}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3"><b>Input:</b> {selected.input_format}</div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3"><b>Output:</b> {selected.output_format}</div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3"><b>Constraints:</b> {selected.constraints}</div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3 font-mono"><b>Sample In:</b><pre className="mt-1">{selected.sample_input}</pre></div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3 font-mono"><b>Sample Out:</b><pre className="mt-1 text-emerald-500 font-bold">{selected.sample_output}</pre></div>
                </div>
              </div>

              <div className="glass-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs">
                  <span className="font-mono font-bold text-amber-300">
                    {track === 'java' ? 'Main.java (Java JDK)' : 'solution.py (Python 3)'}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={runCode} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3.5 py-1.5 font-bold text-white">
                      <Play className="h-3.5 w-3.5" /> {busy ? 'Running...' : 'Run Code'}
                    </button>
                    <button onClick={submitCode} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-quantum-600 hover:bg-quantum-500 disabled:opacity-60 px-4 py-1.5 font-bold text-neutral-950">
                      <Send className="h-3.5 w-3.5" /> Submit Code
                    </button>
                  </div>
                </div>
                <div className="h-[340px]">
                  <Editor
                    height="100%"
                    language={track}
                    value={code}
                    theme={theme === 'dark' ? 'vs-dark' : 'light'}
                    onChange={(val) => setCode(val || '')}
                    options={{ fontSize: 13, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true }}
                  />
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="glass-card p-4 space-y-2 text-xs">
                  <div className="font-bold text-slate-500">Custom Input (for Run Code)</div>
                  <textarea rows={3} value={customInput} onChange={(e) => setCustomInput(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 p-2.5 font-mono text-emerald-300" />
                  {runResult && (
                    <pre className="rounded-xl bg-slate-950 p-2.5 font-mono text-slate-200 whitespace-pre-wrap">
                      {runResult.stdout || runResult.stderr || '(no output)'}
                    </pre>
                  )}
                </div>

                <div className="glass-card p-4 space-y-2 text-xs">
                  <div className="font-bold text-slate-500">Judge Verdict & Hidden Test Cases</div>
                  {judgeResult ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={verdictTone(judgeResult.verdict)}>{judgeResult.verdict}</Badge>
                        <span className="font-mono font-bold">
                          {judgeResult.passedCount}/{judgeResult.totalCount} Passed • <Clock className="inline h-3 w-3" /> {judgeResult.executionTimeMs}ms
                        </span>
                      </div>
                      {judgeResult.errorMessage && (
                        <pre className="rounded-xl bg-rose-950/50 border border-rose-800 p-2 text-[11px] font-mono text-rose-200 whitespace-pre-wrap">{judgeResult.errorMessage}</pre>
                      )}
                      {judgeResult.results.map((tc: any, i: number) => (
                        <div key={i} className="flex items-center justify-between rounded-lg border border-yellow-200 dark:border-yellow-900/60 px-2.5 py-1.5">
                          <span className="flex items-center gap-1.5">
                            {tc.passed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                            {tc.name} {tc.is_hidden && <span className="text-[10px] text-slate-400">(hidden)</span>}
                          </span>
                          <span className="font-mono text-[10px]">{tc.status}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 py-6 text-center">Write your solution and click <b>Submit Code</b>.</p>
                  )}
                </div>
              </div>

              {/* Optional explanation & solution unlocked ONLY after Accepted! */}
              {unlockedSolution && (
                <div className="glass-card p-4 space-y-2 text-xs border-l-4 border-emerald-500">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-500">✓ Problem Solved — Explanation Unlocked</span>
                    <button onClick={() => setShowSolution(!showSolution)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold">
                      {showSolution ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {showSolution ? 'Hide' : 'View'} Reference Solution
                    </button>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{judgeResult?.explanation || selected?.explanation}</p>
                  {showSolution && (
                    <pre className="rounded-xl bg-slate-950 p-3 font-mono text-emerald-300 overflow-x-auto">{unlockedSolution}</pre>
                  )}
                </div>
              )}

              {submissions.length > 0 && (
                <div className="glass-card p-4 overflow-x-auto">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold mb-2"><History className="h-3.5 w-3.5" /> Submission History ({submissions.length})</h3>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-yellow-200 dark:border-yellow-900/60 text-[10px] uppercase text-slate-500">
                      <tr><th className="py-1.5 pr-4">Verdict</th><th className="py-1.5 pr-4">Tests</th><th className="py-1.5 pr-4">Time</th><th className="py-1.5 pr-4">Submitted</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {submissions.map((s) => (
                        <tr key={s.id}>
                          <td className="py-1.5 pr-4"><Badge tone={verdictTone(s.verdict)}>{s.verdict}</Badge></td>
                          <td className="py-1.5 pr-4 font-mono">{s.passed_count}/{s.total_count}</td>
                          <td className="py-1.5 pr-4 font-mono">{s.execution_time_ms}ms</td>
                          <td className="py-1.5 pr-4 text-slate-400">{new Date(s.submitted_at + 'Z').toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
