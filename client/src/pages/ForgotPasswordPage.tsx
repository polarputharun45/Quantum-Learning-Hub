import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Atom, ArrowLeft, KeyRound, Mail, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorBanner } from '../components/StatusStates';

function checkPasswordRules(pw: string) {
  return [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'Uppercase letter (A–Z)', ok: /[A-Z]/.test(pw) },
    { label: 'Lowercase letter (a–z)', ok: /[a-z]/.test(pw) },
    { label: 'Number (0–9)', ok: /[0-9]/.test(pw) },
    { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const tokenFromUrl = params.get('token') || '';

  const [step, setStep] = useState<'request' | 'reset' | 'done'>(tokenFromUrl ? 'reset' : 'request');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const pwRules = useMemo(() => checkPasswordRules(newPassword), [newPassword]);
  const allPwOk = pwRules.every((r) => r.ok);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!identifier.trim()) {
      setError('Enter your Student ID, Faculty ID, or registered email.');
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ message: string; smtp_configured?: boolean }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      setInfo(res.message);
      setStep('reset');
    } catch (err: any) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!tokenFromUrl && (!identifier.trim() || !/^\d{6}$/.test(otp.trim()))) {
      setError('Enter your registered ID/email and the 6-digit OTP sent to your email.');
      return;
    }
    if (!allPwOk) {
      setError('Please satisfy all password strength requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const payload = tokenFromUrl
        ? { token: tokenFromUrl, new_password: newPassword, confirm_password: confirmPassword }
        : { identifier: identifier.trim(), otp: otp.trim(), new_password: newPassword, confirm_password: confirmPassword };
      const res = await api<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setInfo(res.message);
      setStep('done');
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen quantum-grid flex items-center justify-center p-4 bg-[#fffdf0] dark:bg-navy-950">
      <div className="w-full max-w-md space-y-5">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-amber-200 hover:text-yellow-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        <div className="glass-card p-7 shadow-xl border-2 border-yellow-300 dark:border-yellow-700/60">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow">
              {step === 'request' ? <Mail className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-neutral-950 dark:text-yellow-50">
                {step === 'done' ? 'Password Updated' : step === 'reset' ? 'Reset Password' : 'Forgot Password'}
              </h1>
              <p className="text-xs text-neutral-600 dark:text-amber-200/80">Quantum Learning Hub • CSE218</p>
            </div>
          </div>

          {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
          {info && (
            <div className="mb-4 rounded-xl border border-yellow-300 bg-yellow-50 dark:border-yellow-700 dark:bg-navy-950 px-3.5 py-2.5 text-xs text-neutral-900 dark:text-yellow-100">
              {info}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1.5">
                  Registered Student ID, Faculty ID, or Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. 99230040897, CSETHARUN, or email"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition"
              >
                <Mail className="h-4 w-4" /> {busy ? 'Sending reset email...' : 'Send Reset Link & OTP'}
              </button>
              <button
                type="button"
                onClick={() => { setError(''); setStep('reset'); }}
                className="w-full text-center text-xs font-bold text-yellow-800 dark:text-yellow-300 hover:underline"
              >
                Already have a 6-digit OTP?
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-3.5">
              {!tokenFromUrl && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                      Registered ID or Email
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Student ID / Faculty ID / Email"
                      className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                      6-Digit Reset Code (OTP)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 font-mono tracking-widest text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a new strong password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((s) => !s)}
                    aria-label={showNewPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((s) => !s)}
                    aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1 rounded-xl border border-yellow-200 dark:border-yellow-800/60 bg-yellow-50/70 dark:bg-navy-950/70 px-3 py-2 text-[11px]">
                {pwRules.map((r) => (
                  <div key={r.label} className={`flex items-center gap-1.5 ${r.ok ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-neutral-600 dark:text-amber-200/60'}`}>
                    {r.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
                    <span>{r.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition"
              >
                <KeyRound className="h-4 w-4" /> {busy ? 'Updating password...' : 'Reset Password'}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-200 text-neutral-950">
                <Atom className="h-6 w-6" />
              </div>
              <Link
                to="/login"
                className="block w-full rounded-xl bg-yellow-400 hover:bg-yellow-500 py-2.5 text-sm font-extrabold text-neutral-950 transition"
              >
                Sign In with New Password
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
