/**
 * SBI Nexus — Consent Guardian
 * DPDP-aligned consent management microservice
 * Port: 3001
 */

const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------------------------------------------------------------------
// In-memory append-only consent ledger
// ---------------------------------------------------------------------------
const consentLedger = [];

// Seed with demo data
consentLedger.push(
  {
    id: 'CONSENT-SEED-001',
    userId: 'demo_user_001',
    purpose: 'fd_recommendation',
    dataPoints: ['transaction_history', 'savings_pattern'],
    language: 'hi',
    grantedAt: new Date('2024-12-01T10:00:00Z').toISOString(),
    revokedAt: null,
    policyVersion: 'DPDP-2023-v1.2',
    status: 'active',
  },
  {
    id: 'CONSENT-SEED-002',
    userId: 'demo_user_001',
    purpose: 'health_analytics',
    dataPoints: ['account_balance', 'investment_portfolio', 'spending_patterns'],
    language: 'hi',
    grantedAt: new Date('2024-12-05T11:30:00Z').toISOString(),
    revokedAt: null,
    policyVersion: 'DPDP-2023-v1.2',
    status: 'active',
  }
);

// ---------------------------------------------------------------------------
// IndicTrans2-style mock translations
// ---------------------------------------------------------------------------
const translations = {
  hi: {
    title: 'डेटा सहमति अनुरोध',
    subtitle: 'भारतीय स्टेट बैंक',
    purposeLabel: 'उद्देश्य',
    dataPointsLabel: 'डेटा बिंदु',
    grantBtn: 'सहमति दें',
    denyBtn: 'अस्वीकार करें',
    policyNote: 'डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम 2023 के अनुसार',
    revokeNote: 'आप किसी भी समय इस सहमति को रद्द कर सकते हैं',
    purposes: {
      fd_recommendation: 'सावधि जमा सिफारिश',
      health_analytics: 'वित्तीय स्वास्थ्य विश्लेषण',
      loan_eligibility: 'ऋण पात्रता जाँच',
      yono_simulation: 'YONO सिमुलेशन',
    },
    dataPointNames: {
      transaction_history: 'लेनदेन इतिहास',
      savings_pattern: 'बचत पैटर्न',
      account_balance: 'खाता शेष',
      investment_portfolio: 'निवेश पोर्टफोलियो',
      spending_patterns: 'खर्च पैटर्न',
      income_data: 'आय डेटा',
      credit_score: 'क्रेडिट स्कोर',
    },
  },
  ta: {
    title: 'தரவு சம்மத கோரிக்கை',
    subtitle: 'இந்திய ஸ்டேட் வங்கி',
    purposeLabel: 'நோக்கம்',
    dataPointsLabel: 'தரவு புள்ளிகள்',
    grantBtn: 'சம்மதிக்கிறேன்',
    denyBtn: 'மறுக்கிறேன்',
    policyNote: 'டிஜிட்டல் தனிப்பட்ட தரவு பாதுகாப்பு சட்டம் 2023 இன் படி',
    revokeNote: 'நீங்கள் எந்த நேரத்திலும் இந்த சம்மதத்தை திரும்பப் பெறலாம்',
    purposes: {
      fd_recommendation: 'நிலையான வைப்பு பரிந்துரை',
      health_analytics: 'நிதி ஆரோக்கிய பகுப்பாய்வு',
      loan_eligibility: 'கடன் தகுதி சரிபார்ப்பு',
      yono_simulation: 'YONO உருவகப்படுத்துதல்',
    },
    dataPointNames: {
      transaction_history: 'பரிவர்த்தனை வரலாறு',
      savings_pattern: 'சேமிப்பு முறை',
      account_balance: 'கணக்கு இருப்பு',
      investment_portfolio: 'முதலீட்டு போர்ட்ஃபோலியோ',
      spending_patterns: 'செலவு முறை',
      income_data: 'வருமான தரவு',
      credit_score: 'கடன் மதிப்பெண்',
    },
  },
  bn: {
    title: 'ডেটা সম্মতি অনুরোধ',
    subtitle: 'স্টেট ব্যাংক অফ ইন্ডিয়া',
    purposeLabel: 'উদ্দেশ্য',
    dataPointsLabel: 'ডেটা পয়েন্ট',
    grantBtn: 'সম্মতি দিন',
    denyBtn: 'প্রত্যাখ্যান করুন',
    policyNote: 'ডিজিটাল ব্যক্তিগত ডেটা সুরক্ষা আইন ২০২৩ অনুযায়ী',
    revokeNote: 'আপনি যেকোনো সময় এই সম্মতি প্রত্যাহার করতে পারেন',
    purposes: {
      fd_recommendation: 'মেয়াদী আমানত সুপারিশ',
      health_analytics: 'আর্থিক স্বাস্থ্য বিশ্লেষণ',
      loan_eligibility: 'ঋণ যোগ্যতা যাচাই',
      yono_simulation: 'YONO সিমুলেশন',
    },
    dataPointNames: {
      transaction_history: 'লেনদেন ইতিহাস',
      savings_pattern: 'সঞ্চয় প্যাটার্ন',
      account_balance: 'অ্যাকাউন্ট ব্যালেন্স',
      investment_portfolio: 'বিনিয়োগ পোর্টফোলিও',
      spending_patterns: 'ব্যয় প্যাটার্ন',
      income_data: 'আয়ের তথ্য',
      credit_score: 'ক্রেডিট স্কোর',
    },
  },
  en: {
    title: 'Data Consent Request',
    subtitle: 'State Bank of India',
    purposeLabel: 'Purpose',
    dataPointsLabel: 'Data Points',
    grantBtn: 'Grant Consent',
    denyBtn: 'Deny',
    policyNote: 'As per Digital Personal Data Protection Act 2023',
    revokeNote: 'You can revoke this consent at any time',
    purposes: {
      fd_recommendation: 'Fixed Deposit Recommendation',
      health_analytics: 'Financial Health Analytics',
      loan_eligibility: 'Loan Eligibility Check',
      yono_simulation: 'YONO Simulation',
    },
    dataPointNames: {
      transaction_history: 'Transaction History',
      savings_pattern: 'Savings Pattern',
      account_balance: 'Account Balance',
      investment_portfolio: 'Investment Portfolio',
      spending_patterns: 'Spending Patterns',
      income_data: 'Income Data',
      credit_score: 'Credit Score',
    },
  },
};

