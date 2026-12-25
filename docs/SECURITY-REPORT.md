# OVPCASSS Portal Security Implementation Report

Date: 2026-12-25

## Summary

The portal now includes application-level rate limiting, account lockout, CSRF origin and token checks, security headers, request-size limits, session rotation, refresh-token encryption, OAuth state cookies, and server-side document authorization.

## Implemented

| Control | Implementation | Status |
|---|---|---|
| Session cookie | Seven-day HttpOnly cookie, `Secure` in production, `SameSite=Lax` for sessions | Implemented |
| Session rotation | Successful password and Google login increment `tokenVersion` | Implemented |
| Session revocation | Logout, password changes, account deletion, role updates, and account removal invalidate sessions | Implemented |
| Password hashing | bcrypt cost 10 | Implemented |
| Account lockout | Five failed password attempts lock the account for 15 minutes | Implemented |
| Login rate limiting | Ten login requests per 15-minute window | Implemented |
| General API rate limiting | 300 requests per 15-minute window per client | Implemented |
| reCAPTCHA | Password login requires a valid reCAPTCHA token | Existing control |
| CSRF protection | Signed double-submit cookie and `X-CSRF-Token` validation for unsafe methods | Implemented |
| Origin validation | Exact `CLIENT_URL` origin check and cross-site request rejection | Implemented |
| Security headers | Helmet adds baseline headers, CSP, frame protection, MIME sniffing protection, and HSTS in production | Implemented |
| Request size limits | JSON and URL-encoded bodies limited to 100 KB | Implemented |
| Upload limits | Document and announcement uploads remain limited to 25 MB | Existing control |
| Refresh-token encryption | AES-256-GCM with a 12-byte random IV and authentication tag | Implemented |
| Legacy secret migration | Legacy plaintext refresh tokens can still be read and are encrypted on their next OAuth connection | Partial migration |
| Google login identity | Existing users are rejected if the Google subject does not match the linked subject | Implemented |
| Document authorization | Staff can list and open only their office's documents or documents they uploaded | Implemented |
| Drive OAuth state | HttpOnly, short-lived state cookie replaces signed-JWT-only state handling | Implemented |
| Calendar OAuth state | Existing nonce cookie remains validated and cleared after callback | Existing control |
| Mail configuration | Generic SMTP or Gmail configuration with separate sender and password settings | Implemented |

## Security Review Findings

| # | Severity | Area | Vulnerability | Confidence |
|---|---|---|---|---|
| 1 | HIGH | Documents | Staff could list and open documents outside their office | 10/10 |
| 2 | HIGH | Google secrets | Drive and Calendar refresh tokens were stored in plaintext | 10/10 |
| 3 | MEDIUM | Authentication | Password login had no lockout or failed-attempt tracking | 9/10 |
| 4 | MEDIUM | CSRF | Unsafe cookie-authenticated routes lacked explicit CSRF validation | 9/10 |
| 5 | MEDIUM | Security headers | Baseline security headers and request-size policy were missing | 9/10 |
| 6 | HIGH | Google login | Existing linked accounts did not verify the Google subject identifier | 8/10 |
| 7 | MEDIUM | Rate limiting | Login and API endpoints had no application-level throttling | 9/10 |
| 8 | MEDIUM | Role changes | Role, office, and status changes did not consistently invalidate sessions | 9/10 |
| 9 | MEDIUM | Drive OAuth | Drive state was signed JWT-only and not bound to a one-time browser cookie | 8/10 |
| 10 | MEDIUM | Mail | Gmail-only configuration lacked sender validation and generic SMTP support | 9/10 |

## Deployment Requirements

Set these values in `server/.env`:

```env
JWT_SECRET=your_long_random_secret
SECRET_ENCRYPTION_KEY=32_byte_base64_key_or_64_character_hex_key
NODE_ENV=production
```

For a reverse proxy, configure the server only behind the proxy it trusts. The server currently trusts one proxy hop for IP-based request limiting.

For email, configure either:

- Gmail: `MAIL_USER` and `MAIL_APP_PASSWORD`
- SMTP: `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, and `MAIL_FROM`

## Validation

- React production build completed successfully.
- Production dependency audit reported zero known vulnerabilities.
- Server JavaScript syntax checks completed without reported errors.
- The existing client bundle-size warning remains for chunks larger than 500 KB.

## Remaining Operational Work

- Rotate existing refresh tokens after deployment and verify the AES-256-GCM key is backed up securely.
- Replace in-memory rate-limit counters with a shared store such as Redis for multi-instance deployments.
- Review and tune CSP directives in a production browser, especially if third-party embeds are added.
- Complete an external penetration test and university privacy/security review before production use.
- Confirm retention periods and approved account-removal procedures with OVPCASSS and BukSU.
