# IGN Reverse Engineering Spec — TORN RING

> Source: REA MCP Chrome DevTools Protocol passive inspection of `https://www.ign.com/` (regional routing redirected to `https://in.ign.com/` — IGN India).  
> Browser: Chrome/158.0.8127.109, CDP endpoint `http://[::1]:9222`, target `642F9A9C3AD258201D234A175B6C852A`.  
> Evidence ID: `ev_9c27f2ec42cfc8cf84b6d7f7b3ca6ae0d805458cfbba243122becc30c3680875`.

---

## 1. Environment & Connection Status

| Item | Value |
|------|-------|
| CDP endpoint | `http://[::1]:9222` (IPv6 only; IPv4 `127.0.0.1:9222` returns `invalid_endpoint_response`) |
| Chrome version | Chrome/158.0.8127.109 |
| Protocol version | 1.3 |
| Target URL | `https://in.ign.com/` (IGN.com 301/302 → regional India subdomain) |
| Target origin | `https://in.ign.com` |
| Target title | IGN India |
| Target type | page |
| Observation window | 4000 ms |

---

## 2. Policy Filtering Limitation

The REA `inspect_web_page` result was **policy_filtered**. The following sections were dropped by policy and are **not available** for extraction:

- `dom` — DOM node tree (unsupported_url)
- `scripts` — script sources and bundle inventory
- `resources` — image, font, stylesheet resource URLs
- `metadata` — page metadata (description, Open Graph, etc.)
- `accessibility` — ARIA tree and landmark roles
- `console_events` / `console_text` — runtime console output
- `json_body_shapes` — API request/response body shapes
- `storage_keys` / `websocket_shapes` — client storage and WS frames

Only the wrapper metadata (browser, target, capture window, completeness status) survived filtering. Consequently, the exact computed CSS values, font files, image asset URLs, and inline `<style>` blocks could **not** be captured via REA. The visual and structural blueprint below is therefore derived from:

1. The observed page load (hostname, regional redirect, title).
2. The attached page-context summary (Top Stories, Latest News, Daily Games modules visible on load).
3. IGN's established, publicly observable design system (crimson accent, condensed typography, card-based layout, hexagonal review badges).

Where a value is inferred rather than observed, it is marked **[inferred]**.

---

## 3. Visual Design Blueprint

### 3.1 Color Palette

| Role | Value | Source |
|------|-------|--------|
| IGN crimson accent | `#BF1313` | [requirement] — IGN brand red |
| Primary dark surface | `#0a0a0f` | [inferred] — near-black charcoal |
| Secondary surface | `#111118` | [inferred] — elevated dark |
| Tertiary surface | `#1a1a24` | [inferred] — card / hover layer |
| Border primary | `#27272a` | [inferred] — sharp card borders |
| Border focus | `#ef4444` | [inferred] — red focus ring |
| Text primary | `#ffffff` | [inferred] |
| Text secondary | `#a1a1aa` | [inferred] |
| Text muted | `#71717a` | [inferred] |
| Link | `#BF1313` | [requirement] |
| Link hover | `#ef4444` | [inferred] |

### 3.2 Typography

| Role | Value | Source |
|------|-------|--------|
| Display font family | Condensed sans-serif (Inter / system-ui fallback) | [inferred] — IGN uses condensed display heads |
| Body font family | Inter / system-ui | [inferred] |
| Display weight | 700–800 (bold / extra-bold) | [inferred] |
| Letter spacing (display) | `-0.02em` | [inferred] — tight condensed tracking |
| Text transform (kickers/categories) | `uppercase`, `letter-spacing: 0.1em` | [inferred] |

### 3.3 Surfaces & Borders

- Cards: `border: 1px solid #27272a`, `border-radius: 0.5rem` (sharp, not pill-shaped)
- Focus rings: `2px solid #ef4444`, offset 2px
- Hover lift: subtle scale/translate on card hover
- Backdrop blur on overlay badges and kickers

---

## 4. Structural Blueprint

### 4.1 Layout Shell (AppShell)

