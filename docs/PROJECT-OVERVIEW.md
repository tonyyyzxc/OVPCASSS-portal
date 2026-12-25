# OVPCASSS Portal Project Overview

## Purpose

The OVPCASSS Portal is a centralized workspace for the Office of the Vice President for Culture, Arts, Sports and Student Services at Bukidnon State University. It provides a shared place for document requests and reviews, office schedules, announcements, account management and cross-office search.

The portal replaces disconnected document passing through email, chat and personal folders with one traceable workflow.

## Users

| Role | Scope |
|---|---|
| Admin | Invites users, manages accounts, creates document requests, reviews documents and manages portal-wide announcements and schedules |
| Staff | Uploads documents, answers requests for the user's office, posts permitted schedule events and uses announcements and documents |

Every user belongs to one office. The available offices are maintained in the account and office configuration.

## Features

- Upload, preview, review and track documents in Google Drive
- Request documents from one or more offices
- Approve or reject documents and return pending items for review
- Comment on document decisions
- Publish announcements with up to five file attachments
- Create, edit and synchronize schedules
- Search documents, requests, announcements and schedule events
- Manage profile photos, passwords and account details
- Use Google or invited password authentication

## Technology

- React 19 and Vite
- React Router
- Tailwind CSS, Radix UI and Lucide
- Node.js and Express
- MongoDB and Mongoose
- Google Drive and Google Calendar APIs
- Google OAuth and reCAPTCHA
- JWT-backed HttpOnly sessions
- bcrypt password hashing

## Privacy and Use

The portal processes account details, office information, profile photos, documents, comments and activity needed to operate its services.

- Use is limited to authorized OVPCASSS work.
- The portal uses a strictly necessary HttpOnly session cookie.
- Google authentication and reCAPTCHA may process third-party security identifiers.
- Retention follows OVPCASSS and BukSU information-management policies.
- Suspected unauthorized access or exposed records should be reported to the OVPCASSS system administrator.

## Development Status

Core workflows are available. Authentication and role-based access controls exist, but the system requires security hardening, automated tests, policy approval and an external review before production use with sensitive information.
