# OVPCASSS Portal Architecture

## Components

```text
Browser
  -> React/Vite client
  -> Express API
       -> MongoDB
       -> Google Drive
       -> Google Calendar
       -> Google OAuth
       -> reCAPTCHA
       -> SMTP or Gmail
```

## Frontend

The React application is in `client/`. It uses lazy-loaded pages, shared layouts, route-level search parameters and authenticated API requests.

Important areas:

- `src/pages/` - application screens
- `src/components/` - layout, navigation, dialogs and shared UI
- `src/lib/api.js` - API requests, CSRF handling and resource loading
- `src/lib/auth.jsx` - session restoration
- `src/lib/offices.js` - office labels

The `VITE_API_URL` value directs browser requests to the Express API.

## Backend

The Express application is in `server/`. `server.js` initializes middleware and mounts route modules.

Route areas:

- `/api/auth` - login, logout, session restoration and password management
- `/api/users` - account invitation and management
- `/api/drive` - shared documents, uploads, reviews and comments
- `/api/requests` - document requests
- `/api/announcements` - announcements and attachments
- `/api/schedule` - schedule events and Google Calendar

## Authentication

Authentication uses a JWT stored inside an HttpOnly session cookie. The middleware loads the current user from MongoDB and checks its token version so password changes, logout and account removal can revoke sessions.

Password authentication uses bcrypt and reCAPTCHA. Google authentication verifies the Google email and subject identifier before activating a linked account.

## Authorization

Most routes use `requireAuth` and explicit role or resource checks. Admin routes verify the current database role. Document reads are restricted to admins, the uploader, or staff in the document's office.

## Data Model

MongoDB/Mongoose models include:

- Users
- Document metadata
- Document comments
- Document requests
- Announcements
- Schedule events
- Google Calendar connections

Google Drive remains the document and attachment file store. MongoDB stores metadata, relationships and review state.

## Document Flow

1. An admin creates an office-specific document request.
2. A staff member uploads a file within the 25 MB limit.
3. The portal creates a document metadata record in MongoDB.
4. The file is placed in the shared Drive `Pending` folder.
5. An admin approves or rejects it.
6. The file moves to the matching Approved or Rejected folder.
7. Review details and comments are stored in MongoDB.

## Integrations

Google Drive uses a designated shared-drive owner with a stored refresh token. Google Calendar uses an admin-connected account and refresh token. OAuth refresh tokens are encrypted at rest with AES-256-GCM.

Email can use Gmail credentials or a generic SMTP connection.

## Security Middleware

The API includes:

- Helmet security headers
- CORS restricted to `CLIENT_URL`
- General and login rate limits
- CSRF origin and double-submit token checks
- JSON and form body limits
- HttpOnly and production-only Secure session cookies
- Account lockout after repeated login failures
