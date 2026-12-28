import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { BookOpen, Trophy, ClipboardCheck, Clock, Award, Upload, Sparkles, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, EmptyState, Badge } from '../components/StatusStates';

export function StudentDashboard() {
  const [data, setData] = useState<any>(null);
  const [prog, setProg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([
        api('/analytics/student'),
        api('/platform/progress'),
      ]);
      setData(res);
      setProg(pRes);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Computing your live analytics from the database..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  const { summary, graphs, achievements, strong_concepts, weak_concepts, recent_feedback, recent_activity } = data;
  const hasAnyEval = summary.evaluated_count > 0;
  const pieColors = ['#10b981', '#f59e0b', '#f43f5e'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Student Learning Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            All metrics and all 7 charts update dynamically from your real database records. Pending evaluations are excluded from averages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/learn" className="inline-flex items-center gap-1.5 rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">
            <BookOpen className="h-4 w-4" /> Continue Learning
          </Link>
          <Link to="/games" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
            <Trophy className="h-4 w-4 text-amber-400" /> Play Games
          </Link>
        </div>
      </div>

      {/* Verified Weighted Overall Progress (EXACT 25/25/20/20/10 = 100%, Games EXCLUDED!) */}
      {prog && (
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-4 border-l-4 border-quantum-500">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-quantum-500">Official Weighted Course Completion</h2>
                <p className="text-xs text-slate-500">Mandatory (25%) + Quantum Arena (25%) + Numerical (20%) + Code Arena Java & Python (20%) + PythonSciPy Lab (10%). <b>Games excluded.</b></p>
              </div>
              <div className="font-mono text-3xl font-extrabold text-quantum-500">{prog.overall_pct}%</div>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-quantum-500 via-amber-400 to-emerald-400 transition-all" style={{ width: `${prog.overall_pct}%` }} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <Link to="/mandatory" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-quantum-500 transition">
                <div className="flex justify-between font-bold"><span>Mandatory Questions</span><span>25%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-quantum-500">{prog.breakdown.mandatory_questions.completed}/{prog.breakdown.mandatory_questions.total}</div>
              </Link>
              <Link to="/practice" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-quantum-500 transition">
                <div className="flex justify-between font-bold"><span>Quantum Arena</span><span>25%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-amber-500">{prog.breakdown.quantum_arena.completed}/{prog.breakdown.quantum_arena.total}</div>
              </Link>
              <Link to="/numerical" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-quantum-500 transition">
                <div className="flex justify-between font-bold"><span>Numerical Questions</span><span>20%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-emerald-500">{prog.breakdown.numerical_questions.completed}/{prog.breakdown.numerical_questions.total}</div>
              </Link>
              <Link to="/code-arena" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-amber-500 transition">
                <div className="flex justify-between font-bold"><span>Java Code Arena</span><span>10%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-amber-500">{prog.breakdown.code_arena.java.completed}/{prog.breakdown.code_arena.java.total}</div>
              </Link>
              <Link to="/code-arena" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-amber-500 transition">
                <div className="flex justify-between font-bold"><span>Python Code Arena</span><span>10%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-amber-500">{prog.breakdown.code_arena.python.completed}/{prog.breakdown.code_arena.python.total}</div>
              </Link>
              <Link to="/coding" className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 hover:border-emerald-500 transition">
                <div className="flex justify-between font-bold"><span>PythonSciPy Lab</span><span>10%</span></div>
                <div className="mt-1 font-mono text-base font-extrabold text-emerald-500">{prog.breakdown.python_scipy_lab.completed}/{prog.breakdown.python_scipy_lab.total}</div>
              </Link>
            </div>
          </div>

          {/* Separate Game Statistics (DO NOT contribute to overall %) */}
          <div className="glass-card p-5 space-y-3 border border-violet-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-violet-400">Quantum Game Statistics (Separate — Not Added to Overall %)</h2>
                <p className="text-xs text-slate-500">Played: {prog.game_stats.games_played} • Levels Cleared: {prog.game_stats.levels_completed} • Total Score: {prog.game_stats.total_game_score} pts</p>
              </div>
              <Link to="/games" className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-bold text-white">Open Games</Link>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              {prog.game_stats.per_game.map((g: any) => (
                <div key={g.game_key} className="flex items-center justify-between rounded-xl border border-yellow-200 dark:border-yellow-900/60 px-3 py-2">
                  <div>
                    <div className="font-bold">{g.title}</div>
                    <div className="text-[10px] text-slate-500">Level {g.current_level} • {g.completed_levels} cleared • {g.total_score} pts</div>
                  </div>
                  <Link to={`/games?play=${g.game_key}`} className="rounded-lg bg-amber-600/20 text-amber-400 px-2.5 py-1 font-bold hover:bg-amber-600/30">
                    Continue
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Course Progress', value: `${summary.overall_progress_pct}%`, sub: `${summary.concepts_completed}/${summary.total_concepts} concepts across ${summary.total_units} units`, icon: BookOpen, color: 'text-quantum-500' },
          { label: 'Understanding Score', value: hasAnyEval ? `${summary.average_understanding}/5` : '—', sub: `${summary.evaluated_count} evaluated (excludes ${summary.pending_evaluations} pending)`, icon: Sparkles, color: 'text-amber-500' },
          { label: 'Practice Accuracy', value: summary.questions_attempted ? `${Math.round((summary.correct_answers / summary.questions_attempted) * 100)}%` : '—', sub: `${summary.correct_answers}/${summary.questions_attempted} correct • ${summary.practice_marks} marks`, icon: ClipboardCheck, color: 'text-emerald-500' },
          { label: 'Game XP & Badges', value: `${summary.game_xp} XP`, sub: `${summary.game_sessions} games • ${summary.achievements_count} badges`, icon: Award, color: 'text-amber-500' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                <Icon className={`h-5 w-5 ${k.color}`} />
              </div>
              <div className="mt-2 text-3xl font-extrabold font-mono">{k.value}</div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Secondary stats */}
      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="glass-card px-4 py-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-500"><Clock className="h-4 w-4" /> Total Learning Time</span>
          <span className="font-mono font-bold">{summary.learning_time_minutes} min</span>
        </div>
        <div className="glass-card px-4 py-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-500"><Upload className="h-4 w-4" /> Submissions (Pending)</span>
          <span className="font-mono font-bold">{summary.total_submissions} ({summary.pending_evaluations})</span>
        </div>
        <div className="glass-card px-4 py-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-slate-500"><Trophy className="h-4 w-4" /> Game Accuracy</span>
          <span className="font-mono font-bold">{summary.game_accuracy !== null ? `${summary.game_accuracy}%` : 'No games yet'}</span>
        </div>
      </div>

      {/* 7 REAL DYNAMIC ANALYTICS CHARTS */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Graph 1: Concept-wise Understanding */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">1. Concept-wise Understanding Score (1–5)</h3>
          <p className="text-xs text-slate-500 mb-3">Based solely on faculty-evaluated concepts.</p>
          {graphs.concept_understanding.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graphs.concept_understanding} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} fontSize={11} />
                  <YAxis type="category" dataKey="concept" width={130} fontSize={10} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#facc15" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No evaluated concepts yet" description="Upload a handwritten solution or coding lab to receive faculty understanding scores (1–5)." />
          )}
        </div>

        {/* Graph 2: Unit-wise Score Distribution */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">2. Unit-wise Score Distribution (Counts 1–5)</h3>
          <p className="text-xs text-slate-500 mb-3">Live counts of evaluated scores across all 5 units.</p>
          {hasAnyEval ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graphs.unit_distribution}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="unit" fontSize={11} />
                  <YAxis allowDecimals={false} fontSize={11} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="score5" name="Score 5" stackId="a" fill="#10b981" />
                  <Bar dataKey="score4" name="Score 4" stackId="a" fill="#facc15" />
                  <Bar dataKey="score3" name="Score 3" stackId="a" fill="#eab308" />
                  <Bar dataKey="score2" name="Score 2" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="score1" name="Score 1" stackId="a" fill="#f43f5e" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Distribution awaits evaluations" description="As faculty evaluate your submissions, score counts (5 down to 1) appear automatically here." />
          )}
        </div>

        {/* Graph 3: Unit-wise Average Understanding & Completion */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">3. Unit-wise Average Understanding vs Completion</h3>
          <p className="text-xs text-slate-500 mb-3">Compare mastery across all five CSE218 units.</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graphs.unit_averages}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="unit" fontSize={11} />
                <YAxis yAxisId="left" domain={[0, 5]} fontSize={11} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} unit="%" fontSize={11} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="left" dataKey="avg_understanding" name="Avg Score (0–5)" fill="#eab308" radius={[5, 5, 0, 0]} />
                <Bar yAxisId="right" dataKey="completion_pct" name="Completion %" fill="#10b981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 4: Learning Progress Over Time */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">4. Learning Activity Over Time</h3>
          <p className="text-xs text-slate-500 mb-3">Real daily learning actions recorded in the database.</p>
          {graphs.progress_timeline.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={graphs.progress_timeline}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" fontSize={10} />
                  <YAxis allowDecimals={false} fontSize={11} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="activities" name="Total Activities" stroke="#eab308" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="concepts_done" name="Concepts Completed" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No timeline data yet" description="Start completing concepts, quizzes, or games to plot your learning curve." />
          )}
        </div>

        {/* Graph 5: Strong vs Weak Concepts */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">5. Strong vs Weak Concepts</h3>
          <p className="text-xs text-slate-500 mb-3">Categorized from evaluated conceptual understanding scores.</p>
          {hasAnyEval ? (
            <div className="h-56 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={graphs.strong_vs_weak} dataKey="count" nameKey="category" innerRadius={48} outerRadius={80} paddingAngle={3}>
                    {graphs.strong_vs_weak.map((_: any, i: number) => <Cell key={i} fill={pieColors[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No evaluated breakdown yet" description="Strong (4–5) and Weak (1–2) classifications appear once faculty evaluate your work." />
          )}
        </div>

        {/* Graph 6: Game Performance */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">6. Quantum Game Performance</h3>
          <p className="text-xs text-slate-500 mb-3">Accuracy (%) and XP earned from real game sessions.</p>
          {graphs.game_performance.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graphs.game_performance}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="game" fontSize={10} />
                  <YAxis domain={[0, 100]} unit="%" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="accuracy" name="Avg Accuracy %" fill="#f59e0b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No games played yet"
              description="Play Quantum Games across all 5 units to earn XP and populate this chart."
              action={<Link to="/games" className="inline-flex items-center gap-1 rounded-lg bg-quantum-400 px-3 py-1.5 text-xs font-bold text-neutral-950">Go to Games <ArrowRight className="h-3.5 w-3.5" /></Link>}
            />
          )}
        </div>
      </div>

      {/* Graph 7: Practice Performance */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-bold mb-1">7. Practice Performance by Unit</h3>
        <p className="text-xs text-slate-500 mb-3">Questions attempted, correct answers, and marks earned across Units 1–5.</p>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={graphs.practice_by_unit}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="unit" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="attempted" name="Attempted" fill="#64748b" radius={[5, 5, 0, 0]} />
              <Bar dataKey="correct" name="Correct" fill="#10b981" radius={[5, 5, 0, 0]} />
              <Bar dataKey="marks" name="Marks Earned" fill="#eab308" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom panels: Feedback, Achievements, Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Recent Faculty Feedback</h3>
          {recent_feedback.length > 0 ? recent_feedback.map((f: any, i: number) => (
            <div key={i} className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span>U{f.unit_number} • {f.topic_title || f.submission_title || 'Submission'}</span>
                <Badge tone={f.understanding_score >= 4 ? 'green' : f.understanding_score >= 3 ? 'blue' : 'amber'}>{f.understanding_score}/5</Badge>
              </div>
              <div className="text-slate-500">Marks: {f.academic_marks}/{f.max_marks} • by {f.evaluator_name}</div>
              {f.strengths && <p className="text-emerald-600 dark:text-emerald-400"><b>Strengths:</b> {f.strengths}</p>}
              {f.improvement_areas && <p className="text-amber-600 dark:text-amber-400"><b>Improve:</b> {f.improvement_areas}</p>}
            </div>
          )) : <p className="text-xs text-slate-400">No evaluations received yet.</p>}
        </div>

        <div className="glass-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Strong & Weak Concepts</h3>
          <div className="space-y-2 text-xs">
            <div>
              <div className="font-semibold text-emerald-500 mb-1">Strong (4–5)</div>
              {strong_concepts.length ? strong_concepts.map((c: any) => <Badge key={c.concept} tone="green">{c.concept} ({c.score})</Badge>) : <p className="text-slate-400">None evaluated yet.</p>}
            </div>
            <div className="pt-2">
              <div className="font-semibold text-rose-500 mb-1">Needs Focus (1–2)</div>
              {weak_concepts.length ? weak_concepts.map((c: any) => <Badge key={c.concept} tone="rose">{c.concept} ({c.score})</Badge>) : <p className="text-slate-400">No weak concepts flagged.</p>}
            </div>
          </div>
          <h4 className="text-xs font-bold pt-2 border-t border-yellow-200 dark:border-yellow-900/60">Unlocked Badges ({achievements.length})</h4>
          <div className="flex flex-wrap gap-1.5">
            {achievements.length ? achievements.map((a: any) => <Badge key={a.code} tone="amber">★ {a.title}</Badge>) : <p className="text-xs text-slate-400">Complete concepts, quizzes, or games to earn badges.</p>}
          </div>
        </div>

        <div className="glass-card p-5 space-y-2.5">
          <h3 className="text-sm font-bold">Recent Activity Log</h3>
          {recent_activity.length > 0 ? recent_activity.slice(0, 8).map((a: any) => (
            <div key={a.id} className="text-xs border-b border-slate-100 dark:border-slate-800/60 pb-2 last:border-0">
              <div className="font-medium">{a.description}</div>
              <div className="text-[10px] text-slate-400">{new Date(a.created_at + 'Z').toLocaleString()}</div>
            </div>
          )) : <p className="text-xs text-slate-400">Your activity log will appear here as you learn.</p>}
        </div>
      </div>
    </div>
  );
}
