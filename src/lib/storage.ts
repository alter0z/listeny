import { get, set, del, keys, createStore } from 'idb-keyval';
import type { Track, Playlist, LyricsData, PlayerSessionState } from '@/types/music';
import { getApiUrl } from './api';

// IndexedDB stores
const audioStore = typeof window !== 'undefined' ? createStore('listeny_audio_db', 'audio_blobs') : undefined;
const metaStore = typeof window !== 'undefined' ? createStore('listeny_meta_db', 'app_data') : undefined;

const PLAYLISTS_KEY = 'listeny_saved_playlists';
const FAVORITES_KEY = 'listeny_favorite_tracks';
const HISTORY_KEY = 'listeny_play_history';
const OFFLINE_INDEX_KEY = 'listeny_offline_tracks_index';
const PLAYER_STATE_KEY = 'listeny_player_session_state';

// ================= AUTH / USER PROFILE =================

const CURRENT_USER_KEY = 'listeny_current_user';

export function getCurrentUser(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    return localStorage.getItem(CURRENT_USER_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export function setCurrentUser(username: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CURRENT_USER_KEY, username.trim().toLowerCase());
  } catch (e) {
    console.error('Failed to set current user:', e);
  }
}

// ================= PLAYLISTS (Server DB + Client IndexedDB Sync) =================

export async function getSavedPlaylists(): Promise<Playlist[]> {
  if (typeof window === 'undefined') return [];
  const userId = getCurrentUser();
  try {
    const res = await fetch(getApiUrl(`/api/playlists?userId=${encodeURIComponent(userId)}`));
    if (res.ok) {
      const data = await res.json();
      if (data.playlists) {
        await set(PLAYLISTS_KEY, data.playlists, metaStore);
        return data.playlists;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch playlists from server, falling back to local DB:', err);
  }

  try {
    const playlists = (await get(PLAYLISTS_KEY, metaStore)) || [];
    return playlists;
  } catch (e) {
    console.error('Failed to get saved playlists:', e);
    return [];
  }
}

export async function savePlaylist(playlist: Playlist): Promise<Playlist[]> {
  if (typeof window === 'undefined') return [];
  const userId = getCurrentUser();

  try {
    const res = await fetch(getApiUrl('/api/playlists'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, playlist }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.playlists) {
        await set(PLAYLISTS_KEY, data.playlists, metaStore);
        return data.playlists;
      }
    }
  } catch (err) {
    console.warn('Failed to save playlist to server, saving locally:', err);
  }

  try {
    const current = await getSavedPlaylists();
    const existingIndex = current.findIndex((p) => p.id === playlist.id);
    let updated: Playlist[];

    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = { ...playlist, updatedAt: Date.now() };
    } else {
      updated = [playlist, ...current];
    }

    await set(PLAYLISTS_KEY, updated, metaStore);
    return updated;
  } catch (e) {
    console.error('Failed to save playlist locally:', e);
    return [];
  }
}

export async function deletePlaylist(playlistId: string): Promise<Playlist[]> {
  if (typeof window === 'undefined') return [];
  const userId = getCurrentUser();

  try {
    const res = await fetch(getApiUrl(`/api/playlists?userId=${encodeURIComponent(userId)}&playlistId=${encodeURIComponent(playlistId)}`), {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      if (data.playlists) {
        await set(PLAYLISTS_KEY, data.playlists, metaStore);
        return data.playlists;
      }
    }
  } catch (err) {
    console.warn('Failed to delete playlist from server, deleting locally:', err);
  }

  try {
    const current = await getSavedPlaylists();
    const updated = current.filter((p) => p.id !== playlistId);
    await set(PLAYLISTS_KEY, updated, metaStore);
    return updated;
  } catch (e) {
    console.error('Failed to delete playlist locally:', e);
    return [];
  }
}

export async function addTrackToPlaylist(playlistId: string, track: Track): Promise<Playlist[]> {
  if (typeof window === 'undefined') return [];
  const playlists = await getSavedPlaylists();
  const playlist = playlists.find((p) => p.id === playlistId);
  if (!playlist) return playlists;

  if (!playlist.tracks.some((t) => t.id === track.id)) {
    playlist.tracks.push(track);
    playlist.trackCount = playlist.tracks.length;
    return await savePlaylist(playlist);
  }
  return playlists;
}

export async function createPlaylist(title: string, description?: string): Promise<Playlist[]> {
  if (typeof window === 'undefined') return [];
  const newPl: Playlist = {
    id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: title.trim() || 'My Playlist',
    description: description || 'Created in Listeny',
    tracks: [],
    source: 'custom',
    author: getCurrentUser(),
  };
  return await savePlaylist(newPl);
}

// ================= FAVORITES =================

export async function getFavoriteTracks(): Promise<Track[]> {
  if (typeof window === 'undefined') return [];
  try {
    const favorites = (await get(FAVORITES_KEY, metaStore)) || [];
    return favorites;
  } catch (e) {
    console.error('Failed to get favorites:', e);
    return [];
  }
}

export async function toggleFavoriteTrack(track: Track): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const favorites = await getFavoriteTracks();
    const exists = favorites.some((t) => t.id === track.id);
    let updated: Track[];

    if (exists) {
      updated = favorites.filter((t) => t.id !== track.id);
    } else {
      updated = [track, ...favorites];
    }

    await set(FAVORITES_KEY, updated, metaStore);
    return !exists;
  } catch (e) {
    console.error('Failed to toggle favorite:', e);
    return false;
  }
}

