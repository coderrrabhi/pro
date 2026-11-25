# OrganicSMM

OrganicSMM is a social media marketing (SMM) panel focused on organic-looking, naturally paced delivery for Instagram and other platforms.

## Features

- User dashboard with wallet, deposits and full order history
- Service catalogue with categories, pricing and per-service limits
- Single, mass and scheduled (drip-feed) ordering
- Automatic order status sync and refill handling
- Admin panel for services, users, payments, settings and support
- Crypto and UPI payment gateway integration with server-side verification
- Reseller-friendly REST API (v2 compatible)
- Responsive, mobile-first interface

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** PostgreSQL, PostgREST, GoTrue auth, Deno edge functions (Docker Compose)
- **Hosting:** Nginx reverse proxy behind Cloudflare

## Project structure

```text
src/        React web application
supabase/   database migrations and edge functions
public/     static assets
```

## Getting started

```bash
# install dependencies
npm ci

# start local development server
npm run dev

# production build
npm run build
```

Create a local `.env` file with your own configuration values before running.
Environment files, keys and customer data are never committed to this repository.

## Security

- All secrets are supplied through environment variables only
- Payments are credited only after verification with the payment provider
- Database access is protected by row-level security policies

## License

Proprietary. All rights reserved. This source is published for reference and
may not be copied, redistributed or resold without written permission from the owner.
