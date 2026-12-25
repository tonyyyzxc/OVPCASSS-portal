# OVPCASSS Portal Functional Requirements

Status legend: **Implemented**, **Partial**, **Not implemented**, **Decision required**

## Accounts and Authentication

| ID | Requirement | Status |
|---|---|---|
| AUTH-01 | Users sign in with Google or invited password credentials | Implemented |
| AUTH-02 | Self-signup is disabled | Implemented |
| AUTH-03 | Admin must invite a user | Implemented |
| AUTH-04 | Session uses an HttpOnly cookie | Implemented |
| AUTH-05 | Logout and password changes revoke sessions | Implemented |
| AUTH-06 | Password reset by email | Not implemented |
| AUTH-07 | Login account lockout and rate limiting | Implemented |

## Users

| ID | Requirement | Status |
|---|---|---|
| USR-01 | Admin can list users | Implemented |
| USR-02 | Admin can invite a user with office and role | Implemented |
| USR-03 | Email addresses are unique and case-insensitive | Implemented |
| USR-04 | Admin can remove a user | Implemented |
| USR-05 | Admin can edit name, office and role | Implemented |
| USR-06 | Invite resend | Not implemented |
| USR-07 | Removed-user document ownership policy | Decision required |

## Document Requests

| ID | Requirement | Status |
|---|---|---|
| REQ-01 | Admin creates a title, note and target offices | Implemented |
| REQ-02 | Staff see only their office requests; admins see all | Implemented |
| REQ-03 | Request state derives from the latest document | Implemented |
| REQ-04 | Request due dates and reminders | Not implemented |
| REQ-05 | Deleting a request retains submitted documents | Implemented |

## Documents and Review

| ID | Requirement | Status |
|---|---|---|
| DOC-01 | Upload files up to 25 MB with optional notes | Implemented |
| DOC-02 | Record the uploader's office automatically | Implemented |
| DOC-03 | Upload answers only the uploader's office request | Implemented |
| DOC-04 | Admin can approve, reject or return to Pending | Implemented |
| DOC-05 | Record reviewer name, email and date | Implemented |
| DOC-06 | Decision history | Not implemented |
| DOC-07 | View and preview documents | Implemented |
| DOC-08 | Required rejection reason | Not implemented |
| DOC-09 | Revision-to-request and prior-document links | Not implemented |
| DOC-10 | Document comments with author-only deletion | Implemented |
| DOC-11 | Uploader can delete its document | Implemented |
| DOC-12 | Admin document deletion | Implemented in code |
| DOC-13 | Staff see only own-office or own-uploaded documents | Implemented |
| DOC-14 | Sub-office final approval hierarchy | Decision required |

## Announcements

| ID | Requirement | Status |
|---|---|---|
| ANN-01 | Logged-in users can read announcements | Implemented |
| ANN-02 | Title, body and up to five attachments | Implemented |
| ANN-03 | Admin pinning with pinning admin recorded | Implemented |
| ANN-04 | Authors and admins can delete announcements | Implemented |
| ANN-05 | Posting permission by role | Decision required |

## Schedule

| ID | Requirement | Status |
|---|---|---|
| SCH-01 | All users see schedule events | Implemented |
| SCH-02 | Admin can create events for any office | Implemented |
| SCH-03 | Staff can create events only for the own office | Implemented |
| SCH-04 | Creators edit and delete own events; admins manage all | Implemented |
| SCH-05 | Event title, description, times, color, category and tags | Implemented |
| SCH-06 | Google Calendar synchronization | Implemented |

## Profile

| ID | Requirement | Status |
|---|---|---|
| PRF-01 | Upload or remove profile photo with Google fallback | Implemented |
| PRF-02 | Admin can update name, office and role | Implemented |
