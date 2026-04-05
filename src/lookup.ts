import type { ITunesResult, PurchaseLinks } from "./types";

const encode = (s: string): string => encodeURIComponent(s);

const appendItunesApp = (url: string): string => {
  const u = new URL(url);
  u.searchParams.delete("uo");
  u.searchParams.set("app", "itunes");
  return u.toString();
};

export const qobuzUrl = (artist: string, album: string): string =>
  `https://www.qobuz.com/us-en/search?q=${encode(artist + " " + album)}`;

export const amazonUrl = (artist: string, album: string): string =>
  `https://www.amazon.com/s?k=${encode(artist + " " + album)}&i=digital-music`;

export const bandcampUrl = (artist: string, album: string): string =>
  `https://bandcamp.com/search?q=${encode(artist + " " + album)}`;

const itunesSearchUrl = (artist: string, album: string): string =>
  `https://itunes.apple.com/search?term=${encode(artist + " " + album)}&media=music&entity=album&limit=5`;

// --- Rate-limited iTunes queue ---

interface QueueItem {
  readonly artist: string;
  readonly album: string;
  readonly resolve: (result: ITunesResult | null) => void;
}

const queue: QueueItem[] = [];
let processing = false;
const RATE_LIMIT_MS = 3000; // ~20/min

const processQueue = (): void => {
  if (queue.length === 0) {
    processing = false;
    return;
  }
  processing = true;
  const item = queue.shift()!;
  fetchItunes(item.artist, item.album).then(item.resolve);
  setTimeout(processQueue, RATE_LIMIT_MS);
};

const enqueue = (artist: string, album: string): Promise<ITunesResult | null> =>
  new Promise((resolve) => {
    queue.push({ artist, album, resolve });
    if (!processing) processQueue();
  });

// --- Cache ---

const cache = new Map<string, ITunesResult | null>();

const cacheKey = (artist: string, album: string): string =>
  `${artist.toLowerCase()}|||${album.toLowerCase()}`;

// --- Fetch ---

const fetchItunes = async (artist: string, album: string): Promise<ITunesResult | null> => {
  try {
    const resp = await fetch(itunesSearchUrl(artist, album));
    const data = await resp.json();
    const results = data.results as ITunesResult[];
    return results.length > 0 ? results[0] : null;
  } catch {
    return null;
  }
};

export const lookupAlbum = (artist: string, album: string): Promise<ITunesResult | null> => {
  const key = cacheKey(artist, album);
  const cached = cache.get(key);
  if (cached !== undefined) return Promise.resolve(cached);

  return enqueue(artist, album).then((result) => {
    cache.set(key, result);
    return result;
  });
};

export const buildPurchaseLinks = (artist: string, album: string, itunes: ITunesResult | null): PurchaseLinks => ({
  qobuz: qobuzUrl(artist, album),
  apple: itunes?.collectionViewUrl
    ? appendItunesApp(itunes.collectionViewUrl)
    : null,
  amazon: amazonUrl(artist, album),
  bandcamp: bandcampUrl(artist, album),
  artworkUrl: itunes?.artworkUrl100?.replace("100x100", "600x600") ?? null,
});
