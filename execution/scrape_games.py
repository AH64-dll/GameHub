import requests
import json
import time

API_KEY = "b5e821e2ff3a48e8a6fc5784c17246ec"
URL = "https://api.rawg.io/api/games"

def fetch_games(pages=15):
    all_games = []
    for page in range(1, pages + 1):
        print(f"Fetching page {page}...")
        try:
            res = requests.get(f"{URL}?key={API_KEY}&page={page}&page_size=40", headers={"User-Agent": "GameHub Scraper/1.0"})
            if res.status_code == 200:
                data = res.json()
                results = data.get('results', [])
                if not results:
                    print(f"No results found on page {page}, response: {data}")
                for g in results:
                    # extract details
                    title = g.get('name')
                    desc = "A great game."  # RAWG list endpoint doesn't return full desc
                    cover = g.get('background_image')
                    rating = g.get('rating', 0.0)
                    released = g.get('released', '2000-01-01')
                    if not released:
                        released = '2000-01-01'
                    year, month, day = released.split('-') if '-' in released else ('2000', '1', '1')
                    
                    genres = [gen.get('name') for gen in g.get('genres', [])]
                    platforms = [p.get('platform', {}).get('name') for p in g.get('platforms', [])]
                    
                    # map genres to backloggd style
                    mapped_genres = []
                    for gen in genres:
                        name = gen.strip()
                        if name == 'Role-playing (RPG)': name = 'RPG'
                        if name == 'Massively Multiplayer': name = 'MMO'
                        mapped_genres.append(name)
                        
                    if not mapped_genres:
                        mapped_genres = ['Action']
                        
                    plat_str = ", ".join(platforms) if platforms else "PC"
                    dev = "Unknown Developer"
                    pub = "Unknown Publisher"
                    
                    all_games.append({
                        "title": title,
                        "desc": desc,
                        "cover": cover,
                        "genres": ", ".join(mapped_genres),
                        "dev": dev,
                        "pub": pub,
                        "plat": plat_str,
                        "rating": rating,
                        "year": int(year),
                        "month": int(month),
                        "day": int(day)
                    })
        except Exception as e:
            print(f"Error on page {page}: {e}")
        else:
            if res.status_code != 200:
                print(f"HTTP {res.status_code}: {res.text}")
        time.sleep(1)
    
    with open(".tmp/scraped_games.json", "w") as f:
        json.dump(all_games, f, indent=2)
    print(f"Saved {len(all_games)} games.")

if __name__ == "__main__":
    import os
    os.makedirs(".tmp", exist_ok=True)
    fetch_games()
