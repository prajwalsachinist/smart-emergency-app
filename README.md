# SwiftAid - Smart Emergency Response System

SwiftAid is a role-based emergency operations platform built with Expo (React Native + Web) and a Node.js/Express + MongoDB backend.

It supports incident creation, auto-dispatch, live status tracking, map visualization, escalation workflows, and real-time alerts for both Operators and Responders.

Architecture document: see [architecture.md](./architecture.md).

## What This Project Demonstrates

- End-to-end full-stack development (mobile/web frontend + REST + realtime backend).
- Role-based product flows with differentiated permissions and actions.
- Live operational updates using Socket.IO.
- Practical incident lifecycle management and escalation logic.
- Theming and responsive UI across web/mobile with Expo Router.

## Tech Stack

Frontend (`smart-emergency-app`)
- Expo SDK 54
- React Native + React Native Web
- Expo Router (file-based routing)
- React Navigation (tabs/stack)
- Axios
- Socket.IO client

Backend (`smart-emergency-app-be`)
- Node.js + Express 5
- MongoDB + Mongoose
- Socket.IO

## Repository Layout

This repo is typically used with two sibling folders:

- `smart-emergency-app` -> Frontend (Expo app)
- `smart-emergency-app-be` -> Backend (Express API + Socket server)

## Core Functionality

### Authentication and Role Access

- Demo login route with role-based access.
- Separate app experiences for:
  - Operator
  - Responder
- Route guards in tab layouts redirect users if role mismatch occurs.

### Operator Workflows

- Dashboard with operational KPIs:
  - Active incidents
  - Critical incidents
  - Escalated cases
  - Resolved incidents
- Incident list and detail views.
- Incident actions:
  - Escalate
  - Withdraw/cancel
- Create/log incident flow.
- Alerts feed with live updates.
- Live map with filters (type + severity).

### Responder Workflows

- Responder dashboard with dynamic user greeting and unit context.
- Current assignment visibility and action controls:
  - Accept
  - En Route
  - On Site
  - Request Backup
  - Resolve
- Team awareness incidents.
- Incidents list + map view.
- Alerts feed (scoped to responder-relevant incidents).

### Incident and Alert Behavior

- Incident creation triggers auto-dispatch to best available unit (based on incident type).
- Status changes update timeline and broadcast live updates.
- Escalation increases escalation level; operator escalation can also increase severity.
- Notifications are emitted live via socket events.
- Read/unread alert state persisted on client (web localStorage / in-memory fallback).

### Map and Visualization

- Web map integration using Google Maps JS API.
- Non-web fallback map screen support.
- Pin filtering by:
  - Incident type
  - Severity
- Responder map scope can be constrained to own/team incidents.

### UI/UX and Theme

- Global top header component and role tab bars.
- Theme system:
  - Light / Dark / System-aware behavior
  - Shared color tokens and typography
- Branded app logo used in header and favicon.

## Architecture Notes

Frontend state
- `AuthContext` for current user and login/logout.
- `IncidentsContext` for incidents, refresh, status updates, escalation actions.
- `AppThemeContext` for resolved theme mode and navigation theme.

Realtime
- Backend emits socket events such as:
  - `incidentCreated`
  - `incidentUpdated`
  - `incidentResolved`
  - `incidentEscalated`
  - `notificationCreated`
- Frontend subscribes and refreshes context/list data accordingly.

Backend services
- `dispatchService` handles unit assignment/release.
- `escalationService` supports optional auto-escalation cycles.

## Backend API Overview

Base URL: `http://localhost:5000/api`

Health
- `GET /health`

Incidents
- `GET /incidents`
- `GET /incidents/:id`
- `POST /incidents`
- `POST /incidents/:id/status` (also PATCH)
- `POST /incidents/:id/escalate` (also PATCH)

Units
- `GET /units`
- `POST /units`
- `PATCH /units/:id/status`

Notifications
- `GET /notifications?role=operator|responder|all&limit=50&unitId=...`

Simulation
- `POST /simulate/incident`

## Setup Instructions

## 1) Backend Setup (`smart-emergency-app-be`)

Install and run:

```bash
cd ../smart-emergency-app-be
npm install
npm run dev
```

Expected defaults:
- API/Socket port: `5000`

Environment (`smart-emergency-app-be/.env`) example:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart-emergency
ENABLE_AUTO_ESCALATION=false
ESCALATION_INTERVAL_MS=15000
```

## 2) Frontend Setup (`smart-emergency-app`)

Install and run:

```bash
cd ../smart-emergency-app
npm install
npm run web
```

Environment (`smart-emergency-app/.env`) example:

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:5000/api
EXPO_PUBLIC_SOCKET_URL=http://localhost:5000
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_KEY
```

Available scripts:

```bash
npm run start
npm run web
npm run android
npm run ios
npm run lint
```

## Demo Flow (Quick)

1. Start backend.
2. Start frontend (`npm run web`).
3. Login as Operator.
4. Create/log an incident and observe:
   - Auto assignment
   - Live dashboard/alerts update
   - Incident appears on map
5. Escalate from Operator and verify:
   - Escalation level change
   - Severity bump (operator escalation path)
   - Live alert propagation
6. Login as Responder and verify:
   - Assignment visibility
   - Responder action flow (Accept -> En Route -> On Site -> Resolve)
   - Live alert updates

## Known Notes

- A browser console warning like:
  - `A listener indicated an asynchronous response...`
  is typically extension-related (Chrome/Edge extension messaging), not app logic.
- Some `app/src/data/*` files remain for demo scaffolding and route compatibility.

## Future Enhancements

1. JWT/session-based authentication and secure RBAC.
2. Admin Dashboard for user/unit management, site configuration, and system health monitoring.
4. Audit trail and policy-driven authorization middleware.
5. In-app Chat and Voice Bridge between operator and responder teams.
6. Configurable SLA/escalation rules per incident type and site.
7. Analytics and post-incident reporting (MTTA, MTTR, trend insights).
8. Test suite (unit + integration + E2E) with CI/CD pipeline.
9. Offline-first responder mode with queued updates and background sync.
