<div align="center">

<img src="client/src/assets/OVPCASSS.jpg" alt="OVPCASSS logo on a white background" width="500" />

# OVPCASSS Portal

### One connected workspace for documents, schedules, and office updates

**A collaboration with Bukidnon State University's Office of the Vice President for Culture, Arts, Sports and Student Services (OVPCASSS).**

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-5fa04e?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47a248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google Workspace](https://img.shields.io/badge/Google-Drive%20%26%20Calendar-4285F4?logo=google&logoColor=white)](https://workspace.google.com/)

</div>

---

## About

The **OVPCASSS Portal** is a centralized workspace for the offices and clients served by OVPCASSS. It brings common office tasks into one system, reducing the need to move between separate document storage, messaging, and calendar tools to find information or follow up on work.

The portal provides a shared place to manage documents and requests, publish announcements, and coordinate schedules. A dashboard and global search help users see what needs attention and find information across the workspace.

## What you can do

- **Manage documents:** Upload, browse, preview, and organize office documents stored in Google Drive.
- **Track document requests:** Request documents from offices, submit files, and review request status in one workflow.
- **Coordinate schedules:** Create and browse office events, with optional Google Calendar connection and synchronization.
- **Share announcements:** Publish office news, reminders, and attached files.
- **See work at a glance:** Use the dashboard to review pending requests, office progress, recent activity, and upcoming events.
- **Find information quickly:** Search documents, requests, announcements, and schedule events from the portal.
- **Manage accounts:** Sign in with Google or password authentication and manage profile and password settings.

Access is organized by account role and office, so users see the workflows and information relevant to them.

## User guide

See the [OVPCASSS Portal User Guide](client/public/USER-GUIDE.md) for sign-in, document, request, announcement, schedule, settings, and troubleshooting instructions.

## System status

Core portal workflows and application-level security controls are implemented.

> **Before production:** Complete end-to-end QA and user acceptance testing, production deployment work, an external penetration test, and the university privacy/security review documented in the [Security Implementation Report](docs/SECURITY-REPORT.md). Keep the system in development or staging until these checks are complete, especially before using sensitive information.

## Technology stack

| Area                  | Technologies and services                                                    |
| --------------------- | ----------------------------------------------------------------------------- |
| Frontend              | React, Vite, React Router                                                     |
| UI and styling        | Tailwind CSS, Radix UI, Lucide, Motion                                        |
| Rich text and content | Tiptap, React Markdown                                                        |
| Backend               | Node.js, Express                                                              |
| Database              | MongoDB with Mongoose                                                         |
| File storage          | Google Drive API                                                              |
| Calendar              | Google Calendar API                                                           |
| Sign-in               | Google OAuth; password sign-in with bcrypt and Google reCAPTCHA                |
| Sessions              | JWT-backed HttpOnly cookies                                                   |
| Invitation email      | Nodemailer using Gmail or a configurable SMTP server                          |
| Server security       | Helmet, CORS, and express-rate-limit                                           |

### External APIs and integrations

- **Google OAuth** verifies Google sign-ins.
- **Google Drive API** stores and serves office documents.
- **Google Calendar API** synchronizes connected calendars and portal events.
- **Google reCAPTCHA** protects password sign-in from automated abuse.
- **Gmail or SMTP** delivers account invitation email through Nodemailer.
- **MongoDB** stores portal accounts, requests, announcements, schedules, and related metadata.

## Accounts and roles

Accounts are invite-only. There is no public registration page.

- **Admin:** Manages user accounts and roles, and has access to admin workflows such as document review and Google Calendar connection.
- **Staff:** Uses the portal within their office and can contribute to office workflows. Some actions are limited to the user's own content or office.

The first admin is bootstrapped with `server/scripts/createAdmin.js`. Admins can then invite staff or other admins from user management. The system does not currently have a separate superuser role; all admins have the same level of authority. A distinct superuser role can be added if the organization needs a protected system owner or additional separation of duties. The current app does not protect against an admin removing or demoting the last other admin, so keep more than one trusted admin account.

## Set up an instance

To run the portal locally or create a separate instance, start from a repository checkout and configure services for that instance. A separate instance does not inherit another instance's users, database, Google access, or mail credentials.

1. Install Node.js and npm, then install or provision MongoDB and note the connection string.
2. Create `server/.env` and `client/.env` using the examples in [Run locally](#run-locally). Use a dedicated MongoDB database and generate new `JWT_SECRET` and `SECRET_ENCRYPTION_KEY` values for this instance.
3. Configure Google OAuth credentials for the client origin. Add Drive and Calendar callback URLs and credentials if those integrations will be used. Configure reCAPTCHA keys for password sign-in.
4. Optionally configure Gmail or SMTP for invitation email. If mail is not configured, admins can still create accounts, but invitation email will not be delivered.
5. Install dependencies and create the first admin account:

   ```bash
   cd server
   npm install
   # Set LOCAL_ADMIN_EMAIL and LOCAL_ADMIN_PASSWORD in .env first.
   node scripts/createAdmin.js
   ```

   This creates the first active admin account in the configured MongoDB database. Keep the bootstrap credentials private and remove those two settings from the environment after account creation.
6. Start the API with `npm run dev`. In a second terminal, install and start the client:

   ```bash
   cd client
   npm install
   npm run dev
   ```

7. Sign in as the initial admin and invite staff and any additional admins from user management.

For a hosted deployment, configure the production client/API URLs and Google callback URLs, use HTTPS, and manage environment variables and service credentials outside the source repository. Review the [Operations guide](docs/OPERATIONS.md) and [System status](#system-status) before deployment.

## Run locally

### Requirements

- Node.js and npm
- MongoDB connection string
- Google OAuth credentials for sign-in
- Google Drive and Calendar credentials for those integrations
- A reCAPTCHA site key and secret for password sign-in

### 1. Configure the server

Create `server/.env` with the values for your environment:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
SECRET_ENCRYPTION_KEY=your_32_byte_base64_or_64_character_hex_key

GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_DRIVE_REDIRECT_URI=your_drive_oauth_callback_url
GOOGLE_CALENDAR_REDIRECT_URI=your_calendar_oauth_callback_url
GOOGLE_SERVICE_ACCOUNT_KEY_FILE=path_to_service_account_key_file
SHARED_OWNER_EMAIL=google_account_used_for_shared_drive

RECAPTCHA_SECRET_KEY=your_recaptcha_secret_key
MAIL_USER=your_sender_email
MAIL_APP_PASSWORD=your_mail_app_password
MAIL_HOST=optional_smtp_host
MAIL_PORT=587
MAIL_SECURE=false
MAIL_PASS=optional_smtp_password
MAIL_FROM=OVPCASSS Portal <sender@example.edu.ph>
```

Some integrations are optional for local development. Configure their credentials and callback URLs before using their connected features. Keep `.env` files and credential files private; never commit secrets to the repository.

Install dependencies and start the API:

```bash
cd server
npm install
npm run dev
```

### 2. Configure the client

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
RECAPTCHA_SITE_KEY=your_recaptcha_site_key
```

Install dependencies and start the development server in a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The Google OAuth client ID should be configured for the local origin in Google Cloud Console.

## Project structure

```text
.
|-- client/       # React application
|   |-- src/
|   |   |-- components/
|   |   |-- lib/
|   |   `-- pages/
`-- server/       # Express API and MongoDB models
    |-- middleware/
    |-- models/
    |-- routes/
    |-- scripts/
    `-- utils/
|-- docs/         # Project overview, planning, architecture, requirements and operations
```

## Collaboration

This system is a **student-developed project for Bukidnon State University's Office of the Vice President for Culture, Arts, Sports and Student Services (OVPCASSS)**. It is a collaboration between BukSU students and BukSU OVPCASSS, with students contributing to the design and development and the office providing the service context and needs the portal is intended to support.

## License

The OVPCASSS Portal is proprietary software. Copyright (c) 2026 Bukidnon State University / OVPCASSS. All rights reserved. See [LICENSE](LICENSE).
