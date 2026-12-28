import { useEffect, useState } from 'react';
import { Calculator, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { MathBlock } from '../components/MathText';
import { LoadingState, ErrorBanner, Badge } from '../components/StatusStates';
import type { Unit } from '../types';

export function NumericalPracticePage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [problems, setProblems] = useState<any[]>([]);
  const [unitFilter, setUnitFilter] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = unitFilter ? `?unit_id=${unitFilter}` : '';
      const [uRes, pRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<{ problems: any[] }>(`/platform/numerical${qs}`),
      ]);
      setUnits(uRes.units);
      setProblems(pRes.problems);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unitFilter]);

  const submit = async (nCode: string) => {
    const val = values[nCode];
    if (val === undefined || val === '') return;
    try {
      const res = await api<any>(`/platform/numerical/${nCode}/submit`, {
        method: 'POST',
        body: JSON.stringify({ value: Number(val) }),
      });
      setResults((prev) => ({ ...prev, [nCode]: res }));
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading numerical practice module..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
            <Calculator className="h-4 w-4" /> Numerical Practice • 15% of Course Progress
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Step-by-Step Quantum Numerical Problems</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Covers complex numbers, norms, Born rule, density matrices, partial trace, unitarity, Landauer, tensor products, CHSH, Schmidt, entropy, circuit depth & query complexity.
          </p>
        </div>
        <select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-semibold">
          <option value="">All 5 Units</option>
          {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
        </select>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-4 lg:grid-cols-2">
        {problems.map((p) => {
          const r = results[p.n_code];
          return (
            <div key={p.n_code} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{p.n_code}</Badge>
                <Badge tone="cyan">U{p.unit_number} • {p.topic}</Badge>
                <Badge tone={p.difficulty === 'easy' ? 'green' : p.difficulty === 'hard' ? 'rose' : 'amber'}>{p.difficulty}</Badge>
                {p.solved && <span className="ml-auto"><Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Solved</Badge></span>}
              </div>

              <div>
                <h3 className="text-sm font-bold">{p.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{p.prompt}</p>
              </div>
              <MathBlock latex={p.formula_latex} />

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={values[p.n_code] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [p.n_code]: e.target.value }))}
                  placeholder={`Answer ${p.unit_label ? `(${p.unit_label})` : ''}`}
                  className="flex-1 min-w-[140px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-sm font-mono"
                />
                <button onClick={() => submit(p.n_code)} className="rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">
                  Validate
                </button>
              </div>

              {(r || p.step_by_step_solution) && (
                <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${(r?.is_correct ?? p.solved) ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'}`}>
                  {r && (
                    <div className="font-bold flex items-center gap-1.5">
                      {r.is_correct ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                      {r.is_correct ? `Correct! Expected: ${r.expected_value} ${r.xp_earned ? `(+${r.xp_earned} XP)` : ''}` : `Expected ≈ ${r.expected_value} (±${r.tolerance})`}
                    </div>
                  )}
                  <pre className="whitespace-pre-wrap font-sans text-slate-700 dark:text-slate-300"><b>Step-by-step:</b>{'\n'}{r?.step_by_step_solution || p.step_by_step_solution}</pre>
                  <p className="text-slate-500">{r?.explanation || p.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
