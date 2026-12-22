# Meridian College ERP: Frontend (Phase 1)

    npm install
    cp .env.example .env
    npm run dev

Demo logins (mock mode, password `Password@123`): super@, admin@, teacher@, student@, parent@meridian.edu

Switch to the real API by setting `VITE_USE_MOCK=false` once the Express backend exists.
Brand tokens live in `src/index.css` (`@theme`). Sidebar items per role live in `src/config/nav.js`.
