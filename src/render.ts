import type { AlbumAggregate, TrackAggregate, SummaryStats, PurchaseData } from "./types";
import { formatMs, formatCurrency } from "./stats";
import { isPurchased } from "./purchases";
import { lookupAlbum, buildPurchaseLinks } from "./lookup";

// --- Helpers ---

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const c of children) e.append(typeof c === "string" ? document.createTextNode(c) : c);
  return e;
};

const hashColor = (s: string): string => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `hsl(${hue}, 45%, 55%)`;
};

const yearsDisplay = (years: ReadonlySet<number>): string => {
  const sorted = [...years].sort();
  return sorted.length > 1 ? `${sorted[0]}-${sorted[sorted.length - 1]}` : `${sorted[0]}`;
};

// --- Landing page ---

export const renderLanding = (
  onFiles: (files: FileList) => void,
  onAnalyze: () => void,
): HTMLElement => {
  const container = el("div", { class: "landing" });

  const header = el("header", { class: "header" }, [
    el("h1", {}, ["Stream Switcher"]),
    el("p", { class: "subtitle" }, ["See what your Spotify streaming history really cost — and what owning your music could look like."]),
  ]);

  const steps = el("ol", { class: "steps" }, [
    el("li", {}, ["Go to your Spotify Account Privacy page"]),
    el("li", {}, ["Request your Extended Streaming History"]),
    el("li", {}, ["Wait for the email (can take up to 30 days)"]),
    el("li", {}, ["Download and unzip the data package"]),
    el("li", {}, ["Drag the JSON files below"]),
  ]);

  const fileList = el("ul", { class: "file-list" });

  const dropZone = el("div", { class: "drop-zone" }, [
    el("p", {}, ["Drop your Spotify Extended Streaming History JSON files here"]),
    fileList,
  ]);

  const fileInput = el("input", { type: "file", multiple: "", accept: ".json", class: "file-input" });
  fileInput.addEventListener("change", () => {
    if (fileInput.files) onFiles(fileInput.files);
  });

  const browseBtn = el("button", { class: "btn btn-secondary" }, ["Browse Files"]);
  browseBtn.addEventListener("click", () => fileInput.click());

  const analyzeBtn = el("button", { class: "btn btn-primary", disabled: "" }, ["Analyze"]);
  analyzeBtn.addEventListener("click", onAnalyze);

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    if (e.dataTransfer?.files) onFiles(e.dataTransfer.files);
  });

  const privacy = el("p", { class: "privacy" }, ["Your data never leaves your browser. Everything is processed locally."]);

  const btnRow = el("div", { class: "btn-row" }, [browseBtn, analyzeBtn, fileInput]);

  container.append(header, steps, dropZone, btnRow, privacy);

  return container;
};

export const addFileNames = (container: HTMLElement, names: readonly string[]): void => {
  const fileList = container.querySelector(".file-list")!;
  fileList.innerHTML = "";
  for (const n of names) fileList.append(el("li", {}, [n]));
  const btn = container.querySelector(".btn-primary") as HTMLButtonElement;
  if (names.length > 0) btn.removeAttribute("disabled");
};

// --- Results ---

export const renderResults = (
  stats: SummaryStats,
  albums: readonly AlbumAggregate[],
  purchases: PurchaseData,
  onTogglePurchase: (albumKey: string) => void,
  onExport: () => void,
  onImport: (file: File) => void,
  years: readonly number[],
): HTMLElement => {
  const container = el("div", { class: "results" });

  container.append(
    renderHeader(onExport, onImport),
    renderCallout(stats, purchases),
    renderStatsGrid(stats, purchases),
    renderControls(years),
    renderAlbumList(albums, purchases, onTogglePurchase),
  );

  return container;
};

const renderHeader = (
  onExport: () => void,
  onImport: (file: File) => void,
): HTMLElement => {
  const importInput = el("input", { type: "file", accept: ".json", class: "file-input" });
  importInput.addEventListener("change", () => {
    if (importInput.files?.[0]) onImport(importInput.files[0]);
  });

  const exportBtn = el("button", { class: "btn btn-secondary btn-sm" }, ["Export Purchases"]);
  exportBtn.addEventListener("click", onExport);

  const importBtn = el("button", { class: "btn btn-secondary btn-sm" }, ["Import Purchases"]);
  importBtn.addEventListener("click", () => importInput.click());

  return el("div", { class: "results-header" }, [
    el("h1", {}, ["Stream Switcher"]),
    el("div", { class: "purchase-actions" }, [exportBtn, importBtn, importInput]),
  ]);
};

