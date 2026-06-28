# SBI Nexus — DPDP Compliance Notes

## Digital Personal Data Protection Act 2023

The Digital Personal Data Protection Act 2023 (DPDP Act) is India's primary legislation governing the processing of digital personal data. SBI Nexus is architected to align with its core obligations.

---

## Key Obligations and SBI Nexus Implementation

### 1. Consent (Section 6)

**Requirement**: Personal data may only be processed with the Data Principal's free, specific, informed, unconditional, and unambiguous consent.

**Implementation**:
- `POST /consent/request` generates a consent card in the user's preferred language (Hindi, Tamil, Bengali, English)
- Consent is purpose-specific: `fd_recommendation`, `health_analytics`, `loan_eligibility`
- Each consent record includes `dataPoints[]` — the exact data accessed, named clearly
- No bundled/blanket consent — each purpose requires a separate consent record

### 2. Notice (Section 5)

**Requirement**: Before seeking consent, a Data Fiduciary must give the Data Principal a notice describing what data is collected and why.

**Implementation**:
- Consent card HTML includes: purpose, dataPoints, policyVersion, and a revocation notice
- Notice is rendered in the user's language using IndicTrans2-style translations
- The `/demo` endpoint shows a live example of the notice card

### 3. Right to Withdraw Consent (Section 6(4))

**Requirement**: A Data Principal must be able to withdraw consent as easily as it was given.

**Implementation**:
- `POST /consent/revoke` accepts `{ consentId, userId }` and marks the record as revoked
- Revocation is recorded as a new event in the append-only ledger (audit trail preserved)
- Every consent card includes the text "You can revoke this consent at any time"

### 4. Data Minimisation (Section 4(1)(b))

**Requirement**: Only data necessary for the stated purpose should be processed.

**Implementation**:
- Each `dataPoints[]` array is purpose-scoped:
  - `fd_recommendation` → `[transaction_history, savings_pattern]`
  - `health_analytics` → `[account_balance, investment_portfolio, spending_patterns]`
  - `loan_eligibility` → `[income_data, credit_score]`
- No catch-all data collection

### 5. Accuracy (Section 8(3))

**Requirement**: Personal data must be accurate and kept up to date.

**Implementation**:
- The in-memory ledger is append-only — no silent mutations
- All state changes (grant, revoke) are timestamped and logged
- Mock data uses realistic, schema-validated structures

### 6. Retention Limitation (Section 8(7))

**Requirement**: Personal data should not be retained longer than necessary.

**Implementation**:
- Prototype uses in-memory storage (auto-cleared on restart)
- Production note: retention policy should be enforced at the database layer with TTL indexes
- `revokedAt` timestamp enables downstream retention enforcement

### 7. Data Fiduciary Obligations (Section 8)

**Requirement**: Implement appropriate security safeguards.

**Implementation**:
- Consent Guardian is a dedicated sidecar service — consent logic is not embedded in CBS
- The sidecar pattern means a vulnerability in the consent layer cannot directly compromise CBS
- Audit log appended to every state transition in the orchestrator

---

## Consent Ledger Schema

```json
{
  "id": "CONSENT-ABC123",
  "userId": "demo_user_001",
  "purpose": "fd_recommendation",
  "dataPoints": ["transaction_history", "savings_pattern"],
  "language": "hi",
  "grantedAt": "2024-12-01T10:00:00.000Z",
  "revokedAt": null,
  "policyVersion": "DPDP-2023-v1.2",
  "status": "active"
}
```

**Append-only guarantee**: The ledger array only ever grows. Revocation pushes a new event rather than deleting the original — preserving a complete, tamper-evident audit trail for regulatory inspection.

---

## Supported Languages (IndicTrans2-style)

| Code | Language | Script |
|------|----------|--------|
| `hi` | Hindi | Devanagari |
| `ta` | Tamil | Tamil |
| `bn` | Bengali | Bengali |
| `en` | English | Latin |

The translations in `consent-guardian/src/index.js` are mock translations intended to demonstrate the architecture. A production implementation would call the actual IndicTrans2 model or a certified translation service.

---

## What Is Not Implemented (Production TODO)

- Real IndicTrans2 API calls for certified translations
- Cryptographic signing of consent records
- Consent receipt delivered to Data Principal (email/SMS)
- Data Principal dashboard for viewing/withdrawing all consents
- Integration with RBI's Account Aggregator framework
- Formal legal review for final policyVersion wording