function getTranslation(lang) {
  return translations[lang] || translations['en'];
}

// ---------------------------------------------------------------------------
// HTML consent card builder
// ---------------------------------------------------------------------------
function buildConsentCardHTML(record, t) {
  const purposeDisplay = t.purposes[record.purpose] || record.purpose;
  const dataPointsList = record.dataPoints
    .map((dp) => {
      const name = t.dataPointNames[dp] || dp;
      return `<li class="dp-item">
        <span class="dp-icon">📊</span>
        <span>${name}</span>
      </li>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="${record.language}" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${t.title} — SBI</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, sans-serif;
      background: #f0f4ff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 4px 32px rgba(34,64,154,0.12);
      max-width: 480px;
      width: 100%;
      overflow: hidden;
    }
    .card-header {
      background: linear-gradient(135deg, #22409A 0%, #1a3280 100%);
      padding: 28px 28px 20px;
      color: white;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .sbi-logo {
      width: 48px;
      height: 48px;
      background: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 14px;
      color: #22409A;
      flex-shrink: 0;
      letter-spacing: -0.5px;
    }
    .card-header h1 { font-size: 20px; font-weight: 700; }
    .card-header p { font-size: 13px; opacity: 0.8; margin-top: 2px; }
    .dpdp-badge {
      background: #22409A;
      border: 1px solid rgba(255,255,255,0.3);
      border-radius: 6px;
      padding: 12px 28px;
      margin: 0;
      font-size: 12px;
      color: rgba(255,255,255,0.9);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .card-body { padding: 24px 28px; }
    .section-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #888;
      margin-bottom: 8px;
    }
    .purpose-chip {
      display: inline-block;
      background: #e8edf8;
      color: #22409A;
      border-radius: 20px;
      padding: 6px 14px;
      font-weight: 600;
      font-size: 14px;
      margin-bottom: 20px;
    }
    .dp-list {
      list-style: none;
      background: #f8faff;
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 20px;
      border: 1px solid #dce7ff;
    }
    .dp-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 4px;
      font-size: 14px;
      color: #333;
      border-bottom: 1px solid #eef2ff;
    }
    .dp-item:last-child { border-bottom: none; }
    .dp-icon { font-size: 16px; }
    .meta-row {
      font-size: 12px;
      color: #666;
      margin-bottom: 6px;
      display: flex;
      gap: 8px;
    }
    .meta-key { font-weight: 600; color: #444; }
    .revoke-note {
      background: #fff8e6;
      border: 1px solid #ffd66e;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 12px;
      color: #7a5800;
      margin-top: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .card-footer {
      padding: 20px 28px 28px;
      display: flex;
      gap: 12px;
    }
    .btn {
      flex: 1;
      padding: 14px;
      border: none;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-grant {
      background: #22409A;
      color: white;
    }
    .btn-grant:hover { background: #1a3280; }
    .btn-deny {
      background: #f0f4ff;
      color: #22409A;
      border: 2px solid #22409A;
    }
    .btn-deny:hover { background: #dce7ff; }
    .consent-id {
      font-family: monospace;
      font-size: 10px;
      color: #bbb;
      text-align: center;
      padding-bottom: 12px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="card-header">
      <div class="sbi-logo">SBI</div>
      <div>
        <h1>${t.title}</h1>
        <p>${t.subtitle}</p>
      </div>
    </div>
    <div class="dpdp-badge" style="background:#1a3280;padding:10px 28px;">
      🔒 ${t.policyNote}
    </div>
    <div class="card-body">
      <div class="section-label">${t.purposeLabel}</div>
      <div class="purpose-chip">${purposeDisplay}</div>

      <div class="section-label">${t.dataPointsLabel}</div>
      <ul class="dp-list">${dataPointsList}</ul>

      <div class="meta-row">
        <span class="meta-key">User ID:</span>
        <span>${record.userId}</span>
      </div>
      <div class="meta-row">
        <span class="meta-key">Policy:</span>
        <span>${record.policyVersion}</span>
      </div>
      <div class="meta-row">
        <span class="meta-key">Consent ID:</span>
        <span>${record.id}</span>
      </div>

      <div class="revoke-note">
        ⚠️ ${t.revokeNote}
      </div>
    </div>
    <div class="card-footer">
      <button class="btn btn-grant" onclick="grantConsent('${record.id}')">${t.grantBtn}</button>
      <button class="btn btn-deny" onclick="denyConsent('${record.id}')">${t.denyBtn}</button>
    </div>
    <div class="consent-id">Consent ID: ${record.id}</div>
  </div>
  <script>
    function grantConsent(id) {
      alert('Consent granted — ID: ' + id + '\\nThis event has been recorded in the DPDP ledger.');
    }
    function denyConsent(id) {
      alert('Consent denied — ID: ' + id + '\\nNo data will be processed.');
    }
  </script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// POST /consent/request
app.post('/consent/request', (req, res) => {
  const { userId, purpose, dataPoints, language } = req.body;

  if (!userId || !purpose || !dataPoints || !Array.isArray(dataPoints)) {
    return res.status(400).json({
      error: 'Missing required fields: userId, purpose, dataPoints[]',
    });
  }

  const lang = language || 'en';
  const t = getTranslation(lang);

  const record = {
    id: `CONSENT-${uuidv4().split('-')[0].toUpperCase()}`,
    userId,
    purpose,
    dataPoints,
    language: lang,
    grantedAt: new Date().toISOString(),
    revokedAt: null,
    policyVersion: 'DPDP-2023-v1.2',
    status: 'pending',
  };

  consentLedger.push(record);

  const html = buildConsentCardHTML(record, t);

  res.status(201).json({
    consentId: record.id,
    status: 'pending',
    consentCardHTML: html,
    record,
  });
});

// POST /consent/revoke
app.post('/consent/revoke', (req, res) => {
  const { consentId, userId } = req.body;

  if (!consentId || !userId) {
    return res.status(400).json({ error: 'Missing consentId or userId' });
  }

  const record = consentLedger.find(
    (r) => r.id === consentId && r.userId === userId && !r.revokedAt
  );

  if (!record) {
    return res.status(404).json({
      error: 'Consent record not found or already revoked',
    });
  }

  // Append-only: push a revocation event, mutate the record to mark revoked
  record.revokedAt = new Date().toISOString();
  record.status = 'revoked';

  consentLedger.push({
    id: `REVOKE-${uuidv4().split('-')[0].toUpperCase()}`,
    userId,
    eventType: 'revocation',
    originalConsentId: consentId,
    revokedAt: record.revokedAt,
    policyVersion: 'DPDP-2023-v1.2',
  });

  res.json({
    message: 'Consent revoked successfully',
    consentId,
    revokedAt: record.revokedAt,
  });
});

// GET /consent/ledger/:userId
app.get('/consent/ledger/:userId', (req, res) => {
  const { userId } = req.params;
  const userEvents = consentLedger.filter((r) => r.userId === userId);

  res.json({
    userId,
    totalEvents: userEvents.length,
    activeConsents: userEvents.filter(
      (r) => r.status === 'active' || r.status === 'pending'
    ).length,
    revokedConsents: userEvents.filter((r) => r.status === 'revoked').length,
    ledger: userEvents,
  });
});

// GET /demo — visual consent card browser demo
app.get('/demo', (req, res) => {
  const demoRecord = {
    id: 'CONSENT-DEMO-001',
    userId: 'demo_user_001',
    purpose: 'fd_recommendation',
    dataPoints: ['transaction_history', 'savings_pattern', 'account_balance'],
    language: 'hi',
    policyVersion: 'DPDP-2023-v1.2',
  };
  const t = getTranslation('hi');
  res.send(buildConsentCardHTML(demoRecord, t));
});

// GET /demo/:lang — demo in specific language
app.get('/demo/:lang', (req, res) => {
  const lang = req.params.lang;
  const demoRecord = {
    id: `CONSENT-DEMO-${lang.toUpperCase()}`,
    userId: 'demo_user_001',
    purpose: 'health_analytics',
    dataPoints: ['account_balance', 'investment_portfolio', 'spending_patterns'],
    language: lang,
    policyVersion: 'DPDP-2023-v1.2',
  };
  const t = getTranslation(lang);
  res.send(buildConsentCardHTML(demoRecord, t));
});

// GET /health
app.get('/health', (req, res) => {
  res.json({
    service: 'consent-guardian',
    status: 'ok',
    version: '1.0.0',
    ledgerSize: consentLedger.length,
    timestamp: new Date().toISOString(),
  });
});

// GET / — service info
app.get('/', (req, res) => {
  res.json({
    service: 'SBI Nexus — Consent Guardian',
    version: '1.0.0',
    dpdpCompliant: true,
    endpoints: {
      'POST /consent/request': 'Request consent, returns HTML card',
      'POST /consent/revoke': 'Revoke an existing consent',
      'GET /consent/ledger/:userId': 'Get full consent ledger for a user',
      'GET /demo': 'Visual consent card demo (Hindi)',
      'GET /demo/:lang': 'Demo in specific language (hi/ta/bn/en)',
      'GET /health': 'Service health check',
    },
  });
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║   SBI Nexus — Consent Guardian v1.0   ║');
  console.log('╚════════════════════════════════════════╝');
  console.log(`🔐 Server running at http://localhost:${PORT}`);
  console.log(`📋 Consent ledger: ${consentLedger.length} seed records`);
  console.log(`🌐 Demo UI: http://localhost:${PORT}/demo`);
  console.log(`📡 API docs: http://localhost:${PORT}/`);
  console.log('');
});

module.exports = app;
