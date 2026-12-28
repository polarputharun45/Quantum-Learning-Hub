import React, { useEffect, useState } from 'react';
import { HelpCircle, Plus, Trash2, Gamepad2 } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, SuccessBanner, Badge } from '../components/StatusStates';
import type { Unit, Question, GameItem } from '../types';

export function FacultyQuestionsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [games, setGames] = useState<GameItem[]>([]);
  const [gameAnalytics, setGameAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    unit_id: '',
    question_type: 'mcq',
    difficulty: 'medium',
    max_marks: '2',
    prompt: '',
    correct_answer: 'A',
    explanation: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, qRes, gRes, gaRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<{ questions: Question[] }>('/practice/questions'),
        api<{ games: GameItem[] }>('/games'),
        api<any>('/games/analytics'),
      ]);
      setUnits(uRes.units);
      setQuestions(qRes.questions);
      setGames(gRes.games);
      setGameAnalytics(gaRes);
      if (!form.unit_id && uRes.units[0]) setForm((p) => ({ ...p, unit_id: String(uRes.units[0].id) }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload: any = {
        unit_id: Number(form.unit_id),
        question_type: form.question_type,
        difficulty: form.difficulty,
        max_marks: Number(form.max_marks),
        prompt: form.prompt,
        correct_answer: form.correct_answer,
        explanation: form.explanation,
      };
      if (form.question_type === 'mcq' || form.question_type === 'msq') {
        payload.options = [
          { option_key: 'A', option_text: form.optA, is_correct: form.correct_answer.includes('A') },
          { option_key: 'B', option_text: form.optB, is_correct: form.correct_answer.includes('B') },
          { option_key: 'C', option_text: form.optC, is_correct: form.correct_answer.includes('C') },
          { option_key: 'D', option_text: form.optD, is_correct: form.correct_answer.includes('D') },
        ].filter((o) => o.option_text.trim());
      }
      await api('/practice/questions', { method: 'POST', body: JSON.stringify(payload) });
      setSuccess('Practice question created in database!');
      setForm({ ...form, prompt: '', explanation: '', optA: '', optB: '', optC: '', optD: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteQuestion = async (id: number) => {
    if (!confirm('Delete this question?')) return;
    await api(`/practice/questions/${id}`, { method: 'DELETE' });
    setSuccess('Question deleted.');
    load();
  };

  const updateGame = async (g: GameItem, patch: any) => {
    await api(`/games/${g.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    setSuccess(`Updated "${g.title}".`);
    load();
  };

  if (loading) return <LoadingState label="Loading questions & games manager..." />;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
          <HelpCircle className="h-4 w-4" /> Question Bank & Game Controls
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Manage Practice Questions & Quantum Games</h1>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      <form onSubmit={createQuestion} className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-1.5"><Plus className="h-4 w-4 text-quantum-500" /> Create New Practice Question</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <select value={form.unit_id} onChange={(e) => setForm({ ...form, unit_id: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
            {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}</option>)}
          </select>
          <select value={form.question_type} onChange={(e) => setForm({ ...form, question_type: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
            <option value="mcq">MCQ</option>
            <option value="msq">MSQ</option>
            <option value="math">Math</option>
            <option value="short">Short Answer</option>
            <option value="descriptive">Descriptive</option>
          </select>
          <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <input type="number" min={1} max={50} value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: e.target.value })} placeholder="Max Marks" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
        </div>
        <textarea required rows={2} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} placeholder="Question prompt..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
        {(form.question_type === 'mcq' || form.question_type === 'msq') && (
          <div className="grid gap-2 sm:grid-cols-2">
            <input required value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} placeholder="Option A" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
            <input required value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} placeholder="Option B" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
            <input value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} placeholder="Option C" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
            <input value={form.optD} onChange={(e) => setForm({ ...form, optD: e.target.value })} placeholder="Option D" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={form.correct_answer} onChange={(e) => setForm({ ...form, correct_answer: e.target.value })} placeholder="Correct answer (e.g., A or A,B or 0.5)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} placeholder="Explanation shown after answering" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">Save Question</button>
      </form>

      {/* Game toggles & difficulty */}
      <div className="glass-card p-5 space-y-4">
        <h2 className="text-sm font-bold flex items-center gap-1.5"><Gamepad2 className="h-4 w-4 text-amber-500" /> Quantum Game Arena Controls & Difficulty</h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <div key={g.id} className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 text-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{g.title}</div>
                  <div className="text-[10px] text-slate-500">Unit {g.unit_number} • {g.xp_reward} XP</div>
                </div>
                <button onClick={() => updateGame(g, { is_enabled: !g.is_enabled })} className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${g.is_enabled ? 'bg-emerald-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                  {g.is_enabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Difficulty:</span>
                <select value={g.difficulty} onChange={(e) => updateGame(g, { difficulty: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-0.5 text-[11px]">
                  <option value="easy">easy</option>
                  <option value="medium">medium</option>
                  <option value="hard">hard</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        {/* Game Analytics Table */}
        {gameAnalytics?.per_game?.length > 0 && (
          <div className="pt-3 border-t border-yellow-200 dark:border-yellow-900/60 overflow-x-auto">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Student Game Performance & Completion Rates</h3>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-yellow-200 dark:border-yellow-900/60 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="py-1.5 pr-4">Game</th>
                  <th className="py-1.5 pr-4">Sessions</th>
                  <th className="py-1.5 pr-4">Completed</th>
                  <th className="py-1.5 pr-4">Avg Score</th>
                  <th className="py-1.5 pr-4">Avg Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {gameAnalytics.per_game.map((row: any) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-4 font-semibold">{row.title}</td>
                    <td className="py-2 pr-4 font-mono">{row.total_sessions}</td>
                    <td className="py-2 pr-4 font-mono">{row.completed_sessions} ({row.total_sessions ? Math.round((row.completed_sessions / row.total_sessions) * 100) : 0}%)</td>
                    <td className="py-2 pr-4 font-mono">{row.avg_score ?? '—'}</td>
                    <td className="py-2 pr-4 font-mono">{row.avg_time_sec ? `${row.avg_time_sec}s` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Questions list */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-bold">Database Question Bank ({questions.length})</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {questions.map((q) => (
            <div key={q.id} className="flex items-start justify-between gap-3 py-3 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="blue">U{q.unit_number}</Badge>
                  <Badge tone="cyan">{q.question_type.toUpperCase()}</Badge>
                  <Badge tone="slate">{q.max_marks}m</Badge>
                </div>
                <p className="font-medium">{q.prompt}</p>
              </div>
              <button onClick={() => deleteQuestion(q.id)} className="text-slate-400 hover:text-rose-500 shrink-0"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
