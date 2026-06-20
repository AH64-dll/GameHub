# Scrape Backloggd Games

**Goal:** Extract popular game metadata from Backloggd to populate the GameHub platform with at least 1000 games.

**Inputs:**
- Target URL: `https://backloggd.com/games/lib/popular?page={page}`
- Number of pages to scrape: ~20-30 (to get ~1000 games).

**Outputs:**
- JSON file `.tmp/scraped_games.json` containing scraped game objects.
- Python script outputs logs to stdout.

**Tool:**
- `execution/scrape_games.py`

**Data Extraction Requirements:**
For each game card on the list page:
1. Extract title.
2. Extract cover image URL.
3. Fetch the game detail page for descriptions, genres, release date, developer, publisher, and platform.
4. Normalize genres into GameHub's supported genre map.
5. Store in a structure matching the `G()` function in `games-data.js`.

**Edge Cases:**
- Rate limiting: Use `time.sleep()` to avoid hitting Cloudflare blocks.
- Missing data: Handle missing fields gracefully. Default `averageRating` to a random high value or fetch from Backloggd if easily available.
- Duplicates: Check against existing `games-data.js` titles before adding.
