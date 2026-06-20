const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const gamesData = require('./games-data.js');

const path = require('path');

const app = express();
const PORT = process.env.PORT || 5001;
// Explicit allowlist — never default to wildcard.
// In dev, point this at the Vite dev server. In production, set it to
// your deployed front-end URL. Multiple origins can be comma-separated.
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5001';

const allowedOrigins = CORS_ORIGIN.split(',').map(s => s.trim());

const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

app.use(express.json());

// CORS only for API routes — static assets are same-origin and don't need it.
// Validate against the explicit allowlist; never blindly reflect.
app.use('/api', cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, origin);
    cb(null, false);
  },
  credentials: true,
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many login attempts. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { message: 'Too many requests. Slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', apiLimiter);

app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    if (!req.is('application/json') && req.headers['content-type']) {
      return res.status(400).json({ message: 'Content-Type must be application/json' });
    }
  }
  next();
});

app.use('/api/auth', authLimiter);

const users = [];
let nextUserId = 1;
let nextPostId = 1;
let nextCommentId = 1;
const posts = [];
const comments = [];
const votes = [];
const favorites = [];

// ── Social data ──────────────────────────────────────────────────────── //
const friendRequests = [];
let nextFriendRequestId = 1;
const friendships = [];
const messages = [];
let nextMessageId = 1;

// ── SSE (Server-Sent Events) ────────────────────────────────────────── //
const sseClients = new Map(); // userId -> Set<response>

function sseSend(userId, event, data) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  clients.forEach(res => {
    try { res.write(payload); } catch {}
  });
}

function sseBroadcastAll(event, data) {
  sseClients.forEach((clients) => {
    clients.forEach(res => {
      try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch {}
    });
  });
}

// ── Notifications ───────────────────────────────────────────────────── //
const notifications = [];
let nextNotificationId = 1;

function addNotification(type, fromUserId, toUserId, relatedId, message) {
  if (!toUserId) return;
  const n = {
    id: nextNotificationId++,
    type,
    userId: toUserId,
    fromUserId,
    relatedId: relatedId || null,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  };
  notifications.push(n);
  sseSend(toUserId, 'notification', n);
  sseSend(toUserId, 'unread', { count: notifications.filter(x => x.userId === toUserId && !x.read).length });
  return n;
}

let genres = [
  { id: 1, name: 'Action' },
  { id: 2, name: 'RPG' },
  { id: 3, name: 'Strategy' },
  { id: 4, name: 'Adventure' },
  { id: 5, name: 'Horror' },
  { id: 6, name: 'Platformer' },
  { id: 7, name: 'Simulation' },
  { id: 8, name: 'Indie' },
  { id: 9, name: 'Puzzle' },
  { id: 10, name: 'Open World' },
  { id: 11, name: 'Soulslike' },
  { id: 12, name: 'Hack and Slash' },
  { id: 13, name: 'Roguelike' },
  { id: 14, name: 'Metroidvania' },
  { id: 15, name: 'Sandbox' },
  { id: 16, name: 'Survival' },
  { id: 17, name: 'Stealth' },
  { id: 18, name: 'Story Rich' },
  { id: 19, name: 'Action RPG' },
  { id: 20, name: 'JRPG' },
  { id: 21, name: 'Racing' },
  { id: 22, name: 'Co-op' },
  { id: 23, name: 'Multiplayer' },
  { id: 24, name: 'Farming Sim' },
  { id: 25, name: 'Tactical' },
  { id: 26, name: 'Fighting' },
  { id: 27, name: 'Shooter' },
  { id: 28, name: 'Turn-Based' },
  { id: 29, name: 'Extraction' },
  { id: 30, name: 'Cozy' },
  { id: 31, name: 'Linear' },
  { id: 32, name: 'Exploration' },
  { id: 33, name: 'Physics-Based' },
  { id: 34, name: 'Deckbuilder' },
  { id: 35, name: 'Visual Novel' },
  { id: 36, name: 'Sports' },
  { id: 37, name: 'Rhythm' },
  { id: 38, name: 'Sci-Fi' },
  { id: 39, name: 'Fantasy' },
  { id: 40, name: 'Classic' },
  { id: 41, name: 'Retro' }
];

let nextGenreId = 42;

function getGenreId(name) {
  let found = genres.find(g => g.name.toLowerCase() === name.toLowerCase());
  if (!found) {
    // Dynamically create the genre so anything parsed from the data is supported
    found = { id: nextGenreId++, name: name.trim() };
    genres.push(found);
  }
  return found.id;
}

