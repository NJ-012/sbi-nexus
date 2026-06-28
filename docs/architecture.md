# SBI Nexus — Architecture

## Overview

SBI Nexus is a three-agent sidecar system for SBI's digital banking platform. It runs alongside (not inside) the Core Banking System (CBS), consuming anonymised event streams and surfacing personalised experiences through the YONO interface.

---

## ASCII Architecture Diagram

```
                          ┌─────────────────────────────────────────────────────┐
                          │                  SBI Nexus Platform                 │
                          │                                                     │
  ┌──────────────┐        │  ┌──────────────────────────────────────────────┐  │
  │  YONO App    │◄───────┼──┤         LangGraph Orchestrator               │  │
  │  (Customer)  │        │  │                                              │  │
  └──────┬───────┘        │  │  NexusState ──────────────────────────────►  │  │
         │                │  │  { userId, consentStatus,                    │  │
         │ user events    │  │    simulationCompleted, healthScore,         │  │
         ▼                │  │    lastNudge, auditLog }                     │  │
  ┌──────────────┐        │  │                                              │  │
  │  CBS / Core  │        │  │  START                                       │  │
  │  Banking     │        │  │    │                                         │  │
  │  System      │        │  │    ▼                                         │  │
  │  (read-only  │        │  │  ┌─────────────────┐                        │  │
  │   tap)       │        │  │  │  consent_node   │ ◄── DPDP check         │  │
  └──────┬───────┘        │  │  │  (Consent       │     POST /consent      │  │
         │                │  │  │   Guardian)     │     /request           │  │
         │ anonymised     │  │  └────────┬────────┘                        │  │
         │ event stream   │  │           │                                  │  │
         ▼                │  │    ┌──────▼───────┐                         │  │
  ┌──────────────┐        │  │    │  conditional │ denied ──► END          │  │
  │  Event Bus   │        │  │    │    edge      │          (consent_      │  │
  │  (mock       │        │  │    └──────┬───────┘           required)     │  │
  │  Kafka)      │        │  │           │ granted                         │  │
  └──────────────┘        │  │           ▼                                  │  │
                          │  │  ┌─────────────────┐                        │  │
                          │  │  │  sandbox_node   │ ◄── FD simulation      │  │
                          │  │  │  (Simulation    │     interest calc       │  │
                          │  │  │   Sandbox)      │     no real txn        │  │
                          │  │  └────────┬────────┘                        │  │
                          │  │           │                                  │  │
                          │  │           ▼                                  │  │
                          │  │  ┌─────────────────┐                        │  │
                          │  │  │  health_node    │ ◄── score compute      │  │
                          │  │  │  (Health        │     nudge select       │  │
                          │  │  │   Sphere)       │     mock Kafka feed    │  │
                          │  │  └────────┬────────┘                        │  │
                          │  │           │                                  │  │
                          │  │           ▼                                  │  │
                          │  │          END                                 │  │
                          │  └──────────────────────────────────────────────┘  │
                          └─────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────────────┐
  │                         Three Microservices                                  │
  │                                                                              │
  │  ┌─────────────────────┐  ┌──────────────────────┐  ┌────────────────────┐  │
  │  │  Consent Guardian   │  │  Simulation Sandbox  │  │   Health Sphere    │  │
  │  │  Node.js + Express  │  │  React Web App       │  │   React Web App    │  │
  │  │  Port: 3001         │  │  Port: 3002 (CRA)    │  │   Port: 3003 (CRA) │  │
  │  │                     │  │                      │  │                    │  │
  │  │  POST /consent/req  │  │  FD Booking Flow     │  │  Health Score UI   │  │
  │  │  POST /consent/rev  │  │  Step 1: Landing     │  │  CSS Animated      │  │
  │  │  GET  /consent/ledg │  │  Step 2: Hint banner │  │  Circle            │  │
  │  │  GET  /demo         │  │  Step 3: Simulator   │  │  Advisory Nudges   │  │
  │  │                     │  │  Step 4: Success     │  │  Mock Kafka feed   │  │
  │  │  In-memory ledger   │  │                      │  │  (setInterval 3s)  │  │
  │  │  DPDP-v1.2 schema   │  │  Zero API calls      │  │                    │  │
  │  │  Hindi/Tamil/Bengali│  │  React state only    │  │  Score 0–100       │  │
  │  └─────────────────────┘  └──────────────────────┘  └────────────────────┘  │
  └──────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
Customer opens YONO
        │
        ▼
Orchestrator receives userId
        │
        ▼
consent_node ──► POST /consent/request ──► Consent Guardian
        │              Returns: consent card HTML (Hindi/Tamil/Bengali)
        │              Stores: DPDP-aligned record in ledger
        │
        ├── [denied] ──► END { message: "consent_required" }
        │
        ▼ [granted]
sandbox_node ──► Computes FD simulation in-memory
        │         principal × (1 + r/n)^(n×t)
        │         No CBS write, no real transaction
        │
        ▼
health_node ──► Computes health score from mock telemetry
        │        Selects advisory nudge based on score band
        │        Publishes to Health Sphere dashboard
        │
        ▼
       END ──► NexusState returned to YONO for rendering
```

---

## Tech Stack

| Component | Technology | Port |
|-----------|-----------|------|
| Consent Guardian | Node.js 18, Express 4 | 3001 |
| Simulation Sandbox | React 18 (CRA) | 3002 |
| Health Sphere | React 18 (CRA) | 3003 |
| Orchestrator | Python 3.10+, LangGraph 0.2 | — |
| Event Bus (mock) | setInterval (3s) | — |
| Storage | In-memory (ledger array) | — |

---

## State Schema

```typescript
interface NexusState {
  userId: string;
  consentStatus: "pending" | "granted" | "denied";
  simulationCompleted: boolean;
  healthScore: number;        // 0–100
  lastNudge: string | null;
  consentId: string | null;
  simulationDetails: object | null;
  healthDetails: object | null;
  auditLog: string[];
}
```

---

## Consent Schema (DPDP-2023-v1.2)

```json
{
  "id": "CONSENT-XXXX",
  "userId": "demo_user_001",
  "purpose": "fd_recommendation",
  "dataPoints": ["transaction_history", "savings_pattern"],
  "language": "hi",
  "grantedAt": "2024-12-01T10:00:00Z",
  "revokedAt": null,
  "policyVersion": "DPDP-2023-v1.2",
  "status": "active"
}
```
