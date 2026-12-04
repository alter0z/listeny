import { getPlayHistoryRecords, HistoryRecord } from './storage';
import type { Track } from '@/types/music';

export interface WrappedStats {
  period: string;
  totalPlays: number;
  totalMinutes: number;
  topTrack: { track: Track; count: number } | null;
  topArtist: { artist: string; count: number; minutes: number; thumbnail?: string } | null;
  topTracks: { track: Track; count: number }[];
  topArtists: { artist: string; count: number; minutes: number; thumbnail?: string }[];
  availableMonths: string[];
}

export async function generateWrapped(monthKey?: string): Promise<WrappedStats> {
  const records = await getPlayHistoryRecords();

  const monthMap = new Map<string, HistoryRecord[]>();
  const availableMonthsSet = new Set<string>();

  for (const rec of records) {
    const date = new Date(rec.playedAt || Date.now());
    const mStr = date.toLocaleString('default', { month: 'long', year: 'numeric' });
    availableMonthsSet.add(mStr);

    if (!monthMap.has(mStr)) {
      monthMap.set(mStr, []);
    }
    monthMap.get(mStr)!.push(rec);
  }

  const availableMonths = Array.from(availableMonthsSet);
  const targetPeriod = monthKey || availableMonths[0] || 'All-Time';

  const targetRecords = targetPeriod === 'All-Time'
    ? records
    : (monthMap.get(targetPeriod) || records);

  const totalPlays = targetRecords.length;
  let totalSeconds = 0;

  const trackCounts = new Map<string, { track: Track; count: number }>();
  const artistCounts = new Map<string, { count: number; seconds: number; thumbnail?: string }>();

  for (const rec of targetRecords) {
    const t = rec.track;
    if (!t) continue;
    totalSeconds += (t.duration || 180);

    const existingT = trackCounts.get(t.id);
    if (existingT) {
      existingT.count++;
    } else {
      trackCounts.set(t.id, { track: t, count: 1 });
    }

    const artist = t.artist || 'Unknown Artist';
    const existingA = artistCounts.get(artist) || { count: 0, seconds: 0, thumbnail: t.thumbnail };
    existingA.count++;
    existingA.seconds += (t.duration || 180);
    if (!existingA.thumbnail && t.thumbnail) {
      existingA.thumbnail = t.thumbnail;
    }
    artistCounts.set(artist, existingA);
  }

  const totalMinutes = Math.round(totalSeconds / 60);

  const sortedTracks = Array.from(trackCounts.values()).sort((a, b) => b.count - a.count);
  const topTrack = sortedTracks[0] || null;
  const topTracks = sortedTracks.slice(0, 5);

  const sortedArtists = Array.from(artistCounts.entries())
    .map(([artist, data]) => ({ artist, count: data.count, minutes: Math.round(data.seconds / 60), thumbnail: data.thumbnail }))
    .sort((a, b) => b.count - a.count);

  const topArtist = sortedArtists[0] ? { artist: sortedArtists[0].artist, count: sortedArtists[0].count, minutes: sortedArtists[0].minutes, thumbnail: sortedArtists[0].thumbnail } : null;
  const topArtists = sortedArtists.slice(0, 5);

  return {
    period: targetPeriod,
    totalPlays,
    totalMinutes,
    topTrack,
    topArtist,
    topTracks,
    topArtists,
    availableMonths: ['All-Time', ...availableMonths],
  };
}
