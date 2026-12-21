# Chat app

## Local development

Run `npm ci` in each of `backend` and `frontend`. Create local `.env` files using the examples below, then run `npm run dev` in each directory.

Frontend `frontend/.env`

```env
BACKEND_URL=http://localhost:5001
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

## Separate deployment

In Vercel, set the project root to `frontend` and add
`BACKEND_URL=https://chatapp-backend-t2vg.onrender.com`.
The API rewrite in `frontend/vercel.json` forwards `/api` to Render so
the browser can store the login cookie on the frontend site.
Update that destination if the Render URL changes.

In Render, set the service root to `backend`, build command to `npm ci`,
and start command to `npm start`. Set
`FRONTEND_URLS=https://chatapp-silk-chi.vercel.app` and
`NODE_ENV=production`, along with the database, JWT and Cloudinary
variables above. Render supplies `PORT`.

Deploy both services after changing their variables. Socket.IO connects
directly to the Render URL and uses a short-lived token issued by the API.
