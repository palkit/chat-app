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

## Phone discovery

Use Node.js 18 or newer. Create a Twilio Verify service with SMS enabled and
set its credentials on the backend only. SMS delivery requires a configured
Twilio account and may incur charges. Without credentials, phone verification
returns a configuration error. Existing email/password accounts can sign in
and verify a number from Profile. New accounts require SMS verification
during signup. Verified numbers can be changed from Profile after verifying
the replacement number. New chat accepts international numbers with
a country code. Contact picking appears where the browser supports it.

Ensure the MongoDB indexes defined by the user and message schemas are
created before enabling phone verification in production, especially the
unique sparse phone index. Existing accounts without a phone remain usable.
Run backend unit tests with `npm test` in `backend`. Test real SMS delivery
and two-account messaging in a configured environment before deployment.

## Email verification

New signups require an email code and SMS OTP. Existing users can verify
their account email from Profile. Configure an SMTP sender using the
variables above. For Gmail, enable 2-Step Verification and create an app
password at https://myaccount.google.com/apppasswords if available.
Use a transactional email provider for production. Keep SMTP credentials
on the backend. Ensure the EmailChallenge TTL index is created.
