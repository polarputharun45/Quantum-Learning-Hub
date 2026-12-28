import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MailCheck, Send } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorBanner } from '../components/StatusStates';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const tokenFromUrl = params.get('token') || '';
  const emailFromUrl = params.get('email') || '';

  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (!tokenFromUrl) return;
    setBusy(true);
    setError('');
    api<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token: tokenFromUrl }),
    })
      .then((res) => {
        setVerified(true);
        setInfo(res.message);
      })
      .catch((err: any) => {
        setError(err.message || 'Verification link is invalid or expired.');
      })
      .finally(() => setBusy(false));
  }, [tokenFromUrl]);

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await api<{ message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      setVerified(true);
      setInfo(res.message);
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await api<{ message: string }>('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setInfo(res.message);
    } catch (err: any) {
      setError(err.message || 'Unable to resend verification email.');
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

        <div className="glass-card p-7 shadow-xl border-2 border-yellow-300 dark:border-yellow-700/60 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow">
              <MailCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-neutral-950 dark:text-yellow-50">Verify Email</h1>
              <p className="text-xs text-neutral-600 dark:text-amber-200/80">Quantum Learning Hub • CSE218</p>
            </div>
          </div>

          {error && <ErrorBanner message={error} />}
          {info && (
            <div className="rounded-xl border border-yellow-300 bg-yellow-50 dark:border-yellow-700 dark:bg-navy-950 px-3.5 py-2.5 text-xs text-neutral-900 dark:text-yellow-100">
              {info}
            </div>
          )}

          {verified ? (
            <Link
              to="/login"
              className="block w-full text-center rounded-xl bg-yellow-400 hover:bg-yellow-500 py-2.5 text-sm font-extrabold text-neutral-950 transition"
            >
              Continue to Sign In
            </Link>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Registered Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">6-Digit OTP</label>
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
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 transition"
              >
                {busy ? 'Verifying...' : 'Verify Email'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleResend}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/30 py-2 text-xs font-bold text-neutral-900 dark:text-yellow-100 transition"
              >
                <Send className="h-3.5 w-3.5" /> Resend Verification Email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
