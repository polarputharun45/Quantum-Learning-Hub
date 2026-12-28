import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Award, Download, Lock, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, Badge } from '../components/StatusStates';

export function CertificatePage() {
  const [prog, setProg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issuing, setIssuing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api('/platform/progress');
      setProg(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const issue = async () => {
    setIssuing(true);
    setError('');
    try {
      await api('/platform/certificate/issue', { method: 'POST' });
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIssuing(false);
    }
  };

  const downloadPdf = async () => {
    const res = await fetch('/api/platform/certificate/download', {
      credentials: 'include',
    });
    if (!res.ok) {
      setError('Certificate PDF download failed.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prog.certificate.certificate_id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Calculating verified 100% completion breakdown..." />;

  const labels: Record<string, string> = {
    mandatory_questions: 'Mandatory Questions (250)',
    quantum_arena: 'Quantum Arena Practice',
    numerical_questions: 'Numerical Questions',
    code_arena: 'Code Arena (Java + Python)',
    python_scipy_lab: 'PythonSciPy Lab',
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
          <Award className="h-4 w-4" /> Verified Weighted Completion & PDF Certificate
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Progress Breakdown & Certificate Eligibility</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Certificates are strictly locked by the backend until verified completion reaches <b>100%</b>.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {prog && (
        <>
          <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase text-slate-500">Verified Overall Completion</div>
              <div className="font-mono text-5xl font-extrabold text-quantum-500 mt-1">{prog.overall_pct}%</div>
              <div className="mt-2">
                {prog.eligible_for_certificate ? (
                  <Badge tone="green"><CheckCircle2 className="h-3.5 w-3.5" /> Eligible for Verified Certificate</Badge>
                ) : (
                  <Badge tone="amber"><Lock className="h-3.5 w-3.5" /> Locked — Complete Remaining Activities</Badge>
                )}
              </div>
            </div>

            <div>
              {prog.certificate ? (
                <div className="space-y-2 text-right">
                  <div className="text-xs font-mono font-bold text-emerald-500">{prog.certificate.certificate_id}</div>
                  <div className="flex gap-2 justify-end">
                    <button onClick={downloadPdf} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white">
                      <Download className="h-4 w-4" /> Download PDF Certificate
                    </button>
                    <Link to={`/verify/${prog.certificate.certificate_id}`} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold">
                      Verify Link
                    </Link>
                  </div>
                </div>
              ) : (
                <button
                  disabled={!prog.eligible_for_certificate || issuing}
                  onClick={issue}
                  className="inline-flex items-center gap-2 rounded-xl bg-quantum-600 hover:bg-quantum-500 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-3 text-sm font-bold text-neutral-950"
                >
                  <Award className="h-4 w-4" /> {issuing ? 'Issuing...' : 'Generate Official Certificate'}
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(prog.breakdown).map(([k, v]: [string, any]) => (
              <div key={k} className="glass-card p-5 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span>{labels[k]}</span>
                  <Badge tone="blue">{v.weight}% weight</Badge>
                </div>
                <div className="font-mono text-2xl font-extrabold text-amber-500">{v.pct}% <span className="text-xs text-slate-400">/ {v.weight}%</span></div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-quantum-500 to-emerald-400" style={{ width: `${v.raw_pct}%` }} />
                </div>
                <div className="text-[11px] text-slate-500">
                  {v.completed} / {v.total} verified ({v.raw_pct}%)
                  {v.java && v.python && ` • Java: ${v.java.completed}/${v.java.total} • Python: ${v.python.completed}/${v.python.total}`}
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card p-5 overflow-x-auto">
            <h3 className="text-sm font-bold mb-3">Unit-Wise Completion Matrix</h3>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-yellow-200 dark:border-yellow-900/60 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Unit</th>
                  <th className="py-2 pr-4">Mandatory Qs</th>
                  <th className="py-2 pr-4">Numerical</th>
                  <th className="py-2 pr-4">Coding</th>
                  <th className="py-2 pr-4">Practice %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {prog.units.map((u: any) => (
                  <tr key={u.unit_id}>
                    <td className="py-2.5 pr-4 font-bold">Unit {u.unit_number}: {u.title}</td>
                    <td className="py-2.5 pr-4 font-mono">{u.mandatory_solved}/{u.mandatory_total}</td>
                    <td className="py-2.5 pr-4 font-mono">{u.numerical_solved}/{u.numerical_total}</td>
                    <td className="py-2.5 pr-4 font-mono">{u.coding_solved}/{u.coding_total}</td>
                    <td className="py-2.5 pr-4 font-mono text-quantum-500 font-bold">{u.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// Public QR verification page (/verify/:certId)
export function VerifyCertificatePage() {
  const { certId } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/platform/verify/${certId}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ valid: false }))
      .finally(() => setLoading(false));
  }, [certId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingState label="Verifying certificate..." /></div>;

  return (
    <div className="min-h-screen quantum-grid flex items-center justify-center p-6 bg-[#fffdf0] dark:bg-navy-950">
      <div className="w-full max-w-lg glass-card p-8 text-center space-y-4">
        {data?.valid ? (
          <>
            <ShieldCheck className="h-14 w-14 text-emerald-500 mx-auto" />
            <h1 className="text-2xl font-extrabold text-emerald-500">Certificate Verified</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <b>{data.certificate.student_name}</b> completed <b>{data.certificate.course_code}: {data.certificate.course_title}</b> at <b>{data.certificate.institution}</b> with verified <b>{data.certificate.overall_pct}%</b> completion.
            </p>
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3 font-mono text-xs">
              ID: {data.certificate.certificate_id} • Issued: {new Date(data.certificate.issued_at + 'Z').toDateString()}
            </div>
          </>
        ) : (
          <>
            <Lock className="h-12 w-12 text-rose-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-rose-500">Certificate Not Found</h1>
            <p className="text-sm text-slate-500">The ID <code>{certId}</code> is invalid or has not been issued.</p>
          </>
        )}
        <Link to="/" className="inline-block rounded-xl bg-quantum-400 px-5 py-2 text-xs font-bold text-neutral-950">Back to Quantum Hub</Link>
      </div>
    </div>
  );
}
