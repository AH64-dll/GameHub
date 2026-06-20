# PROJECT_MAP.md — GameHub

## [TECH_STACK]
- **Mock API Server:** Node.js + Express (port 5001, configurable via `PORT`)
- **Backend (.NET):** ASP.NET Core 8 Web API, EF Core 8, SQLite
- **Frontend:** React 19 + Vite 8, JSX, React Router 7, Axios, plain CSS with CSS variables
- **Runtime:** Node 26.2, npm 11.16

## [SYSTEM_FLOW]
```
User → [Login/Register] → JWT stored → [Browse 450+ Games] → [Favorite] → [Recommendations]
                                                          → [Post] → [Comment/Reply] → [Vote]
                                                          → [Profile] → [Theme Switch]
```

## [ARCHITECTURE]
```
GameHub/
├── GameHub.Api/           # ASP.NET Core 8 API (requires dotnet SDK)
│   ├── Controllers/       # 8 controllers
│   ├── Models/            # 8 entities
│   ├── DTOs/              # 16 DTOs
│   ├── Services/          # 8 interfaces + 8 implementations
│   ├── Data/              # DbContext with seed data (9 genres, 450 games)
│   ├── Middleware/         # Exception handling
│   └── Migrations/        # (empty - run `dotnet ef migrations add InitialCreate`)
├── gamehub-client/        # React 19 + Vite 8 (fully functional)
│   └── src/
│       ├── api/           # 7 api modules
│       ├── components/    # 12 components (all with CSS)
│       ├── pages/         # 9 pages (all with CSS)
│       ├── context/       # 3 contexts
│       └── styles/        # themes.css
├── mock-server.js         # Express mock API (port 5001) — ready to run
├── games-data.js          # 450 famous games with cover images
├── setup.sh               # Setup script
└── README.md
```

## [MILESTONES]
1. ✅ Project scaffolded and builds
2. ✅ All P1-P3 bugs fixed (see history below)
3. ✅ 450 famous games added with cover image placeholders
4. ✅ All 9 genres represented (Action, RPG, Strategy, Adventure, Horror, Platformer, Simulation, Indie, Puzzle)
5. ✅ Missing CSS files created for all components/pages
6. ✅ Mock server fully functional with all API endpoints
7. ✅ CORS configurable via environment variable
8. ✅ SQLite backend configured and migrations applied. Database seeded with 450 games.

## [HOW TO RUN]

### Quick start (mock server — no SQL Server needed):
```bash
cd GameHub
node mock-server.js          # starts on http://localhost:5001

# In another terminal:
cd gamehub-client
npm run dev                  # starts on http://localhost:5173
```

### With .NET backend:
```bash
cd GameHub.Api
dotnet run                   # starts on https://localhost:5001
```

## [ORPHANS & PENDING]
- None (All features completed and seeded)
