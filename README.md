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
