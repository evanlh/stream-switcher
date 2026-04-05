import { describe, it, expect } from "vitest";
import { qobuzUrl, amazonUrl, bandcampUrl, buildPurchaseLinks } from "../src/lookup";

describe("search URL construction", () => {
  it("builds Qobuz search URL", () => {
    const url = qobuzUrl("Burial", "Untrue");
    expect(url).toBe("https://www.qobuz.com/us-en/search?q=Burial%20Untrue");
  });

  it("builds Amazon search URL", () => {
    const url = amazonUrl("Burial", "Untrue");
    expect(url).toBe("https://www.amazon.com/s?k=Burial%20Untrue&i=digital-music");
  });

  it("builds Bandcamp search URL", () => {
    const url = bandcampUrl("Burial", "Untrue");
    expect(url).toBe("https://bandcamp.com/search?q=Burial%20Untrue");
  });

  it("encodes special characters", () => {
    const url = qobuzUrl("Björk", "Homogenic");
    expect(url).toContain("Bj%C3%B6rk");
  });
});

describe("buildPurchaseLinks", () => {
  it("builds links without iTunes result", () => {
    const links = buildPurchaseLinks("Burial", "Untrue", null);
    expect(links.apple).toBeNull();
    expect(links.artworkUrl).toBeNull();
    expect(links.qobuz).toContain("qobuz.com");
    expect(links.bandcamp).toContain("bandcamp.com");
  });

  it("builds links with iTunes result", () => {
    const links = buildPurchaseLinks("Burial", "Untrue", {
      artworkUrl100: "https://example.com/100x100bb.jpg",
      collectionViewUrl: "https://music.apple.com/album/123",
      collectionName: "Untrue",
      artistName: "Burial",
    });
    expect(links.apple).toBe("https://music.apple.com/album/123?app=itunes");
    expect(links.artworkUrl).toBe("https://example.com/600x600bb.jpg");
  });
});
