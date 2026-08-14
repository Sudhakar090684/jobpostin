# JobPostIn

A full-stack jobseeker application for India, backed by Supabase Auth and PostgreSQL.

## Included

- Email/password registration with email verification
- Mobile number verification flow through Supabase phone OTP
- Secure persistent sessions and password recovery
- Row-level security for profiles, saved jobs and applications
- Database-backed job listings
- Responsive job search, save and quick-apply experience
- Jobseeker profile and application dashboard

## Local development

```bash
npm install
npm run dev
```

The checked-in publishable Supabase key is safe for browser use. Access is protected by PostgreSQL row-level security. A private service-role key is never used or committed.

## Production authentication setup

In the Supabase dashboard:

1. Set the Auth Site URL to the production JobPostIn URL.
2. Add local and production redirect URLs.
3. Configure custom SMTP for reliable production email delivery.
4. Update the signup email template to show the six-digit `{{ .Token }}` if manual email-code entry is required; otherwise users can use the default confirmation link.
5. Enable Phone Auth and configure an SMS provider such as Twilio, Vonage, MessageBird or TextLocal.
6. Keep leaked-password protection and sensible OTP rate limits enabled.

Without an SMS provider, email registration works but mobile OTP delivery remains unavailable.

## Database

The live Supabase project contains:

- `profiles`
- `jobs`
- `saved_jobs`
- `applications`

All tables have row-level security. Passwords and OTPs are managed exclusively by Supabase Auth and are not stored in application tables.
