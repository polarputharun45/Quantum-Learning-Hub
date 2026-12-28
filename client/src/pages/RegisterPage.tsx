import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Atom,
  ArrowLeft,
  UserPlus,
  Eye,
  EyeOff,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  XCircle,
  MailCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth, type EmailVerificationInfo } from '../context/AuthContext';
import { ErrorBanner } from '../components/StatusStates';

const STUDENT_ID_RE = /^(9923|9924|9925|9926)[0-9]{7}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COLLEGE_EMAIL_RE = /^[A-Za-z0-9._%+-]+@klu\.ac\.in$/i;

function checkPasswordRules(pw: string) {
  return [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'Uppercase letter (A–Z)', ok: /[A-Z]/.test(pw) },
    { label: 'Lowercase letter (a–z)', ok: /[a-z]/.test(pw) },
    { label: 'Number (0–9)', ok: /[0-9]/.test(pw) },
    { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export function RegisterPage() {
  const { registerStudent, registerFaculty } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'student' | 'faculty'>('student');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [postRegister, setPostRegister] = useState<{
    role: 'student' | 'faculty';
    email: string;
    verification?: EmailVerificationInfo;
  } | null>(null);

  // Student form state (email is MANUALLY entered and strictly restricted to @klu.ac.in)
  const [studentId, setStudentId] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentConfirm, setStudentConfirm] = useState('');
  const [showStudentPw, setShowStudentPw] = useState(false);
  const [showStudentConfirm, setShowStudentConfirm] = useState(false);

  // Faculty form state (ID is auto-generated, email is manually entered for ANY valid domain)
  const [facultyName, setFacultyName] = useState('');
  const [facultyEmail, setFacultyEmail] = useState('');
  const [facultyPassword, setFacultyPassword] = useState('');
  const [facultyConfirm, setFacultyConfirm] = useState('');
  const [showFacultyPw, setShowFacultyPw] = useState(false);
  const [showFacultyConfirm, setShowFacultyConfirm] = useState(false);

  const studentIdValid = STUDENT_ID_RE.test(studentId);
  const trimmedStudentEmail = studentEmail.trim().toLowerCase();
  const studentEmailError = useMemo(() => {
    if (!trimmedStudentEmail) return '';
    if (!EMAIL_RE.test(trimmedStudentEmail)) return 'Please enter a valid email address format.';
    if (!COLLEGE_EMAIL_RE.test(trimmedStudentEmail)) {
      return 'Only college emails ending strictly with @klu.ac.in are allowed (Gmail, Yahoo, Outlook, etc. are rejected).';
    }
    return '';
  }, [trimmedStudentEmail]);

  const facultyIdPreview = useMemo(() => {
    const trimmed = facultyName.trim();
    if (!trimmed) return { valid: false, id: '', reason: '' };
    if (!/^[A-Za-z ]+$/.test(trimmed)) {
      return { valid: false, id: '', reason: 'Only letters and spaces allowed (no numbers or special characters).' };
    }
    const letters = trimmed.replace(/\s+/g, '').toUpperCase();
    if (letters.length < 1 || letters.length > 15) {
      return { valid: false, id: '', reason: `Name portion must be 1–15 letters (currently ${letters.length}).` };
    }
    return { valid: true, id: `CSE${letters}`, reason: '' };
  }, [facultyName]);

  const activePw = tab === 'student' ? studentPassword : facultyPassword;
  const pwRules = useMemo(() => checkPasswordRules(activePw), [activePw]);
  const allPwOk = pwRules.every((r) => r.ok);

  const switchTab = (next: 'student' | 'faculty') => {
    setTab(next);
    setError('');
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!studentIdValid) {
      setError('Student ID must be exactly 11 digits starting with 9923, 9924, 9925, or 9926 (numbers only, no spaces).');
      return;
    }
    if (!trimmedStudentEmail || !EMAIL_RE.test(trimmedStudentEmail)) {
      setError('Please enter a valid college email address ending with @klu.ac.in.');
      return;
    }
    if (!COLLEGE_EMAIL_RE.test(trimmedStudentEmail)) {
      setError('Only college emails ending strictly with @klu.ac.in are allowed. Personal email domains are rejected.');
      return;
    }
    if (!allPwOk) {
      setError('Please satisfy all password strength requirements.');
      return;
    }
    if (studentPassword !== studentConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerStudent({
        student_id: studentId,
        email: trimmedStudentEmail,
        password: studentPassword,
        confirm_password: studentConfirm,
      });
      setPostRegister({ role: 'student', email: res.user.email, verification: res.email_verification });
    } catch (err: any) {
      setError(err.message || 'Student registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFacultySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!facultyIdPreview.valid) {
      setError(facultyIdPreview.reason || 'Please enter a valid faculty name (1–15 alphabetic characters).');
      return;
    }
    if (!EMAIL_RE.test(facultyEmail.trim())) {
      setError('Please enter a valid institutional or personal email address.');
      return;
    }
    if (!allPwOk) {
      setError('Please satisfy all password strength requirements.');
      return;
    }
    if (facultyPassword !== facultyConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerFaculty({
        faculty_name: facultyName,
        email: facultyEmail.trim().toLowerCase(),
        password: facultyPassword,
        confirm_password: facultyConfirm,
      });
      setPostRegister({ role: 'faculty', email: res.user.email, verification: res.email_verification });
    } catch (err: any) {
      setError(err.message || 'Faculty registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (postRegister) {
    const sent = postRegister.verification?.email_sent;
    const smtpReady = postRegister.verification?.smtp_configured;
    return (
      <div className="min-h-screen quantum-grid flex items-center justify-center p-4 bg-[#fffdf0] dark:bg-navy-950">
        <div className="w-full max-w-md glass-card p-7 shadow-xl border-2 border-yellow-300 dark:border-yellow-700/60 space-y-5">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${sent ? 'bg-yellow-400 text-neutral-950' : 'bg-amber-200 text-neutral-950'}`}>
              {sent ? <MailCheck className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-neutral-950 dark:text-yellow-50">
                Account Created — Verify Your Email
              </h1>
              <p className="text-xs font-mono text-neutral-600 dark:text-amber-200/80">{postRegister.email}</p>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 text-xs leading-relaxed ${
              sent
                ? 'border-yellow-300 bg-yellow-50 text-neutral-800 dark:border-yellow-700 dark:bg-navy-950 dark:text-yellow-100'
                : 'border-amber-400 bg-amber-50 text-neutral-900 dark:border-amber-700 dark:bg-navy-950 dark:text-amber-100'
            }`}
          >
            {postRegister.verification?.message ||
              (smtpReady
                ? 'Check your inbox for the verification link and 6-digit OTP.'
                : 'SMTP is not configured on this server, so the verification email could not be sent yet.')}
          </div>

          <div className="flex flex-col gap-2.5">
            {sent && (
              <Link
                to={`/verify-email?email=${encodeURIComponent(postRegister.email)}`}
                className="w-full text-center rounded-xl bg-yellow-400 hover:bg-yellow-500 py-2.5 text-sm font-extrabold text-neutral-950 transition"
              >
                Enter Verification Code (OTP)
              </Link>
            )}
            <button
              type="button"
              onClick={() => navigate(postRegister.role === 'faculty' ? '/faculty' : '/dashboard')}
              className="w-full rounded-xl border-2 border-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/30 py-2.5 text-sm font-bold text-neutral-950 dark:text-yellow-100 transition"
            >
              Continue to {postRegister.role === 'faculty' ? 'Faculty' : 'Student'} Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen quantum-grid flex items-center justify-center p-4 bg-[#fffdf0] dark:bg-navy-950">
      <div className="w-full max-w-md space-y-5">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-amber-200 hover:text-yellow-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <div className="glass-card p-7 shadow-xl border-2 border-yellow-300 dark:border-yellow-700/60">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-neutral-950 shadow">
              <Atom className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-neutral-950 dark:text-yellow-50">Create Account</h1>
              <p className="text-xs text-neutral-600 dark:text-amber-200/80">Quantum Learning Hub • CSE218</p>
            </div>
          </div>

          {/* Separate Student & Faculty Registration Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-yellow-100 dark:bg-navy-950 border border-yellow-300 dark:border-yellow-800 mb-5">
            <button
              type="button"
              onClick={() => switchTab('student')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition ${
                tab === 'student'
                  ? 'bg-yellow-400 text-neutral-950 shadow-sm'
                  : 'text-neutral-700 dark:text-amber-200 hover:bg-yellow-200/70 dark:hover:bg-yellow-900/30'
              }`}
            >
              <GraduationCap className="h-4 w-4" /> Student
            </button>
            <button
              type="button"
              onClick={() => switchTab('faculty')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition ${
                tab === 'faculty'
                  ? 'bg-yellow-400 text-neutral-950 shadow-sm'
                  : 'text-neutral-700 dark:text-amber-200 hover:bg-yellow-200/70 dark:hover:bg-yellow-900/30'
              }`}
            >
              <Briefcase className="h-4 w-4" /> Faculty
            </button>
          </div>

          {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

          {tab === 'student' ? (
            <form onSubmit={handleStudentSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                  Student ID (11 digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={11}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. 99230040897"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 font-mono text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
                <p className="mt-1 text-[11px] text-neutral-600 dark:text-amber-200/70">
                  Allowed prefixes: <span className="font-mono font-semibold">9923, 9924, 9925, 9926</span> (numbers only, no spaces).
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                  College Email (@klu.ac.in only)
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Enter your @klu.ac.in email"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
                {studentEmailError ? (
                  <p className="mt-1 text-[11px] text-rose-700 dark:text-rose-400 font-medium">{studentEmailError}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-neutral-600 dark:text-amber-200/70">
                    Enter your own college email manually. Gmail, Yahoo, Outlook, etc. are not allowed.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showStudentPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentPw((s) => !s)}
                    aria-label={showStudentPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showStudentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showStudentConfirm ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={studentConfirm}
                    onChange={(e) => setStudentConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentConfirm((s) => !s)}
                    aria-label={showStudentConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showStudentConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <PasswordChecklist rules={pwRules} />

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition mt-2"
              >
                <UserPlus className="h-4 w-4" /> {submitting ? 'Creating student account...' : 'Create Student Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleFacultySubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                  Faculty Name (letters only, 1–15 chars)
                </label>
                <input
                  type="text"
                  required
                  value={facultyName}
                  onChange={(e) => setFacultyName(e.target.value)}
                  placeholder="e.g. Tharun"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
                {facultyName && !facultyIdPreview.valid && (
                  <p className="mt-1 text-[11px] text-rose-700 dark:text-rose-400 font-medium">{facultyIdPreview.reason}</p>
                )}
              </div>

              <div className="rounded-xl border border-yellow-300 dark:border-yellow-800 bg-yellow-50 dark:bg-navy-950 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-800 dark:text-yellow-300">
                  Auto-Generated Faculty ID
                </div>
                <div className="mt-0.5 font-mono text-xs font-bold text-neutral-900 dark:text-yellow-100">
                  {facultyIdPreview.valid ? facultyIdPreview.id : 'CSE + Faculty Name (uppercase, no spaces)'}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">
                  Faculty Email (any valid email domain)
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={facultyEmail}
                  onChange={(e) => setFacultyEmail(e.target.value)}
                  placeholder="e.g. tharun@klu.ac.in or faculty@gmail.com"
                  className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showFacultyPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={facultyPassword}
                    onChange={(e) => setFacultyPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFacultyPw((s) => !s)}
                    aria-label={showFacultyPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showFacultyPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-800 dark:text-yellow-100 mb-1">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showFacultyConfirm ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={facultyConfirm}
                    onChange={(e) => setFacultyConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-yellow-400/80 dark:border-yellow-700 bg-white dark:bg-navy-950 px-3.5 py-2 pr-10 text-sm text-neutral-950 dark:text-yellow-50 outline-none focus:ring-2 focus:ring-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFacultyConfirm((s) => !s)}
                    aria-label={showFacultyConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-950 dark:text-amber-200 p-1"
                  >
                    {showFacultyConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <PasswordChecklist rules={pwRules} />

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 py-2.5 text-sm font-extrabold text-neutral-950 shadow-sm transition mt-2"
              >
                <UserPlus className="h-4 w-4" /> {submitting ? 'Creating faculty account...' : 'Create Faculty Account'}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-neutral-600 dark:text-amber-200/80">
            Already registered?{' '}
            <Link to="/login" className="font-extrabold text-yellow-800 dark:text-yellow-300 underline underline-offset-2">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function PasswordChecklist({ rules }: { rules: { label: string; ok: boolean }[] }) {
  return (
    <div className="grid grid-cols-1 gap-1 rounded-xl border border-yellow-200 dark:border-yellow-800/60 bg-yellow-50/70 dark:bg-navy-950/70 px-3 py-2 text-[11px]">
      {rules.map((r) => (
        <div key={r.label} className={`flex items-center gap-1.5 ${r.ok ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-neutral-600 dark:text-amber-200/60'}`}>
          {r.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  );
}
