import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

// ---------------------------------------------------------------------------
// Score → visual mapping
// ---------------------------------------------------------------------------
function scoreColor(score) {
  if (score < 40) return { primary: '#e74c3c', secondary: '#c0392b', label: 'At Risk' };
  if (score < 70) return { primary: '#F5A623', secondary: '#d4880f', label: 'Moderate' };
  return { primary: '#1a9a4a', secondary: '#148038', label: 'Healthy' };
}

function getNudges(score) {
  if (score < 40) {
    return [
      {
        id: 'low-savings',
        icon: '💰',
        title: 'Boost Your Savings Rate',
        body: 'Your savings rate is low — consider an SBI Recurring Deposit starting at ₹500/month.',
        cta: 'Open RD Account',
        urgency: 'high',
        product: 'Recurring Deposit',
      },
      {
        id: 'emergency-fund',
        icon: '🛡️',
        title: 'Build an Emergency Corpus',
        body: 'Aim for 3–6 months of expenses in a liquid instrument. SBI Savings Plus offers instant access.',
        cta: 'Learn More',
        urgency: 'high',
        product: 'Savings Plus',
      },
      {
        id: 'spending-review',
        icon: '📊',
        title: 'Review Discretionary Spend',
        body: 'You spent 18% more on dining this month. Setting a UPI spend limit can help.',
        cta: 'Set Limit',
        urgency: 'medium',
        product: 'UPI Controls',
      },
    ];
  }
  if (score < 70) {
    return [
      {
        id: 'idle-cash',
        icon: '⚡',
        title: 'Your Idle Cash Is Working Against You',
        body: '₹40,000 idle for 18 days — move to SBI Liquid Fund for an estimated ₹180 extra this month.',
        cta: 'Invest Now',
        urgency: 'medium',
        product: 'SBI Liquid Fund',
      },
      {
        id: 'fd-upgrade',
        icon: '📈',
        title: 'Upgrade Your FD Rate',
        body: 'Your existing FDs mature in Q1. Re-book at 7.10% p.a. for 3 years — senior citizen rates available.',
        cta: 'View FD Offers',
        urgency: 'low',
        product: 'Fixed Deposit',
      },
      {
        id: 'sip-start',
        icon: '🔄',
        title: 'Start a SIP for Long-term Goals',
        body: 'A ₹5,000/month SIP in SBI Bluechip Fund can grow to ₹14.8L in 10 years (12% assumed).',
        cta: 'Start SIP',
        urgency: 'low',
        product: 'SBI Mutual Fund',
      },
    ];
  }
  return [
    {
      id: 'gold-etf',
      icon: '🥇',
      title: 'Portfolio Balanced — Explore Gold',
      body: 'Portfolio balanced — explore SBI Gold ETF for diversification. Gold has returned 11% CAGR over 5 years.',
      cta: 'Buy Gold ETF',
      urgency: 'low',
      product: 'SBI Gold ETF',
    },
    {
      id: 'tax-harvest',
      icon: '🧾',
      title: 'Tax Harvesting Opportunity',
      body: 'You have long-term capital gains of ₹82,000. Harvest before March 31 to save ₹8,200 in taxes.',
      cta: 'View Strategy',
      urgency: 'medium',
      product: 'Tax Planning',
    },
    {
      id: 'nps-top',
      icon: '🏛️',
      title: 'Maximise NPS for Tax Benefit',
      body: 'Top up ₹50,000 in NPS to claim full 80CCD(1B) deduction — save ₹15,600 in taxes.',
      cta: 'Top-up NPS',
      urgency: 'low',
      product: 'NPS',
    },
  ];
}

