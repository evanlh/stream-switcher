import { describe, it, expect } from "vitest";
import {
  togglePurchased,
  isPurchased,
  mergePurchases,
  exportPurchasesJson,
  parsePurchaseFile,
} from "../src/purchases";
import type { PurchaseData } from "../src/types";

const emptyData: PurchaseData = { version: 1, purchased: [] };

const withTwo: PurchaseData = {
  version: 1,
  purchased: ["artist a|||album x", "artist b|||album y"],
};

describe("togglePurchased", () => {
  it("adds album when not purchased", () => {
    const result = togglePurchased(emptyData, "artist a|||album x");
    expect(result.purchased).toContain("artist a|||album x");
  });

  it("removes album when already purchased", () => {
    const result = togglePurchased(withTwo, "artist a|||album x");
    expect(result.purchased).not.toContain("artist a|||album x");
    expect(result.purchased).toContain("artist b|||album y");
  });
});

describe("isPurchased", () => {
  it("returns true for purchased album", () => {
    expect(isPurchased(withTwo, "artist a|||album x")).toBe(true);
  });

  it("returns false for unpurchased album", () => {
    expect(isPurchased(withTwo, "artist c|||album z")).toBe(false);
  });
});

describe("mergePurchases", () => {
  it("unions two purchase lists", () => {
    const a: PurchaseData = { version: 1, purchased: ["key1", "key2"] };
    const b: PurchaseData = { version: 1, purchased: ["key2", "key3"] };
    const result = mergePurchases(a, b);
    expect([...result.purchased].sort()).toEqual(["key1", "key2", "key3"]);
  });

  it("handles empty lists", () => {
    const result = mergePurchases(emptyData, withTwo);
    expect(result.purchased).toEqual(withTwo.purchased);
  });
});

describe("export/import round-trip", () => {
  it("exports and re-imports correctly", () => {
    const json = exportPurchasesJson(withTwo);
    const parsed = parsePurchaseFile(json);
    expect(parsed).toEqual(withTwo);
  });

  it("returns null for invalid JSON", () => {
    expect(parsePurchaseFile("not json")).toBeNull();
  });

  it("returns null for JSON without purchased array", () => {
    expect(parsePurchaseFile('{"foo": "bar"}')).toBeNull();
  });
});
