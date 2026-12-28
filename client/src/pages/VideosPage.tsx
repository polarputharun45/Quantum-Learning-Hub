import { useEffect, useState } from 'react';
import { Video } from 'lucide-react';
import { api } from '../lib/api';
import { VideoEmbed } from '../components/VideoEmbed';
import { LoadingState, ErrorBanner, EmptyState } from '../components/StatusStates';
import type { VideoResource } from '../types';

export function VideosPage() {
  const [videos, setVideos] = useState<VideoResource[]>([]);
  const [unitFilter, setUnitFilter] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ videos: VideoResource[] }>('/syllabus/videos')
      .then((d) => setVideos(d.videos))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading verified video library..." />;
  if (error) return <ErrorBanner message={error} />;

  const filtered = unitFilter ? videos.filter((v) => v.unit_number === unitFilter) : videos;

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
          <Video className="h-4 w-4" /> Curated Lectures
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Educational Video Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Database-driven YouTube lectures across all 5 units, each with embedded playback and a direct fallback link.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3, 4, 5].map((u) => (
          <button
            key={u}
            onClick={() => setUnitFilter(u)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              unitFilter === u
                ? 'bg-quantum-400 text-neutral-950'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 hover:border-quantum-400'
            }`}
          >
            {u === 0 ? 'All Units' : `Unit ${u}`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No videos for this unit yet" description="Faculty can add video lectures in the Content Management portal." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((v) => <VideoEmbed key={v.id} video={v} />)}
        </div>
      )}
    </div>
  );
}