export async function isTrackFavorite(trackId: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const favorites = await getFavoriteTracks();
    return favorites.some((t) => t.id === trackId);
  } catch {
    return false;
  }
}

// ================= PLAY HISTORY =================

export interface HistoryRecord {
  track: Track;
  playedAt: number;
}

export async function getPlayHistoryRecords(): Promise<HistoryRecord[]> {
  if (typeof window === 'undefined') return [];
  try {
    const raw = (await get(HISTORY_KEY, metaStore)) || [];
    if (raw.length > 0 && !raw[0].track) {
      return raw.map((t: Track, idx: number) => ({
        track: t,
        playedAt: Date.now() - idx * 60000,
      }));
    }
    return raw;
  } catch (e) {
    console.error('Failed to get history records:', e);
    return [];
  }
}

export async function getPlayHistory(): Promise<Track[]> {
  const records = await getPlayHistoryRecords();
  return records.map((r) => r.track).filter(Boolean);
}

export async function addToHistory(track: Track): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const records = await getPlayHistoryRecords();
    const newRecord: HistoryRecord = { track, playedAt: Date.now() };
    const filtered = records.filter((r) => r.track?.id !== track.id);
    const updated = [newRecord, ...filtered].slice(0, 500);
    await set(HISTORY_KEY, updated, metaStore);
  } catch (e) {
    console.error('Failed to add to history:', e);
  }
}

// ================= OFFLINE AUDIO CACHE =================

export async function getOfflineTracksIndex(): Promise<Track[]> {
  if (typeof window === 'undefined') return [];
  try {
    const index = (await get(OFFLINE_INDEX_KEY, metaStore)) || [];
    return index;
  } catch (e) {
    console.error('Failed to get offline index:', e);
    return [];
  }
}

export async function isTrackCachedOffline(trackId: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const audioBlob = await get(`audio_${trackId}`, audioStore);
    return !!audioBlob;
  } catch {
    return false;
  }
}

export async function saveTrackOffline(track: Track, audioBlob: Blob): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    // Save audio blob in IndexedDB
    await set(`audio_${track.id}`, audioBlob, audioStore);

    // Save in index
    const index = await getOfflineTracksIndex();
    const exists = index.some((t) => t.id === track.id);
    if (!exists) {
      const updated = [{ ...track, downloaded: true }, ...index];
      await set(OFFLINE_INDEX_KEY, updated, metaStore);
    }
  } catch (e) {
    console.error(`Failed to cache track ${track.id} offline:`, e);
    throw e;
  }
}

export async function getOfflineAudioUrl(trackId: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const blob: Blob | undefined = await get(`audio_${trackId}`, audioStore);
    if (blob) {
      return URL.createObjectURL(blob);
    }
    return null;
  } catch (e) {
    console.error(`Failed to get offline audio for ${trackId}:`, e);
    return null;
  }
}

export async function removeTrackOffline(trackId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await del(`audio_${trackId}`, audioStore);
    const index = await getOfflineTracksIndex();
    const updated = index.filter((t) => t.id !== trackId);
    await set(OFFLINE_INDEX_KEY, updated, metaStore);
  } catch (e) {
    console.error(`Failed to remove offline audio for ${trackId}:`, e);
  }
}

// ================= LYRICS CACHE =================

export async function getCachedLyrics(trackId: string): Promise<LyricsData | null> {
  if (typeof window === 'undefined') return null;
  try {
    const lyrics = await get(`lyrics_${trackId}`, metaStore);
    return lyrics || null;
  } catch {
    return null;
  }
}

export async function cacheLyrics(trackId: string, lyrics: LyricsData): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await set(`lyrics_${trackId}`, lyrics, metaStore);
  } catch (e) {
    console.error('Failed to cache lyrics:', e);
  }
}

// ================= PLAYER SESSION STATE =================

export async function getPlayerState(): Promise<PlayerSessionState | null> {
  if (typeof window === 'undefined') return null;
  try {
    const state = (await get(PLAYER_STATE_KEY, metaStore)) as PlayerSessionState | undefined;
    return state || null;
  } catch (e) {
    console.error('Failed to get player session state:', e);
    return null;
  }
}

export async function savePlayerState(partialState: Partial<PlayerSessionState>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const current = (await get(PLAYER_STATE_KEY, metaStore)) || {};
    const updated = { ...current, ...partialState };
    await set(PLAYER_STATE_KEY, updated, metaStore);
  } catch (e) {
    console.error('Failed to save player session state:', e);
  }
}