// ---------------------------------------------------------------------------
// Animated Health Circle (CSS/Canvas)
// ---------------------------------------------------------------------------
function HealthCircle({ score }) {
  const canvasRef = useRef(null);
  const colors = scoreColor(score);
  const animRef = useRef({ current: score });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const MAX_R = W * 0.38;
    const MIN_R = W * 0.22;

    let animId;
    const target = score;
    const start = animRef.current.current;
    const startTime = performance.now();
    const DURATION = 600;

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function hexToRgb(hex) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return [r, g, b];
    }

    function lerpColor(c1, c2, t) {
      const [r1, g1, b1] = hexToRgb(c1);
      const [r2, g2, b2] = hexToRgb(c2);
      return `rgb(${Math.round(lerp(r1,r2,t))},${Math.round(lerp(g1,g2,t))},${Math.round(lerp(b1,b2,t))})`;
    }

    function draw(displayScore) {
      ctx.clearRect(0, 0, W, H);

      // Outer glow ring
      const radius = lerp(MIN_R, MAX_R, displayScore / 100);
      const progress = displayScore / 100;

      // Background ring
      ctx.beginPath();
      ctx.arc(cx, cy, MAX_R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34,64,154,0.08)';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Progress arc
      const gradient = ctx.createLinearGradient(0, 0, W, H);
      gradient.addColorStop(0, colors.primary);
      gradient.addColorStop(1, colors.secondary);

      ctx.beginPath();
      ctx.arc(cx, cy, MAX_R, -Math.PI / 2, -Math.PI / 2 + progress * 2 * Math.PI);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Pulsing inner circle
      const pulse = 0.97 + 0.03 * Math.sin(Date.now() / 400);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * pulse, 0, Math.PI * 2);
      const fillGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * pulse);
      fillGrad.addColorStop(0, colors.primary + '40');
      fillGrad.addColorStop(1, colors.primary + '15');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Score text
      ctx.fillStyle = colors.primary;
      ctx.font = '900 36px Inter, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(displayScore), cx, cy - 6);

      ctx.fillStyle = '#888';
      ctx.font = '600 12px Inter, system-ui';
      ctx.fillText(colors.label, cx, cy + 22);
    }

    function animate(now) {
      const t = Math.min((now - startTime) / DURATION, 1);
      const eased = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
      const current = lerp(start, target, eased);
      animRef.current.current = current;
      draw(current);
      if (t < 1) animId = requestAnimationFrame(animate);
    }

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [score, colors]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={240}
      className="health-canvas"
    />
  );
}

