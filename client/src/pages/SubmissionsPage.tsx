import React, { useEffect, useState } from 'react';
import { Upload, FileText, Eye, CheckCircle2, Clock, X } from 'lucide-react';
import { api, fetchAuthorizedFileBlobUrl } from '../lib/api';
import { LoadingState, ErrorBanner, SuccessBanner, Badge, EmptyState } from '../components/StatusStates';
import type { Submission, Unit } from '../types';

export function SubmissionsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [title, setTitle] = useState('');
  const [textAnswer, setTextAnswer] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [preview, setPreview] = useState<{ url: string; mime: string; name: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, sRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<{ submissions: Submission[] }>('/submissions/mine'),
      ]);
      setUnits(uRes.units);
      if (!unitId && uRes.units[0]) setUnitId(String(uRes.units[0].id));
      setSubmissions(sRes.submissions);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedUnit = units.find((u) => String(u.id) === unitId);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('unit_id', unitId);
      if (topicId) fd.append('topic_id', topicId);
      fd.append('title', title || 'Handwritten Solution');
      fd.append('text_answer', textAnswer);
      files.forEach((f) => fd.append('files', f));
      const res = await api<{ message: string }>('/submissions/handwritten', { method: 'POST', body: fd });
      setSuccess(res.message);
      setTitle('');
      setTextAnswer('');
      setFiles([]);
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const openFile = async (fileId: number, mime: string, name: string) => {
    try {
      const url = await fetchAuthorizedFileBlobUrl(fileId);
      setPreview({ url, mime, name });
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading submission history..." />;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
          <Upload className="h-4 w-4" /> Handwritten & Descriptive Submissions
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Upload Solutions & View Evaluations</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload multi-page JPG, PNG, or PDF handwritten answers (max 10 MB per file). Files are stored privately and served only to you and authorized faculty.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="glass-card p-6 space-y-4">
        <h2 className="text-base font-bold">New Handwritten / Descriptive Submission</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Unit *</label>
            <select required value={unitId} onChange={(e) => { setUnitId(e.target.value); setTopicId(''); }} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
              {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Concept / Topic</label>
            <select value={topicId} onChange={(e) => setTopicId(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
              <option value="">General Unit Submission</option>
              {selectedUnit?.topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., No-Cloning Proof Derivation" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Written Notes / Summary (optional if uploading files)</label>
          <textarea rows={3} value={textAnswer} onChange={(e) => setTextAnswer(e.target.value)} placeholder="Write your derivation or notes for faculty..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Upload Pages (JPG, PNG, PDF — up to 8 pages)</label>
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-quantum-600 file:px-4 file:py-2 file:text-xs file:font-bold file:text-neutral-950 hover:file:bg-quantum-500"
          />
          {files.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {files.map((f, i) => <Badge key={i} tone="cyan">{f.name} ({Math.round(f.size / 1024)} KB)</Badge>)}
            </div>
          )}
        </div>

        <button type="submit" disabled={uploading} className="inline-flex items-center gap-2 rounded-xl bg-quantum-600 hover:bg-quantum-500 disabled:opacity-60 px-5 py-2.5 text-xs font-bold text-neutral-950">
          <Upload className="h-4 w-4" /> {uploading ? 'Uploading securely...' : 'Submit for Faculty Evaluation'}
        </button>
      </form>

      {/* Submission History */}
      <div className="space-y-3">
        <h2 className="text-base font-bold">Submission History & Evaluation Results ({submissions.length})</h2>
        {submissions.length === 0 ? (
          <EmptyState title="No submissions yet" description="Upload a handwritten derivation or submit a Python lab solution to see it tracked here." />
        ) : (
          submissions.map((s) => (
            <div key={s.id} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="blue">Unit {s.unit_number}</Badge>
                    <Badge tone="slate">{s.submission_type}</Badge>
                    <Badge tone={s.status === 'evaluated' ? 'green' : 'amber'}>
                      {s.status === 'evaluated' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />} {s.status}
                    </Badge>
                    <span className="text-[11px] text-slate-400">v{s.version} • {new Date(s.submitted_at + 'Z').toLocaleString()}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold">{s.title}</h3>
                  {s.topic_title && <p className="text-xs text-slate-500">{s.topic_title}</p>}
                </div>

                {s.status === 'evaluated' && (
                  <div className="text-right">
                    <div className="font-mono text-lg font-extrabold text-emerald-500">{s.academic_marks}/{s.max_marks} Marks</div>
                    <div className="text-xs font-bold text-amber-500">Understanding: {s.understanding_score}/5</div>
                  </div>
                )}
              </div>

              {s.files.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {s.files.map((f) => (
                    <button key={f.id} onClick={() => openFile(f.id, f.mime_type, f.original_name)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs hover:border-quantum-500">
                      <FileText className="h-3.5 w-3.5 text-quantum-500" /> {f.original_name} <Eye className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}

              {s.status === 'evaluated' && (s.strengths || s.improvement_areas || s.comments.length > 0) && (
                <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 p-3 text-xs space-y-1">
                  <div className="font-semibold text-emerald-700 dark:text-emerald-300">Evaluated by {s.evaluator_name}</div>
                  {s.strengths && <p><b>Strengths:</b> {s.strengths}</p>}
                  {s.improvement_areas && <p><b>Improvement Areas:</b> {s.improvement_areas}</p>}
                  {s.comments.map((c) => <p key={c.id}><b>Feedback:</b> {c.comment}</p>)}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Secure File Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white dark:bg-navy-900 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-yellow-200 dark:border-yellow-900/60">
              <span className="text-sm font-bold truncate">{preview.name}</span>
              <button onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-2">
              {preview.mime === 'application/pdf' ? (
                <iframe src={preview.url} title={preview.name} className="h-full w-full rounded" />
              ) : (
                <img src={preview.url} alt={preview.name} className="max-h-full max-w-full object-contain rounded" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
