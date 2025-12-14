#!/bin/bash
# Helper script to set up GitHub repository

echo "🚀 GitHub Setup Helper"
echo "======================"
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing git repository..."
    git init
    echo "✅ Git repository initialized"
    echo ""
fi

# Check if remote exists
if git remote | grep -q "origin"; then
    echo "📍 Remote 'origin' already exists:"
    git remote -v | grep origin
    echo ""
    read -p "Do you want to change it? (y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        read -p "Enter your GitHub repository URL: " github_url
        git remote set-url origin "$github_url"
        echo "✅ Remote updated"
    fi
else
    read -p "Enter your GitHub repository URL: " github_url
    git remote add origin "$github_url"
    echo "✅ Remote added"
fi

echo ""
echo "📝 Next steps:"
echo "1. Add and commit your files:"
echo "   git add ."
echo "   git commit -m 'Initial commit'"
echo ""
echo "2. Push to GitHub:"
echo "   git push -u origin main"
echo ""
echo "3. On your laptop, clone and run:"
echo "   git clone $github_url"
echo "   cd CMS/frontend"
echo "   npm install"
echo "   npm run dev"
echo ""
