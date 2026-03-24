# Architecture Overview (1-Page)

## System Design

**SwiftAid** is a multi-platform emergency response platform with real-time incident tracking and dispatch.

┌─────────────────────────────────────────────────────────────┐
│  Frontend Layer (Expo Router)                               │
├─────────────────────────────────────────────────────────────┤
│  smart-emergency-app                                        │
│  • Native (iOS/Android) + Web                               │
│  • Role-based routing (Operator / Responder)                │
│  • Real-time subscriptions via Socket.IO                    │
└────────┬────────────────────────────────────────── ─────────┘
         │ REST (Axios) / WebSocket (Socket.IO)    
         v                                          
┌─────────────────────────────────────────────────────────────┐
│  Backend Layer (Express + MongoDB)                          │
├─────────────────────────────────────────────────────────────┤
│  Controllers: Incidents, Units, Notifications, Simulation   │
│  Services: Dispatch, Escalation                             │
│  Models: Incident, Unit, Notification w/ Timeline           │
│  Real-time: Socket.IO event streaming                       │
└─────────────────────────────────────────────────────────────┘

---

## Frontend Architecture

**Stack**: Expo + React Native + Expo Router + TypeScript

**Structure**:
- **Routing**: File-based (`app/(operator)/*`, `app/(responder)/*`) with role guards
- **State**: Three contexts
  - `AuthContext` → login, role, logout
  - `IncidentsContext` → incident list, status, escalation
  - `AppThemeContext` → theme + navigation styling
- **Services**: `api.js` (REST), `socket.js` (WebSocket subscription)
- **UI**: Shared components (cards, badges, status pills, action bars) + role dashboards

**Key Screens**: Login, Dashboard, Incidents, Alerts, Map, Create Incident

---

## Backend Architecture

**Stack**: Express + MongoDB + Socket.IO + Mongoose

**Layers**:
1. **Routes** → `/api/incidents`, `/api/units`, `/api/notifications`, `/api/simulate`
2. **Controllers** → incidentController, unitController (business logic)
3. **Services**:
   - `dispatchService` → Distance-optimized unit assignment (haversine calculation) + load balancing
   - `escalationService` → Auto-escalation monitoring + dynamic reassignment on priority changes
4. **Models** → Incident, Unit, Notification with indexed fields for performance
5. **Real-time** → Socket.IO server on HTTP; emits 5 core events

**Incident Lifecycle**: open → assigned → acknowledged → en_route → on_site → resolved/cancelled

**Severity Levels**: critical, high, medium, low (escalate upward chain)

**Dispatch Strategy**: 
- Smart unit assignment by haversine distance + capacity weighting
- Auto-create units if none available (scale-friendly)
- Dynamic reassignment on escalation to optimize response

---

## Core Data Flows

| Flow | Steps | Real-time Event |
|------|-------|-----------------|
| **Incident Creation** | Operator creates → Backend persists → dispatchService assigns unit | `incidentCreated`, `updated`, `notificationCreated` |
| **Responder Action** | Responder updates status (Accept/En Route/On Site/Resolve) | `incidentUpdated`, optional `Resolved`, `notificationCreated` |
| **Escalation** | Request escalation → severity increases → re-assign if needed | `incidentEscalated`, `updated`, `notificationCreated` |

**Event Contract**: `incidentCreated` · `incidentUpdated` · `incidentResolved` · `incidentEscalated` · `notificationCreated`

---

## Key Design Decisions

| Aspect | Choice | Reason |
|--------|--------|--------|
| **Multi-platform UI** | Expo + React Native | Ship mobile + web from single codebase |
| **Real-time sync** | REST + Socket.IO | REST for persistence, WebSocket for live updates |
| **State management** | Context API | Lightweight, sufficient for incident scope |
| **Dispatch logic** | Distance-optimized + dynamic reassignment | Nearest + capable unit; auto-optimize on escalation |
| **Database indexing** | createdAt, status, type | Fast queries for dashboard filters |

---

## Optimization & Intelligence

- **Frontend**: Expo builds (EAS) → iOS/Android app stores + web hosting
  - **UI/UX**: Premium login screen with role-based guidance
  - **Performance**: Context-based state (no Redux overhead)
- **Backend**: Node.js server + MongoDB Atlas (or self-hosted)
  - **Simulation**: Batch incident generation (`/api/simulate/batch`) for load testing
  - **City-Scale Ready**: Auto-create units, distance calculation handles 100s of incidentless available unit (km-aware)
- **Capacity Weighting**: Prioritizes units with higher capacity as tiebreaker
- **Dynamic Reassignment**: On escalation (L2+), system re-evaluates and reassigns to optimal unit
- **Auto-Scaling**: Creates new units on-demand when none available (city-level ready)
- **Audit Trail**: Complete timeline of all assignments + reassignments for compliance
- **Real-time**: Socket.IO clients auto-reconnect; fallback to REST polling if needed

---

## Security & Compliance

- CORS configured (currently permissive; tighten for production)
- Role-based route guards (operator/responder separation)
- Detailed audit trail via incident timeline
- Example: `demoUsers.js` for testing (replace with proper auth in production)

