import React, { useEffect, useState } from 'react';
import { CheckSquare, FileText, ZoomIn, ZoomOut, Save, X } from 'lucide-react';
import { api, fetchAuthorizedFileBlobUrl } from '../lib/api';
import { LoadingState, ErrorBanner, SuccessBanner, Badge, EmptyState } from '../components/StatusStates';
import type { Submission } from '../types';

export function FacultyEvaluationPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [rubrics, setRubrics] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Submission | null>(null);
  const [preview, setPreview] = useState<{ url: string; mime: string; name: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [evalForm, setEvalForm] = useState({
    academic_marks: '8',
    understanding_score: 4,
    strengths: '',
    improvement_areas: '',
    comment: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const [qRes, rRes] = await Promise.all([
        api<{ submissions: Submission[] }>(`/evaluations/queue${qs}`),
        api<{ rubrics: any[] }>('/evaluations/rubrics'),
      ]);
      setSubmissions(qRes.submissions);
      setRubrics(rRes.rubrics);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const selectSubmission = (s: Submission) => {
    setSelected(s);
    setEvalForm({
      academic_marks: String(s.academic_marks ?? s.auto_marks ?? 0),
      understanding_score: s.understanding_score ?? 4,
      strengths: s.strengths || '',
      improvement_areas: s.improvement_areas || '',
      comment: '',
    });
    setError('');
    setSuccess('');
  };

  const openFile = async (fileId: number, mime: string, name: string) => {
    try {
      const url = await fetchAuthorizedFileBlobUrl(fileId);
      setZoom(1);
      setPreview({ url, mime, name });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const saveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setError('');
    setSuccess('');
    try {
      await api(`/evaluations/submissions/${selected.id}`, {
        method: 'POST',
        body: JSON.stringify({
          academic_marks: Number(evalForm.academic_marks),
          max_marks: selected.max_marks,
          understanding_score: Number(evalForm.understanding_score),
          strengths: evalForm.strengths,
          improvement_areas: evalForm.improvement_areas,
          comment: evalForm.comment,
        }),
      });
      setSuccess('Evaluation saved! Student & class analytics updated immediately.');
      setSelected(null);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading evaluation queue..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
            <CheckSquare className="h-4 w-4" /> Hybrid Evaluation Workspace
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Review Submissions & Assign Understanding Scores (1–5)</h1>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 px-3 py-2 text-xs">
          <option value="">All Statuses</option>
          <option value="pending">Pending Only</option>
          <option value="evaluated">Evaluated</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Queue List */}
        <div className="lg:col-span-5 space-y-3">
          {submissions.length === 0 ? (
            <EmptyState title="No submissions in queue" description="When students upload handwritten solutions or submit Python labs, they will appear here for evaluation." />
          ) : (
            submissions.map((s) => (
              <button
                key={s.id}
                onClick={() => selectSubmission(s)}
                className={`w-full glass-card p-4 text-left space-y-1.5 transition ${selected?.id === s.id ? 'ring-2 ring-quantum-500' : 'hover:border-quantum-400'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="blue">U{s.unit_number}</Badge>
                    <Badge tone="slate">{s.submission_type}</Badge>
                  </div>
                  <Badge tone={s.status === 'evaluated' ? 'green' : 'amber'}>{s.status}</Badge>
                </div>
                <div className="text-sm font-bold">{s.title}</div>
                <div className="text-xs text-slate-500">{s.student_name} • {new Date(s.submitted_at + 'Z').toLocaleString()}</div>
                {s.status === 'evaluated' && (
                  <div className="text-xs font-mono text-emerald-500">Marks: {s.academic_marks}/{s.max_marks} • Understanding: {s.understanding_score}/5</div>
                )}
              </button>
            ))
          )}
        </div>

        {/* Evaluation Inspector */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="glass-card p-8">
              <EmptyState title="Select a submission to evaluate" description="Inspect uploaded PDF/images, Python outputs, and assign separate academic marks and conceptual understanding scores (1–5)." />
            </div>
          ) : (
            <form onSubmit={saveEvaluation} className="glass-card p-6 space-y-4">
              <div className="border-b border-yellow-200 dark:border-yellow-900/60 pb-3">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge tone="blue">Unit {selected.unit_number}</Badge>
                  <Badge tone="cyan">{selected.submission_type}</Badge>
                  <span className="text-xs text-slate-500">v{selected.version}</span>
                </div>
                <h2 className="text-lg font-bold">{selected.title}</h2>
                <p className="text-xs text-slate-500">{selected.student_name} ({selected.student_email})</p>
              </div>

              {selected.text_answer && (
                <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3 text-xs whitespace-pre-wrap">
                  <div className="font-bold text-slate-500 mb-1">Written Notes:</div>
                  {selected.text_answer}
                </div>
              )}

              {selected.code_content && (
                <div className="space-y-2">
                  <div className="text-xs font-bold">Python Code & Execution Output:</div>
                  <pre className="rounded-xl bg-slate-950 p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-48">{selected.code_content}</pre>
                  <pre className="rounded-xl bg-slate-900 p-2.5 text-[11px] font-mono text-slate-200">{selected.execution_output}</pre>
                </div>
              )}

              {selected.files.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold">Uploaded Pages ({selected.files.length}):</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.files.map((f) => (
                      <button type="button" key={f.id} onClick={() => openFile(f.id, f.mime_type, f.original_name)} className="inline-flex items-center gap-1.5 rounded-lg border border-quantum-300 dark:border-quantum-700 bg-quantum-50 dark:bg-quantum-950/40 px-3 py-1.5 text-xs font-semibold text-quantum-700 dark:text-amber-300">
                        <FileText className="h-3.5 w-3.5" /> Inspect {f.original_name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-yellow-200 dark:border-yellow-900/60">
                <div>
                  <label className="block text-xs font-semibold mb-1">A. Academic Marks (0–{selected.max_marks})</label>
                  <input type="number" step="0.5" min={0} max={selected.max_marks} required value={evalForm.academic_marks} onChange={(e) => setEvalForm({ ...evalForm, academic_marks: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-sm font-mono font-bold" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">B. Conceptual Understanding Score (1–5)</label>
                  <select value={evalForm.understanding_score} onChange={(e) => setEvalForm({ ...evalForm, understanding_score: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-sm font-bold">
                    {rubrics.map((r) => (
                      <option key={r.score_level} value={r.score_level}>{r.score_level} — {r.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <input value={evalForm.strengths} onChange={(e) => setEvalForm({ ...evalForm, strengths: e.target.value })} placeholder="Strengths observed..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
              <input value={evalForm.improvement_areas} onChange={(e) => setEvalForm({ ...evalForm, improvement_areas: e.target.value })} placeholder="Areas for improvement..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
              <textarea rows={2} value={evalForm.comment} onChange={(e) => setEvalForm({ ...evalForm, comment: e.target.value })} placeholder="Personalized feedback message to student..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />

              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white">
                <Save className="h-4 w-4" /> Save Evaluation & Update Analytics
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Inline File Zoom Viewer */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="flex h-[92vh] w-full max-w-5xl flex-col rounded-2xl bg-white dark:bg-navy-900 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-yellow-200 dark:border-yellow-900/60">
              <span className="text-sm font-bold truncate">{preview.name}</span>
              <div className="flex items-center gap-2">
                {preview.mime !== 'application/pdf' && (
                  <>
                    <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"><ZoomOut className="h-4 w-4" /></button>
                    <span className="text-xs font-mono">{Math.round(zoom * 100)}%</span>
                    <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"><ZoomIn className="h-4 w-4" /></button>
                  </>
                )}
                <button onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-4">
              {preview.mime === 'application/pdf' ? (
                <iframe src={preview.url} title={preview.name} className="h-full w-full rounded" />
              ) : (
                <img src={preview.url} alt={preview.name} style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }} className="max-h-full transition-transform" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
