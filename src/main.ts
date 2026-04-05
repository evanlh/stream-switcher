import "./style.css";
import { parseStreamingFiles, filterMusicStreams } from "./parse";
import { aggregateTracks, aggregateAlbums, aggregateArtists } from "./aggregate";
import { computeStats } from "./stats";
import {
  loadPurchases,
  savePurchases,
  togglePurchased,
  mergePurchases,
  parsePurchaseFile,
  downloadPurchases,
} from "./purchases";
import {
  renderLanding,
  renderResults,
  renderAlbumList,
  renderTrackList,
  addFileNames,
} from "./render";
import type { StreamRecord, AlbumAggregate, TrackAggregate, SummaryStats, PurchaseData } from "./types";

// --- App state ---

let rawFiles: unknown[] = [];
let fileNames: string[] = [];
let allRecords: readonly StreamRecord[] = [];
let allTracks: readonly TrackAggregate[] = [];
let allAlbums: readonly AlbumAggregate[] = [];
let stats: SummaryStats | null = null;
let purchases: PurchaseData = loadPurchases();
let currentView: "albums" | "tracks" = "albums";
let currentYear: number | null = null;
let filterUnpurchased = false;

const app = document.getElementById("app")!;

// --- Helpers ---

const allYears = (): readonly number[] => {
  const years = new Set<number>();
  allTracks.forEach((t) => t.yearsActive.forEach((y) => years.add(y)));
  return [...years].sort();
};

const filteredByYear = <T extends { readonly firstPlayed: string; readonly lastPlayed: string }>(
  items: readonly T[],
): readonly T[] => {
  if (currentYear === null) return items;
  // For year filtering, we need to re-aggregate from records of that year
  // Simplified: filter items that have activity in that year
  return items.filter((item) => {
    const entity = item as unknown as { readonly yearsActive: ReadonlySet<number> };
    if (entity.yearsActive) return entity.yearsActive.has(currentYear!);
    const year = new Date(item.firstPlayed).getUTCFullYear();
    return year <= currentYear! && new Date(item.lastPlayed).getUTCFullYear() >= currentYear!;
  });
};

const rerender = (): void => {
  if (!stats) return;

  const years = allYears();
  const filteredAlbums = filterUnpurchased
    ? filteredByYear(allAlbums).filter((a) => !purchases.purchased.includes(a.albumKey))
    : filteredByYear(allAlbums);
  const filteredTracks = filteredByYear(allTracks);

  app.innerHTML = "";
  const results = renderResults(
    stats,
    filteredAlbums,
    purchases,
    handleTogglePurchase,
    handleExport,
    handleImport,
    years,
  );
  app.append(results);

  // Attach control listeners
  bindControls(results, filteredAlbums, filteredTracks);
};

const bindControls = (
  container: HTMLElement,
  albums: readonly AlbumAggregate[],
  tracks: readonly TrackAggregate[],
): void => {
  const toggleBtns = container.querySelectorAll<HTMLButtonElement>(".btn-toggle");
  toggleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentView = btn.dataset.view as "albums" | "tracks";
      toggleBtns.forEach((b) => b.classList.toggle("active", b === btn));
      swapList(container, albums, tracks);
    });
  });

  const yearSelect = container.querySelector<HTMLSelectElement>(".year-filter");
  yearSelect?.addEventListener("change", () => {
    currentYear = yearSelect.value === "all" ? null : parseInt(yearSelect.value, 10);
    rerender();
  });

  const unpurchasedCheck = container.querySelector<HTMLInputElement>("#filter-unpurchased");
  if (unpurchasedCheck) {
    unpurchasedCheck.checked = filterUnpurchased;
    unpurchasedCheck.addEventListener("change", () => {
      filterUnpurchased = unpurchasedCheck.checked;
      rerender();
    });
  }

  // Ensure correct list is showing
  if (currentView === "tracks") swapList(container, albums, tracks);
};

const swapList = (
  container: HTMLElement,
  albums: readonly AlbumAggregate[],
  tracks: readonly TrackAggregate[],
): void => {
  const existing = container.querySelector(".album-list, .track-list");
  if (existing) existing.remove();

  const list = currentView === "albums"
    ? renderAlbumList(albums, purchases, handleTogglePurchase)
    : renderTrackList(tracks);
  container.append(list);
};

// --- Handlers ---

const handleFiles = (files: FileList): void => {
  const promises = Array.from(files)
    .filter((f) => f.name.endsWith(".json"))
    .map((f) => {
      fileNames.push(f.name);
      return f.text().then((t) => JSON.parse(t));
    });

  Promise.all(promises).then((jsons) => {
    rawFiles = rawFiles.concat(jsons);
    const landing = app.querySelector(".landing");
    if (landing) addFileNames(landing as HTMLElement, fileNames);
  });
};

const handleAnalyze = (): void => {
  allRecords = filterMusicStreams(parseStreamingFiles(rawFiles));
  allTracks = aggregateTracks(allRecords);
  allAlbums = aggregateAlbums(allTracks);
  const artists = aggregateArtists(allAlbums);
  stats = computeStats(allTracks, allAlbums, artists, allRecords.length);
  rerender();
};

const handleTogglePurchase = (albumKey: string): void => {
  purchases = togglePurchased(purchases, albumKey);
  savePurchases(purchases);
  rerender();
};

const handleExport = (): void => {
  downloadPurchases(purchases);
};

const handleImport = (file: File): void => {
  file.text().then((text) => {
    const imported = parsePurchaseFile(text);
    if (!imported) {
      alert("Invalid purchase file.");
      return;
    }
    purchases = mergePurchases(purchases, imported);
    savePurchases(purchases);
    rerender();
  });
};

// --- Init ---

const init = (): void => {
  const landing = renderLanding(handleFiles, handleAnalyze);
  app.append(landing);
};

init();
