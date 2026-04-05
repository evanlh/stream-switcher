import { describe, it, expect } from "vitest";
import { filterRecordsByYear, filterRecordsByYearRange } from "../src/parse";
import { aggregateTracks, aggregateAlbums } from "../src/aggregate";
import { musicStreams } from "./fixtures";

describe("filterRecordsByYear", () => {
  it("returns only records from the given year", () => {
    const result = filterRecordsByYear(musicStreams, 2023);
    expect(result.every((r) => new Date(r.ts).getUTCFullYear() === 2023)).toBe(true);
  });

  it("returns correct count for 2021", () => {
    const result = filterRecordsByYear(musicStreams, 2021);
    // 2021: Track One (Jun), Deep Cut (Nov)
    expect(result).toHaveLength(2);
  });

  it("returns empty for year with no data", () => {
    expect(filterRecordsByYear(musicStreams, 2020)).toHaveLength(0);
  });
});

describe("filterRecordsByYearRange", () => {
  it("returns records within the given range inclusive", () => {
    const result = filterRecordsByYearRange(musicStreams, 2022, 2023);
    expect(result.every((r) => {
      const y = new Date(r.ts).getUTCFullYear();
      return y >= 2022 && y <= 2023;
    })).toBe(true);
  });

  it("returns correct count for 2021-2022", () => {
    // 2021: Track One, Deep Cut = 2; 2022: Track One, Track Two = 2
    const result = filterRecordsByYearRange(musicStreams, 2021, 2022);
    expect(result).toHaveLength(4);
  });

  it("single-year range matches filterRecordsByYear", () => {
    const byYear = filterRecordsByYear(musicStreams, 2023);
    const byRange = filterRecordsByYearRange(musicStreams, 2023, 2023);
    expect(byRange).toEqual(byYear);
  });

  it("full range returns all records", () => {
    const result = filterRecordsByYearRange(musicStreams, 2021, 2024);
    expect(result).toHaveLength(musicStreams.length);
  });

  it("returns empty for range with no data", () => {
    expect(filterRecordsByYearRange(musicStreams, 2018, 2019)).toHaveLength(0);
  });
});

describe("year-filtered aggregation", () => {
  it("recalculates play counts for a single year", () => {
    const records2023 = filterRecordsByYear(musicStreams, 2023);
    const tracks = aggregateTracks(records2023);
    const albums = aggregateAlbums(tracks);

    // In 2023: Track One 1 play, Track Two 1 play, Deep Cut 1 play
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect(albumX.totalPlays).toBe(2); // Track One + Track Two in 2023
    expect(albumX.distinctTrackCount).toBe(2);
  });

  it("excludes albums with no plays in filtered year", () => {
    const records2021 = filterRecordsByYear(musicStreams, 2021);
    const tracks = aggregateTracks(records2021);
    const albums = aggregateAlbums(tracks);

    // Artist B (Album Y) has no plays in 2021
    expect(albums.find((a) => a.albumKey === "artist b|||album y")).toBeUndefined();
  });

  it("adjusts album score for year-filtered data", () => {
    const allTracks = aggregateTracks(musicStreams);
    const allAlbums = aggregateAlbums(allTracks);
    const allTimeAlbumX = allAlbums.find((a) => a.albumKey === "artist a|||album x")!;

    const records2023 = filterRecordsByYear(musicStreams, 2023);
    const yearTracks = aggregateTracks(records2023);
    const yearAlbums = aggregateAlbums(yearTracks);
    const yearAlbumX = yearAlbums.find((a) => a.albumKey === "artist a|||album x")!;

    // Year-filtered score should be lower (fewer plays)
    expect(yearAlbumX.albumScore).toBeLessThan(allTimeAlbumX.albumScore);
    expect(yearAlbumX.albumScore).toBeCloseTo(Math.sqrt(2 * 2)); // 2 tracks, 2 plays
  });

  it("range-filtered aggregation includes correct albums", () => {
    const rangeRecords = filterRecordsByYearRange(musicStreams, 2022, 2023);
    const tracks = aggregateTracks(rangeRecords);
    const albums = aggregateAlbums(tracks);

    // Album X should have plays from both 2022 and 2023
    const albumX = albums.find((a) => a.albumKey === "artist a|||album x")!;
    expect(albumX.totalPlays).toBe(4); // Track One x2, Track Two x2

    // Album Y only in 2023, should be present
    expect(albums.find((a) => a.albumKey === "artist b|||album y")).toBeDefined();
  });
});
