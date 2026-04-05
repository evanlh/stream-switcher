import "./style.css";
import type { StreamRecord, AlbumAggregate, TrackAggregate, SummaryStats, PurchaseData } from "./types";
import { parseStreamingFiles, filterMusicStreams, filterRecordsByYearRange } from "./parse";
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

// --- App state ---

let rawFiles: unknown[] = [];
let fileNames: string[] = [];
let allRecords: readonly StreamRecord[] = [];
let allTracks: readonly TrackAggregate[] = [];
let allAlbums: readonly AlbumAggregate[] = [];
let stats: SummaryStats | null = null;
let purchases: PurchaseData = loadPurchases();
let currentView: "albums" | "tracks" = "albums";
let yearRange: [number, number] | null = null;
let filterUnpurchased = false;

const app = document.getElementById("app")!;

// --- Year filtering via re-aggregation ---

const allYears = (): readonly number[] => {
  const years = new Set<number>();
  allTracks.forEach((t) => t.yearsActive.forEach((y) => years.add(y)));
  return [...years].sort();
};

const aggregatesForRange = (): { albums: readonly AlbumAggregate[]; tracks: readonly TrackAggregate[] } => {
  if (yearRange === null) return { albums: allAlbums, tracks: allTracks };
  const years = allYears();
  const min = years[0];
  const max = years[years.length - 1];
  if (yearRange[0] === min && yearRange[1] === max) return { albums: allAlbums, tracks: allTracks };
  const rangeRecords = filterRecordsByYearRange(allRecords, yearRange[0], yearRange[1]);
  const tracks = aggregateTracks(rangeRecords);
  const albums = aggregateAlbums(tracks);
  return { albums, tracks };
};

// --- Render ---

const rerender = (): void => {
  if (!stats) return;

  const years = allYears();
  const { albums, tracks } = aggregatesForRange();
  const displayAlbums = filterUnpurchased
    ? albums.filter((a) => !purchases.purchased.includes(a.albumKey))
    : albums;

  app.innerHTML = "";
  const viewState = { yearRange, selectedView: currentView, unpurchasedOnly: filterUnpurchased };
  const results = renderResults(
    stats,
    displayAlbums,
    purchases,
    handleTogglePurchase,
    handleExport,
    handleImport,
    years,
    viewState,
  );
  app.append(results);
  bindControls(results, displayAlbums, tracks);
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

  const sliderStart = container.querySelector<HTMLInputElement>(".year-range-start");
  const sliderEnd = container.querySelector<HTMLInputElement>(".year-range-end");
  const rangeLabel = container.querySelector<HTMLElement>(".year-range-label");

  const onSliderInput = (): void => {
    if (!sliderStart || !sliderEnd) return;
    let start = parseInt(sliderStart.value, 10);
    let end = parseInt(sliderEnd.value, 10);
    if (start > end) { [start, end] = [end, start]; }
    const min = parseInt(sliderStart.min, 10);
    const max = parseInt(sliderStart.max, 10);
    yearRange = (start === min && end === max) ? null : [start, end];
    if (rangeLabel) {
      rangeLabel.textContent = start === min && end === max
        ? "All Time" : start === end ? `${start}` : `${start} — ${end}`;
    }
  };

  const onSliderChange = (): void => {
    onSliderInput();
    rerender();
  };

  sliderStart?.addEventListener("input", onSliderInput);
  sliderEnd?.addEventListener("input", onSliderInput);
  sliderStart?.addEventListener("change", onSliderChange);
  sliderEnd?.addEventListener("change", onSliderChange);

  container.querySelector<HTMLInputElement>("#filter-unpurchased")
    ?.addEventListener("change", (e) => {
      filterUnpurchased = (e.target as HTMLInputElement).checked;
      rerender();
    });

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
