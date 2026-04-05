import type { StreamRecord } from "../src/types";

const baseRecord: StreamRecord = {
  ts: "2023-03-15T10:30:00Z",
  platform: "ios",
  ms_played: 200000,
  conn_country: "US",
  ip_addr: "1.2.3.4",
  master_metadata_track_name: "Track One",
  master_metadata_album_artist_name: "Artist A",
  master_metadata_album_album_name: "Album X",
  spotify_track_uri: "spotify:track:abc123",
  episode_name: null,
  episode_show_name: null,
  spotify_episode_uri: null,
  audiobook_title: null,
  audiobook_uri: null,
  audiobook_chapter_uri: null,
  audiobook_chapter_title: null,
  reason_start: "playbtn",
  reason_end: "trackdone",
  shuffle: false,
  skipped: false,
  offline: false,
  offline_timestamp: 0,
  incognito_mode: false,
};

export const makeRecord = (overrides: Partial<StreamRecord> = {}): StreamRecord => ({
  ...baseRecord,
  ...overrides,
});

// Normal music streams across multiple years/artists
export const musicStreams: readonly StreamRecord[] = [
  makeRecord({ ts: "2021-06-01T12:00:00Z", master_metadata_track_name: "Track One", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a1", ms_played: 180000 }),
  makeRecord({ ts: "2022-01-15T08:00:00Z", master_metadata_track_name: "Track One", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a1", ms_played: 190000 }),
  makeRecord({ ts: "2023-07-20T14:00:00Z", master_metadata_track_name: "Track One", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a1", ms_played: 200000 }),
  makeRecord({ ts: "2024-03-10T09:00:00Z", master_metadata_track_name: "Track One", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a1", ms_played: 185000 }),
  makeRecord({ ts: "2022-05-01T10:00:00Z", master_metadata_track_name: "Track Two", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a2", ms_played: 210000 }),
  makeRecord({ ts: "2023-08-01T11:00:00Z", master_metadata_track_name: "Track Two", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album X", spotify_track_uri: "spotify:track:a2", ms_played: 215000 }),
  // Artist B - only 2 years (not loyal)
  makeRecord({ ts: "2023-02-01T10:00:00Z", master_metadata_track_name: "Song B1", master_metadata_album_artist_name: "Artist B", master_metadata_album_album_name: "Album Y", spotify_track_uri: "spotify:track:b1", ms_played: 240000 }),
  makeRecord({ ts: "2024-06-01T10:00:00Z", master_metadata_track_name: "Song B1", master_metadata_album_artist_name: "Artist B", master_metadata_album_album_name: "Album Y", spotify_track_uri: "spotify:track:b1", ms_played: 250000 }),
  // Artist A second album - 3 years (loyal)
  makeRecord({ ts: "2021-11-01T10:00:00Z", master_metadata_track_name: "Deep Cut", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album Z", spotify_track_uri: "spotify:track:a3", ms_played: 300000 }),
  makeRecord({ ts: "2023-04-01T10:00:00Z", master_metadata_track_name: "Deep Cut", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album Z", spotify_track_uri: "spotify:track:a3", ms_played: 310000 }),
  makeRecord({ ts: "2024-09-01T10:00:00Z", master_metadata_track_name: "Deep Cut", master_metadata_album_artist_name: "Artist A", master_metadata_album_album_name: "Album Z", spotify_track_uri: "spotify:track:a3", ms_played: 305000 }),
];

// Casing variant: same album, different casing
export const casingVariants: readonly StreamRecord[] = [
  makeRecord({ master_metadata_album_album_name: "Gush", master_metadata_album_artist_name: "Kaitlyn Aurelia Smith", spotify_track_uri: "spotify:track:kas1" }),
  makeRecord({ master_metadata_album_album_name: "GUSH", master_metadata_album_artist_name: "Kaitlyn Aurelia Smith", spotify_track_uri: "spotify:track:kas1" }),
  makeRecord({ master_metadata_album_album_name: "Gush", master_metadata_album_artist_name: "Kaitlyn Aurelia Smith", spotify_track_uri: "spotify:track:kas1" }),
];

// Records that should be filtered out
export const podcastRecord = makeRecord({ episode_name: "Episode 1", episode_show_name: "My Podcast", spotify_episode_uri: "spotify:episode:xyz" });
export const audiobookRecord = makeRecord({ audiobook_title: "Some Book", audiobook_uri: "spotify:audiobook:abc", audiobook_chapter_uri: "spotify:chapter:1", audiobook_chapter_title: "Chapter 1" });
export const shortPlayRecord = makeRecord({ ms_played: 15000 });
export const nullTrackRecord = makeRecord({ master_metadata_track_name: null });

export const mixedRecords: readonly StreamRecord[] = [
  ...musicStreams.slice(0, 3),
  podcastRecord,
  audiobookRecord,
  shortPlayRecord,
  nullTrackRecord,
];
