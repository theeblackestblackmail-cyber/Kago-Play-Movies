import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  Globe,
  KeyRound,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  getStoredTmdbKey,
  saveTmdbKey,
  validateTmdbKey,
} from '../services/tmdb';
import {
  fetchPublicJsonRepoCatalog,
  getSavedLegalRepos,
  saveLegalRepos,
  type LegalRepoSource,
} from '../services/openCinema';
import { isValidStreamUrl } from '../utils/subtitles';

interface SettingsModalProps {
  onClose: () => void;
  onTmdbKeyChanged: () => void;
}

const GIT_PUBLISH_COMMANDS = `git init
git add .
git commit -m "Initial Kago Play 3D app and Android APK workflow"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/kago-play.git
git push -u origin main`;

export function SettingsModal({ onClose, onTmdbKeyChanged }: SettingsModalProps) {
  const [tab, setTab] = useState<'tmdb' | 'repos' | 'android'>('tmdb');
  const [apiKey, setApiKey] = useState(() => getStoredTmdbKey());
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedGit, setCopiedGit] = useState(false);

  // Legal public repositories state
  const [repos, setRepos] = useState<LegalRepoSource[]>(() => getSavedLegalRepos());
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoUrl, setNewRepoUrl] = useState('');
  const [repoTesting, setRepoTesting] = useState(false);
  const [repoFeedback, setRepoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveAndVerify = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      saveTmdbKey('');
      setFeedback({
        ok: true,
        message: 'Cleared TMDB key. Switched to live Trending, TVMaze & Open Cinema feeds.',
      });
      onTmdbKeyChanged();
      return;
    }

    setTesting(true);
    setFeedback(null);
    const result = await validateTmdbKey(trimmed);
    setTesting(false);
    setFeedback(result);

    if (result.ok) {
      saveTmdbKey(trimmed);
      onTmdbKeyChanged();
    }
  };

  const handleUseDemo = () => {
    setApiKey('');
    saveTmdbKey('');
    setFeedback({
      ok: true,
      message: 'Live no-key Trending Movies, TVMaze Series & Internet Archive feeds active.',
    });
    onTmdbKeyChanged();
  };

  const handleToggleRepo = (id: string) => {
    const next = repos.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    setRepos(next);
    saveLegalRepos(next);
    onTmdbKeyChanged();
  };

  const handleRemoveRepo = (id: string) => {
    const next = repos.filter((r) => r.id !== id);
    setRepos(next);
    saveLegalRepos(next);
    onTmdbKeyChanged();
  };

  const handleAddPublicRepo = async () => {
    const url = newRepoUrl.trim();
    const name = newRepoName.trim() || 'Custom Public JSON Repo';

    if (!isValidStreamUrl(url)) {
      setRepoFeedback({
        ok: false,
        message: 'Enter a valid https:// raw JSON repository URL (e.g. raw.githubusercontent.com).',
      });
      return;
    }

    setRepoTesting(true);
    setRepoFeedback(null);
    try {
      const items = await fetchPublicJsonRepoCatalog(url);
      if (items.length === 0) {
        setRepoFeedback({
          ok: false,
          message: 'Repository loaded, but no valid MP4/HLS video entries were found.',
        });
        setRepoTesting(false);
        return;
      }

      const added: LegalRepoSource = {
        id: `custom-repo-${Date.now()}`,
        name,
        url,
        type: 'github-json',
        enabled: true,
        description: `Verified JSON manifest · ${items.length} playable open media entries.`,
      };
      const next = [...repos, added];
      setRepos(next);
      saveLegalRepos(next);
      setNewRepoName('');
      setNewRepoUrl('');
      setRepoFeedback({
        ok: true,
        message: `Connected "${name}" (${items.length} legal stream entries added).`,
      });
      onTmdbKeyChanged();
    } catch (err) {
      setRepoFeedback({
        ok: false,
        message:
          err instanceof Error
            ? `Unable to parse repository (${err.message}). Ensure it serves CORS-enabled JSON.`
            : 'Unable to load repository.',
      });
    } finally {
      setRepoTesting(false);
    }
  };

  const handleCopyGitCommands = async () => {
    try {
      await navigator.clipboard.writeText(GIT_PUBLISH_COMMANDS);
      setCopiedGit(true);
      window.setTimeout(() => setCopiedGit(false), 2200);
    } catch {
      setCopiedGit(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Catalog, TMDB API, public repositories, and Android APK build settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#13161F] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Catalog, Sources &amp; Android APK
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              TMDB API key, legal public repositories, and GitHub Android APK builds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Switcher */}
        <div className="px-6 pt-4 overflow-x-auto no-scrollbar">
          <div className="inline-flex p-1 rounded-xl bg-[#0B0D12] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setTab('tmdb')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'tmdb' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              TMDB API Key
            </button>
            <button
              type="button"
              onClick={() => setTab('repos')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'repos' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Public Repos ({repos.filter((r) => r.enabled).length})
            </button>
            <button
              type="button"
              onClick={() => setTab('android')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'android' ? 'bg-rose-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Android APK &amp; GitHub
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {tab === 'tmdb' && (
            <>
              <div>
                <label
                  htmlFor="tmdb-api-key-input"
                  className="flex items-center gap-2 text-xs font-medium text-zinc-300 mb-2"
                >
                  <KeyRound className="w-3.5 h-3.5 text-rose-400" />
                  TMDB API Key (v3 Key or v4 Read Access Token)
                </label>
                <input
                  id="tmdb-api-key-input"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste your TMDB API key…"
                  autoComplete="off"
                  className="w-full bg-[#0B0D12] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                />
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                  Stored locally in your browser only. Optional — even without a key, Kago Play
                  loads live trending movies, TVMaze series &amp; cast guides, and Internet Archive
                  open-cinema mirrors automatically.
                </p>
              </div>

              {feedback && (
                <div
                  className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs leading-relaxed ${
                    feedback.ok
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{feedback.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.08]">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2 text-xs font-medium text-white mb-1">
                    <ShieldCheck className="w-4 h-4 text-rose-400" />
                    Auto-Failover Legal Mirrors
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Automatically switches between Internet Archive nodes, Creative Commons CDNs,
                    and user-provided MP4/HLS links if a mirror fails.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center gap-2 text-xs font-medium text-white mb-1">
                    <Database className="w-4 h-4 text-rose-400" />
                    Zero-Friction Local Storage
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    No account required. Watchlist, playback progress, and offline videos stay
                    privately on your device.
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'repos' && (
            <>
              <div className="space-y-2.5">
                <p className="text-xs text-zinc-400">
                  Active legal repositories feed the Public Domain &amp; Open Repositories shelf
                  and supply automatic failover mirrors for streaming and downloads.
                </p>

                {repos.map((repo) => (
                  <div
                    key={repo.id}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#0B0D12] border border-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <p className="text-sm font-medium text-white truncate">{repo.name}</p>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        {repo.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleRepo(repo.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          repo.enabled
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-white/[0.06] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {repo.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      {repo.id.startsWith('custom-repo-') && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRepo(repo.id)}
                          aria-label={`Remove ${repo.name}`}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Public Legal GitHub JSON Manifest */}
              <div className="pt-4 border-t border-white/[0.08] space-y-3">
                <p className="text-xs font-medium text-zinc-300">
                  Add Legal Public GitHub Raw JSON Feed (Open Media / CC Only)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newRepoName}
                    onChange={(e) => setNewRepoName(e.target.value)}
                    placeholder="Repository Name"
                    className="bg-[#0B0D12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                  />
                  <input
                    type="url"
                    value={newRepoUrl}
                    onChange={(e) => setNewRepoUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/…/media.json"
                    className="sm:col-span-2 bg-[#0B0D12] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={repoTesting}
                  onClick={handleAddPublicRepo}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {repoTesting ? 'Validating Manifest…' : 'Validate & Add Repository'}
                </button>

                {repoFeedback && (
                  <p
                    className={`text-xs ${
                      repoFeedback.ok ? 'text-emerald-300' : 'text-rose-400'
                    }`}
                  >
                    {repoFeedback.message}
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'android' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0B0D12] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <Smartphone className="w-4 h-4 text-rose-400" />
                  Automated GitHub Actions Android APK Pipeline Ready
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Capacitor Android configuration and the GitHub Actions workflow are already
                  included in this project. As soon as you save or push to a new GitHub repository,
                  GitHub Actions compiles an installable{' '}
                  <span className="font-mono text-zinc-200">KagoPlay-Android.apk</span>.
                </p>
              </div>

              <ol className="space-y-2 text-xs text-zinc-300 list-decimal list-inside leading-relaxed">
                <li>
                  Click <strong className="text-white">Save to GitHub</strong> in AI Studio (or run
                  the Git commands below) to create your new repository.
                </li>
                <li>
                  Open the <strong className="text-white">Actions</strong> tab in your new GitHub
                  repo and wait ~2 minutes for <strong className="text-white">Build Android APK</strong>{' '}
                  to finish.
                </li>
                <li>
                  Download <strong className="text-white">KagoPlay-Android-APK</strong> from the
                  workflow Artifacts, transfer it to your Android phone, and tap to install.
                </li>
              </ol>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-zinc-400">
                    Manual Git Push Commands
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyGitCommands}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-zinc-200 transition-colors"
                  >
                    {copiedGit ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#0B0D12] border border-white/[0.08] text-[11px] font-mono text-zinc-300 overflow-x-auto leading-relaxed">
                  {GIT_PUBLISH_COMMANDS}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-white/[0.08] bg-[#0F121A]">
          {tab === 'tmdb' ? (
            <>
              <button
                type="button"
                onClick={handleUseDemo}
                className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Use Live No-Key Feeds
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleSaveAndVerify}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {testing ? 'Verifying…' : 'Save & Connect'}
                </button>
              </div>
            </>
          ) : (
            <div className="ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
