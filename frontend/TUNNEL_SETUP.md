# Accessing Your Dev Server from Another Device

When corporate firewalls or network security prevent direct device-to-device connections, use one of these tunneling solutions:

## Option 1: LocalTunnel (Easiest - No Registration)

**Pros:** Free, no account needed, works immediately  
**Cons:** URLs change each time, less reliable

### Setup:
```bash
# Terminal 1: Start your dev server
npm run dev

# Terminal 2: Start the tunnel
npx localtunnel --port 5173
```

You'll get a URL like: `https://random-name.loca.lt`  
**Use this URL on your laptop** - it works from anywhere!

---

## Option 2: ngrok (Most Popular)

**Pros:** Reliable, custom domains (paid), better performance  
**Cons:** Free tier has 2-hour session limits, requires signup

### Setup:
1. Sign up at https://ngrok.com (free)
2. Install: `brew install ngrok` (or download from ngrok.com)
3. Add your authtoken: `ngrok config add-authtoken YOUR_TOKEN`

```bash
# Terminal 1: Start your dev server
npm run dev

# Terminal 2: Start ngrok
ngrok http 5173
```

You'll get a URL like: `https://abc123.ngrok-free.app`  
**Use this URL on your laptop** - works from anywhere!

---

## Option 3: Cloudflare Tunnel (Best for Security)

**Pros:** Free, secure, fast, no time limits  
**Cons:** More complex setup, requires Cloudflare account

### Setup:
1. Sign up at https://cloudflare.com (free)
2. Install: `brew install cloudflare/cloudflare/cloudflared`
3. Run: `cloudflared tunnel --url http://localhost:5173`

You'll get a URL like: `https://random-name.trycloudflare.com`  
**Use this URL on your laptop** - works from anywhere!

---

## Quick Start Script

I've added a convenience script that tries to start both:

```bash
npm run dev:tunnel
```

This starts the dev server and automatically creates a tunnel. Check the terminal output for the public URL.

---

## Which Should You Use?

- **Quick demo/showcase:** LocalTunnel (no setup needed)
- **Regular development:** ngrok (reliable, easy)
- **Long-term/production-like:** Cloudflare Tunnel (best performance)

---

## Important Notes

⚠️ **Security:** These tunnels expose your local server to the internet. Only use during development!

⚠️ **Free tier limits:**
- LocalTunnel: No limits, but URLs change
- ngrok: 2-hour sessions, 1 tunnel at a time
- Cloudflare: Generous free tier

✅ **All options work from anywhere** - your laptop, phone, or even from home if you're at the office!
