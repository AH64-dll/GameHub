# GameHub

A gaming platform where users browse a game catalog, mark favorites, get personalized recommendations, and discuss games in a Reddit-style feed with nested comments and voting.

## Features

- **Game Catalog** — Browse, search, and filter games by genre
- **Favorites** — Save games and manage your personal collection
- **Recommendations** — Genre-weighted recommendations based on your favorites
- **Posts & Comments** — Reddit-style discussion feed with nested comments
- **Voting** — Upvote/downvote posts and comments
- **User Profiles** — Public profiles with recent posts and favorite games
- **Theme Switcher** — Dark, Pink, and Red themes, persisted across sessions
- **JWT Authentication** — Register, login, and protected routes

## Tech Stack

- **Backend**: ASP.NET Core 8 Web API (C#), Entity Framework Core, SQL Server, JWT Bearer auth
- **Frontend**: React 18 + Vite, React Router v6, Axios, plain CSS with CSS variables

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [SQL Server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (LocalDB, Developer, or Express)
- [Node.js 18+](https://nodejs.org/)

## Running the Backend

```bash
cd GameHub.Api

# Restore packages
dotnet restore

# Apply migrations (creates database + seed data)
dotnet ef database update

# Run the API (default: https://localhost:5001)
dotnet run
```

### Environment Variables

Configure in `appsettings.json`:

| Key | Description |
|-----|-------------|
| `ConnectionStrings:DefaultConnection` | SQL Server connection string |
| `Jwt:Key` | 32+ character secret key for JWT signing |
| `Jwt:Issuer` | Token issuer (default: "GameHub") |
| `Jwt:Audience` | Token audience (default: "GameHubClient") |
| `Jwt:ExpiryMinutes` | Token lifetime in minutes (default: 60) |

## Running the Frontend

```bash
cd gamehub-client

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your API URL if different
# VITE_API_BASE_URL=https://localhost:5001/api

# Start dev server (default: http://localhost:5173)
npm run dev
```

## Project Structure

```
GameHub/
├── GameHub.Api/              # ASP.NET Core backend
│   ├── Controllers/          # API endpoints
│   ├── Models/               # EF Core entities
│   ├── DTOs/                 # Request/response data transfer objects
│   ├── Services/             # Business logic + interfaces
│   ├── Data/                 # DbContext and database config
│   ├── Middleware/            # Exception handling middleware
│   └── Migrations/           # EF Core migrations (generated)
└── gamehub-client/           # React frontend
    └── src/
        ├── api/              # Axios client and API modules
        ├── components/       # Reusable UI components
        ├── pages/            # Page-level components
        ├── context/          # React context providers
        ├── hooks/            # Custom hooks
        └── styles/           # Theme CSS variables
```
