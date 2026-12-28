import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Atom, ArrowLeft, LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/StatusStates';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'faculty') navigate('/faculty');
      else navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen quantum-grid flex items-center justify-center p-4 bg-[#fffdf0] dark:bg-navy-950">
      <div className="w-full max-w-md space-y-5">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-amber-200 hover:text-yellow-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <div className="glass-card p-7 shadow-xl border-2 border-yellow-300 dark:border-yellow-700/60">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow">
              <Atom className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-neutral-950 dark:text-yellow-50">Sign In</h1>
              <p className="text-xs text-neutral-600 dark:text-amber-200/80">Quantum Learning Hub • CSE218</p>
            </div>
          </div>

          {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1.5">
                Student ID / Faculty ID / Email
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 99230040897 or CSETHARUN or email"
                className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <p className="mt-1 text-[11px] text-neutral-600 dark:text-amber-200/70">
                Students: 11-digit ID or <span className="font-mono">@klu.ac.in</span> email. Faculty: <span className="font-mono">CSE...</span> ID or email.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-yellow-800 dark:text-yellow-300 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2.5 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition"
            >
              <LogIn className="h-4 w-4" /> {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-neutral-600 dark:text-amber-200/80">
            New user?{' '}
            <Link to="/register" className="font-extrabold text-yellow-800 dark:text-yellow-300 underline underline-offset-2">
              Register as Student or Faculty
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
