# SBI Nexus

> A three-agent LangGraph sidecar for SBI's digital banking platform — consent-first, simulation-safe, health-aware.

---

## ASCII Architecture Diagram

```
                    ┌──────────────────────────────────────────────────┐
                    │               SBI Nexus Platform                 │
                    │                                                  │
  ┌──────────┐      │   ┌──────────────────────────────────────────┐  │
  │  YONO    │◄─────┼───┤      LangGraph Orchestrator (Python)     │  │
  │  App     │      │   │                                          │  │
  └────┬─────┘      │   │   NexusState flows through all nodes:   │  │
       │            │   │                                          │  │
       │            │   │   START                                  │  │
  ┌────▼─────┐      │   │     │                                    │  │
  │  CBS     │      │   │     ▼                                    │  │
  │  (read-  │      │   │   ┌──────────────────┐                  │  │
  │  only    │      │   │   │  consent_node    │ ← DPDP check     │  │
  │  tap)    │      │   │   │  Consent Guardian│   Hindi/Tamil/    │  │
  └────┬─────┘      │   │   │  Node.js:3001    │   Bengali cards  │  │
       │            │   │   └────────┬─────────┘                  │  │
       │ events     │   │            │                             │  │
       ▼            │   │   denied ──┴──► END (consent_required)  │  │
  ┌──────────┐      │   │            │ granted                     │  │
  │  Mock    │      │   │            ▼                             │  │
  │  Kafka   │      │   │   ┌──────────────────┐                  │  │
  │ (3s poll)│      │   │   │  sandbox_node    │ ← FD simulation  │  │
  └──────────┘      │   │   │  Simulation      │   no real txn    │  │
                    │   │   │  Sandbox:3002    │                  │  │
                    │   │   └────────┬─────────┘                  │  │
                    │   │            │                             │  │
                    │   │            ▼                             │  │
                    │   │   ┌──────────────────┐                  │  │
                    │   │   │  health_node     │ ← score + nudge  │  │
                    │   │   │  Health Sphere   │   live telemetry │  │
                    │   │   │  :3003           │                  │  │
                    │   │   └────────┬─────────┘                  │  │
                    │   │            │                             │  │
                    │   │            ▼                             │  │
                    │   │           END                            │  │
                    │   └──────────────────────────────────────────┘  │
                    └──────────────────────────────────────────────────┘
```

---

## Why LangGraph, Not Raw LLM

LangGraph enforces a **deterministic, auditable state machine** over the pipeline — unlike a raw LLM call, each node transition is typed, logged, and reversible, which is mandatory for financial workflows where every consent check and simulation step must be reproducible for regulatory audit. It also allows **conditional routing** (e.g. aborting the pipeline on consent denial) without relying on unpredictable natural-language reasoning, keeping the core banking logic provably correct.

---

## Why Sidecar, Not CBS Modification

The sidecar pattern deploys SBI Nexus as a **separate process that taps CBS event streams without touching the CBS codebase**, which means a defect in the AI agents cannot corrupt ledger entries or disrupt real-money transactions. It also allows the AI layer to be **upgraded, rolled back, or A/B tested independently** of CBS release cycles — critical for a production system where CBS deployments require months of compliance validation.

---

## Repository Structure

```
sbi-nexus/
├── packages/
│   ├── consent-guardian/       Node.js + Express — DPDP consent API
│   ├── simulation-sandbox/     React — YONO FD simulation flow
│   └── health-sphere/          React — financial health dashboard
├── orchestrator/               Python — LangGraph state machine
├── docs/
│   ├── architecture.md
│   └── dpdp-compliance.md
├── demo-data/
│   ├── mock-user.json
│   ├── mock-transactions.json
│   └── mock-consent-events.json
└── README.md
```

---

## Quick Start — Consent Guardian (Node.js)

```bash
cd packages/consent-guardian

# Install
npm install

# Run (port 3001)
npm run demo

# Open visual demo in browser
open http://localhost:3001/demo
open http://localhost:3001/demo/ta    # Tamil
open http://localhost:3001/demo/bn    # Bengali

# Test the API
curl -X POST http://localhost:3001/consent/request \
  -H "Content-Type: application/json" \
  -d '{"userId":"demo_user_001","purpose":"fd_recommendation","dataPoints":["transaction_history"],"language":"hi"}'

# Get ledger
curl http://localhost:3001/consent/ledger/demo_user_001

# Revoke consent (use ID from above response)
curl -X POST http://localhost:3001/consent/revoke \
  -H "Content-Type: application/json" \
  -d '{"consentId":"CONSENT-XXXX","userId":"demo_user_001"}'
```

