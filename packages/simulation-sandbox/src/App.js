import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// ---------------------------------------------------------------------------
// Interest calculation (compound, quarterly)
// ---------------------------------------------------------------------------
function calcReturns(principal, tenureYears, ratePercent) {
  const r = ratePercent / 100;
  const n = 4; // quarterly compounding
  const maturity = principal * Math.pow(1 + r / n, n * tenureYears);
  const interest = maturity - principal;
  return { maturity: Math.round(maturity), interest: Math.round(interest) };
}

const SBI_RATES = { 1: 6.80, 2: 7.00, 3: 7.10, 4: 7.00, 5: 6.50 };

const STEPS = { LANDING: 0, HINT: 1, SIMULATE: 2, SUCCESS: 3 };

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SBILogo() {
  return (
    <div className="sbi-logo-wrap">
      <div className="sbi-logo-circle">SBI</div>
      <span className="sbi-logo-text">State Bank of India</span>
    </div>
  );
}

function StepIndicator({ step }) {
  const steps = ['Discover', 'Explore', 'Simulate', 'Convert'];
  return (
    <div className="step-indicator">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`step-dot ${i <= step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
            {i < step ? '✓' : i + 1}
          </div>
          {i < steps.length - 1 && <div className={`step-line ${i < step ? 'done' : ''}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

// Step 1 — Landing
function LandingStep({ onDwellComplete, dwellProgress }) {
  return (
    <div className="step-panel landing-step">
      <div className="yono-nav">
        <SBILogo />
        <span className="yono-badge">YONO</span>
      </div>

      <div className="greeting-band">
        <p className="greeting-sub">Good morning,</p>
        <h2 className="greeting-name">Priya Sharma</h2>
        <p className="balance-hint">Savings Balance: <strong>₹2,48,340</strong></p>
      </div>

      <div className="product-grid">
        <div className="product-card fd-card active-card">
          <div className="product-icon">🏦</div>
          <div className="product-title">Fixed Deposit</div>
          <div className="product-rate">Up to 7.10% p.a.</div>
          <div className="product-tag">Most Popular</div>
          <div className="dwell-bar-wrap">
            <div className="dwell-bar-label">Personalising for you…</div>
            <div className="dwell-bar-track">
              <div className="dwell-bar-fill" style={{ width: `${dwellProgress}%` }} />
            </div>
          </div>
        </div>

        <div className="product-card muted-card">
          <div className="product-icon">💳</div>
          <div className="product-title">Credit Card</div>
          <div className="product-rate">Rewards & Cashback</div>
        </div>

        <div className="product-card muted-card">
          <div className="product-icon">📈</div>
          <div className="product-title">Mutual Funds</div>
          <div className="product-rate">Start ₹500/mo</div>
        </div>

        <div className="product-card muted-card">
          <div className="product-icon">🏠</div>
          <div className="product-title">Home Loan</div>
          <div className="product-rate">From 8.50% p.a.</div>
        </div>
      </div>
    </div>
  );
}

// Step 2 — Hint banner
function HintBanner({ onEnterSimulation, onDismiss }) {
  return (
    <div className="hint-overlay">
      <div className="hint-banner">
        <div className="hint-icon">🧪</div>
        <div className="hint-content">
          <div className="hint-title">Try it risk-free first</div>
          <div className="hint-desc">
            Simulate your FD returns before committing — no funds moved.
          </div>
        </div>
        <div className="hint-actions">
          <button className="btn-simulate" onClick={onEnterSimulation}>
            Run Simulation →
          </button>
          <button className="btn-dismiss" onClick={onDismiss}>
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

// Step 3 — Simulation
function SimulationStep({ onConvert }) {
  const [amount, setAmount] = useState(100000);
  const [tenure, setTenure] = useState(3);
  const rate = SBI_RATES[tenure];
  const { maturity, interest } = calcReturns(amount, tenure, rate);

  const formatINR = (n) =>
    '₹' + n.toLocaleString('en-IN');

  return (
    <div className="step-panel sim-step">
      <div className="sim-header">
        <SBILogo />
        <div className="sim-badge">🧪 Simulation Mode — No real transaction</div>
      </div>

      <h2 className="sim-title">Fixed Deposit Simulator</h2>

      <div className="sim-card">
        <div className="input-group">
          <label className="input-label">
            Principal Amount
            <span className="amount-display">{formatINR(amount)}</span>
          </label>
          <input
            type="range"
            min={10000}
            max={500000}
            step={5000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="slider amount-slider"
          />
          <div className="slider-bounds">
            <span>₹10,000</span><span>₹5,00,000</span>
          </div>
        </div>

        <div className="input-group">
          <label className="input-label">Tenure</label>
          <div className="tenure-tabs">
            {[1, 2, 3, 4, 5].map((y) => (
              <button
                key={y}
                className={`tenure-tab ${tenure === y ? 'active' : ''}`}
                onClick={() => setTenure(y)}
              >
                {y}Y
              </button>
            ))}
          </div>
        </div>

        <div className="rate-display">
          <span className="rate-label">Interest Rate</span>
          <span className="rate-value">{rate}% p.a.</span>
          <span className="rate-note">Quarterly compounding</span>
        </div>

        <div className="returns-board">
          <div className="return-cell">
            <div className="return-label">You Invest</div>
            <div className="return-amount invest">{formatINR(amount)}</div>
          </div>
          <div className="return-arrow">→</div>
          <div className="return-cell">
            <div className="return-label">Interest Earned</div>
            <div className="return-amount interest">+{formatINR(interest)}</div>
          </div>
          <div className="return-arrow">→</div>
          <div className="return-cell highlight-cell">
            <div className="return-label">Maturity Value</div>
            <div className="return-amount maturity">{formatINR(maturity)}</div>
          </div>
        </div>

        <div className="sim-disclaimer">
          📋 Rates as of Dec 2024. Tax deductions may apply as per Income Tax Act.
        </div>
      </div>

      <button className="btn-convert" onClick={onConvert}>
        Convert to Real Transaction →
      </button>
    </div>
  );
}

// Step 4 — Success
function SuccessStep({ onReset }) {
  const [checkState, setCheckState] = useState(0);
  const checks = [
    'Verifying KYC status…',
    'Checking consent ledger…',
    'DPDP compliance verified ✓',
    'Transaction queued in CBS…',
    'FD booked successfully! 🎉',
  ];

  useEffect(() => {
    if (checkState < checks.length - 1) {
      const t = setTimeout(() => setCheckState((s) => s + 1), 600);
      return () => clearTimeout(t);
    }
  }, [checkState]);

  const done = checkState === checks.length - 1;

  return (
    <div className="step-panel success-step">
      <div className="success-icon">{done ? '✅' : '⏳'}</div>
      <h2 className="success-title">{done ? 'FD Booked!' : 'Processing…'}</h2>

      <div className="check-list">
        {checks.slice(0, checkState + 1).map((c, i) => (
          <div key={i} className={`check-item ${i === checkState ? 'current' : 'done'}`}>
            <span className="check-bullet">{i < checkState ? '✓' : i === checkState ? '▶' : '○'}</span>
            {c}
          </div>
        ))}
      </div>

      {done && (
        <div className="success-detail">
          <div className="fd-summary">
            <div className="fd-ref">FD Reference: <strong>SBI-FD-2024-837291</strong></div>
            <div className="fd-info">Principal: ₹1,00,000 | Tenure: 3 Years | Rate: 7.10%</div>
          </div>
          <div className="consent-check">
            🔒 Consent ID: CONSENT-FD-001 — DPDP Compliant
          </div>
          <button className="btn-reset" onClick={onReset}>
            ← Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main App
// ---------------------------------------------------------------------------
export default function App() {
  const [step, setStep] = useState(STEPS.LANDING);
  const [dwellProgress, setDwellProgress] = useState(0);
  const dwellRef = useRef(null);
  const DWELL_MS = 5000;

  // Start dwell timer on mount
  useEffect(() => {
    if (step !== STEPS.LANDING) return;
    const start = Date.now();
    dwellRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min((elapsed / DWELL_MS) * 100, 100);
      setDwellProgress(pct);
      if (elapsed >= DWELL_MS) {
        clearInterval(dwellRef.current);
        setStep(STEPS.HINT);
      }
    }, 50);
    return () => clearInterval(dwellRef.current);
  }, [step]);

  const handleReset = () => {
    setDwellProgress(0);
    setStep(STEPS.LANDING);
  };

  return (
    <div className="app-root">
      <div className="app-shell">
        <StepIndicator step={step} />

        {step === STEPS.LANDING && (
          <LandingStep dwellProgress={dwellProgress} />
        )}

        {step === STEPS.HINT && (
          <>
            <LandingStep dwellProgress={100} />
            <HintBanner
              onEnterSimulation={() => setStep(STEPS.SIMULATE)}
              onDismiss={handleReset}
            />
          </>
        )}

        {step === STEPS.SIMULATE && (
          <SimulationStep onConvert={() => setStep(STEPS.SUCCESS)} />
        )}

        {step === STEPS.SUCCESS && (
          <SuccessStep onReset={handleReset} />
        )}
      </div>
    </div>
  );
}