// Steam App ID lookup for major games (incomplete but covers most popular titles)
const STEAM_APP_IDS = {
  'DOOM (2016)': 379720,
  'DOOM Eternal': 782330,
  'Half-Life 2': 220,
  'Portal 2': 620,
  'The Witcher 3: Wild Hunt': 292030,
  'Skyrim': 489830,
  'Fallout 4': 377160,
  'Cyberpunk 2077': 1091500,
  'Elden Ring': 1245620,
  'Dark Souls 3': 374320,
  'Sekiro: Shadows Die Twice': 814380,
  'Red Dead Redemption 2': 1174180,
  'Grand Theft Auto V': 271590,
  'The Witcher': 20900,
  'The Witcher 2': 20920,
  'God of War (2018)': 1593500,
  'Hades': 1145360,
  'Stardew Valley': 413150,
  'Celeste': 504230,
  'Hollow Knight': 367520,
  'Undertale': 391540,
  'Cuphead': 268910,
  'Disco Elysium': 632470,
  'Baldur\'s Gate 3': 1086940,
  'Divinity: Original Sin 2': 435150,
  'Factorio': 427520,
  'Slay the Spire': 646570,
  'Subnautica': 264710,
  'Outer Wilds': 753640,
  'Darkest Dungeon': 262060,
  'RimWorld': 294100,
  'Cities: Skylines': 255710,
  'Planet Coaster': 493340,
  'Euro Truck Simulator 2': 227300,
  'Left 4 Dead 2': 550,
  'Team Fortress 2': 440,
  'Counter-Strike 2': 730,
  'Dota 2': 570,
  'Stellaris': 281990,
  'Crusader Kings III': 1158310,
  'Euro Truck Simulator 2': 227300,
  'American Truck Simulator': 270880,
  'Kerbal Space Program': 220200,
  'Prey (2017)': 480490,
  'Alien: Isolation': 214490,
  'Soma': 282140,
  'Amnesia: The Dark Descent': 57300,
  'The Evil Within': 268050,
  'Resident Evil 2 (2019)': 883710,
  'Resident Evil 3 Remake': 952060,
  'Resident Evil 4 Remake': 2050650,
  'Resident Evil 7: Biohazard': 418370,
  'Resident Evil Village': 1196590,
  'Dead Space (2023)': 1693980,
  'Control': 870780,
  'Alan Wake': 108710,
  'Alan Wake 2': 481510,
  'BioShock Infinite': 8870,
  'Borderlands 2': 49520,
  'Borderlands 3': 397540,
  'Titanfall 2': 1237970,
  'Apex Legends': 1172470,
  'Destiny 2': 1085660,
  'Monster Hunter: World': 582010,
  'Monster Hunter Rise': 1446780,
  'Persona 5 Royal': 901583,
  'Persona 4 Golden': 3018410,
  'Final Fantasy VII Remake': 1618330,
  'Final Fantasy VII Remake Rebirth': 3018620,
  'Final Fantasy XIV': 39210,
  'NieR: Automata': 524220,
  'Dragon Quest XI': 1295510,
  'Tales of Arise': 740130,
  'Scarlet Nexus': 775500,
  'Code Vein': 678960,
  'Ghost of Tsushima': 2215430,
  'Spider-Man (2018)': 1817070,
  'Spider-Man: Miles Morales': 1817190,
  'Return of the Obra Dinn': 653530,
  'Papers, Please': 239030,
  'Frostpunk': 323190,
  'This War of Mine': 282070,
  'Hotline Miami': 219150,
  'Hotline Miami 2': 274170,
  'Superhot': 322500,
  'Sifu': 2138710,
  'Disco Elysium: The Final Cut': 632470,
  'Pentiment': 1541770,
  'Hi-Fi Rush': 1817230,
  'Psychonauts 2': 607080,
  'Deathloop': 1149640,
  'Dishonored 2': 403640,
  'Dishonored': 205100,
  'Prey (2017)': 480490,
  'Wolfenstein: The New Order': 201810,
  'Wolfenstein II: The New Colossus': 612880,
  'Metro 2033': 43110,
  'Metro: Last Light': 43160,
  'Metro Exodus': 412020,
  'Middle-earth: Shadow of Mordor': 241930,
  'Middle-earth: Shadow of War': 356190,
  'Batman: Arkham Knight': 208650,
  'Mad Max': 234140,
  'Just Cause 3': 225540,
  'Just Cause 4': 517630,
  'Far Cry 3': 220240,
  'Far Cry 4': 298110,
  'Far Cry 5': 552520,
  'Assassin\'s Creed II': 33230,
  'Assassin\'s Creed IV: Black Flag': 242050,
  'Assassin\'s Creed Odyssey': 812140,
  'Watch Dogs 2': 447040,
  'Sleeping Dogs': 202170,
  'Yakuza 0': 638970,
  'Yakuza Kiwami 2': 927380,
  'Yakuza: Like a Dragon': 1235140,
  'Like a Dragon: Infinite Wealth': 2072450,
  'Dragon\'s Dogma 2': 2054970,
  'Street Fighter 6': 1364780,
  'Tekken 7': 389730,
  'Tekken 8': 1679330,
  'Mortal Kombat 11': 976310,
  'Guilty Gear Strive': 1384160,
  'Dragon Ball FighterZ': 678950,
  'For Honor': 304930,
  'Final Fantasy XVI': 2464910,
  'Stranger of Paradise Final Fantasy Origin': 1348020,
  'Bayonetta': 252470,
  'Vanquish': 460810,
  'Metal Gear Solid V: The Phantom Pain': 287700,
  'Devil May Cry 5': 601150,
  'Devil May Cry 3': 631510,
  'Monster Hunter Wilds': 2246340,
  'Stray': 1332010,
  'Dave the Diver': 1868140,
  'Dredge': 1562430,
  'Cocoon': 1497440,
  'Inscryption': 1092790,
  'The Binding of Isaac: Rebirth': 250900,
  'Enter the Gungeon': 311690,
  'Risk of Rain 2': 548430,
  'Dead Cells': 588650,
  'Slime Rancher 2': 1657630,
  'Grounded': 962130,
  'No Man\'s Sky': 275850,
  'Terraria': 105600,
  'Minecraft': 0,
  'Dyson Sphere Program': 1366540,
  'Satisfactory': 526870,
  'Oxygen Not Included': 457140,
  'Don\'t Starve': 219740,
  'Don\'t Starve Together': 322330,
  'V Rising': 1604030,
  'Valheim': 892970,
  'Deep Rock Galactic': 548430,
  'Phasmophobia': 739630,
  'Lethal Company': 1966720,
  'Content Warning': 2881650,
  'Palworld': 1623730,
  'Enshrouded': 1203620,
  'Sons of the Forest': 1326470,
  'The Planet Crafter': 1284190,
  'Medieval Dynasty': 1129580,
  'Green Hell': 815370,
  'The Forest': 242760,
  'Satisfactory': 526870,
  'BeamNG.drive': 284160,
  'Car Mechanic Simulator 2021': 1190000,
  'House Flipper': 613100,
  'PowerWash Simulator': 1290000,
  'Two Point Hospital': 535930,
  'Two Point Campus': 1644700,
  'Prison Architect': 233450,
  'Jurassic World Evolution 2': 1244460,
  'Planet Zoo': 703080,
  'Farming Simulator 22': 1248130,
  'Gas Station Simulator': 1142800,
  'My Summer Car': 516750,
  'Goat Simulator 3': 1567120,
  'Firewatch': 383870,
  'What Remains of Edith Finch': 501300,
  'Gone Home': 232430,
  'Oxenfree': 388880,
  'The Wolf Among Us': 1445310,
  'Life is Strange': 319630,
  'Life is Strange: Before the Storm': 554620,
  'Life is Strange: True Colors': 1265940,
  'The Dark Pictures: Man of Medan': 939850,
  'The Dark Pictures: Little Hope': 1280950,
  'The Dark Pictures: House of Ashes': 1390710,
  'The Quarry': 1128920,
  'Tell Me Why': 1184130,
  'Twin Mirror': 1140220,
  'Heavy Rain': 960910,
  'Detroit: Become Human': 1222140,
  'Beyond: Two Souls': 980760,
  'Road 96': 1466640,
  'Vampyr': 427290,
  'We Happy Few': 320240,
  'Observation': 906100,
  'Deliver Us The Moon': 428660,
  'Deliver Us Mars': 1298320,
  'Hellblade: Senua\'s Sacrifice': 414340,
  'Senua\'s Saga: Hellblade II': 2462620,
  'A Plague Tale: Innocence': 1184060,
  'A Plague Tale: Requiem': 1775610,
  'Tunic': 553420,
  'Death\'s Door': 894020,
  'Hollow Knight: Silksong': 1674170,
  'Haven': 603960,
  'Chicory: A Colorful Tale': 1120340,
  'Wytchwood': 729020,
  'Eastward': 977880,
  'Omori': 1150690,
  'To the Moon': 206440,
  'Finding Paradise': 337340,
  'Rakuen': 406970,
  'OneShot': 420530,
  'Doki Doki Literature Club Plus!': 1388880,
  'Slime Rancher': 433340,
  'Graveyard Keeper': 599140,
  'My Time at Sandrock': 1084600,
  'Core Keeper': 1621690,
  'Necesse': 1169040,
  'Planet Crafter': 1284190,
  'Raft': 648800,
  'Starbound': 211820,
  'Project Zomboid': 108600,
  '7 Days to Die': 251570,
  'Sunkenland': 1390360,
  'SCUM': 513710,
  'DayZ': 221100,
  'Rust': 252490,
  'Subnautica: Below Zero': 848450,
  'The Long Dark': 305620,
  'Empyrion - Galactic Survival': 383120,
  'Space Engineers': 244850,
  'From the Depths': 274940,
  'Stormworks: Build and Rescue': 573090,
  'Barotrauma': 520480,
  'PlateUp!': 1158000,
  'Travellers Rest': 1139980,
  'Stardew Valley': 413150,
  'Hades II': 1145350,
  'Against the Storm': 1336490,
  'Brotato': 1942280,
  'Vampire Survivors': 1794680,
  '20 Minutes Till Dawn': 1736540,
  'Boneraiser Minions': 1342210,
  'Soulstone Survivors': 1757470,
  'Death Must Die': 2334730,
  'Halls of Torment': 2218750,
};

