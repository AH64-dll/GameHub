#!/bin/bash
set -e

echo "=== GameHub Setup ==="
# Detect Node.js
if ! command -v node &> /dev/null; then
  echo "Node.js is required. Install it from https://nodejs.org"
  exit 1
fi

# Install frontend dependencies
echo ""
echo "--- Frontend ---"
cd "$(dirname "$0")/gamehub-client"
npm install
echo "Frontend ready!"

# Mock API server dependencies
echo ""
echo "--- Mock API Server ---"
cd "$(dirname "$0")"
npm install
echo "Mock server ready!"

echo ""
echo "=== Setup complete ==="
echo ""
echo "Start the mock API server (no SQL Server needed):"
echo "  cd GameHub && node mock-server.js"
echo ""
echo "In another terminal, start the frontend:"
echo "  cd GameHub/gamehub-client && npm run dev"
echo ""
echo "Then open http://localhost:5173 in your browser."
echo ""
echo "To use the .NET backend instead (requires dotnet SDK):"
echo "  cd GameHub/GameHub.Api"
echo "  dotnet ef migrations add InitialCreate"
echo "  dotnet ef database update"
echo "  dotnet run"
