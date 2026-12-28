import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Lightbulb,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Code2,
  ClipboardCheck,
  Video as VideoIcon,
  FlaskConical,
} from 'lucide-react';
import { api } from '../lib/api';
import { MathBlock } from '../components/MathText';
import { VideoEmbed } from '../components/VideoEmbed';
import { UnitVisualizer } from '../components/QuantumViz';
import { LoadingState, ErrorBanner, Badge, SuccessBanner } from '../components/StatusStates';
import type { Unit, TopicDetail } from '../types';

export function LearningWorkspace() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [units, setUnits] = useState<Unit[]>([]);
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(new Set([1]));
  const [selectedSlug, setSelectedSlug] = useState<string | null>(searchParams.get('topic'));
  const [detail, setDetail] = useState<TopicDetail | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadSyllabus = useCallback(async () => {
    try {
      const data = await api<{ units: Unit[] }>('/syllabus/course');
      setUnits(data.units);
      const unitParam = Number(searchParams.get('unit'));
      if (unitParam) {
        setExpandedUnits(new Set([unitParam]));
        const u = data.units.find((x) => x.unit_number === unitParam);
        if (u && u.topics.length && !searchParams.get('topic')) {
          setSelectedSlug(u.topics[0].slug);
        }
      } else if (!selectedSlug && data.units[0]?.topics[0]) {
        setSelectedSlug(data.units[0].topics[0].slug);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchParams, selectedSlug]);

  const loadAnalytics = useCallback(async () => {
    try {
      const data = await api('/analytics/student');
      setAnalytics(data);
    } catch {
      // Optional sidebar data
    }
  }, []);

  useEffect(() => {
    loadSyllabus();
    loadAnalytics();
  }, []);

  useEffect(() => {
    if (!selectedSlug) return;
    setDetailLoading(true);
    api<TopicDetail>(`/syllabus/topics/${selectedSlug}`)
      .then((d) => {
        setDetail(d);
        setExpandedUnits((prev) => new Set(prev).add(d.topic.unit_number));
      })
      .catch((err) => setError(err.message))
      .finally(() => setDetailLoading(false));
  }, [selectedSlug]);

  // Track active reading time every 30s
  useEffect(() => {
    if (!detail?.topic.id) return;
    const id = setInterval(() => {
      api(`/syllabus/topics/${detail.topic.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ add_seconds: 30 }),
      }).catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, [detail?.topic.id]);

  const handleMarkComplete = async () => {
    if (!detail) return;
    try {
      const res = await api<{ achievements_earned: { title: string }[] }>(`/syllabus/topics/${detail.topic.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ status: 'completed', add_seconds: 15 }),
      });
      setToast(
        res.achievements_earned?.length
          ? `Concept completed! +20 XP & Unlocked badge: ${res.achievements_earned[0].title}`
          : 'Concept marked as completed! +20 XP earned.'
      );
      setTimeout(() => setToast(''), 4000);
      loadSyllabus();
      loadAnalytics();
      const updated = await api<TopicDetail>(`/syllabus/topics/${detail.topic.slug}`);
      setDetail(updated);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleUnit = (num: number) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  if (loading) return <LoadingState label="Loading CSE218 syllabus workspace..." />;
  if (error && !units.length) return <ErrorBanner message={error} onRetry={loadSyllabus} />;

  return (
    <div className="space-y-4">
      {toast && <SuccessBanner message={toast} />}

      {/* THREE-COLUMN WORKSPACE */}
      <div className="grid gap-5 xl:grid-cols-12 items-start">
        {/* LEFT SIDEBAR – DYNAMIC SYLLABUS */}
        <aside className="xl:col-span-3 glass-card p-3 max-h-[calc(100vh-7rem)] overflow-y-auto sticky top-20">
          <div className="px-2 pb-2 mb-2 border-b border-yellow-200 dark:border-yellow-900/60 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">CSE218 Syllabus</h2>
            <span className="text-[11px] font-mono font-bold text-quantum-500">5 Units</span>
          </div>

          <div className="space-y-1.5">
            {units.map((u) => {
              const open = expandedUnits.has(u.unit_number);
              return (
                <div key={u.id} className="rounded-xl border border-slate-200/70 dark:border-slate-800/80 overflow-hidden">
                  <button
                    onClick={() => toggleUnit(u.unit_number)}
                    className="flex w-full items-center justify-between gap-2 bg-[#fffdf0] dark:bg-navy-950/60 px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold text-quantum-600 dark:text-amber-400">UNIT {u.unit_number}</span>
                        <span className="text-[10px] text-slate-400">• {u.progress_percent}%</span>
                      </div>
                      <div className="text-xs font-bold truncate">{u.title}</div>
                    </div>
                    {open ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                  </button>

                  {open && (
                    <div className="p-1.5 space-y-0.5 bg-white dark:bg-navy-900">
                      {u.topics.map((t) => {
                        const active = selectedSlug === t.slug;
                        const done = t.progress_status === 'completed';
                        return (
                          <button
                            key={t.id}
                            onClick={() => {
                              setSelectedSlug(t.slug);
                              setSearchParams({ topic: t.slug });
                            }}
                            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                              active
                                ? 'bg-quantum-400 text-neutral-950 font-semibold'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-emerald-500'}`} />
                            ) : (
                              <Circle className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white/70' : 'text-slate-400'}`} />
                            )}
                            <span className="truncate flex-1">{t.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER – RICH CONCEPT LEARNING CONTENT */}
        <section className="xl:col-span-6 space-y-5 min-w-0">
          {detailLoading || !detail ? (
            <div className="glass-card p-8"><LoadingState label="Loading concept..." /></div>
          ) : (
            <>
              <div className="glass-card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge tone="blue">Unit {detail.topic.unit_number} • {detail.topic.course_outcome}</Badge>
                      <Badge tone={detail.topic.difficulty === 'beginner' ? 'green' : detail.topic.difficulty === 'advanced' ? 'amber' : 'cyan'}>
                        {detail.topic.difficulty}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> ~{detail.topic.estimated_minutes} min
                      </span>
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight">{detail.topic.title}</h1>
                  </div>

                  <button
                    onClick={handleMarkComplete}
                    disabled={detail.progress?.status === 'completed'}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      detail.progress?.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-default'
                        : 'bg-quantum-600 hover:bg-quantum-500 text-neutral-950'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {detail.progress?.status === 'completed' ? 'Completed' : 'Mark Complete (+20 XP)'}
                  </button>
                </div>

                {detail.content && (
                  <>
                    {/* Simple Definition */}
                    <div className="rounded-xl border-l-4 border-quantum-500 bg-quantum-50/70 dark:bg-quantum-950/40 p-4">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-quantum-600 dark:text-amber-400 mb-1">
                        Simple Definition
                      </div>
                      <p className="text-sm font-medium leading-relaxed">{detail.content.simple_definition}</p>
                    </div>

                    {/* Beginner Explanation */}
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold mb-1.5">
                        <Lightbulb className="h-4 w-4 text-amber-400" /> Intuition (Beginner-Friendly)
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{detail.content.beginner_explanation}</p>
                    </div>

                    {/* Detailed Academic Explanation */}
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold mb-1.5">
                        <BookOpen className="h-4 w-4 text-quantum-500" /> Detailed Academic Explanation
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">{detail.content.detailed_explanation}</p>
                    </div>

                    {/* Mathematical Representation */}
                    {detail.content.mathematical_representation && (
                      <div>
                        <h3 className="text-sm font-bold mb-2">Mathematical Representation</h3>
                        <MathBlock latex={detail.content.mathematical_representation} />
                      </div>
                    )}

                    {/* Formulas */}
                    {detail.formulas.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold">Important Formulas</h3>
                        {detail.formulas.map((f) => (
                          <div key={f.id} className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3 space-y-1.5">
                            <div className="text-xs font-bold text-quantum-600 dark:text-amber-400">{f.label}</div>
                            <MathBlock latex={f.latex} />
                            {f.description && <p className="text-xs text-slate-500 dark:text-slate-400">{f.description}</p>}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Derivation */}
                    {detail.content.derivation && (
                      <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 bg-[#fffdf0] dark:bg-navy-950/60 p-4">
                        <h3 className="text-sm font-bold mb-1.5">Step-by-Step Derivation</h3>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{detail.content.derivation}</p>
                      </div>
                    )}

                    {/* Solved Examples */}
                    {detail.content.solved_examples.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-sm font-bold">Solved Examples</h3>
                        {detail.content.solved_examples.map((ex, idx) => (
                          <div key={idx} className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-xs space-y-1.5">
                            <p className="font-bold text-emerald-900 dark:text-emerald-200">Example {idx + 1}: {ex.problem}</p>
                            <p className="text-slate-700 dark:text-slate-300"><b>Solution:</b> {ex.solution}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      {detail.content.applications.length > 0 && (
                        <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">Real-World Applications</h4>
                          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                            {detail.content.applications.map((a, i) => <li key={i}>• {a}</li>)}
                          </ul>
                        </div>
                      )}
                      {detail.content.common_mistakes.length > 0 && (
                        <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-4">
                          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-2">
                            <AlertTriangle className="h-3.5 w-3.5" /> Common Mistakes
                          </h4>
                          <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                            {detail.content.common_mistakes.map((m, i) => <li key={i}>• {m}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>

                    {detail.content.key_takeaways.length > 0 && (
                      <div className="rounded-xl bg-gradient-to-r from-quantum-900/90 to-navy-900 p-4 text-white">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                          <Sparkles className="h-4 w-4" /> Key Takeaways
                        </h4>
                        <ul className="space-y-1 text-xs text-slate-200">
                          {detail.content.key_takeaways.map((k, i) => <li key={i}>✓ {k}</li>)}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {/* Quick links */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-yellow-200 dark:border-yellow-900/60">
                  <Link to={`/practice?unit=${detail.topic.unit_id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-quantum-600 hover:bg-quantum-500 px-3.5 py-2 text-xs font-bold text-neutral-950">
                    <ClipboardCheck className="h-3.5 w-3.5" /> Practice Unit {detail.topic.unit_number} ({detail.question_count} topic Qs)
                  </Link>
                  <Link to="/coding" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Code2 className="h-3.5 w-3.5" /> Open Python Lab
                  </Link>
                </div>
              </div>

              {/* Embedded Unit Visualization */}
              <div className="glass-card p-5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
                  <FlaskConical className="h-4 w-4" /> Interactive Unit {detail.topic.unit_number} Visualization
                </div>
                <UnitVisualizer unitNumber={detail.topic.unit_number} />
              </div>

              {/* Related Verified Videos */}
              {detail.videos.length > 0 && (
                <div className="glass-card p-5 space-y-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold">
                    <VideoIcon className="h-4 w-4 text-quantum-500" /> Educational Video Lectures
                  </h3>
                  <div className="grid gap-4">
                    {detail.videos.slice(0, 2).map((v) => <VideoEmbed key={v.id} video={v} />)}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* RIGHT SIDEBAR – REAL LEARNING PROGRESS */}
        <aside className="xl:col-span-3 space-y-4 sticky top-20">
          <div className="glass-card p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Your Progress (Live DB)</h3>
            {analytics ? (
              <>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Overall Course Completion</span>
                    <span className="font-mono font-bold text-quantum-500">{analytics.summary.overall_progress_pct}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-quantum-500 to-amber-400 transition-all" style={{ width: `${analytics.summary.overall_progress_pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {analytics.summary.concepts_completed} / {analytics.summary.total_concepts} concepts completed
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-2.5">
                    <div className="text-slate-500 text-[10px]">Study Time</div>
                    <div className="font-mono font-bold">{analytics.summary.learning_time_minutes} min</div>
                  </div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-2.5">
                    <div className="text-slate-500 text-[10px]">Game XP</div>
                    <div className="font-mono font-bold text-amber-500">{analytics.summary.game_xp}</div>
                  </div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-2.5">
                    <div className="text-slate-500 text-[10px]">Practice Correct</div>
                    <div className="font-mono font-bold text-emerald-500">{analytics.summary.correct_answers}/{analytics.summary.questions_attempted}</div>
                  </div>
                  <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-2.5">
                    <div className="text-slate-500 text-[10px]">Understanding</div>
                    <div className="font-mono font-bold text-amber-500">
                      {analytics.summary.average_understanding ? `${analytics.summary.average_understanding}/5` : 'Pending'}
                    </div>
                  </div>
                </div>

                <div className="text-xs border-t border-yellow-200 dark:border-yellow-900/60 pt-2.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pending Submissions</span>
                    <span className="font-mono font-bold">{analytics.summary.pending_evaluations}</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400">Loading your real activity...</p>
            )}
          </div>

          {analytics?.suggested_revision?.length > 0 && (
            <div className="glass-card p-4 space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Suggested Next Topics</h4>
              {analytics.suggested_revision.map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => { setSelectedSlug(s.slug); setSearchParams({ topic: s.slug }); }}
                  className="flex w-full items-center justify-between rounded-lg border border-yellow-200 dark:border-yellow-900/60 px-3 py-2 text-left text-xs hover:border-quantum-500 transition"
                >
                  <span className="truncate font-medium">U{s.unit_number}: {s.title}</span>
                  {s.avg_score && <span className="ml-2 text-amber-500 font-mono">{s.avg_score}/5</span>}
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
