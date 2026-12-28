import React, { useEffect, useState } from 'react';
import { FileEdit, Plus, Trash2, Video } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, SuccessBanner, Badge } from '../components/StatusStates';
import type { Unit, VideoResource } from '../types';

export function FacultyContentPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [videos, setVideos] = useState<VideoResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New Topic form
  const [topicForm, setTopicForm] = useState({
    unit_id: '',
    title: '',
    difficulty: 'intermediate',
    simple_definition: '',
    beginner_explanation: '',
    detailed_explanation: '',
    mathematical_representation: '',
  });

  // New Video form
  const [videoForm, setVideoForm] = useState({
    unit_id: '',
    title: '',
    url: '',
    source: 'YouTube Lecture',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, vRes] = await Promise.all([
        api<{ units: Unit[] }>('/syllabus/course'),
        api<{ videos: VideoResource[] }>('/syllabus/videos'),
      ]);
      setUnits(uRes.units);
      setVideos(vRes.videos);
      if (!topicForm.unit_id && uRes.units[0]) {
        setTopicForm((p) => ({ ...p, unit_id: String(uRes.units[0].id) }));
        setVideoForm((p) => ({ ...p, unit_id: String(uRes.units[0].id) }));
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/syllabus/topics', { method: 'POST', body: JSON.stringify({ ...topicForm, unit_id: Number(topicForm.unit_id) }) });
      setSuccess('Topic added dynamically to syllabus!');
      setTopicForm({ ...topicForm, title: '', simple_definition: '', beginner_explanation: '', detailed_explanation: '', mathematical_representation: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteTopic = async (id: number) => {
    if (!confirm('Delete this topic and its content?')) return;
    try {
      await api(`/syllabus/topics/${id}`, { method: 'DELETE' });
      setSuccess('Topic removed.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/syllabus/videos', { method: 'POST', body: JSON.stringify({ ...videoForm, unit_id: Number(videoForm.unit_id) }) });
      setSuccess('Video lecture added!');
      setVideoForm({ ...videoForm, title: '', url: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteVideo = async (id: number) => {
    try {
      await api(`/syllabus/videos/${id}`, { method: 'DELETE' });
      setSuccess('Video deleted.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading syllabus content manager..." />;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
          <FileEdit className="h-4 w-4" /> Dynamic Syllabus CMS
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Manage Topics, Explanations & Video Lectures</h1>
        <p className="text-sm text-slate-500">Changes saved here update the student learning workspace immediately without editing code.</p>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Add Topic */}
        <form onSubmit={addTopic} className="glass-card p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><Plus className="h-4 w-4 text-quantum-500" /> Add New Syllabus Concept</h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={topicForm.unit_id} onChange={(e) => setTopicForm({ ...topicForm, unit_id: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
              {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}</option>)}
            </select>
            <select value={topicForm.difficulty} onChange={(e) => setTopicForm({ ...topicForm, difficulty: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <input required value={topicForm.title} onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })} placeholder="Concept Title" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input required value={topicForm.simple_definition} onChange={(e) => setTopicForm({ ...topicForm, simple_definition: e.target.value })} placeholder="Simple 1-sentence definition" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <textarea rows={2} value={topicForm.beginner_explanation} onChange={(e) => setTopicForm({ ...topicForm, beginner_explanation: e.target.value })} placeholder="Beginner-friendly intuition" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <textarea rows={2} value={topicForm.detailed_explanation} onChange={(e) => setTopicForm({ ...topicForm, detailed_explanation: e.target.value })} placeholder="Detailed academic explanation" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input value={topicForm.mathematical_representation} onChange={(e) => setTopicForm({ ...topicForm, mathematical_representation: e.target.value })} placeholder="LaTeX formula (optional)" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs font-mono" />
          <button type="submit" className="rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">Add Concept</button>
        </form>

        {/* Add Video */}
        <form onSubmit={addVideo} className="glass-card p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold flex items-center gap-1.5"><Video className="h-4 w-4 text-amber-500" /> Add Educational Video Resource</h2>
          <select value={videoForm.unit_id} onChange={(e) => setVideoForm({ ...videoForm, unit_id: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
            {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unit_number}: {u.title}</option>)}
          </select>
          <input required value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} placeholder="Video Lecture Title" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input required type="url" value={videoForm.url} onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input value={videoForm.source} onChange={(e) => setVideoForm({ ...videoForm, source: e.target.value })} placeholder="Source / Channel / University" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <button type="submit" className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950">Add Video</button>
        </form>
      </div>

      {/* Existing Topics */}
      <div className="glass-card p-5 space-y-4">
        <h2 className="text-sm font-bold">Existing Syllabus Concepts</h2>
        <div className="space-y-4">
          {units.map((u) => (
            <div key={u.id}>
              <div className="text-xs font-extrabold text-quantum-600 dark:text-amber-400 mb-2">UNIT {u.unit_number}: {u.title}</div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {u.topics.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-yellow-200 dark:border-yellow-900/60 px-3 py-2 text-xs">
                    <span className="truncate font-medium">{t.title}</span>
                    <button onClick={() => deleteTopic(t.id)} className="text-slate-400 hover:text-rose-500 shrink-0"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Existing Videos */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-bold">Managed Videos ({videos.length})</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {videos.map((v) => (
            <div key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <div className="min-w-0">
                <div className="font-semibold truncate">{v.title}</div>
                <div className="text-[11px] text-slate-500"><Badge tone="blue">U{v.unit_number}</Badge> {v.source}</div>
              </div>
              <button onClick={() => deleteVideo(v.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