const games = gamesData.map(g => {
  const steamAppId = STEAM_APP_IDS[g.title];
  const normalizedGenres = [...new Set((g.genres || []).map(s => s.trim()))].sort();
  return {
    ...g,
    genres: normalizedGenres,
    genreIds: normalizedGenres.map(name => getGenreId(name)).filter(Boolean),
    steamUrl: steamAppId
      ? `https://store.steampowered.com/app/${steamAppId}`
      : `https://store.steampowered.com/search/?term=${encodeURIComponent(g.title)}`,
  };
});

// ── Validation helpers ───────────────────────────────────────────────── //
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput({ username, email, password }) {
  const errors = [];
  if (!username || typeof username !== 'string' || username.trim().length < 3)
    errors.push('Username must be at least 3 characters.');
  else if (username.length > 30)
    errors.push('Username must be 30 characters or fewer.');
  else if (!/^[a-zA-Z0-9_]+$/.test(username))
    errors.push('Username may only contain letters, numbers, and underscores.');
  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email))
    errors.push('Please provide a valid email address.');
  if (!password || typeof password !== 'string' || password.length < 8)
    errors.push('Password must be at least 8 characters.');
  return errors;
}

function safePage(raw, fallback = 1) {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

function safePageSize(raw, fallback = 12, max = 50) {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : fallback;
}

// Auth
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;
  const validationErrors = validateRegisterInput({ username, email, password });
  if (validationErrors.length > 0)
    return res.status(400).json({ message: validationErrors.join(' ') });
  if (users.find(u => u.username.toLowerCase() === username.toLowerCase()))
    return res.status(409).json({ message: 'Username is already taken.' });
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    return res.status(409).json({ message: 'Email is already registered.' });
  const user = { id: nextUserId++, username: username.trim(), email: email.trim(), password, profilePictureUrl: null, bio: null, themePreference: 'dark', createdAt: new Date().toISOString() };
  users.push(user);
  const token = `mock-jwt-${user.id}-${Date.now()}`;
  res.status(201).json({ token, userId: user.id, username: user.username, email: user.email, profilePictureUrl: user.profilePictureUrl });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) user = users.find(u => u.username.toLowerCase() === email.toLowerCase());
  if (!user || user.password !== password) return res.status(401).json({ message: 'Invalid email or password.' });
  const token = `mock-jwt-${user.id}-${Date.now()}`;
  res.json({ token, userId: user.id, username: user.username, email: user.email, profilePictureUrl: user.profilePictureUrl });
});

app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ message: 'Missing credential' });

  let payload;
  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) {
      const text = await r.text();
      return res.status(401).json({ message: 'Invalid Google token' });
    }
    payload = await r.json();
  } catch (err) {
    return res.status(502).json({ message: 'Failed to verify Google token' });
  }

  const { email, name, picture, sub } = payload;
  if (!email) return res.status(400).json({ message: 'Google account has no email' });

  let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    let username = (name || email.split('@')[0])
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .replace(/^[^a-z]+/, '')
      .slice(0, 30);
    if (!username) username = email.split('@')[0].replace(/[^a-z0-9]/g, '');
    let base = username;
    let suffix = 1;
    while (users.find(u => u.username.toLowerCase() === username)) {
      username = `${base}${suffix}`;
      suffix++;
    }
    user = {
      id: nextUserId++, username, email, password: `--google-${sub}--`,
      profilePictureUrl: picture || null, bio: null,
      themePreference: 'dark', createdAt: new Date().toISOString(),
    };
    users.push(user);
  }

  const token = `mock-jwt-${user.id}-${Date.now()}`;
  res.json({ token, userId: user.id, username: user.username, email: user.email, profilePictureUrl: user.profilePictureUrl });
});

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: 'Unauthorized' });
  const match = auth.match(/mock-jwt-(\d+)-(\d+)/);
  if (!match) return res.status(401).json({ message: 'Invalid token' });
  req.userId = parseInt(match[1]);
  const ts = parseInt(match[2]);
  if (ts && Date.now() - ts > TOKEN_MAX_AGE_MS) {
    return res.status(401).json({ message: 'Token expired. Please log in again.' });
  }
  next();
}

// ── User search ──────────────────────────────────────────────────────── //
app.get('/api/users/search', (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length === 0) return res.json([]);
  const query = q.toLowerCase().trim();
  const results = users
    .filter(u => u.username.toLowerCase().includes(query))
    .slice(0, 20)
    .map(u => ({ id: u.id, username: u.username, profilePictureUrl: u.profilePictureUrl, createdAt: u.createdAt }));
  res.json(results);
});

