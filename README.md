# Carvio

A responsive car-care booking website built with React, TypeScript, and Vite, with an Express API backend. It includes a services homepage, customer registration/login, appointment booking, and a private appointments dashboard.

## Run locally

Install dependencies with `npm install`, then run `npm run dev:full` to start the Vite website and Express API together. The API listens on port 3001 and Vite proxies `/api` requests to it. Run `npm run build` to create a production frontend build.

## Demo behavior

Customer accounts and appointments are persisted in `server/data.json`; passwords are bcrypt-hashed and API sessions use signed bearer tokens. The token is stored in the browser's localStorage. To configure deployment, copy `.env.example` to `.env` and set a long random `JWT_SECRET`, plus the correct `CLIENT_ORIGIN`. This starter does not include payment processing or email notifications. Replace demo contact details and use a production database and HTTPS before handling real customer data.
