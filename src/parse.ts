import type { StreamRecord } from "./types";

const NON_MUSIC_FIELDS = [
  "episode_name",
  "episode_show_name",
  "spotify_episode_uri",
  "audiobook_title",
  "audiobook_uri",
  "audiobook_chapter_uri",
  "audiobook_chapter_title",
] as const;

const MIN_MS_PLAYED = 30000;

const isNonMusic = (r: StreamRecord): boolean =>
  NON_MUSIC_FIELDS.some((f) => r[f] != null);

const isTooShort = (r: StreamRecord): boolean =>
  r.ms_played < MIN_MS_PLAYED;

const hasNullTrack = (r: StreamRecord): boolean =>
  r.master_metadata_track_name == null;

export const isMusicStream = (r: StreamRecord): boolean =>
  !isNonMusic(r) && !isTooShort(r) && !hasNullTrack(r);

export const filterMusicStreams = (records: readonly StreamRecord[]): readonly StreamRecord[] =>
  records.filter(isMusicStream);

export const albumKey = (artist: string, album: string): string =>
  `${artist.toLowerCase()}|||${album.toLowerCase()}`;

export const trackKey = (record: StreamRecord): string =>
  record.spotify_track_uri ??
  `${(record.master_metadata_album_artist_name ?? "").toLowerCase()}|||${(record.master_metadata_album_album_name ?? "").toLowerCase()}|||${(record.master_metadata_track_name ?? "").toLowerCase()}`;

export const filterRecordsByYear = (records: readonly StreamRecord[], year: number): readonly StreamRecord[] =>
  records.filter((r) => new Date(r.ts).getUTCFullYear() === year);

export const filterRecordsByYearRange = (records: readonly StreamRecord[], startYear: number, endYear: number): readonly StreamRecord[] =>
  records.filter((r) => {
    const y = new Date(r.ts).getUTCFullYear();
    return y >= startYear && y <= endYear;
  });

export const parseStreamingFiles = (jsons: readonly unknown[]): readonly StreamRecord[] =>
  jsons.flatMap((json) =>
    Array.isArray(json) ? (json as StreamRecord[]) : []
  );
