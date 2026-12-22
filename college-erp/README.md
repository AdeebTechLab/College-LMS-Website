# Meridian College ERP (MERN)

## Run the backend
    cd backend
    npm install
    cp .env.example .env      # set the two JWT secrets
    npm run seed              # loads sample data and the 5 demo accounts
    npm run dev               # http://localhost:5000

Needs MongoDB running locally, or set MONGODB_URI to an Atlas connection string.

## Run the frontend
    cd frontend
    npm install
    cp .env.example .env      # set VITE_USE_MOCK=false to use the real API
    npm run dev               # http://localhost:5173

Demo accounts (password `Password@123`): super@, admin@, teacher@, student@, parent@meridian.edu
With `VITE_USE_MOCK=true` the frontend runs on browser-only sample data and needs no backend.