const renderCallout = (stats: SummaryStats, purchases: PurchaseData): HTMLElement => {
  const loyalAlbumCount = stats.loyalAlbums.length;
  const purchasedCount = stats.loyalAlbums.filter((a) => isPurchased(purchases, a.albumKey)).length;

  return el("div", { class: "callout" }, [
    el("p", {}, [
      `You have `,
      el("strong", {}, [`${stats.loyalArtists.length} loyal artists`]),
      ` (listened across 3+ years) spanning `,
      el("strong", {}, [`${loyalAlbumCount} albums`]),
      `.`,
    ]),
    el("p", {}, [
      `At an estimated `,
      el("strong", {}, [formatCurrency(stats.lifetimeSpend)]),
      ` lifetime Spotify spend, that's `,
      el("strong", {}, [formatCurrency(stats.costPerLoyalAlbum)]),
      ` per loyal album — you could have owned them all outright.`,
    ]),
    el("p", {}, [
      `If you'd bought those albums, artists would have earned ~`,
      el("strong", {}, [formatCurrency(stats.estimatedPurchaseArtistEarnings)]),
      ` instead of ~`,
      el("strong", {}, [formatCurrency(stats.estimatedStreamingArtistEarnings)]),
      ` from streaming.`,
    ]),
    purchasedCount > 0
      ? el("p", { class: "purchase-progress-text" }, [
          `Progress: `,
          el("strong", {}, [`${purchasedCount} / ${loyalAlbumCount}`]),
          ` loyal albums purchased.`,
        ])
      : document.createTextNode(""),
  ]);
};

const renderStatsGrid = (stats: SummaryStats, purchases: PurchaseData): HTMLElement => {
  const purchasedCount = stats.loyalAlbums.filter((a) => isPurchased(purchases, a.albumKey)).length;
  const totalHours = formatMs(stats.totalMsPlayed);

  const items: [string, string][] = [
    ["Date Range", `${stats.dateRange[0].slice(0, 10)} to ${stats.dateRange[1].slice(0, 10)}`],
    ["Total Streams", stats.totalStreams.toLocaleString()],
    ["Listening Time", totalHours],
    ["Unique Artists", stats.uniqueArtists.toLocaleString()],
    ["Unique Albums", stats.uniqueAlbums.toLocaleString()],
    ["Unique Tracks", stats.uniqueTracks.toLocaleString()],
    ["Loyal Artists", stats.loyalArtists.length.toLocaleString()],
    ["Loyal Albums", stats.loyalAlbums.length.toLocaleString()],
    ["Est. Spotify Spend", `${formatCurrency(stats.lifetimeSpend)} (${stats.monthsSubscribed} months)`],
    ["Cost / Loyal Album", formatCurrency(stats.costPerLoyalAlbum)],
    ["Est. Artist Earnings (Streaming)", formatCurrency(stats.estimatedStreamingArtistEarnings)],
    ["Est. Artist Earnings (If Purchased)", formatCurrency(stats.estimatedPurchaseArtistEarnings)],
    ["Loyal Albums Purchased", `${purchasedCount} / ${stats.loyalAlbums.length}`],
  ];

  const grid = el("div", { class: "stats-grid" });
  for (const [label, value] of items) {
    grid.append(
      el("div", { class: "stat-card" }, [
        el("div", { class: "stat-label" }, [label]),
        el("div", { class: "stat-value" }, [value]),
      ]),
    );
  }

  // Purchase progress bar
  if (stats.loyalAlbums.length > 0) {
    const pct = Math.round((purchasedCount / stats.loyalAlbums.length) * 100);
    const bar = el("div", { class: "progress-bar" }, [
      el("div", { class: "progress-fill", style: `width:${pct}%` }),
    ]);
    const progressSection = el("div", { class: "progress-section" }, [
      el("div", { class: "progress-label" }, [`${purchasedCount} / ${stats.loyalAlbums.length} loyal albums purchased (${pct}%)`]),
      bar,
    ]);
    grid.append(progressSection);
  }

  return grid;
};

const renderControls = (years: readonly number[]): HTMLElement => {
  const albumBtn = el("button", { class: "btn btn-toggle active", "data-view": "albums" }, ["Albums"]);
  const trackBtn = el("button", { class: "btn btn-toggle", "data-view": "tracks" }, ["Tracks"]);

  const yearSelect = el("select", { class: "year-filter" });
  yearSelect.append(el("option", { value: "all" }, ["All Time"]));
  for (const y of [...years].sort((a, b) => b - a)) {
    yearSelect.append(el("option", { value: String(y) }, [String(y)]));
  }

  const unpurchasedCheckbox = el("input", { type: "checkbox", id: "filter-unpurchased" });
  const unpurchasedLabel = el("label", { for: "filter-unpurchased", class: "filter-label" }, ["Show unpurchased only"]);

  return el("div", { class: "controls" }, [
    el("div", { class: "toggle-group" }, [albumBtn, trackBtn]),
    yearSelect,
    el("div", { class: "filter-check" }, [unpurchasedCheckbox, unpurchasedLabel]),
  ]);
};

