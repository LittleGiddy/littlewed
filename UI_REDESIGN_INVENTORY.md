# LittleWed UI/UX Modernization — Inventory & Checklist

Goal: modernize every route/interface without changing backend, APIs, auth, Prisma schema, business logic, or flows.

Legend: `[ ]` pending · `[~]` in progress · `[x]` done

## Foundation
- [x] Design tokens (`app/globals.css`): brand, surfaces, radii, shadows, motion
- [x] Shared primitives (`components/ui/*`): Button, Card, Chip, Field, PageHeader, EmptyState, Skeleton, BottomSheet, BottomNav
- [x] Cross-route shared: `EventSelector`, `NotificationsPage`, `NotificationBell`, `ToasterWithClose`, `InstallPrompt`/toast/modal primitives tokenized

## Public / marketing / legal
- [x] `/` (redirect stub)
- [x] `/about`
- [x] `/pricing` (token + shared CTA redesign)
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
- [x] `/admin/events/[id]` (token/semantic polish, logic preserved)
- [x] `/admin/notifications` (shared notifications UI)

## Client workspace (`/client/*`)
- [x] `/client/dashboard`
- [~] `/client/settings`, `/client/settings/guest-page` (token/primitives pass; deeper form/section refactor still possible)
- [x] `/client/billing`; [~] `/client/reports` (token/primitives pass)
- [x] `/client/notifications`, `/client/about`, `/client/success`
- [x] `/client/events`, `/client/events/new`; [~] `/client/events/[id]` (large 3508-line monolith, token-tinted but needs careful staged extraction)
- [~] `/client/events/[id]/{rsvps,remind,reminder-message,guest-page}` (remind/contribution flows modern; RSVP/reminder-message polished; guest-page editor bespoke but tokenized)
- [x] `/client/events/[id]/contributions` (fintech redesign, commit `4dc5df2`)
- [x] `/client/guests` list/add/import-select; [~] `/client/guests/import/[eventId]`, `/client/guests/backup` (token/primitives pass; importer remains a large bespoke flow)
- [~] `/client/invitations/*` (index/selectors modern; send SMS/WhatsApp/sent flows tokenized; card designer remains bespoke/high-regression)
- [x] `/client/staff`; [~] `/client/staff/dashboard` (token polish)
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
- Continuation audit/fix pass: fixed `bg-brand-soft text-white` contrast regression across shared/invitation screens; redesigned `NotificationsPage`/`NotificationBell`/`ToasterWithClose`; polished pricing/admin event detail/shared modals/buttons/forms and invitation send flows. `npx tsc --noEmit` clean. Full `npm run lint` remains noisy due pre-existing repo-wide baseline errors (not introduced by this pass).