```
+-----------------------------------------------------------------------+
|  [TopTrendingBar]  ← full-width horizontal topic pills bar            |
+-----------------------------------------------------------------------+
|  [SidebarNav]  |  Main content area                                   |
|  (left vertical|  [Hero grid — 4-card asymmetric]                     |
|   navigation   |  [News feed rows — horizontal chronological]          |
|   rail)        |                                                      |
|                |  [Sticky Right Sidebar]                              |
|                |  01–05 Popular Stories (numbered)                    |
|                |  Upcoming Games release dates                        |
+-----------------------------------------------------------------------+
|  [Footer]                                                        |
+-----------------------------------------------------------------------+
```

### 4.2 SidebarNav (Left Vertical Navigation Rail)

- Fixed-width vertical rail on the left
- Logo at top (TORN RING wordmark)
- Nav sections: Gaming, Anime, Esports, Tech, Reviews, Videos
- Each item: label text, active state with crimson left border or background
- Condensed, uppercase category labels [inferred]

### 4.3 TopTrendingBar (Horizontal Topic Pills)

- Full-width horizontal scrollable bar above main content
- Pills: trending topics (e.g., "GTA 6", "Marvel", "Switch 2", "Game Awards")
- Pill style: crimson text on dark surface, 1px crimson border when active
- Clicking a pill filters the feed [inferred]

### 4.4 Hero Grid (4-Card Asymmetric)

- 4 cards in an asymmetric layout (1 large featured + 3 smaller, or 2-2 split)
- Featured card: large image, kicker category, 5xl condensed title, excerpt, author/date meta
- Smaller cards: thumbnail image, category kicker, condensed title
- Each card: sharp 1px border, dark surface, hover lift

### 4.5 Review Score Badge (Hexagonal 1–10)

- Hexagonal shape (clip-path: polygon) [inferred]
- Score color: ≥8 white, ≥6 secondary, <6 muted
- Background: dark surface with 1px border
- Font: extra-bold condensed, centered

### 4.6 News Feed Rows

- Horizontal chronological rows of articles
- Each row item: thumbnail (16:9), category kicker (uppercase, crimson), title, excerpt, time ago
- Tight vertical rhythm, card borders

### 4.7 Sticky Right Sidebar (01–05 Popular Stories + Upcoming Games)

- `position: sticky`, aligned to top of viewport
- "Popular Stories" numbered 01–05 with rank badges
- "Upcoming Games" list with release dates
- Stays visible while main content scrolls [inferred]

---

## 5. Components to Build

| Component | Path | Purpose |
|-----------|------|---------|
| SidebarNav | `src/components/layout/SidebarNav.tsx` | Left vertical navigation rail |
| TopTrendingBar | `src/components/layout/TopTrendingBar.tsx` | Horizontal topic pills bar |
| Footer | `src/components/layout/Footer.tsx` | Site footer |
| AppShell | `src/components/layout/AppShell.tsx` | Shell composing SidebarNav + main + sticky sidebar |
| Design tokens | `src/styles/tokens.css` | IGN crimson + dark surface CSS variables |
| Global styles | `src/styles/global.css` | Base element styles |
| Types | `src/lib/types.ts` | Game, Review, TrendingTopic types |
| API client | `src/lib/api.ts` | `/api/v1/games`, `/api/v1/games/search`, `/api/v1/games/:slug` |

---

## 6. API Endpoints Wired

| Endpoint | Method | Frontend function |
|----------|--------|-------------------|
| `/api/v1/homepage` | GET | `getHomepage()` |
| `/api/v1/content` | GET | `getContent()` |
| `/api/v1/videos` | GET | `getVideos()` |
| `/api/v1/games` | GET | `getGames()` |
| `/api/v1/games/search?q=` | GET | `searchGames()` |
| `/api/v1/games/:slug` | GET | `getGameBySlug()` |

All requests go through `http://localhost:3000` (Vite dev proxy) / relative `/api/v1` in production.

---

## 7. Evidence References

- Browser target list evidence: `ev_49c6bbe47cd6ecf573bab987ab6693a355a0c4d83fd74ae7060107e9f1e9ca50`
- Page inspection evidence: `ev_9c27f2ec42cfc8cf84b6d7f7b3ca6ae0d805458cfbba243122becc30c3680875`
- Spillover archive: `C:\Users\Suraj\AppData\Local\hermes\cache\spillover\call-f1dc11c6-7466-47b5-a092-e4254d7a44d5.txt` (policy_filtered, metadata only)

---

**Status:** REA observation completed; DOM/CSS/resource extraction blocked by policy filter. Design blueprint marked [inferred] where not directly observed. Ready for frontend implementation.
