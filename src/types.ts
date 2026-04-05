// --- Raw Spotify data ---

export interface StreamRecord {
  readonly ts: string;
  readonly platform: string;
  readonly ms_played: number;
  readonly conn_country: string;
  readonly ip_addr: string;
  readonly master_metadata_track_name: string | null;
  readonly master_metadata_album_artist_name: string | null;
  readonly master_metadata_album_album_name: string | null;
  readonly spotify_track_uri: string | null;
  readonly episode_name: string | null;
  readonly episode_show_name: string | null;
  readonly spotify_episode_uri: string | null;
  readonly audiobook_title: string | null;
  readonly audiobook_uri: string | null;
  readonly audiobook_chapter_uri: string | null;
  readonly audiobook_chapter_title: string | null;
  readonly reason_start: string;
  readonly reason_end: string;
  readonly shuffle: boolean;
  readonly skipped: boolean | null;
  readonly offline: boolean;
  readonly offline_timestamp: number;
  readonly incognito_mode: boolean;
}

// --- Aggregates ---

export interface TrackAggregate {
  readonly trackName: string;
  readonly artistName: string;
  readonly albumName: string;
  readonly spotifyUri: string | null;
  readonly totalPlays: number;
  readonly totalMsPlayed: number;
  readonly yearsActive: ReadonlySet<number>;
  readonly firstPlayed: string;
  readonly lastPlayed: string;
}

export interface AlbumAggregate {
  readonly albumKey: string;
  readonly albumName: string;
  readonly artistName: string;
  readonly tracks: readonly TrackAggregate[];
  readonly distinctTrackCount: number;
  readonly totalPlays: number;
  readonly totalMsPlayed: number;
  readonly albumScore: number;
  readonly yearsActive: ReadonlySet<number>;
  readonly firstPlayed: string;
  readonly lastPlayed: string;
}

export interface ArtistAggregate {
  readonly artistName: string;
  readonly albums: readonly AlbumAggregate[];
  readonly totalPlays: number;
  readonly totalMsPlayed: number;
  readonly yearsActive: ReadonlySet<number>;
  readonly distinctAlbumCount: number;
}

// --- Statistics ---

export interface SummaryStats {
  readonly dateRange: readonly [string, string];
  readonly totalStreams: number;
  readonly totalMsPlayed: number;
  readonly uniqueArtists: number;
  readonly uniqueAlbums: number;
  readonly uniqueTracks: number;
  readonly loyalArtists: readonly ArtistAggregate[];
  readonly loyalAlbums: readonly AlbumAggregate[];
  readonly lifetimeSpend: number;
  readonly monthsSubscribed: number;
  readonly costPerLoyalAlbum: number;
  readonly estimatedStreamingArtistEarnings: number;
  readonly estimatedPurchaseArtistEarnings: number;
}

// --- iTunes Lookup ---

export interface ITunesResult {
  readonly artworkUrl100: string;
  readonly collectionViewUrl: string;
  readonly collectionName: string;
  readonly artistName: string;
}

export interface PurchaseLinks {
  readonly qobuz: string;
  readonly apple: string | null;
  readonly amazon: string;
  readonly bandcamp: string;
  readonly artworkUrl: string | null;
}

// --- Purchase Tracking ---

export interface PurchaseData {
  readonly version: number;
  readonly purchased: readonly string[];
}
