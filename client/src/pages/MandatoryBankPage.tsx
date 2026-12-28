import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, ListChecks, RotateCcw, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { MathBlock } from '../components/MathText';
import { LoadingState, ErrorBanner, EmptyState, Badge } from '../components/StatusStates';
import type { Unit } from '../types';

export function MandatoryBankPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitFilter, setUnitFilter] = useState('');
  const [view, setView] = useState<'pending' | 'solved' | 'incorrect' | 'revision' | 'history' | 'all'>('pending');
  const [counts, setCounts] = useState({ total: 250, solved: 0, pending: 250, incorrect: 0, revision: 0, not_started: 250 });
  const [questions, setQuestions] = useState<any[]>([]);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ view });
      if (unitFilter) qs.set('unit_id', unitFilter);
      const [uRes, mRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<any>(`/platform/mandatory?${qs.toString()}`),
      ]);
      setUnits(uRes.units);
      setCounts(mRes.counts);
      setQuestions(mRes.questions);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unitFilter, view]);

  const submitAnswer = async (qCode: string) => {
    const answer = choices[qCode];
    if (!answer) return;
    try {
      const res = await api<any>(`/platform/mandatory/${qCode}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answer }),
      });
      setFeedback((prev) => ({ ...prev, [qCode]: res }));
      // Refresh counts so solved questions move out of Pending immediately on next tab switch
      const qs = new URLSearchParams({ view });
      if (unitFilter) qs.set('unit_id', unitFilter);
      const mRes = await api<any>(`/platform/mandatory?${qs.toString()}`);
      setCounts(mRes.counts);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const tabs = [
    { key: 'pending', label: `Pending (${counts.pending})` },
    { key: 'solved', label: `Solved (${counts.solved})` },
    { key: 'incorrect', label: `Incorrect (${counts.incorrect})` },
    { key: 'revision', label: `Revision (${counts.revision})` },
    { key: 'history', label: 'History' },
    { key: 'all', label: `All (${counts.total})` },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
            <ListChecks className="h-4 w-4" /> Shared Class Question Bank • 25% of Course Progress
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">250 Mandatory CSE218 Questions (50 / Unit)</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Every student in the class receives the exact same 250 questions. Your progress is tracked independently — solving a question moves it to <b>Solved</b> only for you.
          </p>
        </div>
        <div className="glass-card px-4 py-2.5 text-right">
          <div className="text-[10px] uppercase font-bold text-slate-500">Solved</div>
          <div className="font-mono text-2xl font-extrabold text-emerald-500">{counts.solved} / {counts.total}</div>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setView(t.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              view === t.key ? 'bg-quantum-400 text-neutral-950 shadow' : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900'
            }`}
          >
            {t.label}
          </button>
        ))}
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="ml-auto rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-semibold"
        >
          <option value="">All 5 Units</option>
          {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {loading ? (
        <LoadingState label="Loading 250 mandatory questions..." />
      ) : questions.length === 0 ? (
        <EmptyState
          title={`No ${view} questions in this filter`}
          description={view === 'pending' ? 'Congratulations! You have solved every question in this unit!' : 'Try switching to Pending or All Questions.'}
          action={view !== 'all' ? <button onClick={() => setView('all')} className="rounded-lg bg-quantum-400 px-3 py-1.5 text-xs font-bold text-neutral-950">Show All</button> : undefined}
        />
      ) : (
        <div className="space-y-4">
          {questions.slice(0, 60).map((q) => {
            const fb = feedback[q.q_code];
            const isSolved = q.status === 'solved' || fb?.status === 'solved';
            return (
              <div key={q.q_code} className="glass-card p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{q.q_code}</Badge>
                  <Badge tone="slate">U{q.unit_number} • {q.topic_title}</Badge>
                  <Badge tone={q.difficulty === 'easy' ? 'green' : q.difficulty === 'hard' ? 'rose' : 'amber'}>{q.difficulty}</Badge>
                  <span className="ml-auto flex items-center gap-1 text-xs font-semibold">
                    {isSolved ? (
                      <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Solved</Badge>
                    ) : q.status === 'incorrect' ? (
                      <Badge tone="rose"><RotateCcw className="h-3 w-3" /> Needs Revision</Badge>
                    ) : (
                      <Badge tone="slate"><Clock className="h-3 w-3" /> Pending</Badge>
                    )}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold">{q.title}</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">{q.prompt}</p>
                </div>
                {q.formula_latex && <MathBlock latex={q.formula_latex} />}

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((o: any) => (
                    <label
                      key={o.key}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs cursor-pointer transition ${
                        choices[q.q_code] === o.key
                          ? 'border-quantum-500 bg-quantum-50 dark:bg-quantum-950/50'
                          : 'border-yellow-200 dark:border-yellow-900/60 hover:border-slate-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`mq-${q.q_code}`}
                        checked={choices[q.q_code] === o.key}
                        onChange={() => setChoices((prev) => ({ ...prev, [q.q_code]: o.key }))}
                      />
                      <span className="font-bold">{o.key}.</span> {o.text}
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => submitAnswer(q.q_code)}
                    disabled={!choices[q.q_code]}
                    className="rounded-xl bg-quantum-600 hover:bg-quantum-500 disabled:opacity-50 px-4 py-2 text-xs font-bold text-neutral-950"
                  >
                    {isSolved ? 'Re-check Answer' : 'Submit Answer'}
                  </button>
                  {q.attempts_count > 0 && (
                    <span className="text-[11px] text-slate-500">Attempts: {q.attempts_count}</span>
                  )}
                </div>

                {(fb || (q.status === 'solved' && q.explanation)) && (
                  <div className={`rounded-xl border p-3 text-xs space-y-1 ${(fb?.is_correct ?? q.status === 'solved') ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/30'}`}>
                    <div className="font-bold flex items-center gap-1.5">
                      {(fb?.is_correct ?? q.status === 'solved') ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                      {fb ? (fb.is_correct ? `Correct! Answer: ${fb.correct_answer} ${fb.xp_earned ? `(+${fb.xp_earned} XP)` : '(already credited)'}` : `Incorrect — Answer: ${fb.correct_answer}. Added to Revision!`) : `Solved • Answer: ${q.correct_answer_hint}`}
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{fb?.explanation || q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
          {questions.length > 60 && (
            <p className="text-center text-xs text-slate-500">
              Showing first 60 of {questions.length} matching questions — use the Unit filter above to focus on a specific unit (50 questions per unit).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
