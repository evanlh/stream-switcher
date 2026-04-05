import { describe, it, expect } from "vitest";
import { computeStats, filterLoyal, formatMs, formatCurrency } from "../src/stats";
import { aggregateTracks, aggregateAlbums, aggregateArtists } from "../src/aggregate";
import { musicStreams } from "./fixtures";

const tracks = aggregateTracks(musicStreams);
const albums = aggregateAlbums(tracks);
const artists = aggregateArtists(albums);

describe("filterLoyal", () => {
  it("filters albums with 3+ years", () => {
    const loyal = filterLoyal(albums);
    expect(loyal).toHaveLength(2); // Album X (4 years), Album Z (3 years)
  });

  it("excludes albums with <3 years", () => {
    const loyal = filterLoyal(albums);
    expect(loyal.find((a) => a.albumKey === "artist b|||album y")).toBeUndefined();
  });

  it("filters loyal artists", () => {
    const loyal = filterLoyal(artists);
    expect(loyal).toHaveLength(1); // Artist A spans 4 years
  });
});

describe("computeStats", () => {
  const stats = computeStats(tracks, albums, artists, musicStreams.length);

  it("computes date range", () => {
    expect(stats.dateRange[0]).toBe("2021-06-01T12:00:00Z");
    expect(stats.dateRange[1]).toBe("2024-09-01T10:00:00Z");
  });

  it("counts total streams from input", () => {
    expect(stats.totalStreams).toBe(musicStreams.length);
  });

  it("counts unique entities", () => {
    expect(stats.uniqueArtists).toBe(2);
    expect(stats.uniqueAlbums).toBe(3);
    expect(stats.uniqueTracks).toBe(4);
  });

  it("computes lifetime spend", () => {
    // June 2021 to September 2024 = 40 months
    expect(stats.monthsSubscribed).toBe(40);
    expect(stats.lifetimeSpend).toBeCloseTo(40 * 10.99);
  });

  it("computes cost per loyal album", () => {
    expect(stats.costPerLoyalAlbum).toBeCloseTo(stats.lifetimeSpend / 2);
  });

  it("estimates streaming artist earnings", () => {
    expect(stats.estimatedStreamingArtistEarnings).toBeCloseTo(musicStreams.length * 0.004);
  });

  it("estimates purchase artist earnings", () => {
    expect(stats.estimatedPurchaseArtistEarnings).toBe(2 * 7); // 2 loyal albums * $7
  });
});

describe("formatMs", () => {
  it("formats hours only", () => {
    expect(formatMs(7200000)).toBe("2h");
  });

  it("formats days and hours", () => {
    expect(formatMs(90000000)).toBe("1d 1h");
  });
});

describe("formatCurrency", () => {
  it("formats with dollar sign", () => {
    expect(formatCurrency(439.60)).toBe("$439.60");
  });
});
