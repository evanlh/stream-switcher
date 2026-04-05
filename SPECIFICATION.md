# Stream Switcher — Specification

## 1. Overview
A purely client-side TypeScript webapp that:
- Accepts Spotify Extended Streaming History JSON files via drag-and-drop
- Parses and aggregates listening data (music only, filtering out podcasts/audiobooks/videos)
- Displays summary statistics highlighting loyal artist relationships and estimated lifetime spend
- Provides ranked, filterable lists of albums and tracks
- On click, provides purchase/search links for Qobuz, Apple Music/iTunes, Amazon Music, and Bandcamp

## 2. Tech Stack
- **Bundler**: Vite (fast dev server, ES modules, simple config)
- **Language**: TypeScript (strict mode, no framework — keep it simple)
- **Sourcemaps**: Enabled in both dev and production builds for TS debugging
- **Testing**: Vitest (pairs with Vite, fast, compatible API, native TS support)
- **Styling**: Single CSS file, minimal/functional design
- **No backend**: All processing happens in-browser

## 3. Data Format (Input)
Spotify Extended Streaming History JSON files. Each file is an array of stream records:
```json
{
  "ts": "2026-01-28T08:00:55Z",
  "platform": "ios",
  "ms_played": 184570,
  "conn_country": "NL",
  "ip_addr": "89.200.37.149",
  "master_metadata_track_name": "Gush - Remix",
  "master_metadata_album_artist_name": "Kaitlyn Aurelia Smith",
  "master_metadata_album_album_name": "Gush",
  "spotify_track_uri": "spotify:track:7aweRwvgXdjpXAcOb1p1fS",
  "episode_name": null,
  "episode_show_name": null,
  "spotify_episode_uri": null,
  "audiobook_title": null,
  "audiobook_uri": null,
  "audiobook_chapter_uri": null,
  "audiobook_chapter_title": null,
  "reason_start": "playbtn",
  "reason_end": "trackdone",
  "shuffle": false,
  "skipped": false,
  "offline": false,
  "offline_timestamp": 1769587068,
  "incognito_mode": false
}
```

There are also `Streaming_History_Video_*.json` files with the same schema — these should be loaded too (the music-only filter will handle non-music records).

## 4. Data Processing

### 4.1 Filtering
- **Music only**: Discard records where `episode_name`, `episode_show_name`, `spotify_episode_uri`, `audiobook_title`, `audiobook_uri`, `audiobook_chapter_uri`, or `audiobook_chapter_title` is non-null
- **Minimum play threshold**: Discard records where `ms_played < 30000` (30 seconds)
- **Null metadata**: Discard records where `master_metadata_track_name` is null

### 4.2 Normalization
- **Album name normalization**: Case-insensitive grouping. Key albums by `lowercase(artist) + "|||" + lowercase(album_name)` to handle casing inconsistencies (e.g., "Gush" vs "GUSH"). Display the most frequently occurring casing variant.
- **Track identity**: Key tracks by `spotify_track_uri` when available, falling back to `lowercase(artist) + "|||" + lowercase(album) + "|||" + lowercase(track_name)`

### 4.3 Aggregation
Build the following data structures from the filtered/normalized stream records:

**Per-Track**:
- `trackName`, `artistName`, `albumName` (display variants)
- `spotifyUri`
- `totalPlays` (count of streams)
- `totalMsPlayed`
- `yearsActive` (set of calendar years with plays)
- `firstPlayed`, `lastPlayed` (timestamps)

**Per-Album**:
- `albumName`, `artistName` (display variants)
- `tracks` (list of track aggregates)
- `totalPlays` (sum of track plays)
- `totalMsPlayed`
- `yearsActive` (union of track years)
- `firstPlayed`, `lastPlayed`

**Per-Artist**:
- `artistName`
- `albums` (list of album aggregates)
- `totalPlays`, `totalMsPlayed`
- `yearsActive`
- `distinctAlbumCount`

## 5. Summary Statistics

Displayed at the top of the page after data import:

| Statistic | Calculation |
|---|---|
| **Date range** | Earliest `ts` to latest `ts` |
| **Total streams** | Count of filtered records |
| **Total listening time** | Sum of `ms_played`, displayed as hours/days |
| **Unique artists** | Count of distinct artists |
| **Unique albums** | Count of distinct albums |
| **Unique tracks** | Count of distinct tracks |
| **Loyal artists** | Artists with plays spanning 3+ calendar years |
| **Loyal albums** | Albums with plays spanning 3+ calendar years |
| **Est. lifetime Spotify spend** | See section 5.1 |
| **Cost per loyal album** | `lifetime_spend / loyal_album_count` |
| **Est. artist earnings (streaming)** | See section 5.1.1 |
| **Est. artist earnings (if purchased)** | See section 5.1.1 |

### 5.1 Lifetime Spend Estimation
- Derive subscription start from the earliest stream timestamp
- Derive end date from the latest stream timestamp
- Count the number of months in that range
- Multiply by $10.99/month (Spotify Individual tier, US pricing as a reasonable default)
- Display as total and as monthly average
- Note: This is an estimate — actual pricing varied over time and by region/tier

