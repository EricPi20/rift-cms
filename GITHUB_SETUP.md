# Running the App from GitHub on Your Laptop

This is the **cleanest solution** - no firewall issues, no tunnel setup needed!

## Option 1: Clone and Run Locally (Recommended)

### Step 1: Push to GitHub (on your desktop)

```bash
# If not already a git repo, initialize it
cd /Users/EricPinedaWork/CMS
git init

# Add GitHub remote (replace with your GitHub URL)
git remote add origin https://github.com/your-username/rift-cms.git

# Add all files
git add .

# Commit
git commit -m "Initial commit"

# Push to GitHub
git push -u origin main
```

### Step 2: Clone and Run on Your Laptop

```bash
# Clone the repository
git clone https://github.com/your-username/rift-cms.git
cd rift-cms/frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Then open `http://localhost:5173` on your laptop!

---

## Option 2: Use GitHub Pages (Hosted Version)

If you want to deploy a built version that's always accessible:

### Step 1: Create GitHub Actions workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: |
          cd frontend
          npm install
          
      - name: Build
        run: |
          cd frontend
          npm run build
          
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./frontend/dist
```

### Step 2: Enable GitHub Pages

1. Go to your repository on GitHub
2. Settings → Pages
3. Source: Deploy from a branch → `gh-pages` branch
4. Save

### Step 3: Push and Deploy

```bash
git add .github/workflows/deploy.yml
git commit -m "Add GitHub Pages deployment"
git push
```

After the workflow runs, your app will be available at:
`https://your-username.github.io/rift-cms/`

---

## Quick Setup Script

I've created a helper script to make this easier. Run:

```bash
./setup-github.sh
```

This will guide you through the setup process.

---

## What Gets Pushed?

The `.gitignore` file ensures:
- ✅ Source code is pushed
- ✅ Configuration files are pushed
- ❌ `node_modules/` is NOT pushed (installed fresh on laptop)
- ❌ `.env` files are NOT pushed (for security)
- ❌ Build artifacts are NOT pushed

---

## Benefits of This Approach

✅ **No firewall issues** - runs locally on laptop  
✅ **No tunnel setup** - simpler workflow  
✅ **Version control** - all changes tracked  
✅ **Easy updates** - just `git pull` on laptop  
✅ **Works offline** - once cloned and installed  

---

## Daily Workflow

**On Desktop (making changes):**
```bash
git add .
git commit -m "Your changes"
git push
```

**On Laptop (getting updates):**
```bash
git pull
npm install  # if new dependencies added
npm run dev
```

---

## Troubleshooting

**"npm install fails"**
- Make sure Node.js 18+ is installed on laptop
- Try deleting `node_modules` and `package-lock.json`, then `npm install` again

**"Port 5173 already in use"**
- Change the port in `vite.config.ts` or kill the process using port 5173

**"GitHub authentication"**
- Use a personal access token if SSH keys aren't set up
- Or use HTTPS with your GitHub credentials
- Generate token at: https://github.com/settings/tokens
