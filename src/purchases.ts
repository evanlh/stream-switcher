import type { PurchaseData } from "./types";

const STORAGE_KEY = "stream-switcher-purchases";
const CURRENT_VERSION = 1;

const empty = (): PurchaseData => ({ version: CURRENT_VERSION, purchased: [] });

// --- localStorage ---

export const loadPurchases = (): PurchaseData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as PurchaseData;
    return { version: parsed.version ?? CURRENT_VERSION, purchased: parsed.purchased ?? [] };
  } catch {
    return empty();
  }
};

export const savePurchases = (data: PurchaseData): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

// --- Toggle ---

export const togglePurchased = (data: PurchaseData, albumKey: string): PurchaseData => {
  const set = new Set(data.purchased);
  if (set.has(albumKey)) {
    set.delete(albumKey);
  } else {
    set.add(albumKey);
  }
  return { version: data.version, purchased: [...set] };
};

export const isPurchased = (data: PurchaseData, albumKey: string): boolean =>
  data.purchased.includes(albumKey);

// --- Merge (union) ---

export const mergePurchases = (a: PurchaseData, b: PurchaseData): PurchaseData => ({
  version: CURRENT_VERSION,
  purchased: [...new Set([...a.purchased, ...b.purchased])],
});

// --- Export ---

export const exportPurchasesJson = (data: PurchaseData): string =>
  JSON.stringify(data, null, 2);

export const downloadPurchases = (data: PurchaseData): void => {
  const blob = new Blob([exportPurchasesJson(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "stream-switcher-purchases.json";
  a.click();
  URL.revokeObjectURL(url);
};

// --- Import ---

export const parsePurchaseFile = (json: string): PurchaseData | null => {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed.purchased)) return null;
    return { version: parsed.version ?? CURRENT_VERSION, purchased: parsed.purchased };
  } catch {
    return null;
  }
};