// ── Friends ──────────────────────────────────────────────────────────── //
app.get('/api/friends', authMiddleware, (req, res) => {
  const friendIds = friendships
    .filter(f => f.userId === req.userId || f.friendId === req.userId)
    .map(f => f.userId === req.userId ? f.friendId : f.userId);
  const friends = friendIds.map(id => {
    const u = users.find(u => u.id === id);
    if (!u) return null;
    const unreadFrom = messages.filter(m => m.fromUserId === id && m.toUserId === req.userId && !m.read).length;
    const lastMsg = messages
      .filter(m => (m.fromUserId === req.userId && m.toUserId === id) || (m.fromUserId === id && m.toUserId === req.userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    return {
      id: u.id, username: u.username, profilePictureUrl: u.profilePictureUrl,
      unreadCount: unreadFrom,
      lastMessage: lastMsg ? { content: lastMsg.content, createdAt: lastMsg.createdAt, fromMe: lastMsg.fromUserId === req.userId } : null,
    };
  }).filter(Boolean);

  const incoming = friendRequests
    .filter(r => r.toUserId === req.userId && r.status === 'pending')
    .map(r => ({ id: r.id, fromUser: users.find(u => u.id === r.fromUserId) ? { id: r.fromUserId, username: users.find(u => u.id === r.fromUserId).username, profilePictureUrl: users.find(u => u.id === r.fromUserId).profilePictureUrl } : null, createdAt: r.createdAt }))
    .filter(r => r.fromUser);

  const outgoing = friendRequests
    .filter(r => r.fromUserId === req.userId && r.status === 'pending')
    .map(r => ({ id: r.id, toUser: users.find(u => u.id === r.toUserId) ? { id: r.toUserId, username: users.find(u => u.id === r.toUserId).username, profilePictureUrl: users.find(u => u.id === r.toUserId).profilePictureUrl } : null, createdAt: r.createdAt }))
    .filter(r => r.toUser);

  res.json({ friends, incoming, outgoing });
});

app.post('/api/friends/request/:userId', authMiddleware, (req, res) => {
  const targetId = parseInt(req.params.userId);
  if (targetId === req.userId) return res.status(400).json({ message: 'Cannot send friend request to yourself.' });
  const target = users.find(u => u.id === targetId);
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (friendships.some(f => (f.userId === req.userId && f.friendId === targetId) || (f.userId === targetId && f.friendId === req.userId)))
    return res.status(409).json({ message: 'Already friends with this user.' });
  if (friendRequests.some(r => r.fromUserId === req.userId && r.toUserId === targetId && r.status === 'pending'))
    return res.status(409).json({ message: 'Friend request already sent.' });

  const request = { id: nextFriendRequestId++, fromUserId: req.userId, toUserId: targetId, status: 'pending', createdAt: new Date().toISOString() };
  friendRequests.push(request);
  const fromUser = users.find(u => u.id === req.userId);
  addNotification('friend_request', req.userId, targetId, request.id, `${fromUser?.username || 'Someone'} sent you a friend request.`);
  res.status(201).json(request);
});

app.post('/api/friends/accept/:requestId', authMiddleware, (req, res) => {
  const request = friendRequests.find(r => r.id === parseInt(req.params.requestId));
  if (!request || request.toUserId !== req.userId) return res.status(404).json({ message: 'Request not found.' });
  if (request.status !== 'pending') return res.status(400).json({ message: 'Request is no longer pending.' });

  request.status = 'accepted';
  friendships.push({ userId: request.fromUserId, friendId: request.toUserId, createdAt: new Date().toISOString() });
  const accepter = users.find(u => u.id === req.userId);
  addNotification('friend_accepted', req.userId, request.fromUserId, null, `${accepter?.username || 'Someone'} accepted your friend request.`);
  sseSend(request.fromUserId, 'friend_update', { type: 'accepted' });
  sseSend(req.userId, 'friend_update', { type: 'accepted' });
  res.json({ message: 'Friend request accepted.' });
});

app.post('/api/friends/reject/:requestId', authMiddleware, (req, res) => {
  const request = friendRequests.find(r => r.id === parseInt(req.params.requestId));
  if (!request || request.toUserId !== req.userId) return res.status(404).json({ message: 'Request not found.' });
  if (request.status !== 'pending') return res.status(400).json({ message: 'Request is no longer pending.' });

  request.status = 'rejected';
  res.json({ message: 'Friend request rejected.' });
});

app.post('/api/friends/cancel/:userId', authMiddleware, (req, res) => {
  const targetId = parseInt(req.params.userId);
  const request = friendRequests.find(r => r.fromUserId === req.userId && r.toUserId === targetId && r.status === 'pending');
  if (!request) return res.status(404).json({ message: 'No pending request to cancel.' });

  request.status = 'cancelled';
  res.json({ message: 'Friend request cancelled.' });
});

app.delete('/api/friends/:userId', authMiddleware, (req, res) => {
  const targetId = parseInt(req.params.userId);
  const idx = friendships.findIndex(f => (f.userId === req.userId && f.friendId === targetId) || (f.userId === targetId && f.friendId === req.userId));
  if (idx === -1) return res.status(404).json({ message: 'Not friends with this user.' });

  friendships.splice(idx, 1);
  res.json({ message: 'Friend removed.' });
});

const VALID_REACTIONS = new Set(['👍', '❤️', '😂', '😮', '😢', '🔥']);

// Track which conversation each user is actively viewing
const activeChats = new Map(); // userId → activeChatPartnerId

// ── Active chat tracking (for smart notifications) ──────────────────── //
app.post('/api/messages/active', authMiddleware, (req, res) => {
  const { partnerId } = req.body;
  if (partnerId) {
    activeChats.set(req.userId, partnerId);
  } else {
    activeChats.delete(req.userId);
  }
  res.status(204).send();
});

// ── Messages ─────────────────────────────────────────────────────────── //
app.get('/api/messages', authMiddleware, (req, res) => {
  const userMessages = messages.filter(m => m.fromUserId === req.userId || m.toUserId === req.userId);
  const conversationMap = {};

  userMessages.forEach(m => {
    const otherId = m.fromUserId === req.userId ? m.toUserId : m.fromUserId;
    if (!conversationMap[otherId]) {
      conversationMap[otherId] = { messages: [], unread: 0 };
    }
    conversationMap[otherId].messages.push(m);
    if (m.fromUserId === otherId && !m.read) {
      conversationMap[otherId].unread++;
    }
  });

  const conversations = Object.entries(conversationMap).map(([otherId, data]) => {
    data.messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const lastMessage = data.messages[data.messages.length - 1];
    const otherUser = users.find(u => u.id === parseInt(otherId));
    return {
      userId: parseInt(otherId),
      username: otherUser?.username || 'unknown',
      profilePictureUrl: otherUser?.profilePictureUrl || null,
      lastMessage: lastMessage ? { content: lastMessage.content, createdAt: lastMessage.createdAt, fromMe: lastMessage.fromUserId === req.userId } : null,
      unread: data.unread,
    };
  });

  conversations.sort((a, b) => {
    const da = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
    const db = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
    return db - da;
  });

  res.json(conversations);
});

app.get('/api/messages/:userId', authMiddleware, (req, res) => {
  const otherId = parseInt(req.params.userId);
  const userMessages = messages
    .filter(m => (m.fromUserId === req.userId && m.toUserId === otherId) || (m.fromUserId === otherId && m.toUserId === req.userId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map(m => ({ ...m, fromMe: m.fromUserId === req.userId }));

  messages.forEach(m => {
    if (m.fromUserId === otherId && m.toUserId === req.userId) m.read = true;
  });

  res.json(userMessages);
});

app.post('/api/messages/:userId', authMiddleware, (req, res) => {
  const toUserId = parseInt(req.params.userId);
  const { content, replyTo } = req.body;

  if (!content || typeof content !== 'string' || content.trim().length === 0)
    return res.status(400).json({ message: 'Message content is required.' });
  if (content.length > 5000)
    return res.status(400).json({ message: 'Message must be under 5000 characters.' });
  if (toUserId === req.userId) return res.status(400).json({ message: 'Cannot message yourself.' });

  const target = users.find(u => u.id === toUserId);
  if (!target) return res.status(404).json({ message: 'User not found.' });

  const areFriends = friendships.some(f =>
    (f.userId === req.userId && f.friendId === toUserId) ||
    (f.userId === toUserId && f.friendId === req.userId)
  );
  if (!areFriends) return res.status(403).json({ message: 'You can only message friends.' });

  let replyPreview = null;
  if (replyTo) {
    const original = messages.find(m => m.id === replyTo);
    if (original) {
      const origUser = users.find(u => u.id === original.fromUserId);
      replyPreview = {
        messageId: original.id,
        senderName: origUser?.username || 'unknown',
        content: original.content.length > 80 ? original.content.substring(0, 80) + '...' : original.content,
      };
    }
  }

  const message = {
    id: nextMessageId++,
    fromUserId: req.userId,
    toUserId,
    content: content.trim(),
    replyTo: replyTo || null,
    replyPreview,
    reactions: {},
    read: false,
    createdAt: new Date().toISOString(),
  };
  messages.push(message);
  const sender = users.find(u => u.id === req.userId);

  // Smart notification: skip if recipient is actively viewing this conversation
  const isRecipientViewing = activeChats.get(toUserId) === req.userId;

  if (isRecipientViewing) {
    // Still send via SSE but mark as read and don't create notification
    sseSend(toUserId, 'message', { ...message, fromMe: false, read: true });
  } else {
    addNotification('new_message', req.userId, toUserId, null, `New message from ${sender?.username || 'Someone'}.`);
    sseSend(toUserId, 'message', { ...message, fromMe: false });
    sseSend(toUserId, 'unread', { count: notifications.filter(n => n.userId === toUserId && !n.read).length });
  }
  res.status(201).json({ ...message, fromMe: true });
});

// ── Message Reactions ────────────────────────────────────────────────── //
app.post('/api/messages/:messageId/react', authMiddleware, (req, res) => {
  const messageId = parseInt(req.params.messageId);
  const { emoji } = req.body;
  const message = messages.find(m => m.id === messageId);
  if (!message) return res.status(404).json({ message: 'Message not found.' });
  if (!emoji || !VALID_REACTIONS.has(emoji)) return res.status(400).json({ message: 'Invalid reaction.' });
  if (message.fromUserId !== req.userId && message.toUserId !== req.userId)
    return res.status(403).json({ message: 'Not your conversation.' });

  if (!message.reactions) message.reactions = {};

  // Toggle: if same user + same emoji, remove it
  const existing = message.reactions[emoji] || [];
  const idx = existing.indexOf(req.userId);
  if (idx !== -1) {
    existing.splice(idx, 1);
    if (existing.length === 0) delete message.reactions[emoji];
    else message.reactions[emoji] = existing;
  } else {
    // Remove other emojis from this user (change reaction)
    Object.keys(message.reactions).forEach(e => {
      const uidx = message.reactions[e].indexOf(req.userId);
      if (uidx !== -1) {
        message.reactions[e].splice(uidx, 1);
        if (message.reactions[e].length === 0) delete message.reactions[e];
      }
    });
    // Add new reaction
    message.reactions[emoji] = [...(message.reactions[emoji] || []), req.userId];
  }

  const reactionUsers = {};
  Object.keys(message.reactions).forEach(e => {
    reactionUsers[e] = message.reactions[e].map(uid => {
      const u = users.find(uu => uu.id === uid);
      return u ? { id: u.id, username: u.username } : null;
    }).filter(Boolean);
  });

  // Notify the other participant in real-time
  const otherUserId = message.fromUserId === req.userId ? message.toUserId : message.fromUserId;
  sseSend(otherUserId, 'message_react', { id: message.id, reactions: message.reactions });

  res.json({ id: message.id, reactions: message.reactions, reactionUsers });
});

// ── SSE endpoint ─────────────────────────────────────────────────────── //
// EventSource can't send custom headers, so accept token via query param too.
app.get('/api/sse', (req, res) => {
  // Auth via query param or Authorization header
  let userId = null;
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const match = authHeader.match(/mock-jwt-(\d+)/);
    if (match) userId = parseInt(match[1]);
  }
  if (!userId && req.query.token) {
    const match = req.query.token.match(/mock-jwt-(\d+)/);
    if (match) userId = parseInt(match[1]);
  }
  if (!userId) return res.status(401).json({ message: 'Unauthorized' });
  req.userId = userId;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(`event: connected\ndata: {}\n\n`);

  if (!sseClients.has(req.userId)) sseClients.set(req.userId, new Set());
  sseClients.get(req.userId).add(res);

  const heartbeat = setInterval(() => {
    try { res.write(`:heartbeat\n\n`); } catch {}
  }, 30000);

  const cleanup = () => {
    clearInterval(heartbeat);
    const clients = sseClients.get(req.userId);
    if (clients) {
      clients.delete(res);
      if (clients.size === 0) sseClients.delete(req.userId);
    }
  };

  req.on('close', cleanup);
  res.on('error', cleanup);
  res.on('finish', cleanup);
});

// ── Notifications ────────────────────────────────────────────────────── //
app.get('/api/notifications', authMiddleware, (req, res) => {
  const userNotifications = notifications
    .filter(n => n.userId === req.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(n => ({
      ...n,
      fromUser: users.find(u => u.id === n.fromUserId)?.username || 'unknown',
    }));
  res.json(userNotifications);
});

app.get('/api/notifications/unread-count', authMiddleware, (req, res) => {
  const count = notifications.filter(n => n.userId === req.userId && !n.read).length;
  res.json({ count });
});

app.post('/api/notifications/read/:id', authMiddleware, (req, res) => {
  const notif = notifications.find(n => n.id === parseInt(req.params.id));
  if (!notif || notif.userId !== req.userId) return res.status(404).json({ message: 'Not found.' });
  notif.read = true;
  res.json({ message: 'Marked as read.' });
});

app.post('/api/notifications/read-all', authMiddleware, (req, res) => {
  notifications.forEach(n => {
    if (n.userId === req.userId) n.read = true;
  });
  res.json({ message: 'All marked as read.' });
});

// Games
app.get('/api/games', (req, res) => {
  const { search, genreId } = req.query;
  const page = safePage(req.query.page, 1);
  const pageSize = safePageSize(req.query.pageSize, 12, 50);
  const auth = req.headers.authorization;
  let userId = null;
  if (auth) {
    const match = auth.match(/mock-jwt-(\d+)/);
    if (match) userId = parseInt(match[1]);
  }
  let filtered = [...games];
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(g => g.title.toLowerCase().includes(q));
  }
  if (genreId) {
    const gid = parseInt(genreId);
    filtered = filtered.filter(g => g.genreIds.includes(gid));
  }
  const totalCount = filtered.length;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(g => ({
    id: g.id, title: g.title, description: g.description,
    coverImageUrl: g.coverImageUrl, releaseDate: g.releaseDate,
    developer: g.developer, publisher: g.publisher, platform: g.platform,
    averageRating: g.averageRating, genres: g.genres,
    steamUrl: g.steamUrl,
    isFavorite: userId ? favorites.some(f => f.userId === userId && f.gameId === g.id) : false,
  }));
  res.json({ items, totalCount, totalPages, page, pageSize });
});

app.get('/api/games/genres', (req, res) => res.json(genres));

app.get('/api/games/:id', (req, res) => {
  const game = games.find(g => g.id === parseInt(req.params.id));
  if (!game) return res.status(404).json({ message: 'Game not found' });
  const auth = req.headers.authorization;
  let userId = null;
  if (auth) {
    const match = auth.match(/mock-jwt-(\d+)/);
    if (match) userId = parseInt(match[1]);
  }
  const isFavorite = userId ? favorites.some(f => f.userId === userId && f.gameId === game.id) : false;
  const favoritesCount = favorites.filter(f => f.gameId === game.id).length;
  res.json({ ...game, steamUrl: game.steamUrl, isFavorite, favoritesCount });
});

// Favorites
app.get('/api/favorites', authMiddleware, (req, res) => {
  const userFavs = favorites.filter(f => f.userId === req.userId);
  const favGames = userFavs.map(f => games.find(g => g.id === f.gameId)).filter(Boolean);
  res.json(favGames);
});

app.post('/api/favorites/:gameId', authMiddleware, (req, res) => {
  const gameId = parseInt(req.params.gameId);
  if (!games.find(g => g.id === gameId)) return res.status(404).json({ message: 'Game not found' });
  if (!favorites.find(f => f.userId === req.userId && f.gameId === gameId))
    favorites.push({ userId: req.userId, gameId, addedAt: new Date().toISOString() });
  res.status(204).send();
});

app.delete('/api/favorites/:gameId', authMiddleware, (req, res) => {
  const gameId = parseInt(req.params.gameId);
  const idx = favorites.findIndex(f => f.userId === req.userId && f.gameId === gameId);
  if (idx === -1) return res.status(404).json({ message: 'Not favorited' });
  favorites.splice(idx, 1);
  res.status(204).send();
});

// ── Recommendations V2 (Content-based + Collaborative Filtering) ─────── //
app.get('/api/recommendations', authMiddleware, (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const userId = req.userId;
  const userFavs = favorites.filter(f => f.userId === userId);
  const userFavIds = new Set(userFavs.map(f => f.gameId));
  const excludeParam = req.query.exclude;
  const excludeIds = excludeParam ? excludeParam.split(',').map(Number).filter(Boolean) : [];
  const now = Date.now();

  // ── 1. Content-based score ─────────────────────────────────────────── //
  const genreWeights = {};

  // Favorites with recency decay (linear over 90 days)
  userFavs.forEach(f => {
    const game = games.find(g => g.id === f.gameId);
    if (!game) return;
    const daysSinceAdded = (now - new Date(f.addedAt).getTime()) / 86400000;
    const recencyMultiplier = Math.max(0.5, 1 - daysSinceAdded / 90);
    game.genres.forEach(g => {
      genreWeights[g] = (genreWeights[g] || 0) + 1 * recencyMultiplier;
    });
  });

  // Own posts contribute genre signals at 60%
  const userPosts = posts.filter(p => p.userId === userId && p.gameId);
  userPosts.forEach(p => {
    const game = games.find(g => g.id === p.gameId);
    if (!game) return;
    game.genres.forEach(g => {
      genreWeights[g] = (genreWeights[g] || 0) + 0.6;
    });
  });

  // Normalize genre weights
  const maxWeight = Math.max(...Object.values(genreWeights), 1);
  Object.keys(genreWeights).forEach(g => { genreWeights[g] /= maxWeight; });

  // ── 3. Diversity penalty — avoid same-genre saturation ────────────── //
  // Games with genres the user hasn't engaged with get a boost
  const dominantGenre = Object.entries(genreWeights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 1)
    .map(e => e[0]);

  const DIVERSITY_BOOST = 0.15;

  // ── 2. Collaborative filtering ─────────────────────────────────────── //
  // Find users with shared favorite games (Jaccard similarity > 0)
  const similarUsers = [];
  const allUserIds = [...new Set(favorites.map(f => f.userId).filter(id => id !== userId))];
  allUserIds.forEach(otherId => {
    const otherFavs = favorites.filter(f => f.userId === otherId);
    const otherFavIds = new Set(otherFavs.map(f => f.gameId));
    const intersection = [...userFavIds].filter(id => otherFavIds.has(id)).length;
    const union = new Set([...userFavIds, ...otherFavIds]).size;
    if (union === 0) return;
    const jaccard = intersection / union;
    if (jaccard > 0) similarUsers.push({ userId: otherId, similarity: jaccard, favorites: otherFavs });
  });

  // Sort similar users by similarity
  similarUsers.sort((a, b) => b.similarity - a.similarity);
  // Take top 10 similar users
  const topSimilar = similarUsers.slice(0, 10);

  // Aggregate collaborative scores for non-interacted games
  const collabScores = {};
  topSimilar.forEach(peer => {
    peer.favorites.forEach(fav => {
      if (userFavIds.has(fav.gameId)) return;
      const game = games.find(g => g.id === fav.gameId);
      if (!game) return;
      collabScores[fav.gameId] = (collabScores[fav.gameId] || 0) + peer.similarity;
    });
  });

  // Normalize collaborative scores
  const maxCollab = Math.max(...Object.values(collabScores), 1);
  Object.keys(collabScores).forEach(id => { collabScores[id] /= maxCollab; });

  // ── 5. Score computation ──────────────────────────────────────────── //
  const alreadyInteracted = new Set(userFavIds);
  userPosts.forEach(p => { if (p.gameId) alreadyInteracted.add(p.gameId); });

  const scored = games
    .filter(g => !alreadyInteracted.has(g.id) && !excludeIds.includes(g.id))
    .map(g => {
      let score = 0;

      // Content-based score from genre weights
      const genreScore = (g.genres || []).reduce((sum, name) => {
        const w = genreWeights[name] || 0;
        // Diversity boost for non-dominant genres
        const diversity = dominantGenre.length && !dominantGenre.includes(name) ? DIVERSITY_BOOST : 0;
        return sum + w + diversity;
      }, 0) / Math.max(g.genres?.length || 1, 1);

      // Collaborative score
      const collabScore = collabScores[g.id] !== undefined ? collabScores[g.id] * 0.3 : 0;

      // Global popularity (normalized rating)
      const popularity = (g.averageRating || 5) / 10;

      if (genreScore > 0 || collabScore > 0) {
        // Hybrid: personalized scores dominate
        score = genreScore * 0.5 + collabScore * 0.3 + popularity * 0.2;
      } else {
        // Cold-start: popularity-based with genre diversity
        score = popularity * 0.7 + (g.genres?.length || 1) * 0.05;
      }

      return { game: g, score };
    })
    .sort((a, b) => b.score - a.score);

  // Enforce genre diversity: no single genre > 40% of results
  const genreCount = {};
  const diverse = [];
  for (const item of scored) {
    const genre = item.game.genres?.[0] || 'Other';
    const maxAllowed = Math.ceil(limit * 0.4);
    if ((genreCount[genre] || 0) < maxAllowed) {
      diverse.push(item);
      genreCount[genre] = (genreCount[genre] || 0) + 1;
    }
    if (diverse.length >= limit) break;
  }

  // ── 4. Cold start fallback ─────────────────────────────────────────── //
  if (diverse.length === 0) {
    const top = [...games].sort((a, b) => b.averageRating - a.averageRating).slice(0, limit);
    return res.json(top.map(g => ({ ...g, isFavorite: userFavIds.has(g.id) })));
  }

  res.json(diverse.map(s => ({ ...s.game, isFavorite: userFavIds.has(s.game.id) })));
});

// Posts
app.get('/api/posts', (req, res) => {
  const { sort = 'new', gameId, friends } = req.query;
  const page = safePage(req.query.page, 1);
  const pageSize = safePageSize(req.query.pageSize, 12, 50);
  let filtered = [...posts];

  if (gameId) filtered = filtered.filter(p => p.gameId === parseInt(gameId));

  // Friends-only filter
  if (friends === 'true') {
    const auth = req.headers.authorization;
    let authUserId = null;
    if (auth) {
      const match = auth.match(/mock-jwt-(\d+)/);
      if (match) authUserId = parseInt(match[1]);
    }
    if (authUserId) {
      const friendIds = friendships
        .filter(f => f.userId === authUserId || f.friendId === authUserId)
        .map(f => f.userId === authUserId ? f.friendId : f.userId);
      friendIds.push(authUserId);
      filtered = filtered.filter(p => friendIds.includes(p.userId));
    }
  }

  const totalCount = filtered.length;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  if (sort === 'top') filtered.sort((a, b) => b.score - a.score);
  else if (sort === 'comments') filtered.sort((a, b) => b.commentCount - a.commentCount);
  else if (sort === 'rating') filtered.sort((a, b) => {
    const ratingA = games.find(g => g.id === a.gameId)?.averageRating || 0;
    const ratingB = games.find(g => g.id === b.gameId)?.averageRating || 0;
    return ratingB - ratingA;
  });
  else filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(p => {
    const postUser = users.find(u => u.id === p.userId);
    return {
      ...p,
      profilePictureUrl: postUser?.profilePictureUrl || null,
      contentPreview: p.content && p.content.length > 150 ? p.content.substring(0, 150) + '...' : (p.content || ''),
      userVote: null,
    };
  });
  res.json({ items, totalCount, totalPages, page, pageSize });
});

app.get('/api/posts/:id', (req, res) => {
  const post = posts.find(p => p.id === parseInt(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const postUser = users.find(u => u.id === post.userId);
  res.json({
    ...post,
    profilePictureUrl: postUser?.profilePictureUrl || null,
    userVote: null,
  });
});

app.post('/api/posts', authMiddleware, (req, res) => {
  const { title, content, gameId } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'Title and content are required' });
  if (typeof title !== 'string' || title.length < 3 || title.length > 300)
    return res.status(400).json({ message: 'Title must be between 3 and 300 characters.' });
  if (typeof content !== 'string' || content.length < 1 || content.length > 50000)
    return res.status(400).json({ message: 'Content must be between 1 and 50000 characters.' });
  const user = users.find(u => u.id === req.userId);
  const post = {
    id: nextPostId++, userId: req.userId, username: user?.username || 'unknown',
    profilePictureUrl: user?.profilePictureUrl || null,
    gameId: gameId || null, gameTitle: gameId ? (games.find(g => g.id === gameId)?.title || null) : null,
    title, content, contentPreview: content.length > 150 ? content.substring(0, 150) + '...' : content,
    score: 0, commentCount: 0, userVote: null, createdAt: new Date().toISOString(), updatedAt: null,
  };
  posts.push(post);
  res.status(201).json(post);
});

app.put('/api/posts/:id', authMiddleware, (req, res) => {
  const post = posts.find(p => p.id === parseInt(req.params.id));
  if (!post) return res.status(404).json({ message: 'Not found' });
  if (post.userId !== req.userId) return res.status(403).json({ message: 'Not yours' });
  const allowed = ['title', 'content', 'gameId'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) post[key] = req.body[key];
  }
  post.updatedAt = new Date().toISOString();
  res.json(post);
});

app.delete('/api/posts/:id', authMiddleware, (req, res) => {
  const idx = posts.findIndex(p => p.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ message: 'Not found' });
  if (posts[idx].userId !== req.userId) return res.status(403).json({ message: 'Not yours' });
  posts.splice(idx, 1);
  res.status(204).send();
});

app.post('/api/posts/:id/vote', authMiddleware, (req, res) => {
  const post = posts.find(p => p.id === parseInt(req.params.id));
  if (!post) return res.status(404).json({ message: 'Not found' });
  const { voteType } = req.body;
  if (voteType !== 1 && voteType !== -1) return res.status(400).json({ message: 'VoteType must be 1 or -1' });
  const existing = votes.find(v => v.userId === req.userId && v.postId === post.id);
  let isNewVote = false;
  if (existing) {
    if (existing.voteType === voteType) {
      votes.splice(votes.indexOf(existing), 1);
    } else {
      existing.voteType = voteType;
      isNewVote = true;
    }
  } else {
    votes.push({ userId: req.userId, postId: post.id, commentId: null, voteType, createdAt: new Date().toISOString() });
    isNewVote = true;
  }
  const score = votes.filter(v => v.postId === post.id).reduce((s, v) => s + v.voteType, 0);
  const userVote = votes.find(v => v.userId === req.userId && v.postId === post.id)?.voteType || null;
  post.score = score;
  if (isNewVote && post.userId !== req.userId) {
    const voter = users.find(u => u.id === req.userId);
    addNotification('upvote', req.userId, post.userId, post.id, `${voter?.username || 'Someone'} liked your post.`);
  }
  res.json({ score, userVote });
});

// Comments
app.get('/api/posts/:postId/comments', (req, res) => {
  const postComments = comments.filter(c => c.postId === parseInt(req.params.postId));
  const roots = postComments.filter(c => !c.parentCommentId);
  const childMap = {};
  postComments.forEach(c => {
    if (c.parentCommentId) {
      if (!childMap[c.parentCommentId]) childMap[c.parentCommentId] = [];
      childMap[c.parentCommentId].push(c);
    }
  });
  function buildTree(commentList) {
    return commentList.sort((a, b) => b.score - a.score).map(c => ({
      ...c,
      replies: childMap[c.id] ? buildTree(childMap[c.id].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))) : [],
    }));
  }
  res.json(buildTree(roots));
});

