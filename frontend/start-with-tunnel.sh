#!/bin/bash
# Start dev server with tunnel for network access

echo "🚀 Starting dev server with tunnel..."
echo ""

# Start Vite in background
npm run dev &
VITE_PID=$!

# Wait for Vite to start
sleep 3

echo ""
echo "📡 Creating tunnel (this may take a few seconds)..."
echo ""

# Try localtunnel first (no setup needed)
if command -v npx &> /dev/null; then
    npx --yes localtunnel --port 5173
else
    echo "❌ npx not found. Please install Node.js"
    kill $VITE_PID
    exit 1
fi

# Cleanup on exit
trap "kill $VITE_PID 2>/dev/null" EXIT
