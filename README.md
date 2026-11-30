# World//Zero Cosmetic Wiki

A fast, static wiki for every World//Zero cosmetic (4,467 items) — mounts, auras, weapon skins, accessories, costumes, titles, emotes and booths.
Pure HTML/CSS/JS, no build step, so it runs on GitHub Pages as-is.

## Features
- Home page with animated hero, category tiles, newly-added items, event & source browsing
- Category / event / "Newly Added" pages with filters (category, type, event, how to get, year, has preview) and sorting (name, year, price, rarest drop)
- Grid and table views, infinite scroll
- Instant search with suggestions (press `/` anywhere)
- Shareable item pages (`#/item/<name>`) with an info box, preview image and related items
- Mobile friendly, respects reduced-motion

## Host on GitHub Pages
1. Create a new repo and upload everything in this folder (keep `index.html` at the root).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. Your site will be live at `https://<username>.github.io/<repo>/` in a minute or two.

## Run locally
Browsers block `fetch()` from `file://`, so serve the folder:
```
python -m http.server 8000
```
then open http://localhost:8000.

## Updating the data
All items live in `data/items.json`. Each entry:
| key | meaning |
|---|---|
| `k` | URL slug (unique) |
| `n` / `id` | name / in-game ID |
| `c` / `t` | category / sub-type (Wings, Scythe, Dragon…) |
| `e` / `s` | event-group / section-chest |
| `y` / `h` / `p` | year / how to get / price or drop chance |
| `no` | source notes |
| `l` / `i` | preview link / image base used for thumbnails |
| `new` | `1` shows a NEW badge |

Credits: data and preview links from the community *World//Zero Cosmetic Catalog* (Document Manager: thatdogyah and contributors). Fan-made; not affiliated with the game's developers.