app.post('/api/comments', authMiddleware, (req, res) => {
  const { postId, parentCommentId, content } = req.body;
  if (!postId || !content) return res.status(400).json({ message: 'postId and content are required' });
  if (typeof content !== 'string' || content.length < 1 || content.length > 10000)
    return res.status(400).json({ message: 'Comment must be between 1 and 10000 characters.' });
  if (!posts.find(p => p.id === postId)) return res.status(404).json({ message: 'Post not found' });
  const user = users.find(u => u.id === req.userId);
  const comment = {
    id: nextCommentId++, postId, userId: req.userId, username: user?.username || 'unknown',
    parentCommentId: parentCommentId || null, content, score: 0, userVote: null,
    replies: [], createdAt: new Date().toISOString(),
  };
  comments.push(comment);
  const commentPost = posts.find(p => p.id === postId);
  if (commentPost) commentPost.commentCount = comments.filter(c => c.postId === postId).length;
  const commenter = users.find(u => u.id === req.userId);
  if (parentCommentId) {
    const parent = comments.find(c => c.id === parentCommentId);
    if (parent && parent.userId !== req.userId) {
      addNotification('reply', req.userId, parent.userId, postId, `${commenter?.username || 'Someone'} replied to your comment.`);
    }
  } else if (commentPost && commentPost.userId !== req.userId) {
    addNotification('comment', req.userId, commentPost.userId, postId, `${commenter?.username || 'Someone'} commented on your post.`);
  }
  res.status(201).json(comment);
});