// --- Album list ---

export const renderAlbumList = (
  albums: readonly AlbumAggregate[],
  purchases: PurchaseData,
  onTogglePurchase: (albumKey: string) => void,
): HTMLElement => {
  const list = el("div", { class: "album-list", "data-list-type": "albums" });
  const sorted = [...albums].sort((a, b) => b.totalPlays - a.totalPlays);
  for (const album of sorted) {
    list.append(renderAlbumRow(album, purchases, onTogglePurchase));
  }
  return list;
};

const renderAlbumRow = (
  album: AlbumAggregate,
  purchases: PurchaseData,
  onTogglePurchase: (albumKey: string) => void,
): HTMLElement => {
  const purchased = isPurchased(purchases, album.albumKey);

  const checkbox = el("input", { type: "checkbox", class: "purchase-check", ...(purchased ? { checked: "" } : {}) });
  checkbox.addEventListener("click", (e) => {
    e.stopPropagation();
    onTogglePurchase(album.albumKey);
  });

  const artwork = el("div", {
    class: "artwork",
    style: `background-color:${hashColor(album.albumKey)}`,
    "data-album-key": album.albumKey,
  });

  const row = el("div", { class: `album-row${purchased ? " purchased" : ""}`, "data-album-key": album.albumKey }, [
    checkbox,
    artwork,
    el("div", { class: "album-info" }, [
      el("div", { class: "album-name" }, [album.albumName]),
      el("div", { class: "artist-name" }, [album.artistName]),
    ]),
    el("div", { class: "album-meta" }, [
      el("span", { class: "plays" }, [`${album.totalPlays} plays`]),
      el("span", { class: "time" }, [formatMs(album.totalMsPlayed)]),
      el("span", { class: "years" }, [yearsDisplay(album.yearsActive)]),
    ]),
  ]);

  row.addEventListener("click", () => toggleExpanded(row, album));

  return row;
};

const toggleExpanded = (row: HTMLElement, album: AlbumAggregate): void => {
  const existing = row.querySelector(".expanded-detail");
  if (existing) {
    existing.remove();
    row.classList.remove("expanded");
    return;
  }

  row.classList.add("expanded");

  const detail = el("div", { class: "expanded-detail" }, [
    el("div", { class: "loading" }, ["Loading purchase links..."]),
  ]);
  row.append(detail);

  lookupAlbum(album.artistName, album.albumName).then((result) => {
    const links = buildPurchaseLinks(album.artistName, album.albumName, result);
    detail.innerHTML = "";

    if (links.artworkUrl) {
      const img = el("img", { src: links.artworkUrl, class: "album-artwork", alt: album.albumName });
      const artworkEl = row.querySelector(".artwork") as HTMLElement;
      if (artworkEl) {
        artworkEl.style.backgroundImage = `url(${links.artworkUrl})`;
        artworkEl.style.backgroundSize = "cover";
        artworkEl.style.backgroundColor = "transparent";
      }
      detail.append(img);
    }

    const linkList = el("div", { class: "purchase-links" });
    const addLink = (label: string, url: string | null) => {
      if (!url) return;
      linkList.append(el("a", { href: url, target: "_blank", rel: "noopener", class: "purchase-link" }, [label]));
    };

    addLink("Qobuz", links.qobuz);
    addLink("Apple Music", links.apple);
    addLink("Amazon Music", links.amazon);
    addLink("Bandcamp", links.bandcamp);
    detail.append(linkList);
  });
};

// --- Track list ---

export const renderTrackList = (tracks: readonly TrackAggregate[]): HTMLElement => {
  const list = el("div", { class: "track-list", "data-list-type": "tracks" });
  const sorted = [...tracks].sort((a, b) => b.totalPlays - a.totalPlays);
  for (const track of sorted) {
    list.append(renderTrackRow(track));
  }
  return list;
};

const renderTrackRow = (track: TrackAggregate): HTMLElement =>
  el("div", { class: "track-row" }, [
    el("div", { class: "track-info" }, [
      el("div", { class: "track-name" }, [track.trackName]),
      el("div", { class: "artist-name" }, [track.artistName]),
      el("div", { class: "album-name-sub" }, [track.albumName]),
    ]),
    el("div", { class: "track-meta" }, [
      el("span", { class: "plays" }, [`${track.totalPlays} plays`]),
      el("span", { class: "time" }, [formatMs(track.totalMsPlayed)]),
      el("span", { class: "dates" }, [`${track.firstPlayed.slice(0, 10)} — ${track.lastPlayed.slice(0, 10)}`]),
    ]),
  ]);
