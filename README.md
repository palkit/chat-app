# Chat app

## Local development

Run `npm ci` in each of `backend` and `frontend`. Create local `.env` files using the examples below, then run `npm run dev` in each directory.

Frontend `frontend/.env` (optional for local development)

```env
DEV_BACKEND_URL=http://127.0.0.1:5001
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
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_VERIFY_SERVICE_SID=your_verify_service_sid
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_sender@gmail.com
SMTP_PASS=your_google_app_password
SMTP_FROM=your_sender@gmail.com
GMAIL_CLIENT_ID=your_google_oauth_client_id
GMAIL_CLIENT_SECRET=your_google_oauth_client_secret
GMAIL_REFRESH_TOKEN=your_google_oauth_refresh_token
GMAIL_SENDER_EMAIL=your_sender@gmail.com
```

### Test on a phone

Start both development servers with `npm run dev` in their respective directories.
Connect the phone and computer to the same Wi-Fi network. Open
`http://<computer-LAN-IP>:5173` on the phone using the port printed by Vite.
On macOS, `ipconfig getifaddr en0` usually shows the Wi-Fi IP address.

Vite forwards `/api` and `/socket.io` to the local backend, so the phone uses
the same origin for login cookies and live messages. Allow incoming connections
to the Vite port in your computer's firewall if prompted. Keep
`NODE_ENV=development` in the backend for local HTTP cookies. Do not expose the
development server to the public internet.

If the backend uses a different port, set `DEV_BACKEND_URL` in
`frontend/.env` and restart Vite. The production `BACKEND_URL` is used for
the deployed Socket.IO connection.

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
variables above. Render supplies `PORT`. On Render's Free plan, configure the
`GMAIL_*` variables above to send email through the Gmail HTTPS API; SMTP on
ports 465 and 587 is blocked on Free web services. Gmail API settings take
priority over SMTP when configured. Local development can keep using SMTP.

Deploy both services after changing their variables. Socket.IO connects
directly to the Render URL and uses a short-lived token issued by the API.

## Email-based signup and chat discovery

New signups require a verified email address. Email is stored in lowercase
and remains unique. New chat looks up other users by their verified email.
Phone verification is paused in the user interface to avoid SMS charges;
phone verification code remains in the backend for future use.

## Email verification

New signups require an email code. Existing users can verify their account
email from Profile. For local Gmail SMTP, enable 2-Step Verification and
create an app password at https://myaccount.google.com/apppasswords if
available. For Render Free, configure OAuth credentials for the Gmail API
and keep them on the backend only. Ensure the EmailChallenge TTL index is
created.