app.delete('/api/comments/:id', authMiddleware, (req, res) => {
  const comment = comments.find(c => c.id === parseInt(req.params.id));
  if (!comment) return res.status(404).json({ message: 'Not found' });
  if (comment.userId !== req.userId) return res.status(403).json({ message: 'Not yours' });
  comment.content = '[deleted]';
  res.status(204).send();
});

app.post('/api/comments/:id/vote', authMiddleware, (req, res) => {
  const comment = comments.find(c => c.id === parseInt(req.params.id));
  if (!comment) return res.status(404).json({ message: 'Not found' });
  const { voteType } = req.body;
  if (voteType !== 1 && voteType !== -1) return res.status(400).json({ message: 'VoteType must be 1 or -1' });
  const existing = votes.find(v => v.userId === req.userId && v.commentId === comment.id);
  if (existing) {
    if (existing.voteType === voteType) votes.splice(votes.indexOf(existing), 1);
    else existing.voteType = voteType;
  } else {
    votes.push({ userId: req.userId, postId: null, commentId: comment.id, voteType, createdAt: new Date().toISOString() });
  }
  const score = votes.filter(v => v.commentId === comment.id).reduce((s, v) => s + v.voteType, 0);
  const userVote = votes.find(v => v.userId === req.userId && v.commentId === comment.id)?.voteType || null;
  res.json({ score, userVote });
});

