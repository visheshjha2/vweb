# Plan: Add Privacy, Consent, and Data-Handling Controls

## Goal
Implement the requested consent interface, personal-data notices, privacy pages, rights-request flow, and safeguards while preserving VWEB's existing visual style. This improves the app's controls and disclosures; it is not a legal-compliance certification.

## What exists today
- The homepage and Contact page each collect name, email, and message; both send data to Formspree and the Cloud database.
- The admin sign-in form collects email and password. There are no newsletter, checkout, advertising-pixel, or cookie-consent features in the app code.
- Visitor analytics and click tracking are currently enabled in the published project settings.
- Contact messages are publicly insertable but only admins can view, update, or delete them.

## Work
1. Add a site-wide, non-modal consent banner with equally prominent Accept All, Reject All, and Manage Preferences actions, explicit opt-in defaults, a preferences dialog, GPC handling, and a persistent Cookie Preferences link in both footer layouts.
2. Add plain-language data notices and unchecked required consent controls to both contact forms, the rights-request form, and admin sign-in. Include the exact fields and purpose, and link to the Privacy Policy and Privacy Rights pages.
3. Add `/privacy-policy` and `/privacy-rights`. The rights page will support access, correction, erasure, consent withdrawal, representative nomination, and a grievance request, plus officer contact and response target.
4. Store rights requests and consent events in private-by-default tables. Add explicit grants, RLS, server-side validation, admin-only review, and an append-only consent log. Keep personal data out of URL parameters and client console output.
5. Update the admin panel to review privacy requests. Add tests for the specified validation and consent rules, and record the architecture decisions in `AGENTS.md`.
6. Address server-side rate limiting only if approved; the backend has no standard rate-limiting primitive, so any custom limiter would be best-effort.

## Details to confirm
- Grievance Officer email, response target, and retention periods are user-specific and will not be represented as confirmed facts until supplied.
- The built-in visitor analytics cannot be held back per visitor by this banner: its page-visit collection runs before a choice. Turning the project setting off is the only way to ensure it records nothing before consent, but then it stays off after acceptance too.

## Technical approach
- Use the existing React, React Router, Shadcn controls, Zod validation, Cloud database, and VWEB theme.
- Use the consent module and Consent Mode defaults, configured to ask every visitor. No optional third-party pixel is currently present.
- Create database schema changes through the Lovable Database migration workflow, with grants before RLS policies and no public read access to personal records.
- Leave the rate limiter out unless the user approves the stated tradeoff.
