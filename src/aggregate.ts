import type { StreamRecord, TrackAggregate, AlbumAggregate, ArtistAggregate } from "./types";
import { albumKey, trackKey } from "./parse";

const calendarYear = (ts: string): number =>
  new Date(ts).getUTCFullYear();

const mostFrequent = (values: readonly string[]): string => {
  const counts = new Map<string, number>();
  for (const v of values) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts.entries()].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
};

interface TrackAccumulator {
  readonly key: string;
  readonly names: string[];
  readonly artistNames: string[];
  readonly albumNames: string[];
  readonly spotifyUri: string | null;
  plays: number;
  msPlayed: number;
  readonly years: Set<number>;
  firstPlayed: string;
  lastPlayed: string;
}

const addToTrackAccum = (acc: TrackAccumulator, r: StreamRecord): void => {
  acc.names.push(r.master_metadata_track_name!);
  acc.artistNames.push(r.master_metadata_album_artist_name!);
  acc.albumNames.push(r.master_metadata_album_album_name!);
  acc.plays += 1;
  acc.msPlayed += r.ms_played;
  acc.years.add(calendarYear(r.ts));
  if (r.ts < acc.firstPlayed) acc.firstPlayed = r.ts;
  if (r.ts > acc.lastPlayed) acc.lastPlayed = r.ts;
};

const finalizeTrack = (acc: TrackAccumulator): TrackAggregate => ({
  trackName: mostFrequent(acc.names),
  artistName: mostFrequent(acc.artistNames),
  albumName: mostFrequent(acc.albumNames),
  spotifyUri: acc.spotifyUri,
  totalPlays: acc.plays,
  totalMsPlayed: acc.msPlayed,
  yearsActive: new Set(acc.years),
  firstPlayed: acc.firstPlayed,
  lastPlayed: acc.lastPlayed,
});

export const aggregateTracks = (records: readonly StreamRecord[]): readonly TrackAggregate[] => {
  const accums = new Map<string, TrackAccumulator>();
  for (const r of records) {
    const key = trackKey(r);
    const existing = accums.get(key);
    if (existing) {
      addToTrackAccum(existing, r);
    } else {
      const acc: TrackAccumulator = {
        key,
        names: [r.master_metadata_track_name!],
        artistNames: [r.master_metadata_album_artist_name!],
        albumNames: [r.master_metadata_album_album_name!],
        spotifyUri: r.spotify_track_uri,
        plays: 1,
        msPlayed: r.ms_played,
        years: new Set([calendarYear(r.ts)]),
        firstPlayed: r.ts,
        lastPlayed: r.ts,
      };
      accums.set(key, acc);
    }
  }
  return [...accums.values()].map(finalizeTrack);
};

const trackAlbumKey = (t: TrackAggregate): string =>
  albumKey(t.artistName, t.albumName);

export const aggregateAlbums = (tracks: readonly TrackAggregate[]): readonly AlbumAggregate[] => {
  const groups = new Map<string, TrackAggregate[]>();
  for (const t of tracks) {
    const key = trackAlbumKey(t);
    const arr = groups.get(key);
    if (arr) arr.push(t);
    else groups.set(key, [t]);
  }

  return [...groups.entries()].map(([key, albumTracks]) => {
    const years = new Set<number>();
    albumTracks.forEach((t) => t.yearsActive.forEach((y) => years.add(y)));

    const distinctTrackCount = albumTracks.length;
    const totalPlays = albumTracks.reduce((s, t) => s + t.totalPlays, 0);

    return {
      albumKey: key,
      albumName: mostFrequent(albumTracks.map((t) => t.albumName)),
      artistName: mostFrequent(albumTracks.map((t) => t.artistName)),
      tracks: albumTracks,
      distinctTrackCount,
      totalPlays,
      totalMsPlayed: albumTracks.reduce((s, t) => s + t.totalMsPlayed, 0),
      albumScore: Math.sqrt(distinctTrackCount * totalPlays),
      yearsActive: years,
      firstPlayed: albumTracks.reduce((a, t) => (t.firstPlayed < a ? t.firstPlayed : a), albumTracks[0].firstPlayed),
      lastPlayed: albumTracks.reduce((a, t) => (t.lastPlayed > a ? t.lastPlayed : a), albumTracks[0].lastPlayed),
    };
  });
};

export const aggregateArtists = (albums: readonly AlbumAggregate[]): readonly ArtistAggregate[] => {
  const groups = new Map<string, AlbumAggregate[]>();
  for (const a of albums) {
    const key = a.artistName.toLowerCase();
    const arr = groups.get(key);
    if (arr) arr.push(a);
    else groups.set(key, [a]);
  }

  return [...groups.entries()].map(([_, artistAlbums]) => {
    const years = new Set<number>();
    artistAlbums.forEach((a) => a.yearsActive.forEach((y) => years.add(y)));

    return {
      artistName: mostFrequent(artistAlbums.map((a) => a.artistName)),
      albums: artistAlbums,
      totalPlays: artistAlbums.reduce((s, a) => s + a.totalPlays, 0),
      totalMsPlayed: artistAlbums.reduce((s, a) => s + a.totalMsPlayed, 0),
      yearsActive: years,
      distinctAlbumCount: artistAlbums.length,
    };
  });
};