---

## Quick Start — Simulation Sandbox (React)

```bash
cd packages/simulation-sandbox

# Install
npm install

# Start (port 3000 by default, or set PORT=3002)
PORT=3002 npm run demo

# Open browser
open http://localhost:3002
```

The app runs a 5-second dwell timer on load. After 5 seconds, a "Try it risk-free first" banner slides up — click it to enter the FD simulator. Adjust the principal slider and tenure tabs to see live projected returns.

---

## Quick Start — Health Sphere (React)

```bash
cd packages/health-sphere

# Install
npm install

# Start (port 3003)
npm run demo

# Open browser
open http://localhost:3003
```

The dashboard shows a live-animated health score circle. A mock Kafka event fires every 3 seconds, adjusting the score by ±5. The advisory nudge cards change based on which band the score falls in (< 40 / 40–70 / > 70). Use the slider to manually override the score and see nudge transitions.

---

## Quick Start — Orchestrator (Python + LangGraph)

```bash
cd orchestrator

# Create virtual environment
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Check setup
python check_setup.py

# Run the demo (consent granted flow)
python orchestrator.py

# Run with a specific user
python orchestrator.py --user demo_user_001

# Run the consent-denied flow
python orchestrator.py --denied
```

### What the orchestrator prints

```
  NODE: consent_node (Consent Guardian)
  ✓ Consent status: GRANTED

  NODE: sandbox_node (Simulation Sandbox)
  ✓ FD Simulation: ₹1,00,000 → ₹1,23,456 in 3Y

  NODE: health_node (Health Sphere)
  ✓ Health score: 65.0 (MODERATE)
  💡 Nudge: ₹40,000 idle for 18 days — move to SBI Liquid Fund for ₹180 extra

══════════════════════════════════════════════════════════
  FINAL PIPELINE STATE
══════════════════════════════════════════════════════════
  userId:               demo_user_001
  consentStatus:        GRANTED
  simulationCompleted:  True
  healthScore:          65.0
  lastNudge:            ₹40,000 idle for 18 days…
```

---

## Run All Three Services Together

Open three terminal windows:

```bash
# Terminal 1 — Consent Guardian
cd packages/consent-guardian && npm install && npm run demo

# Terminal 2 — Simulation Sandbox
cd packages/simulation-sandbox && npm install && PORT=3002 npm start

# Terminal 3 — Health Sphere
cd packages/health-sphere && npm install && npm run demo

# Terminal 4 — Orchestrator
cd orchestrator && python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt && python orchestrator.py
```

---

## API Reference — Consent Guardian

| Method | Path | Body | Response |
|--------|------|------|----------|
| `POST` | `/consent/request` | `{ userId, purpose, dataPoints[], language }` | `{ consentId, consentCardHTML, record }` |
| `POST` | `/consent/revoke` | `{ consentId, userId }` | `{ message, consentId, revokedAt }` |
| `GET` | `/consent/ledger/:userId` | — | `{ ledger[], totalEvents, activeConsents }` |
| `GET` | `/demo` | — | HTML consent card (Hindi) |
| `GET` | `/demo/:lang` | — | HTML consent card in `hi`/`ta`/`bn`/`en` |
| `GET` | `/health` | — | Service health check |

---

## DPDP Compliance

See [`docs/dpdp-compliance.md`](docs/dpdp-compliance.md) for a full breakdown of how each section of the Digital Personal Data Protection Act 2023 maps to implementation decisions in SBI Nexus.

---

## Zero External Dependencies

All three agents and the orchestrator run with **zero external API keys**:

- No OpenAI / Anthropic / Google API calls
- No real database (in-memory ledger)
- No real Kafka (mocked with `setInterval`)
- No real IndicTrans2 (mock translations hardcoded)
- No real CBS (read-only mock event stream)

This makes the prototype fully runnable in a local demo environment, including air-gapped environments.

---

## Demo Data

| File | Contents |
|------|----------|
| `demo-data/mock-user.json` | Priya Sharma, demo_user_001, Mumbai |
| `demo-data/mock-transactions.json` | 5 sample transactions (Dec 2024) |
| `demo-data/mock-consent-events.json` | 3 seed consent events |

---

*SBI Nexus prototype — built for demonstration purposes. Not production-ready.*