// Profile
app.get('/api/profile/:username', (req, res) => {
  const user = users.find(u => u.username.toLowerCase() === req.params.username.toLowerCase());
  if (!user) return res.status(404).json({ message: 'User not found' });
  const userPosts = posts.filter(p => p.userId === user.id);
  const userFavs = favorites.filter(f => f.userId === user.id).map(f => ({ ...games.find(g => g.id === f.gameId), isFavorite: true })).filter(Boolean);
  const recentPosts = userPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10).map(p => ({ ...p, profilePictureUrl: user.profilePictureUrl || null }));
  const friendCount = friendships.filter(f => f.userId === user.id || f.friendId === user.id).length;

  // Determine friendship status with the requesting user
  let friendshipStatus = 'none';
  const auth = req.headers.authorization;
  let authUserId = null;
  if (auth) {
    const match = auth.match(/mock-jwt-(\d+)/);
    if (match) authUserId = parseInt(match[1]);
  }
  if (authUserId && authUserId !== user.id) {
    if (friendships.some(f => (f.userId === authUserId && f.friendId === user.id) || (f.userId === user.id && f.friendId === authUserId)))
      friendshipStatus = 'friends';
    else if (friendRequests.some(r => r.fromUserId === authUserId && r.toUserId === user.id && r.status === 'pending'))
      friendshipStatus = 'requested';
    else if (friendRequests.some(r => r.fromUserId === user.id && r.toUserId === authUserId && r.status === 'pending'))
      friendshipStatus = 'pending';
  }

  res.json({
    id: user.id, username: user.username, profilePictureUrl: user.profilePictureUrl,
    bio: user.bio, createdAt: user.createdAt, postCount: userPosts.length,
    friendCount, favoriteGames: userFavs, recentPosts, friendshipStatus,
  });
});

