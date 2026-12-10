# LittleWed UI/UX Modernization — Inventory & Checklist

Goal: modernize every route/interface without changing backend, APIs, auth, Prisma schema, business logic, or flows.

Legend: `[ ]` pending · `[~]` in progress · `[x]` done

## Foundation
- [x] Design tokens (`app/globals.css`): brand, surfaces, radii, shadows, motion
- [x] Shared primitives (`components/ui/*`): Button, Card, Chip, Field, PageHeader, EmptyState, Skeleton, BottomSheet, BottomNav
- [~] Cross-route shared: `EventSelector` done; `NotificationsPage`, `ToasterWithClose` pending

## Public / marketing / legal
- [x] `/` (redirect stub)
- [x] `/about`
- [ ] `/pricing`
- [x] `/privacy-policy`
- [x] `/data-deletion`
- [x] `/payment/success`
- [x] `/check-in/success`
- [x] `/qr-demo`

## Auth / onboarding
- [x] `/login`
- [x] `/signup`
- [x] `/signup/complete`
- [x] `/auth/google-callback`
- [x] `/forgot-password`
- [x] `/client/pending-activation`

## Admin console (`/admin/*`)
- [x] Admin shell (`app/admin/layout.tsx`)
- [x] `/admin` dashboard
- [x] `/admin/tenants`, `/admin/tenants/new`, `/admin/tenants/[id]`, `/admin/tenants/[id]/manage`
- [x] `/admin/users`, `/admin/staff`
- [x] `/admin/credit-requests`
- [x] `/admin/logs`, `/admin/system-logs`
- [x] `/admin/reports`
- [x] `/admin/templates`, `/admin/broadcast`
- [ ] `/admin/notifications`

## Client workspace (`/client/*`)
- [ ] `/client/dashboard` (partly modernized)
- [ ] `/client/settings`, `/client/settings/guest-page`
- [ ] `/client/billing`, `/client/reports`
- [ ] `/client/notifications`, `/client/about`, `/client/success`
- [ ] `/client/events`, `/client/events/new`, `/client/events/[id]`
- [ ] `/client/events/[id]/{rsvps,remind,reminder-message,guest-page}`
- [x] `/client/events/[id]/contributions` (fintech redesign, commit `4dc5df2`)
- [ ] `/client/guests/*`
- [ ] `/client/invitations/*`
- [ ] `/client/staff`, `/client/staff/dashboard`
- [x] `/client/check-in/*` (`select-event` + station views use shared UI; EventSelector modernized)

## Public guest / invite
- [x] `/invite/[token]`, `/invite/[token]/invitation`
- [x] `/guest/[token]`
- [x] `/check-in`, `/check-in/success`

## Legacy / parallel routes
- [x] `/events*`, `/guests*`, `/invitations*`, `/send-invitations-server*`, `/invite/add`, `/invite/preview`

## Verification log
- Contribution dashboard: eslint + tsc + build pass (commit `4dc5df2`).
- Whole-app pass (this session): `npx tsc --noEmit` clean; `npm run build` pass.
