import type { AlbumAggregate, ArtistAggregate, SummaryStats, TrackAggregate } from "./types";

const MONTHLY_COST = 10.99;
const STREAM_PAYOUT = 0.004;
const ALBUM_PURCHASE_PRICE = 10;
const ARTIST_TAKE_PER_ALBUM = 7;
const LOYALTY_THRESHOLD = 3;

const monthsBetween = (start: string, end: string): number => {
  const s = new Date(start);
  const e = new Date(end);
  return (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth()) + 1;
};

const isLoyal = (entity: { readonly yearsActive: ReadonlySet<number> }): boolean =>
  entity.yearsActive.size >= LOYALTY_THRESHOLD;

export const filterLoyal = <T extends { readonly yearsActive: ReadonlySet<number> }>(
  items: readonly T[]
): readonly T[] =>
  items.filter(isLoyal);

export const computeStats = (
  tracks: readonly TrackAggregate[],
  albums: readonly AlbumAggregate[],
  artists: readonly ArtistAggregate[],
  totalStreams: number,
): SummaryStats => {
  const allTimestamps = tracks.flatMap((t) => [t.firstPlayed, t.lastPlayed]);
  const earliest = allTimestamps.reduce((a, b) => (a < b ? a : b));
  const latest = allTimestamps.reduce((a, b) => (a > b ? a : b));

  const totalMsPlayed = tracks.reduce((s, t) => s + t.totalMsPlayed, 0);
  const months = monthsBetween(earliest, latest);
  const lifetimeSpend = months * MONTHLY_COST;
  const loyalAlbums = filterLoyal(albums);
  const loyalArtists = filterLoyal(artists);
  const costPerLoyalAlbum = loyalAlbums.length > 0 ? lifetimeSpend / loyalAlbums.length : 0;

  return {
    dateRange: [earliest, latest],
    totalStreams,
    totalMsPlayed,
    uniqueArtists: artists.length,
    uniqueAlbums: albums.length,
    uniqueTracks: tracks.length,
    loyalArtists,
    loyalAlbums,
    lifetimeSpend,
    monthsSubscribed: months,
    costPerLoyalAlbum,
    estimatedStreamingArtistEarnings: totalStreams * STREAM_PAYOUT,
    estimatedPurchaseArtistEarnings: loyalAlbums.length * ARTIST_TAKE_PER_ALBUM,
  };
};

export const formatMs = (ms: number): string => {
  const hours = Math.floor(ms / 3600000);
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return days > 0
    ? `${days}d ${remainingHours}h`
    : `${hours}h`;
};

export const formatCurrency = (n: number): string =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export { ALBUM_PURCHASE_PRICE, MONTHLY_COST };
