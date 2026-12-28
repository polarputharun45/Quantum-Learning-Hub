import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ClipboardCheck, CheckCircle2, XCircle, Code2, Send } from 'lucide-react';
import { api } from '../lib/api';
import { MathBlock } from '../components/MathText';
import { LoadingState, ErrorBanner, EmptyState, Badge } from '../components/StatusStates';
import type { Question, Unit } from '../types';

export function PracticePage() {
  const [searchParams] = useSearchParams();
  const [units, setUnits] = useState<Unit[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [unitFilter, setUnitFilter] = useState(searchParams.get('unit') || '');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<number, string | string[]>>({});
  const [results, setResults] = useState<Record<number, any>>({});

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (unitFilter) qs.set('unit_id', unitFilter);
      if (typeFilter) qs.set('type', typeFilter);
      const [uRes, qRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<{ questions: Question[] }>(`/practice/questions?${qs.toString()}`),
      ]);
      setUnits(uRes.units);
      setQuestions(qRes.questions.filter((q) => q.question_type !== 'programming'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unitFilter, typeFilter]);

  const toggleMsq = (qId: number, key: string) => {
    const cur = Array.isArray(answers[qId]) ? (answers[qId] as string[]) : [];
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    setAnswers({ ...answers, [qId]: next });
  };

  const submitQuestion = async (q: Question) => {
    const ans = answers[q.id];
    if (!ans || (Array.isArray(ans) && ans.length === 0)) return;
    try {
      const res = await api(`/practice/questions/${q.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ answer: ans }),
      });
      setResults({ ...results, [q.id]: res });
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading database question bank..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-500">
            <ClipboardCheck className="h-4 w-4" /> Concept-Wise Practice
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Practice Questions & Problem Solving</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            All questions load dynamically from SQLite. Objective questions auto-grade instantly; descriptive answers queue for faculty review.
          </p>
        </div>
        <Link to="/coding" className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950">
          <Code2 className="h-4 w-4" /> Python Coding Problems
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-medium">
          <option value="">All Units</option>
          {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-medium">
          <option value="">All Question Types</option>
          <option value="mcq">MCQ</option>
          <option value="msq">Multiple-Select (MSQ)</option>
          <option value="math">Mathematical Problem</option>
          <option value="short">Short Answer</option>
          <option value="descriptive">Descriptive Answer</option>
        </select>
      </div>

      {questions.length === 0 ? (
        <EmptyState title="No questions match these filters" description="Try switching units or clearing the question type filter." />
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const res = results[q.id];
            return (
              <div key={q.id} className="glass-card p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">Q{idx + 1} • Unit {q.unit_number}</Badge>
                  <Badge tone="cyan">{q.question_type.toUpperCase()}</Badge>
                  <Badge tone={q.difficulty === 'easy' ? 'green' : q.difficulty === 'hard' ? 'rose' : 'amber'}>{q.difficulty}</Badge>
                  <span className="ml-auto text-xs font-mono font-bold text-slate-500">{q.max_marks} marks</span>
                </div>

                <p className="text-sm font-semibold">{q.prompt}</p>
                {q.formula_latex && <MathBlock latex={q.formula_latex} />}

                {q.question_type === 'mcq' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <label key={opt.id} className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs cursor-pointer transition ${answers[q.id] === opt.option_key ? 'border-quantum-500 bg-quantum-50 dark:bg-quantum-950/50' : 'border-yellow-200 dark:border-yellow-900/60 hover:border-slate-400'}`}>
                        <input type="radio" name={`q-${q.id}`} checked={answers[q.id] === opt.option_key} onChange={() => setAnswers({ ...answers, [q.id]: opt.option_key })} />
                        <span className="font-bold">{opt.option_key}.</span> {opt.option_text}
                      </label>
                    ))}
                  </div>
                )}

                {q.question_type === 'msq' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const sel = Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(opt.option_key);
                      return (
                        <label key={opt.id} className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs cursor-pointer transition ${sel ? 'border-quantum-500 bg-quantum-50 dark:bg-quantum-950/50' : 'border-yellow-200 dark:border-yellow-900/60'}`}>
                          <input type="checkbox" checked={sel} onChange={() => toggleMsq(q.id, opt.option_key)} />
                          <span className="font-bold">{opt.option_key}.</span> {opt.option_text}
                        </label>
                      );
                    })}
                  </div>
                )}

                {(q.question_type === 'math' || q.question_type === 'short') && (
                  <input
                    type="text"
                    value={String(answers[q.id] || '')}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder="Enter your answer..."
                    className="w-full max-w-md rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm font-mono outline-none focus:border-quantum-500"
                  />
                )}

                {q.question_type === 'descriptive' && (
                  <textarea
                    rows={4}
                    value={String(answers[q.id] || '')}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder="Write your complete derivation or explanation..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3.5 py-2.5 text-sm outline-none focus:border-quantum-500"
                  />
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={() => submitQuestion(q)} className="inline-flex items-center gap-1.5 rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">
                    <Send className="h-3.5 w-3.5" /> Submit Answer
                  </button>
                  {q.latest_attempt && !res && (
                    <span className="text-[11px] text-slate-500">
                      Last attempt: <b>{q.latest_attempt.feedback}</b> ({q.latest_attempt.marks_awarded ?? 'Pending'}/{q.max_marks})
                    </span>
                  )}
                </div>

                {res && (
                  <div className={`rounded-xl p-3.5 text-xs space-y-1 border ${res.is_correct === true ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800' : res.is_correct === false ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800' : 'border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800'}`}>
                    <div className="font-bold flex items-center gap-1.5">
                      {res.is_correct === true ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : res.is_correct === false ? <XCircle className="h-4 w-4 text-rose-500" /> : null}
                      {res.feedback} {res.marks_awarded !== null && `• Marks: ${res.marks_awarded}/${res.max_marks}`}
                    </div>
                    {res.explanation && <p className="text-slate-700 dark:text-slate-300"><b>Explanation:</b> {res.explanation}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
