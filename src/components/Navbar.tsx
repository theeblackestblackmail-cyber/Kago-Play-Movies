import { Bookmark, Download, Home, Search, SlidersHorizontal } from 'lucide-react';
import type { NavTab } from '../types/media';

interface NavbarProps {
  activeTab: NavTab;
  onNavigateTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  watchlistCount: number;
  downloadsCount: number;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
  { id: 'downloads', label: 'Downloads', icon: Download },
];

export function Navbar({
  activeTab,
  onNavigateTab,
  onOpenSettings,
  watchlistCount,
  downloadsCount,
}: NavbarProps) {
  return (
    <>
      {/* Desktop Top Bar — Strictly 3 zones separated by gap-8 */}
      <header className="hidden md:flex fixed top-0 inset-x-0 z-40 h-16 items-center justify-between gap-8 px-6 lg:px-10 bg-[#0B0D12]/80 backdrop-blur-xl border-b border-white/[0.06]">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateTab('home')}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-md"
        >
          Kago Play
        </button>

        {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
        <nav className="flex items-center gap-8" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const count =
              item.id === 'watchlist'
                ? watchlistCount
                : item.id === 'downloads'
                ? downloadsCount
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {count > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] tabular-nums text-zinc-500">
                    {count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-rose-600" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-200 hover:text-white bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            TMDB Settings
          </button>
        </div>
      </header>

      {/* Mobile Compact Header (scrolls naturally so sticky height stays well under 15% cap) */}
      <header className="md:hidden flex items-center justify-between px-4 h-14 bg-[#0B0D12] border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => onNavigateTab('home')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Kago Play
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="TMDB API Settings"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (4 thumb-zone destinations) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B0D12]/92 backdrop-blur-xl border-t border-white/[0.08] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${isActive && item.id === 'watchlist' ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
