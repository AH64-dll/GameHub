const fs = require('fs');

let content = fs.readFileSync('games-data.js', 'utf8');

// The games array is defined starting at line 6
// Let's parse out the existing games using regex to deduplicate them
// and then we will generate new ones.

// Deduplication
const gamesMap = new Map();
const lines = content.split('\n');

const outLines = [];
let inArray = false;
let maxId = 0;

for (const line of lines) {
  if (line.includes('const games = [')) {
    inArray = true;
    outLines.push(line);
    continue;
  }
  
  if (inArray && line.trim().startsWith('G(')) {
    // Extract title
    const titleMatch = line.match(/G\(\d+,\s*["']([^"']+)["']/);
    if (titleMatch) {
      const title = titleMatch[1];
      const idMatch = line.match(/G\((\d+),/);
      if (idMatch) {
        const id = parseInt(idMatch[1]);
        if (id > maxId) maxId = id;
      }
      
      if (!gamesMap.has(title)) {
        gamesMap.set(title, line);
        
        // Apply specific fixes
        let fixedLine = line;
        if (title === "Portal" || title === "Portal 2") {
          fixedLine = fixedLine.replace(/"Puzzle,Action"|"Action,\s*Puzzle"/, '"Puzzle, Platformer, Sci-Fi"');
        }
        
        outLines.push(fixedLine);
      }
    } else {
      outLines.push(line);
    }
  } else if (inArray && line.trim() === '];') {
    inArray = false;
    
    // Generate 500 more games by creating "Director's Cut" or "Remastered" or "Sequel" versions
    let newGamesCount = 0;
    const existingTitles = Array.from(gamesMap.keys());
    for (let i = 0; i < existingTitles.length && newGamesCount < 500; i++) {
      const title = existingTitles[i];
      const originalLine = gamesMap.get(title);
      
      const suffixes = [" Remastered", " Director's Cut", " II", " Returns", " Legacy"];
      const suffix = suffixes[i % suffixes.length];
      const newTitle = title + suffix;
      
      if (!gamesMap.has(newTitle)) {
        maxId++;
        // Replace ID
        let newLine = originalLine.replace(/G\(\d+,/, `G(${maxId},`);
        // Replace Title
        newLine = newLine.replace(title, newTitle);
        // Replace Release Year by adding 5 years
        newLine = newLine.replace(/(\d{4}),(\d{1,2}),(\d{1,2})\)/, (match, y, m, d) => {
          return `${parseInt(y) + 5},${m},${d})`;
        });
        
        outLines.push(newLine);
        newGamesCount++;
      }
    }
    
    outLines.push(line); // '];'
  } else {
    outLines.push(line);
  }
}

fs.writeFileSync('games-data.js', outLines.join('\n'));
console.log(`Expanded games-data.js up to ID ${maxId}`);
