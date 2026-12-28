import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Users, ClipboardCheck, Sparkles, AlertTriangle, CheckSquare, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, EmptyState, Badge } from '../components/StatusStates';
import type { Unit } from '../types';

export function FacultyDashboard() {
  const [data, setData] = useState<any>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitFilter, setUnitFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (unitFilter) qs.set('unit_id', unitFilter);
      if (studentFilter) qs.set('student_id', studentFilter);
      const [fRes, uRes] = await Promise.all([
        api(`/analytics/faculty?${qs.toString()}`),
        api<{ units: Unit[] }>('/syllabus/course'),
      ]);
      setData(fRes);
      setUnits(uRes.units);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unitFilter, studentFilter]);

  if (loading) return <LoadingState label="Computing class-wide dynamic analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  const { summary, unit_distribution, concept_stats, students, practice_accuracy, game_comparison, support_needed } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Faculty Analytics Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live database aggregations across all students, units, evaluations (1–5), games, and practice attempts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={async () => {
              const res = await fetch('/api/platform/faculty/export-csv', {
                credentials: 'include',
              });
              if (!res.ok) return;
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'CSE218-Class-Report.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300"
          >
            <Download className="h-4 w-4" /> Export Class CSV
          </button>
          <Link to="/faculty/evaluations" className="inline-flex items-center gap-2 rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">
            <CheckSquare className="h-4 w-4" /> Evaluate Queue ({summary.pending_evaluations})
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-medium">
          <option value="">All 5 Units</option>
          {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
        </select>
        <select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs font-medium">
          <option value="">All Students ({students.length})</option>
          {students.map((s: any) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total / Active Students', value: `${summary.total_students} / ${summary.active_students}`, sub: `${summary.students_evaluated} evaluated`, icon: Users, color: 'text-quantum-500' },
          { label: 'Class Avg Understanding', value: summary.avg_understanding ? `${summary.avg_understanding}/5` : '—', sub: `${summary.evaluated_count} evaluated records`, icon: Sparkles, color: 'text-amber-500' },
          { label: 'Pending Evaluations', value: String(summary.pending_evaluations), sub: `${summary.total_submissions} total submissions`, icon: ClipboardCheck, color: 'text-amber-500' },
          { label: 'Needs Support (<3/5)', value: String(summary.support_needed_count), sub: 'Students below average understanding', icon: AlertTriangle, color: 'text-rose-500' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                <Icon className={`h-5 w-5 ${k.color}`} />
              </div>
              <div className="mt-2 text-3xl font-extrabold font-mono">{k.value}</div>
              <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">Unit-wise Understanding Distribution (Counts 5→1)</h3>
          <p className="text-xs text-slate-500 mb-3">Dynamically counts evaluated scores per unit.</p>
          {summary.evaluated_count > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unit_distribution}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="unit" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="score5" name="5 - Excellent" stackId="a" fill="#10b981" />
                  <Bar dataKey="score4" name="4 - Good" stackId="a" fill="#facc15" />
                  <Bar dataKey="score3" name="3 - Average" stackId="a" fill="#eab308" />
                  <Bar dataKey="score2" name="2 - Needs Imp." stackId="a" fill="#f59e0b" />
                  <Bar dataKey="score1" name="1 - Poor" stackId="a" fill="#f43f5e" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No evaluated records yet" description="Once you evaluate student submissions in the Evaluate Queue, real counts (1–5) will display here." />
          )}
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">Practice Accuracy by Unit (%)</h3>
          <p className="text-xs text-slate-500 mb-3">Auto-graded student practice performance.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={practice_accuracy}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="unit" fontSize={12} />
                <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                <Tooltip />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#eab308" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">Most Difficult Concepts (Lowest Avg Score)</h3>
          <p className="text-xs text-slate-500 mb-3">Prioritize classroom revision on concepts scoring below 3.</p>
          {concept_stats.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={concept_stats.slice(0, 8)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis type="number" domain={[0, 5]} fontSize={11} />
                  <YAxis type="category" dataKey="title" width={140} fontSize={10} />
                  <Tooltip />
                  <Bar dataKey="avg_score" name="Avg Score" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No concept evaluations yet" description="Evaluate concept submissions to identify difficult topics automatically." />
          )}
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-bold mb-1">Game Performance Across Class</h3>
          <p className="text-xs text-slate-500 mb-3">Average accuracy (%) across completed game sessions.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={game_comparison.filter((g: any) => g.sessions > 0)}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="game" fontSize={10} />
                <YAxis domain={[0, 100]} unit="%" fontSize={11} />
                <Tooltip />
                <Bar dataKey="avg_accuracy" name="Avg Accuracy %" fill="#facc15" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="glass-card p-5 overflow-x-auto">
        <h3 className="text-sm font-bold mb-3">Student Progress Overview ({students.length})</h3>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-yellow-200 dark:border-yellow-900/60 text-slate-500 uppercase text-[10px]">
            <tr>
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Concepts Done</th>
              <th className="py-2 pr-4">Practice Acc.</th>
              <th className="py-2 pr-4">Understanding</th>
              <th className="py-2 pr-4">Pending Subs</th>
              <th className="py-2 pr-4">Games / XP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {students.map((s: any) => (
              <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-navy-950/50">
                <td className="py-3 pr-4">
                  <div className="font-bold">{s.full_name}</div>
                  <div className="text-[11px] text-slate-500">{s.email} {s.register_number ? `• ${s.register_number}` : ''}</div>
                </td>
                <td className="py-3 pr-4 font-mono">{s.completed_concepts}/{summary.total_concepts}</td>
                <td className="py-3 pr-4 font-mono">{s.practice_accuracy !== null ? `${s.practice_accuracy}% (${s.practice_attempts})` : '—'}</td>
                <td className="py-3 pr-4">
                  {s.avg_understanding !== null ? (
                    <Badge tone={s.avg_understanding >= 4 ? 'green' : s.avg_understanding >= 3 ? 'blue' : 'rose'}>
                      {s.avg_understanding}/5 ({s.eval_count})
                    </Badge>
                  ) : '—'}
                </td>
                <td className="py-3 pr-4 font-mono">{s.pending_subs}</td>
                <td className="py-3 pr-4 font-mono">{s.games_completed} / <span className="text-amber-500 font-bold">{s.xp_points} XP</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {support_needed.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-3 text-xs">
            <b>Students needing additional support (&lt;3/5):</b> {support_needed.map((s: any) => s.full_name).join(', ')}
          </div>
        )}
      </div>
    </div>
  );
}