app.put('/api/profile', authMiddleware, (req, res) => {
  const user = users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'Not found' });
  if (req.body.bio !== undefined) user.bio = req.body.bio;
  if (req.body.profilePictureUrl !== undefined) {
    const url = req.body.profilePictureUrl;
    if (url !== null && typeof url === 'string') {
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol))
          return res.status(400).json({ message: 'Profile picture URL must use http or https.' });
        if (url.length > 2048)
          return res.status(400).json({ message: 'Profile picture URL too long.' });
      } catch {
        return res.status(400).json({ message: 'Invalid profile picture URL.' });
      }
    }
    user.profilePictureUrl = url;
  }
  const userPosts = posts.filter(p => p.userId === user.id);
  const recentPosts = userPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10);
  res.json({
    id: user.id, username: user.username, profilePictureUrl: user.profilePictureUrl,
    bio: user.bio, createdAt: user.createdAt, postCount: userPosts.length,
    favoriteGames: [], recentPosts,
  });
});

app.put('/api/profile/theme', authMiddleware, (req, res) => {
  const { themePreference } = req.body;
  if (!['dark', 'pink', 'red', 'ocean'].includes(themePreference))
    return res.status(400).json({ message: 'Invalid theme' });
  const user = users.find(u => u.id === req.userId);
  if (user) user.themePreference = themePreference;
  res.status(204).send();
});

// ── Global error handler ─────────────────────────────────────────────── //
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON in request body.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body.' });
  }
  if (err instanceof TypeError && req.body === undefined) {
    return res.status(400).json({ message: 'Request body must be valid JSON with Content-Type: application/json.' });
  }
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Internal server error.' });
});

// Serve built frontend (gamehub-client/dist) as static files for single-origin deployment
const distPath = path.join(__dirname, 'gamehub-client', 'dist');
app.use(express.static(distPath));

// SPA catch-all: serve index.html for non-API GET requests
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    return res.sendFile(path.join(distPath, 'index.html'));
  }
  next();
});

app.listen(PORT, () => console.log(`GameHub Mock API running on http://localhost:${PORT}`));
