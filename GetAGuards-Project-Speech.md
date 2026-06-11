# Get A Guards - Project Presentation Speech

## 1. Opening (30 seconds)

"Get A Guards is a next-generation on-demand security platform — think of it as Uber for security guards, but with enterprise-grade safety infrastructure built into every tap.

In a world where personal and property safety is non-negotiable, Get A Guards connects clients with licensed security professionals through a real-time, GPS-tracked ecosystem. Every patrol is live-mapped, every incident is timestamped, and every emergency triggers a multi-channel alert system — including smart-home sirens, automated voice calls, and push notifications."

## 2. Three User Roles & RBAC

"The platform is built around three distinct user roles, enforced at the database level through Row-Level Security:

- **Client** — books guards, tracks patrols, manages emergency contacts, and controls smart-home devices.
- **Guard** — accepts bookings, conducts patrols, files incident reports, and earns through Stripe-connected payments.
- **Admin** — oversees operations via an external WordPress dashboard, managing guard verifications, incidents, and payouts.

Role checks use a `SECURITY DEFINER` `has_role()` function to prevent recursive RLS issues."

## 3. Frontend Walkthrough

### Tech Stack
- React 18 + Vite + Tailwind CSS + TypeScript
- Mapbox GL JS for real-time tracking
- Framer Motion for animations
- Capacitor 8 for native Android builds (API 35)
- PWA with Workbox for offline resilience

### Landing Page
- Glassmorphism hero section with brand color `#0D1F2D`
- Four-step timeline: Sign Up → Choose Service → Real-Time Tracking → Emergency Response
- Transparent overlay at 50% opacity with 1px borders and subtle backdrop blur

### Authentication
- Email + password with eye-toggle visibility
- Google OAuth (single sign-on)
- Twilio phone OTP with 5-minute expiry and 60-second resend timer
- Role resolution happens before any dashboard redirect

### Client Dashboard
- **Live Map**: 30-second GPS refresh, 2-minute stale detection with amber markers
- **Booking Workflow**: Broadcast model — guards claim jobs atomically, system binds the first responder
- **Panic Button**: 10-second countdown, then triggers 6 alert channels:
  1. Emergency contacts (voice call via Amazon Polly + SMS with map snapshot)
  2. Smart siren (YoLink X3 via IFTTT webhook)
  3. Push notifications (VAPID)
  4. Local audio siren fallback (Web Audio API for offline)
  5. Guard dispatch
  6. Optional 911 auto-call (toggleable off — confirmation message reflects status)
- **Emergency Contacts**: Up to 3 contacts, all notified simultaneously
- **Smart Devices**: 6-step YoLink setup guide, exclusive to Clients
- **24/7 Support**: Rule-based chatbot with suggestion chips (911 toggle, panic button, booking, payments, GPS, password reset) — fallback routes to business email or direct call

### Guard Dashboard
- **9-Step Registration**: Mandatory compliance with Zod validation (Canadian postal codes, SIN format, age limits)
- **PDF Generation**: `generate-registration-pdf` edge function produces signed compliance documents
- **Patrol Tracking**: Live GPS breadcrumb trail with incident flagging
- **Incident Reports**: Timestamped, geotagged, with photo upload
- **Bank Details**: Input-masked form, only metadata forwarded to WordPress webhook

### Admin Integration
- External WordPress dashboard at `getaguards.org`
- Webhook event catalog handles: guard registration, incident alerts, profile changes, payout requests

### Mobile & PWA Polish
- Custom Android splash screen (2.5s, Framer Motion animated)
- Hardware back-button preservation hook
- Glassmorphism mobile navbar (`bg-background/30 backdrop-blur-2xl`)
- Network-first caching, `skipWaiting` for instant updates

## 4. Backend Walkthrough

### Database & Auth (Lovable Cloud)
- Supabase PostgreSQL with full RLS on every public table
- `GRANT` statements on every table for `authenticated` and `service_role`
- `user_roles` table with `app_role` enum (`client`, `guard`, `admin`)
- JWT verification with `getClaims(token)` for edge functions marked `verify_jwt = false`

### Edge Functions (16+ deployed)
| Function | Purpose |
|----------|---------|
| `map-tokens` | Secure Mapbox token rotation |
| `push-notifications` | VAPID broadcast for panic, bookings, incidents |
| `emergency-call` | Amazon Polly voice + SMS dispatch |
| `smart-siren` | YoLink X3 IFTTT webhook JSON payload |
| `booking-broadcast` | Atomic job claim & binding |
| `stripe-payments` | $35/hr billing, pay-after-acceptance |
| `anomaly-analysis` | AI-assisted incident pattern detection |
| `profile-change` | Webhook approval for locked profile edits |
| `send-phone-otp` / `verify-phone-otp` | Twilio OTP flow |
| `generate-registration-pdf` | Guard compliance document |

### External Integrations
- **Stripe**: Subscription tiers, EU VAT handling, free shipping >50 EUR
- **Twilio**: OTP + emergency SMS
- **Amazon Polly**: Emergency contact voice calls
- **Mapbox**: Real-time maps + geocoding
- **YoLink / IFTTT**: Smart-home siren activation
- **WordPress**: Admin webhook routing

### Security Hardening
- XSS prevention: `textContent` / `setDOMContent` for all dynamic DOM insertion (Mapbox markers)
- Password fields globally include eye-toggle visibility
- Empty strings explicitly converted to `null` before PostgreSQL upserts on date/enum fields
- Android keystore `.jks` excluded from repo via `.gitignore`

## 5. Standout Features Recap

1. **Multi-channel panic button** — 6 simultaneous alert vectors
2. **Toggleable 911** — Respects user preference, confirms in UI
3. **Live GPS tracking** — 30s updates, stale detection
4. **Atomic booking claims** — No double-assignment race conditions
5. **9-step guard compliance** — Zod-validated, PDF-documented
6. **Smart-home integration** — YoLink X3 siren from app tap
7. **24/7 rule-based chatbot** — Instant answers, human fallback
8. **Cross-platform** — Web, PWA, native Android from single codebase

## 6. Closing

"Get A Guards isn't just a booking app — it's a safety infrastructure layer. Every design decision, from the 10-second panic countdown to the glassmorphism UI, serves a single purpose: making security accessible, accountable, and immediate.

Thank you. I'm happy to take questions on any part of the stack, the safety protocols, or the business model."
