# Chat app

## Local development

Run `npm ci` in each of `backend` and `frontend`. Create local `.env` files using the examples below, then run `npm run dev` in each directory.

Frontend `frontend/.env`

```env
VITE_BACKEND_URL=http://localhost:5001
```

Backend `backend/.env`

```env
PORT=5001
FRONTEND_URLS=http://localhost:5173
COOKIE_CROSS_SITE=false
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Vercel

Create two projects from this repository. Set their Root Directory to `backend` and `frontend` respectively. Select Express for the backend and Vite for the frontend.

In the backend project, set the backend variables above in Settings → Environment Variables. Set `FRONTEND_URLS` to the frontend origin (for example `https://chat-app-v1gq.vercel.app`) and `COOKIE_CROSS_SITE=true` when using separate Vercel sites. Use your real database and Cloudinary credentials. Do not set `PORT` or `NODE_ENV` on Vercel.

Deploy the backend. Copy its production domain from the project overview. In the frontend project, set `VITE_BACKEND_URL` to that HTTPS origin without `/api`, then deploy. Select Production for these variables. Changes to variables require a new deployment.

The frontend build rejects missing, local and malformed backend URLs. Only public values belong in `VITE_` variables. Keep `.env` files out of Git.

Chat messages refresh every three seconds while the conversation is visible. Presence uses a database heartbeat every 15 seconds and expires after 45 seconds. This works across function instances without a persistent socket server. Browsers that block third-party cookies may require frontend and API subdomains of the same custom domain for login.
