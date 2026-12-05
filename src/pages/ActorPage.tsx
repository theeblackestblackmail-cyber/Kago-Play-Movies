import { useEffect, useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { fetchActorDetail } from '../services/tmdb';
import type { ActorDetail, MediaItem } from '../types/media';
import { getReleaseYear } from '../utils/subtitles';
import { ActorAvatar, MediaArtwork } from '../components/MediaArtwork';

interface ActorPageProps {
  actorId: number;
  tmdbRevision: number;
  onSelectMedia: (item: MediaItem) => void;
  onBack: () => void;
}

export function ActorPage({
  actorId,
  tmdbRevision,
  onSelectMedia,
  onBack,
}: ActorPageProps) {
  const [actor, setActor] = useState<ActorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedBio, setExpandedBio] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setExpandedBio(false);

    fetchActorDetail(actorId)
      .then((res) => {
        if (active) {
          setActor(res.actor);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [actorId, tmdbRevision]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-24 pb-24">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-48 sm:w-60 aspect-[3/4] rounded-2xl bg-white/[0.06] animate-pulse shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="h-9 w-1/2 bg-white/[0.06] rounded animate-pulse" />
            <div className="h-4 w-1/3 bg-white/[0.05] rounded animate-pulse" />
            <div className="h-28 w-full bg-white/[0.04] rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!actor) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-28 pb-24 text-center">
        <p className="font-display text-2xl font-semibold text-white">Profile unavailable</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>
    );
  }

  const bioLong = actor.biography.length > 420;
  const shownBio =
    bioLong && !expandedBio ? `${actor.biography.slice(0, 420).trim()}…` : actor.biography;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-24 pb-24 md:pb-16">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-sm font-medium text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Actor Header */}
      <div className="flex flex-col md:flex-row gap-6 lg:gap-10 pb-10 border-b border-white/[0.08]">
        <div className="w-44 sm:w-56 aspect-[3/4] rounded-2xl overflow-hidden bg-[#13161F] border border-white/10 shrink-0">
          <ActorAvatar
            src={actor.profilePath}
            name={actor.name}
            accentHue={actor.accentHue}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-400 mb-2">
            <span>{actor.knownForDepartment}</span>
            {actor.birthday && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Born {actor.birthday}
                  {actor.deathday ? ` — ${actor.deathday}` : ''}
                </span>
              </>
            )}
            {actor.placeOfBirth && (
              <>
                <span aria-hidden="true">·</span>
                <span>{actor.placeOfBirth}</span>
              </>
            )}
          </div>

          <h1
            className="font-display font-bold tracking-tight text-white text-balance"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.85rem)' }}
          >
            {actor.name}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl whitespace-pre-line">
            {shownBio}
          </p>

          {bioLong && (
            <button
              type="button"
              onClick={() => setExpandedBio((prev) => !prev)}
              className="mt-2 text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
            >
              {expandedBio ? 'Show Less' : 'Read Full Biography'}
            </button>
          )}
        </div>
      </div>

      {/* Filmography Grid */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-semibold text-white">Filmography</h2>
          <span className="font-mono text-xs tabular-nums text-zinc-500">
            {actor.filmography.length}{' '}
            {actor.filmography.length === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        {actor.filmography.length === 0 ? (
          <p className="text-sm text-zinc-400 py-8">No credited titles available.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
            {actor.filmography.map((item) => {
              const year = getReleaseYear(item.releaseDate);
              return (
                <button
                  key={`${item.mediaType}-${item.id}`}
                  type="button"
                  onClick={() => onSelectMedia(item)}
                  className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.07] transition-transform duration-200 group-hover:-translate-y-1">
                    <MediaArtwork
                      src={item.posterPath || item.backdropPath}
                      title={item.title}
                      mediaType={item.mediaType}
                      palette={item.palette}
                      aspect="poster"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="mt-2.5 px-0.5">
                    <p className="text-sm font-medium text-zinc-100 group-hover:text-white truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                      <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-400">
                        <Star
                          className="w-3 h-3 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {item.voteAverage > 0 ? item.voteAverage.toFixed(1) : '—'}
                      </span>
                      {year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{year}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
