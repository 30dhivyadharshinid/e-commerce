# VERVE — Full-Stack E-Commerce Platform

A complete full-stack e-commerce application organized into `frontend/`, `backend/`, and `database/` folders and pre-configured for **VS Code**.

## Folder Structure

- `frontend/` — React + Vite storefront (`http://localhost:5173`)
- `backend/` — Node.js + Express REST API (`http://localhost:5000`)
- `database/` — SQLite schema (`schema.sql`), seed catalog (`seed.sql`), and generated `ecommerce.db`
- `.vscode/` — VS Code settings, tasks, launch/debug configs, and extension recommendations
- `e-commerce.code-workspace` — Multi-root VS Code workspace linking Root, Frontend, Backend, and Database

## Open in VS Code

From a terminal:

```powershell
code C:\Users\ASUS\.gemini\antigravity\scratch\e-commerce
```

Or open `e-commerce.code-workspace` directly in VS Code (**File → Open Workspace from File...**).

## Quick Start

1. Install dependencies for both frontend and backend:
   ```powershell
   npm run install:all
   ```
2. Run both servers together:
   ```powershell
   npm run dev
   ```
   Or press `Ctrl+Shift+B` in VS Code to run the default **Start Full-Stack Dev (Frontend + Backend)** task.
3. Run backend integration tests:
   ```powershell
   npm test
   ```

## Demo Credentials

- **Customer:** `demo@verve.store` / `demo123`
- **Admin:** `admin@verve.store` / `admin123`

## Deploy to Render

This repo includes [render.yaml](render.yaml) configured as a single Node Web Service (Express serves both `/api/*` and the built Vite `frontend/dist` bundle):

1. Push this `e-commerce` folder to a GitHub/GitLab repository.
2. In the [Render Dashboard](https://dashboard.render.com/), click **New + → Blueprint** (or **New + → Web Service**) and select your repository.
3. Render automatically reads `render.yaml`:
   - **Build Command:** `npm run build:render`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Environment Variables:** `NODE_ENV=production`, `JWT_SECRET` (auto-generated)
4. Optional for persistent SQLite storage across redeploys on a paid plan: attach a Render Disk at `/var/data` and set `DB_PATH=/var/data/ecommerce.db`.

