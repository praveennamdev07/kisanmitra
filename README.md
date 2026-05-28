# 🌾 KisanMitra — Setup Guide

## Your Project Structure
```
kisanmitra/
├── server.js          ← Node.js backend (proxy to Claude API)
├── package.json       ← Project dependencies
├── .env               ← Your secret API key (YOU create this)
├── .env.example       ← Template for .env
├── .gitignore         ← Keeps .env out of Git
└── public/            ← All your frontend files go here
    ├── index.html
    ├── style.css
    └── script.js
```

---

## ✅ Step 1 — Install Node.js
1. Go to https://nodejs.org
2. Download the **LTS version** (e.g. v20 or v22)
3. Install it — just click Next through the installer
4. Open **VS Code Terminal** (`Ctrl + `` ` ``) and verify:
   ```
   node --version    → should print v20.x.x or higher
   npm --version     → should print 10.x.x or higher
   ```

---

## ✅ Step 2 — Create Your Project Folder
1. Create a new folder anywhere, e.g. `D:\Projects\kisanmitra`
2. Open that folder in VS Code: **File → Open Folder**

---

## ✅ Step 3 — Add All Files
Copy these files into your project exactly as shown in the structure above:
- `server.js` → root of folder
- `package.json` → root of folder
- `.gitignore` → root of folder
- `public/index.html` → inside `public/` subfolder
- `public/style.css` → inside `public/` subfolder
- `public/script.js` → inside `public/` subfolder

---

## ✅ Step 4 — Add Your API Key
1. Go to https://console.anthropic.com/ and sign in
2. Click **API Keys → Create Key**, copy it (starts with `sk-ant-...`)
3. In your project root, create a file called exactly `.env` (no extension)
4. Paste this inside it:
   ```
   ANTHROPIC_API_KEY=sk-ant-PASTE_YOUR_ACTUAL_KEY_HERE
   PORT=3000
   ```
5. Save the file.

> ⚠️ NEVER share your `.env` file or push it to GitHub!

---

## ✅ Step 5 — Install Dependencies
In the VS Code Terminal, run:
```bash
npm install
```
This creates a `node_modules/` folder with Express and other packages.

---

## ✅ Step 6 — Run the Server
```bash
npm start
```
You should see:
```
🌾 KisanMitra server running at http://localhost:3000
   Open http://localhost:3000 in your browser
```

Open your browser and go to: **http://localhost:3000**

---

## 🔄 For Auto-Reload During Development
Instead of `npm start`, run:
```bash
npm run dev
```
This uses `nodemon` — it automatically restarts when you save any file.

---

## ❓ Troubleshooting

| Problem | Fix |
|---|---|
| `node: command not found` | Install Node.js from nodejs.org |
| `Error: Cannot find module 'express'` | Run `npm install` first |
| AI buttons give no response | Check your `.env` API key is correct |
| Port 3000 already in use | Change `PORT=3001` in `.env` |
| Browser shows "Cannot GET /" | Make sure your files are inside `public/` folder |

---

## 🏁 Quick Summary (After Setup)
Every time you want to run the project:
1. Open the folder in VS Code
2. Open Terminal → `npm start`
3. Open browser → `http://localhost:3000`
4. Press `Ctrl+C` in terminal to stop the server