// ---------------------------------------------------------------------------
// Nudge Card
// ---------------------------------------------------------------------------
function NudgeCard({ nudge, index }) {
  const urgencyColors = {
    high: { bg: '#fff0f0', border: '#ffcdd2', badge: '#e74c3c' },
    medium: { bg: '#fffbf0', border: '#ffe0a0', badge: '#F5A623' },
    low: { bg: '#f0fff6', border: '#c3e6cb', badge: '#1a9a4a' },
  };
  const uc = urgencyColors[nudge.urgency];

  return (
    <div
      className="nudge-card"
      style={{
        background: uc.bg,
        borderColor: uc.border,
        animationDelay: `${index * 0.1}s`,
      }}
    >
      <div className="nudge-header">
        <span className="nudge-icon">{nudge.icon}</span>
        <div className="nudge-titles">
          <div className="nudge-product">{nudge.product}</div>
          <div className="nudge-title">{nudge.title}</div>
        </div>
        <span
          className="nudge-badge"
          style={{ background: uc.badge }}
        >
          {nudge.urgency.toUpperCase()}
        </span>
      </div>
      <p className="nudge-body">{nudge.body}</p>
      <button className="nudge-cta">{nudge.cta} →</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Telemetry Feed (mock Kafka via setInterval)
// ---------------------------------------------------------------------------
function TelemetryFeed({ events }) {
  return (
    <div className="telemetry-panel">
      <div className="telemetry-header">
        <span className="telemetry-dot" />
        <span className="telemetry-title">Live Telemetry Feed</span>
        <span className="telemetry-sub">Mock Kafka stream · 3s interval</span>
      </div>
      <div className="telemetry-list">
        {events.slice(-5).reverse().map((e, i) => (
          <div key={e.id} className={`telemetry-event ${i === 0 ? 'new' : ''}`}>
            <span className="t-time">{e.time}</span>
            <span className={`t-delta ${e.delta > 0 ? 'up' : 'down'}`}>
              {e.delta > 0 ? '▲' : '▼'} {Math.abs(e.delta)}
            </span>
            <span className="t-msg">{e.msg}</span>
            <span className="t-score">→ {e.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main App
// ---------------------------------------------------------------------------
const TELEMETRY_MESSAGES = [
  'Transaction processed',
  'Spending pattern updated',
  'Portfolio rebalanced',
  'FD maturity event',
  'Idle cash detected',
  'EMI payment received',
  'Investment allocation changed',
  'Savings rate computed',
  'Account balance synced',
  'Risk profile updated',
];

export default function App() {
  const [score, setScore] = useState(62);
  const [manualScore, setManualScore] = useState(62);
  const [telemetryEvents, setTelemetryEvents] = useState([]);
  const [isLive, setIsLive] = useState(true);
  const eventIdRef = useRef(0);

  // Mock Kafka — setInterval every 3s
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      const delta = Math.floor(Math.random() * 11) - 5; // ±5
      setScore((prev) => {
        const next = Math.max(0, Math.min(100, prev + delta));
        const id = ++eventIdRef.current;
        setTelemetryEvents((evs) => [
          ...evs,
          {
            id,
            delta,
            score: next,
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            msg: TELEMETRY_MESSAGES[id % TELEMETRY_MESSAGES.length],
          },
        ]);
        setManualScore(next);
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [isLive]);

  const handleManualScore = (val) => {
    setManualScore(val);
    setScore(val);
    setIsLive(false);
  };

  const resumeLive = () => {
    setIsLive(true);
  };

  const nudges = getNudges(score).slice(0, 3);
  const colors = scoreColor(score);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="header-left">
          <div className="sbi-circle">SBI</div>
          <div>
            <div className="header-title">Health Sphere</div>
            <div className="header-sub">Financial Wellness Dashboard</div>
          </div>
        </div>
        <div className="header-right">
          <div className="user-chip">
            <span className="user-avatar">PS</span>
            <span className="user-name">Priya Sharma</span>
          </div>
        </div>
      </header>

      <main className="main-grid">
        {/* Left column — score */}
        <section className="score-section">
          <div className="score-card">
            <h2 className="score-heading">Financial Health Score</h2>

            <div className="circle-wrap">
              <HealthCircle score={score} />
            </div>

            <div className="score-band" style={{ background: colors.primary + '18', borderColor: colors.primary + '40' }}>
              <span style={{ color: colors.primary, fontWeight: 800 }}>Score: {Math.round(score)}</span>
              <span className="score-status" style={{ color: colors.secondary }}>{colors.label}</span>
            </div>

            <div className="slider-section">
              <label className="slider-label">
                Adjust Score
                {!isLive && <button className="live-btn" onClick={resumeLive}>▶ Resume Live</button>}
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={manualScore}
                onChange={(e) => handleManualScore(Number(e.target.value))}
                className="score-slider"
                style={{ accentColor: colors.primary }}
              />
              <div className="slider-labels">
                <span style={{ color: '#e74c3c' }}>At Risk (0)</span>
                <span style={{ color: '#F5A623' }}>Moderate (50)</span>
                <span style={{ color: '#1a9a4a' }}>Healthy (100)</span>
              </div>
            </div>

            <div className="metrics-grid">
              <div className="metric-item">
                <div className="metric-val">18%</div>
                <div className="metric-key">Savings Rate</div>
              </div>
              <div className="metric-item">
                <div className="metric-val">₹40K</div>
                <div className="metric-key">Idle Cash</div>
              </div>
              <div className="metric-item">
                <div className="metric-val">72%</div>
                <div className="metric-key">Portfolio Bal.</div>
              </div>
              <div className="metric-item">
                <div className="metric-val">A+</div>
                <div className="metric-key">KYC Status</div>
              </div>
            </div>
          </div>
        </section>

        {/* Right column — nudges + telemetry */}
        <section className="nudge-section">
          <div className="nudge-heading-row">
            <h2 className="nudge-heading">Advisory Nudges</h2>
            <span className="nudge-count">{nudges.length} active</span>
          </div>

          <div className="nudge-list">
            {nudges.map((n, i) => (
              <NudgeCard key={n.id} nudge={n} index={i} />
            ))}
          </div>

          <TelemetryFeed events={telemetryEvents} />
        </section>
      </main>
    </div>
  );
}
