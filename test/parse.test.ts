import { describe, it, expect } from "vitest";
import { isMusicStream, filterMusicStreams, albumKey, trackKey, parseStreamingFiles } from "../src/parse";
import {
  musicStreams,
  podcastRecord,
  audiobookRecord,
  shortPlayRecord,
  nullTrackRecord,
  mixedRecords,
  makeRecord,
} from "./fixtures";

describe("isMusicStream", () => {
  it("accepts normal music stream", () => {
    expect(isMusicStream(musicStreams[0])).toBe(true);
  });

  it("rejects podcast records", () => {
    expect(isMusicStream(podcastRecord)).toBe(false);
  });

  it("rejects audiobook records", () => {
    expect(isMusicStream(audiobookRecord)).toBe(false);
  });

  it("rejects streams under 30 seconds", () => {
    expect(isMusicStream(shortPlayRecord)).toBe(false);
  });

  it("rejects records with null track name", () => {
    expect(isMusicStream(nullTrackRecord)).toBe(false);
  });

  it("accepts exactly 30 seconds", () => {
    expect(isMusicStream(makeRecord({ ms_played: 30000 }))).toBe(true);
  });
});

describe("filterMusicStreams", () => {
  it("filters mixed records to only music", () => {
    const result = filterMusicStreams(mixedRecords);
    expect(result).toHaveLength(3);
    result.forEach((r) => expect(isMusicStream(r)).toBe(true));
  });
});

describe("albumKey", () => {
  it("lowercases and joins with separator", () => {
    expect(albumKey("Artist A", "Album X")).toBe("artist a|||album x");
  });

  it("normalizes casing variants to same key", () => {
    expect(albumKey("Kaitlyn Aurelia Smith", "Gush"))
      .toBe(albumKey("Kaitlyn Aurelia Smith", "GUSH"));
  });
});

describe("trackKey", () => {
  it("uses spotify URI when available", () => {
    expect(trackKey(musicStreams[0])).toBe("spotify:track:a1");
  });

  it("falls back to composite key when no URI", () => {
    const r = makeRecord({ spotify_track_uri: null, master_metadata_album_artist_name: "Art", master_metadata_album_album_name: "Alb", master_metadata_track_name: "Trk" });
    expect(trackKey(r)).toBe("art|||alb|||trk");
  });
});

describe("parseStreamingFiles", () => {
  it("flattens arrays of records", () => {
    const result = parseStreamingFiles([musicStreams.slice(0, 2), musicStreams.slice(2, 4)]);
    expect(result).toHaveLength(4);
  });

  it("skips non-array inputs", () => {
    const result = parseStreamingFiles([musicStreams.slice(0, 2), "not an array", null]);
    expect(result).toHaveLength(2);
  });
});
