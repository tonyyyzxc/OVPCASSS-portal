# OVPCASSS Portal Operations

## Local Setup

Requirements:

- Node.js and npm
- MongoDB
- Google OAuth credentials
- Google Drive and Calendar credentials
- reCAPTCHA site and secret keys
- SMTP or Gmail credentials

Start the API:

```bash
cd server
npm install
npm run dev
```

Start the client:

```bash
cd client
npm install
npm run dev
```

## Server Environment

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
SECRET_ENCRYPTION_KEY=32_byte_base64_key_or_64_character_hex_key

GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_DRIVE_REDIRECT_URI=your_drive_oauth_callback_url
GOOGLE_CALENDAR_REDIRECT_URI=your_calendar_oauth_callback_url
GOOGLE_SERVICE_ACCOUNT_KEY_FILE=path_to_service_account_key_file
SHARED_OWNER_EMAIL=owner_account_email

RECAPTCHA_SECRET_KEY=your_recaptcha_secret_key
MAIL_USER=your_sender_email
MAIL_APP_PASSWORD=your_gmail_app_password
MAIL_HOST=optional_smtp_host
MAIL_PORT=587
MAIL_SECURE=false
MAIL_PASS=optional_smtp_password
MAIL_FROM=OVPCASSS Portal <sender@example.edu.ph>
```

## Client Environment

```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
RECAPTCHA_SITE_KEY=your_recaptcha_site_key
```

## Secret Handling

- Never commit `.env` files or service-account JSON files.
- Use at least a 32-byte random encryption key.
- Store production secrets in a managed environment or secret manager.
- Restrict access to the MongoDB database and Google owner account.
- Back up the encryption key separately from the database.

## Google Setup

Configure exact redirect URIs for Drive and Calendar OAuth. Connect the designated shared Drive owner before uploading documents. Connect Google Calendar from an admin account before synchronizing events.

## Deployment Checklist

- Set `NODE_ENV=production`
- Configure HTTPS and the production `CLIENT_URL`
- Configure trusted reverse-proxy settings
- Set production CSP and test reCAPTCHA and Google OAuth
- Set `SECRET_ENCRYPTION_KEY` before reconnecting OAuth accounts
- Remove plaintext refresh tokens after migration verification
- Configure SMTP or Gmail sender credentials
- Configure MongoDB backups and restore testing
- Configure application monitoring and audit logs
- Run the client production build
- Run authentication and document authorization tests
- Complete an external security review
