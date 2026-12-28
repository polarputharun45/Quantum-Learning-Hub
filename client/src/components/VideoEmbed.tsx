import { ExternalLink, PlayCircle } from 'lucide-react';
import type { VideoResource } from '../types';

export function VideoEmbed({ video }: { video: VideoResource }) {
  const embedUrl = video.youtube_id
    ? `https://www.youtube-nocookie.com/embed/${video.youtube_id}?rel=0`
    : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900">
      {embedUrl ? (
        <div className="relative aspect-video w-full bg-slate-950">
          <iframe
            src={embedUrl}
            title={video.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center bg-slate-900 text-slate-300 p-6 text-center">
          <PlayCircle className="h-12 w-12 text-quantum-400 mb-2" />
          <p className="text-sm">Embedded player unavailable for this source. Open externally below.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{video.title}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {video.source} {video.unit_number ? `• Unit ${video.unit_number}` : ''} {video.topic_title ? `• ${video.topic_title}` : ''}
          </p>
        </div>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-quantum-200 bg-quantum-50 px-3 py-1.5 text-xs font-medium text-quantum-700 hover:bg-quantum-100 dark:border-quantum-800 dark:bg-quantum-950/60 dark:text-quantum-300"
        >
          Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