### 5.1.1 Artist Revenue Comparison
Estimate how much more artists would have earned if the listener had purchased albums instead of streaming:

- **Spotify artist payout**: ~$0.004 per stream on average. Spotify pays ~70% of revenue to rights holders, but after label/distributor cuts, artists typically see 15-25% of that.
- **Purchase artist payout**: Varies by platform and label deal:
  - **Bandcamp** (independent): Artist receives ~82% after Bandcamp's 15% cut and payment processing (~3%). Best case for artists.
  - **iTunes/digital** (independent via distributor): Artist receives ~81% of sale price.
  - **iTunes/digital** (label-signed): Artist receives ~10-20% of sale price after label and Apple's 30% cut.
  - **Reasonable estimate**: Use **$7 per $10 album** as the blended artist take across platforms (weighted toward independent/direct sales, since that's the audience for this tool).
- **Calculation**: `loyal_album_count * $10` (estimated purchase price per album) = total hypothetical purchase spend. `loyal_album_count * $7` = estimated artist earnings from purchases.
- **Display**: "If you'd bought your **N loyal albums** at ~$10 each, artists would have earned an estimated **$X** — compared to an estimated **$Y** from your streams."

Note: Streaming payouts are notoriously opaque and vary by country, label deal, and total platform streams. These are rough estimates to illustrate the ownership vs. rental tradeoff.

### 5.2 "Loyalty Highlight" Callout
A prominent callout box:
> "You have **N loyal artists** (listened across 3+ years) spanning **M albums**.
> At an estimated **$X** lifetime Spotify spend, that's **$Y per loyal album** —
> you could have owned them all outright.
> If you'd bought those albums, artists would have earned ~**$Z** instead of ~**$W** from streaming."

This is the emotional core of the app — making the case for ownership over rental, both for the listener's wallet and for artist support.

## 6. Ranked List Views

### 6.1 Layout
Below the summary statistics, a scrollable list with:
- **Toggle**: "Albums" | "Tracks" (default: Albums)
- **Year filter**: Dropdown with "All Time" + each calendar year present in data
- The list re-sorts/re-filters when toggle or year filter changes

### 6.2 Album View
Each row shows:
- Album artwork placeholder (colored square derived from album name hash)
- Album name
- Artist name
- Total plays
- Distinct tracks played
- Total listening time (formatted)
- Years active (e.g., "2015-2024")

Sorted by **album score** descending: `sqrt(distinctTracksPlayed * totalPlays)` — the geometric mean of breadth (how many tracks from the album the user engaged with) and depth (total play count). This prevents albums with a single heavily-replayed track from outranking albums the user listened to broadly. An album with 8 tracks played 10× each (score 25.3) ranks above an album with 1 track played 100× (score 10.0).

### 6.3 Track View
Each row shows:
- Track name
- Artist name
- Album name
- Total plays
- Total listening time
- First/last played

Sorted by total plays descending (no breadth dimension for individual tracks).

### 6.4 Year Filtering
When a year is selected:
- Only include streams from that calendar year
- Recalculate play counts and sort order for that year
- Summary statistics at top do NOT change (they always reflect all data)

## 7. Expanded Row: Purchase Links

When a user clicks a row in the ranked list:

### 7.1 Resolution Strategy
Client-side lookup using the **iTunes Search API** (via JSONP — no CORS issues, no auth needed):
- Search: `https://itunes.apple.com/search?term={artist}+{album}&media=music&entity=album&limit=5&callback={cb}`
- Rate limit: ~20 requests/minute
- Returns: album metadata, artwork URL, Apple Music/iTunes link

For other platforms, construct search URLs directly (no API needed):
- **Qobuz**: `https://www.qobuz.com/us-en/search?q={artist}+{album}`
- **Amazon Music**: `https://www.amazon.com/s?k={artist}+{album}&i=digital-music`
- **Bandcamp**: `https://bandcamp.com/search?q={artist}+{album}`

### 7.2 Expanded Row UI
When expanded, the row shows:
- **iTunes artwork** (from iTunes Search API result, replacing the placeholder)
- **Purchase/streaming links** as icon buttons:
  - Qobuz (purchase priority — this is about buying music)
  - Apple Music / iTunes Store (direct link from iTunes Search API)
  - Amazon Music
  - Bandcamp
- **Loading state**: Show spinner while iTunes API resolves
- **Error state**: If iTunes lookup fails, show direct search links for all platforms
- **Caching**: Cache API results in a `Map` keyed by album to avoid redundant requests

### 7.3 Rate Limiting
- Queue iTunes API requests and process max 20/minute
- If the user expands rows faster than limits allow, queue and show "Loading..." state
- Consider pre-fetching the top 10-20 albums in background after initial data load

## 8. UX Flow

### 8.1 Landing Page
1. Header: App name and brief description
2. Instructions:
   - "Go to your Spotify Account Privacy page"
   - "Request your Extended Streaming History"
   - "Wait for the email (can take up to 30 days)"
   - "Download and unzip the data package"
   - "Drag the JSON files below"
3. Drop zone: Large dashed-border area accepting `.json` files
   - Accept multiple files at once
   - Show file names as they're added
   - "Analyze" button to process

### 8.2 After Import
- Drop zone collapses
- Summary statistics appear with the loyalty callout
- Ranked list renders below
- Toggle and year filter controls appear

### 8.3 Privacy Note
Prominent note: "Your data never leaves your browser. Everything is processed locally."

### 8.4 Purchase Tracking

Users work through their loyal albums list over days/weeks, purchasing albums on external platforms. Purchase tracking lets them mark albums as bought and persist that state across sessions and devices.

#### 8.4.1 Data Shape

A JSON object using the same album key from Section 4.2 (`lowercase(artist) + "|||" + lowercase(album)`):

```json
{
  "version": 1,
  "purchased": [
    "kaitlyn aurelia smith|||gush",
    "burial|||untrue"
  ]
}
```

The `version` field allows future schema migration.

#### 8.4.2 Persistence Layers

1. **localStorage** (automatic): Write on every mark/unmark. Read on page load. Key: `stream-switcher-purchases`. Zero-friction — works across reloads with no user action.
2. **JSON file export**: "Export purchases" button downloads the above JSON. Users can back it up, move to another machine, or share between browsers.
3. **JSON file import**: "Import purchases" button accepts a `.json` purchase file. Merge strategy: **union** — if an album is marked purchased in either the existing state or the import, keep it.

Why not IndexedDB, File System Access API, etc.?
- **IndexedDB**: Overkill for a flat list of ~hundreds of string keys. localStorage's 5MB limit is more than sufficient.
- **File System Access API**: Chromium-only. Breaks the "works everywhere" goal.
- **Service Worker / Cache API**: Wrong tool — designed for offline app shells, not user data.

#### 8.4.3 UI Changes

- **Album row checkbox**: Each album row in the ranked list (Section 6.2) gets a checkbox/toggle for "Purchased." Checking it immediately persists to localStorage.
- **Summary stat**: Section 5 adds "**N / M loyal albums purchased**" with a progress bar.
- **Filter**: The album list filter (Section 6.1) adds "Show unpurchased only" to focus on what's left to buy.
- **Export/Import buttons**: Header area gets "Export purchases" and "Import purchases" buttons, visible after data import.

## 9. File Structure
```
stream-switcher/
├── index.html
├── vite.config.ts
├── tsconfig.json             # Strict mode, sourcemaps enabled
├── package.json
├── src/
│   ├── main.ts               # Entry point, wires up UI
│   ├── types.ts              # Shared type definitions (StreamRecord, TrackAggregate, etc.)
│   ├── parse.ts              # JSON parsing, filtering, normalization
│   ├── aggregate.ts          # Build per-track/album/artist aggregates
│   ├── stats.ts              # Summary statistics calculations
│   ├── lookup.ts             # iTunes Search API integration + search URL construction
│   ├── purchases.ts          # Purchase state: localStorage read/write, JSON export/import, merge
│   ├── render.ts             # DOM rendering functions
│   └── style.css             # Styles
├── test/
│   ├── fixtures.ts           # Shared test fixtures derived from real data shape
│   ├── parse.test.ts
│   ├── aggregate.test.ts
│   ├── stats.test.ts
│   ├── lookup.test.ts
│   └── purchases.test.ts
├── data/                     # Git-ignored, user's data files
│   └── Spotify Extended Streaming History/
└── SPECIFICATION.md
```

## 10. Open Questions / Future Work
- **Other Spotify data files**: The user mentioned waiting on additional files. The architecture should accommodate new file types by adding parsers.
- **Bandcamp API**: No public API exists; we link to search results.
- **Export functionality**: Purchases are exportable as JSON (Section 8.4). A future enhancement could export the full loyal albums list as CSV for use with other tools.
- **Odesli / song.link integration**: Could be added later for direct cross-platform links, but adds a rate-limited third-party dependency. Search URLs work fine for now.

## 11. Verification / Testing Strategy

### 11.1 Test-Driven Development (TDD)
Development follows TDD: write failing tests first, then implement to make them pass. Each module (`parse`, `aggregate`, `stats`, `lookup`) should have tests written before implementation code.

### 11.2 Test Fixtures
Fixtures should be derived from the actual data shape in `data/Spotify Extended Streaming History/`. The real files include fields like `ip_addr`, `offline_timestamp`, `audiobook_uri`, `audiobook_chapter_uri`, and `audiobook_chapter_title` — fixtures must reflect these. Create a small set of representative records covering:
- Normal music streams (varying `ms_played`, different artists/albums)
- Podcast/audiobook records (non-null `episode_name`, `audiobook_title`, etc.) to verify filtering
- Edge cases: null `master_metadata_track_name`, `ms_played < 30000`, duplicate album names with different casing
- Records spanning multiple calendar years to test loyalty calculations

### 11.3 Test Coverage
- **Unit tests** (Vitest): Test `parse`, `aggregate`, `stats`, and `lookup` modules with fixture data
- **Manual testing**: Load actual Spotify data files, verify summary stats, click through expanded rows
- **API integration**: Test iTunes JSONP with real queries in browser console
