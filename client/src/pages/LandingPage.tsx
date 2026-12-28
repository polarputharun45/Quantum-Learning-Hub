import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Atom, ArrowRight, BookOpen, FlaskConical, Gamepad2, ClipboardCheck, LineChart, GraduationCap, ShieldCheck, Sun, Moon } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useAuth } from '../context/AuthContext';
import type { Course, Unit } from '../types';

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);

  useEffect(() => {
    api<{ course: Course; units: Unit[] }>('/syllabus/course')
      .then((d) => {
        setCourse(d.course);
        setUnits(d.units);
      })
      .catch(() => {});
  }, []);

  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.role === 'faculty' ? '/faculty' : '/dashboard';

  return (
    <div className="min-h-screen bg-[#fffdf0] dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-navy-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow-lg shadow-quantum-500/25">
              <Atom className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-none">Quantum Learning Hub</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Kalasalingam Academy of Research and Education</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={toggleTheme} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to={dashboardPath} className="rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  Sign In
                </Link>
                <Link to="/register" className="hidden sm:inline-flex rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="quantum-grid relative overflow-hidden border-b border-yellow-200 dark:border-yellow-900/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-quantum-300/60 bg-quantum-50 px-3.5 py-1 text-xs font-bold text-quantum-700 dark:border-quantum-800 dark:bg-quantum-950/60 dark:text-quantum-300">
              <GraduationCap className="h-4 w-4" /> CSE218 • Official 5-Unit Interactive Platform • NAAC A++
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.08]">
              Master <span className="bg-gradient-to-r from-quantum-500 via-amber-400 to-yellow-500 bg-clip-text text-transparent">Quantum Computation</span> Through Simulation & Play
            </h1>
            <p className="mt-5 text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              End-to-end learning platform for Kalasalingam Academy of Research and Education: interactive 3D Bloch spheres, Born-rule labs, Python/NumPy sandbox, educational quantum games, handwritten answer evaluation, and live conceptual understanding analytics.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/learn' : '/register'} className="inline-flex items-center gap-2 rounded-xl bg-quantum-600 hover:bg-quantum-500 px-6 py-3 text-sm font-bold text-neutral-950 shadow-lg shadow-quantum-600/25 transition">
                Start Learning CSE218 <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/visualizations" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-navy-900/80 px-6 py-3 text-sm font-semibold hover:border-quantum-500 transition">
                Explore Quantum Simulators
              </Link>
            </div>
          </div>

          {/* Workflow strip */}
          <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { icon: BookOpen, label: 'Learn & Formulas', desc: 'KaTeX derivations' },
              { icon: FlaskConical, label: 'Visualize', desc: 'Bloch, CHSH, Grover' },
              { icon: Gamepad2, label: 'Play & Earn XP', desc: '10 quantum games' },
              { icon: ClipboardCheck, label: 'Practice & Labs', desc: 'Python/NumPy sandbox' },
              { icon: LineChart, label: 'Evaluate & Track', desc: '1–5 understanding score' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="glass-card p-4">
                  <Icon className="h-5 w-5 text-amber-500 mb-2" />
                  <div className="text-sm font-bold">{item.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Official 5 Units */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Official CSE218 Syllabus — Five Units</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {course ? `${course.ltpxc} (L-T-P-X-C) • ${course.credits} Credits • ${course.total_hours} Total Hours • Tools: ${course.tools.join(', ')}` : 'Loading official syllabus...'}
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {units.map((u) => (
            <div key={u.id} className="glass-card p-5 flex flex-col justify-between hover:border-quantum-400 dark:hover:border-quantum-600 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-quantum-600/10 text-quantum-600 dark:text-quantum-300 px-2.5 py-1 text-xs font-extrabold">
                    UNIT {u.unit_number} • {u.course_outcome}
                  </span>
                  <span className="text-xs text-slate-500">{u.theory_hours}h T + {u.lab_hours}h Lab</span>
                </div>
                <h3 className="mt-3 text-lg font-bold leading-snug">{u.title}</h3>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-3">{u.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {u.topics.slice(0, 4).map((t) => (
                    <span key={t.id} className="rounded-md bg-slate-100 dark:bg-navy-950 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      {t.title}
                    </span>
                  ))}
                  {u.topics.length > 4 && (
                    <span className="rounded-md px-1.5 py-0.5 text-[11px] text-slate-400">+{u.topics.length - 4} more</span>
                  )}
                </div>
              </div>
              <Link to={user ? `/learn?unit=${u.unit_number}` : '/login'} className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-quantum-600 dark:text-amber-400 hover:underline">
                Explore {u.topics.length} concepts & {u.labs.length} labs <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}

          {/* Role card */}
          <div className="rounded-2xl border border-quantum-500/30 bg-gradient-to-br from-navy-900 to-quantum-950 p-5 text-white flex flex-col justify-between">
            <div>
              <ShieldCheck className="h-8 w-8 text-amber-400 mb-3" />
              <h3 className="text-lg font-bold">Three Role-Based Portals</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                <li>• <b>Student:</b> Learn, visualize, play games, code in Python, upload handwritten PDFs/images, track 7 live graphs.</li>
                <li>• <b>Faculty:</b> Manage syllabus, questions & videos, grade uploads with 1–5 understanding score, view class analytics.</li>
                <li>• <b>Administrator:</b> Manage users, roles, enrollments, and security audit logs.</li>
              </ul>
            </div>
            <Link to="/login" className="mt-5 inline-flex items-center justify-center rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-navy-950 transition">
              Sign In to Portal
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-yellow-200 dark:border-yellow-900/60 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Quantum Learning Hub — CSE218: Quantum Computation and Information • Kalasalingam Academy of Research and Education
      </footer>
    </div>
  );
}
