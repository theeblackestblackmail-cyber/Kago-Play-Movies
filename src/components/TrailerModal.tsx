import { useEffect } from 'react';
import { X } from 'lucide-react';

interface TrailerModalProps {
  title: string;
  youtubeKey: string;
  onClose: () => void;
}

export function TrailerModal({ title, youtubeKey, onClose }: TrailerModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Sanitize YouTube video ID strictly to alphanumeric / hyphen / underscore
  const safeKey = youtubeKey.replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} official trailer`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#13161F] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08]">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-semibold text-white truncate">
              {title}
            </h3>
            <p className="text-xs text-zinc-400">Official YouTube Trailer</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-video bg-black">
          {safeKey ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${safeKey}?autoplay=1&rel=0&modestbranding=1`}
              title={`${title} Official Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm text-zinc-400">
              Official trailer video unavailable.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
