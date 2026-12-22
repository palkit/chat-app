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
# Optional on Render Free: use the Apps Script email relay instead of SMTP.
# Keep both relay variables unset locally to continue using Gmail SMTP.
EMAIL_RELAY_URL=
EMAIL_RELAY_SECRET=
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
variables above. Render supplies `PORT`.

Deploy both services after changing their variables. Socket.IO connects
directly to the Render URL and uses a short-lived token issued by the API.

## Email-based signup and chat discovery

New signups require a verified email address. Email is stored in lowercase
and remains unique. New chat looks up other users by their verified email.
Phone verification is paused in the user interface to avoid SMS charges;
phone verification code remains in the backend for future use.

## Email verification

New signups require an email code. Existing users can verify their account
email from Profile. Configure an SMTP sender using the
variables above. For Gmail, enable 2-Step Verification and create an app
password at https://myaccount.google.com/apppasswords if available.

For Render Free, copy `backend/scripts/apps-script-email-relay.gs` into a new
Google Apps Script project. Add a Script Property named `RELAY_SECRET`, deploy
the script as a web app that executes as you and is accessible to anyone, then
set `EMAIL_RELAY_URL` to its `/exec` URL and `EMAIL_RELAY_SECRET` to the same
random secret in Render. The relay verifies a signed, short-lived request
before sending through Gmail. A personal Google account currently has a quota
of about 100 email recipients per day. Leave the relay variables unset for
local SMTP. Keep the relay secret and SMTP credentials on the backend. For
more than 100 email recipients per day, use a transactional email provider.
Ensure the EmailChallenge TTL index is created.
