# OVPCASSS Portal Project Plan

## Current Delivery

The initial application provides core document, request, announcement, schedule and account workflows.

### Completed

- Google and password sign-in
- Admin invitation and account management
- Office-scoped requests
- Document upload, metadata, preview and review
- Rejected document retention
- Document comments
- Announcement publishing and attachments
- Schedule events
- Profile photos and passwords
- Global search
- HttpOnly session authentication
- Responsive navigation
- Security middleware and refresh-token encryption
- About page and sidebar version link

## Open Product Decisions

The following requirements need written confirmation from OVPCASSS:

1. Whether office heads exist and what records they can manage
2. Whether sub-office documents require parent-office approval
3. Whether rejected documents always require a rejection reason
4. Who may publish announcements
5. Whether staff may view other offices' documents
6. Whether admins may delete documents
7. Whether document revisions replace or preserve prior versions
8. How compiled document packets should be generated
9. Data retention and removal periods
10. Email notification rules
11. Forgot-password behavior

## Phase 1 - Product Hardening

- Centralize the office list
- Decide and implement office hierarchy
- Add document and decision history
- Add rejection reasons and revision links
- Add password reset
- Finish user role and status management
- Add invitation resend
- Define removed-user record ownership

## Phase 2 - Security and Reliability

- Replace in-memory rate-limit counters with Redis in multi-instance deployments
- Complete CSRF and CSP browser testing
- Encrypt existing legacy refresh tokens and remove plaintext migration compatibility
- Add automated authentication and authorization tests
- Add document-flow and OAuth integration tests
- Configure structured security and audit logs
- Complete a university privacy and external security review

## Phase 3 - Operations

- Document MongoDB bootstrap and first-admin setup
- Configure secrets outside source control
- Configure production HTTPS and reverse proxy settings
- Establish backups and restore testing
- Add health checks and monitoring
- Define incident and account recovery procedures
- Establish retention and deletion schedules

## Phase 4 - Deployment

- Run a pre-production acceptance test
- Verify Google OAuth callback domains
- Verify Drive folders and owner permissions
- Verify reCAPTCHA and email configuration
- Apply final policy text approved by BukSU
- Train administrators and office staff
- Monitor and support the initial production period
