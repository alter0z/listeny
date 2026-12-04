'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  Play,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Music2,
  Clock,
  Flame,
  Calendar,
  Share2,
} from 'lucide-react';
import type { WrappedStats } from '@/lib/wrapped';
import { generateWrapped } from '@/lib/wrapped';
import { useAudioPlayer } from '@/context/AudioPlayerContext';
import { PlaylistCover } from '@/components/PlaylistCover';

interface WrappedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOTAL_SLIDES = 5;

export function WrappedModal({ isOpen, onClose }: WrappedModalProps) {
  const [stats, setStats] = useState<WrappedStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>('All-Time');
  const [activeSlide, setActiveSlide] = useState(0);

  const { playTrack } = useAudioPlayer();

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    (async () => {
      setLoading(true);
      try {
        const data = await generateWrapped(selectedMonth);
        if (isMounted) {
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to generate wrapped stats:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedMonth]);

  if (!isOpen) return null;

  const nextSlide = () => {
    setActiveSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  };

  const prevSlide = () => {
    setActiveSlide((prev) => Math.max(0, prev - 1));
  };

  const gradients = [
    'from-purple-900 via-indigo-950 to-zinc-950',
    'from-emerald-900 via-teal-950 to-zinc-950',
    'from-rose-900 via-pink-950 to-zinc-950',
    'from-amber-900 via-orange-950 to-zinc-950',
    'from-cyan-900 via-blue-950 to-zinc-950',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-fadeIn">
      <div className={`relative w-full max-w-lg h-[620px] rounded-3xl bg-gradient-to-br ${gradients[activeSlide]} border border-white/10 shadow-2xl overflow-hidden flex flex-col justify-between p-6 lg:p-8 transition-all duration-500`}>
        {/* Background Ambient Glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header & Progress Bars */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white tracking-widest uppercase">Listeny Wrapped</h3>
                <p className="text-[11px] text-zinc-300 font-medium">{stats?.period || 'Monthly Review'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {stats && stats.availableMonths.length > 1 && (
                <div className="relative">
                  <select
                    value={selectedMonth}
                    onChange={(e) => {
                      setSelectedMonth(e.target.value);
                      setActiveSlide(0);
                    }}
                    className="appearance-none bg-black/60 border border-white/20 rounded-xl px-3.5 py-2 pr-8 text-xs font-semibold text-white focus:outline-none focus:border-amber-400 shadow-md cursor-pointer"
                  >
                    {stats.availableMonths.map((m) => (
                      <option key={m} value={m} className="bg-zinc-900 text-white py-1">
                        {m}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-zinc-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              )}

              <button
                onClick={onClose}
                className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Story Progress Bar Indicator */}
          <div className="flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <div
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`h-1.5 flex-1 rounded-full cursor-pointer transition-all ${
                  idx === activeSlide ? 'bg-white shadow-md' : 'bg-white/20 hover:bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Slide Contents */}
        <div className="flex-1 flex flex-col items-center justify-center text-center my-6 relative z-10">
          {loading ? (
            <div className="text-zinc-400 text-xs flex items-center gap-2">
              <Sparkles className="w-5 h-5 animate-spin text-amber-400" />
              <span>Generating your musical wrapped...</span>
            </div>
          ) : !stats || stats.totalPlays === 0 ? (
            <div className="text-zinc-300 space-y-3">
              <Music2 className="w-12 h-12 mx-auto text-zinc-500 stroke-[1.5]" />
              <h4 className="text-base font-bold text-white">No listening history yet</h4>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                Play some songs in Listeny to generate your personalized monthly Wrapped review!
              </p>
            </div>
          ) : (
            <>
              {/* Slide 0: Overview */}
              {activeSlide === 0 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-amber-300 text-xs font-bold uppercase tracking-wider border border-white/10">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>Your Listening Story</span>
                  </div>
                  <div>
                    <h1 className="text-4xl lg:text-5xl font-black text-white tracking-tight">
                      {stats.totalMinutes} <span className="text-2xl font-bold text-zinc-300">minutes</span>
                    </h1>
                    <p className="text-xs lg:text-sm text-zinc-300 mt-2 font-medium">
                      You spent {stats.totalMinutes} minutes streaming music across {stats.totalPlays} song plays this period.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto pt-4">
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                      <p className="text-2xl font-black text-white">{stats.totalPlays}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Total Plays</p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                      <p className="text-2xl font-black text-white">{stats.topArtists.length}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Unique Artists</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide 1: Top Artist */}
              {activeSlide === 1 && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                    <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                    <span>#1 Top Artist</span>
                  </div>
                  {stats.topArtist ? (
                    <div>
                      <div className="w-32 h-32 rounded-full bg-white/10 border-4 border-white/20 mx-auto overflow-hidden shadow-2xl mb-4 flex items-center justify-center">
                        {stats.topArtist.thumbnail ? (
                          <img
                            src={stats.topArtist.thumbnail}
                            alt={stats.topArtist.artist}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <UsersIcon className="w-16 h-16 text-zinc-400" />
                        )}
                      </div>
                      <h2 className="text-3xl font-black text-white truncate px-4">{stats.topArtist.artist}</h2>
                      <p className="text-xs text-zinc-300 mt-1">
                        You listened for {stats.topArtist.minutes} minutes ({stats.topArtist.count} plays)!
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">No top artist recorded yet.</p>
                  )}
                </div>
              )}

              {/* Slide 2: Top Track */}
              {activeSlide === 2 && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-rose-300 text-xs font-bold uppercase tracking-wider">
                    <Music2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>#1 Top Song</span>
                  </div>
                  {stats.topTrack ? (
                    <div className="space-y-4">
                      <div className="w-40 h-40 rounded-2xl overflow-hidden bg-black/40 mx-auto shadow-2xl border border-white/15 relative group">
                        <img
                          src={stats.topTrack.track.thumbnail}
                          alt={stats.topTrack.track.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={() => playTrack(stats.topTrack!.track)}
                          className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                        >
                          <div className="w-12 h-12 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-black ml-0.5" />
                          </div>
                        </button>
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-white truncate px-4">{stats.topTrack.track.title}</h2>
                        <p className="text-xs text-zinc-300 mt-1">{stats.topTrack.track.artist}</p>
                        <p className="text-[11px] text-zinc-400 mt-1 font-mono">Played {stats.topTrack.count} times</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">No top song recorded yet.</p>
                  )}
                </div>
              )}

              {/* Slide 3: Top Tracks Ranking */}
              {activeSlide === 3 && (
                <div className="space-y-4 w-full text-left animate-fadeIn">
                  <div className="text-center mb-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-bold uppercase tracking-wider">
                      <span>Your Top Songs</span>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {stats.topTracks.map((item, idx) => (
                      <div
                        key={item.track.id}
                        onClick={() => playTrack(item.track)}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 cursor-pointer transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-5 text-center text-xs font-mono font-bold text-zinc-400">
                            {idx + 1}
                          </span>
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-black/40 shrink-0">
                            <img src={item.track.thumbnail} alt={item.track.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate group-hover:text-amber-300 transition-colors">
                              {item.track.title}
                            </p>
                            <p className="text-[10px] text-zinc-400 truncate">{item.track.artist}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400 shrink-0 pl-2">{item.count} plays</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Slide 4: Summary Card */}
              {activeSlide === 4 && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center mx-auto shadow-xl text-black">
                    <Sparkles className="w-7 h-7 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white">That's a Wrap!</h2>
                    <p className="text-xs text-zinc-300 mt-1 max-w-xs mx-auto">
                      You're a true music lover. Keep exploring and streaming with Listeny!
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-left space-y-2 max-w-xs mx-auto">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Period:</span>
                      <span className="font-bold text-white">{stats.period}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Total Listening:</span>
                      <span className="font-bold text-amber-300">{stats.totalMinutes} mins</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Top Artist:</span>
                      <span className="font-bold text-emerald-300 truncate max-w-[160px]">
                        {stats.topArtist?.artist || 'None'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Navigation Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            onClick={prevSlide}
            disabled={activeSlide === 0}
            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white text-xs font-semibold transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <span className="text-xs font-mono text-zinc-400">
            {activeSlide + 1} / {TOTAL_SLIDES}
          </span>

          <button
            onClick={nextSlide}
            disabled={activeSlide === TOTAL_SLIDES - 1}
            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 disabled:opacity-30 text-xs font-bold transition-colors shadow-lg"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function UsersIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
