import { describe, it, expect } from "vitest";
import { aggregateTracks, aggregateAlbums, aggregateArtists } from "../src/aggregate";
import { musicStreams, casingVariants } from "./fixtures";

describe("aggregateTracks", () => {
  const tracks = aggregateTracks(musicStreams);

  it("groups by track key", () => {
    expect(tracks).toHaveLength(4); // a1, a2, b1, a3
  });

  it("sums plays correctly", () => {
    const trackOne = tracks.find((t) => t.spotifyUri === "spotify:track:a1")!;
    expect(trackOne.totalPlays).toBe(4);
  });

  it("sums ms_played correctly", () => {
    const trackOne = tracks.find((t) => t.spotifyUri === "spotify:track:a1")!;
    expect(trackOne.totalMsPlayed).toBe(180000 + 190000 + 200000 + 185000);
  });

  it("collects years active", () => {
    const trackOne = tracks.find((t) => t.spotifyUri === "spotify:track:a1")!;
    expect([...trackOne.yearsActive].sort()).toEqual([2021, 2022, 2023, 2024]);
  });

  it("finds first and last played", () => {
    const trackOne = tracks.find((t) => t.spotifyUri === "spotify:track:a1")!;
    expect(trackOne.firstPlayed).toBe("2021-06-01T12:00:00Z");
    expect(trackOne.lastPlayed).toBe("2024-03-10T09:00:00Z");
  });
});

describe("aggregateAlbums", () => {
  const tracks = aggregateTracks(musicStreams);
  const albums = aggregateAlbums(tracks);

  it("groups tracks into albums", () => {
    expect(albums).toHaveLength(3); // Album X, Album Y, Album Z
  });

  it("sums plays across tracks in album", () => {
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect(albumX.totalPlays).toBe(6); // 4 + 2
  });

  it("counts distinct tracks", () => {
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect(albumX.distinctTrackCount).toBe(2);
  });

  it("computes album score as geometric mean of tracks and plays", () => {
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect(albumX.albumScore).toBeCloseTo(Math.sqrt(2 * 6));
  });

  it("ranks multi-track album above single-track album with more plays", () => {
    // Album X: 2 tracks, 6 plays -> score sqrt(12) ≈ 3.46
    // Album Y: 1 track, 2 plays -> score sqrt(2) ≈ 1.41
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    const albumY = albums.find((a) => a.albumKey === "artist b|||album y")!;
    expect(albumX.albumScore).toBeGreaterThan(albumY.albumScore);
  });

  it("unions years across tracks", () => {
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect([...albumX.yearsActive].sort()).toEqual([2021, 2022, 2023, 2024]);
  });

  it("picks most frequent casing variant", () => {
    const casingTracks = aggregateTracks(casingVariants);
    const casingAlbums = aggregateAlbums(casingTracks);
    expect(casingAlbums[0].albumName).toBe("Gush"); // "Gush" appears 2x vs "GUSH" 1x
  });
});

describe("aggregateArtists", () => {
  const tracks = aggregateTracks(musicStreams);
  const albums = aggregateAlbums(tracks);
  const artists = aggregateArtists(albums);

  it("groups albums by artist", () => {
    expect(artists).toHaveLength(2); // Artist A, Artist B
  });

  it("counts distinct albums", () => {
    const artistA = artists.find((a) => a.artistName === "Artist A")!;
    expect(artistA.distinctAlbumCount).toBe(2); // Album X, Album Z
  });

  it("sums plays across all albums", () => {
    const artistA = artists.find((a) => a.artistName === "Artist A")!;
    expect(artistA.totalPlays).toBe(9); // 6 from Album X + 3 from Album Z
  });
});
