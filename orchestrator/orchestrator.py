"""
SBI Nexus — LangGraph Orchestrator
Three-agent state machine for digital banking workflow:
  START → consent_node → sandbox_node → health_node → END
  (with conditional edge: consentStatus == "denied" → END)

Run:
    python orchestrator.py
    # or with a custom user:
    python orchestrator.py --user my_user_123
"""

import json
import random
import time
import argparse
from datetime import datetime
from typing import TypedDict, Optional, Literal
from typing_extensions import Annotated

try:
    from langgraph.graph import StateGraph, END, START
    from langgraph.graph.message import add_messages
    LANGGRAPH_AVAILABLE = True
except ImportError:
    LANGGRAPH_AVAILABLE = False
    print("⚠  LangGraph not installed — running in standalone demo mode.")
    print("   Install: pip install langgraph langchain-core\n")


# ---------------------------------------------------------------------------
# State Schema
# ---------------------------------------------------------------------------

class NexusState(TypedDict):
    """SBI Nexus pipeline state — passed through all three agents."""
    userId: str
    consentStatus: Literal["pending", "granted", "denied"]
    simulationCompleted: bool
    healthScore: float
    lastNudge: Optional[str]
    consentId: Optional[str]
    simulationDetails: Optional[dict]
    healthDetails: Optional[dict]
    auditLog: list[str]


# ---------------------------------------------------------------------------
# Mock data helpers
# ---------------------------------------------------------------------------

MOCK_CONSENT_OUTCOMES = {
    "demo_user_001": "granted",
    "demo_user_002": "denied",   # for testing the conditional edge
    "default": "granted",
}

MOCK_HEALTH_SCORES = {
    "demo_user_001": 65.0,
    "default": float(random.randint(30, 90)),
}

NUDGES = {
    "low":    "Your savings rate is low — consider an SBI Recurring Deposit",
    "medium": "₹40,000 idle for 18 days — move to SBI Liquid Fund for ₹180 extra",
    "high":   "Portfolio balanced — explore SBI Gold ETF for diversification",
}


def _timestamp() -> str:
    return datetime.now().strftime("%H:%M:%S.%f")[:-3]


def _log(state: NexusState, msg: str) -> list[str]:
    entry = f"[{_timestamp()}] {msg}"
    print(f"  {entry}")
    return state.get("auditLog", []) + [entry]


# ---------------------------------------------------------------------------
# Agent nodes
# ---------------------------------------------------------------------------

def consent_node(state: NexusState) -> NexusState:
    """
    Consent Guardian agent.
    Checks DPDP-aligned consent for the user.
    Simulates calling POST /consent/request on the Consent Guardian service.
    """
    print("\n┌─────────────────────────────────────────┐")
    print("│  NODE: consent_node (Consent Guardian)  │")
    print("└─────────────────────────────────────────┘")

    user_id = state["userId"]

    # Simulate network call to Consent Guardian microservice
    time.sleep(0.3)

    # Mock consent decision
    consent_status = MOCK_CONSENT_OUTCOMES.get(user_id, MOCK_CONSENT_OUTCOMES["default"])
    consent_id = f"CONSENT-{user_id.upper()[:8]}-{random.randint(1000,9999)}"

    audit = _log(state, f"consent_node: userId={user_id} → status={consent_status}, id={consent_id}")
    audit = _log({"auditLog": audit}, f"consent_node: DPDP policy=DPDP-2023-v1.2, dataPoints=[transaction_history, savings_pattern]")

    print(f"  ✓ Consent status: {consent_status.upper()}")

    return {
        **state,
        "consentStatus": consent_status,
        "consentId": consent_id,
        "auditLog": audit,
    }


def sandbox_node(state: NexusState) -> NexusState:
    """
    Simulation Sandbox agent.
    Runs a virtual FD simulation for the user (no real CBS call).
    Only reached if consentStatus == "granted".
    """
    print("\n┌──────────────────────────────────────────────┐")
    print("│  NODE: sandbox_node (Simulation Sandbox)     │")
    print("└──────────────────────────────────────────────┘")

    user_id = state["userId"]

    # Mock simulation computation
    time.sleep(0.4)

    principal = 100_000
    tenure_years = 3
    rate = 0.071  # 7.1%
    n = 4  # quarterly
    maturity = principal * (1 + rate / n) ** (n * tenure_years)
    interest = maturity - principal

    simulation = {
        "principal": principal,
        "tenureYears": tenure_years,
        "ratePercent": 7.1,
        "maturityValue": round(maturity, 2),
        "interestEarned": round(interest, 2),
        "product": "SBI Fixed Deposit",
        "simulatedAt": datetime.now().isoformat(),
    }

    audit = _log(state, f"sandbox_node: FD simulation complete — maturity=₹{simulation['maturityValue']:,.0f}")
    audit = _log({"auditLog": audit}, f"sandbox_node: interest=₹{simulation['interestEarned']:,.0f} over {tenure_years}Y at {rate*100}%")

    print(f"  ✓ FD Simulation: ₹{principal:,} → ₹{simulation['maturityValue']:,.0f} in {tenure_years}Y")

    return {
        **state,
        "simulationCompleted": True,
        "simulationDetails": simulation,
        "auditLog": audit,
    }


def health_node(state: NexusState) -> NexusState:
    """
    Health Sphere agent.
    Computes financial health score and selects an advisory nudge.
    """
    print("\n┌────────────────────────────────────────────┐")
    print("│  NODE: health_node (Health Sphere)         │")
    print("└────────────────────────────────────────────┘")

    user_id = state["userId"]

    # Mock health score computation
    time.sleep(0.3)

    score = MOCK_HEALTH_SCORES.get(user_id, MOCK_HEALTH_SCORES["default"])
    # Add small random jitter to simulate live telemetry
    score = min(100, max(0, score + random.uniform(-3, 3)))
    score = round(score, 1)

    # Select nudge
    if score < 40:
        nudge = NUDGES["low"]
        band = "AT RISK"
    elif score < 70:
        nudge = NUDGES["medium"]
        band = "MODERATE"
    else:
        nudge = NUDGES["high"]
        band = "HEALTHY"

    health_details = {
        "score": score,
        "band": band,
        "metrics": {
            "savingsRate": 0.18,
            "idleCash": 40000,
            "portfolioBalance": 0.72,
            "kycStatus": "verified",
        },
        "computedAt": datetime.now().isoformat(),
    }

    audit = _log(state, f"health_node: score={score} ({band}) → nudge selected")
    audit = _log({"auditLog": audit}, f"health_node: nudge=\"{nudge[:60]}...\"")

    print(f"  ✓ Health score: {score} ({band})")
    print(f"  💡 Nudge: {nudge}")

    return {
        **state,
        "healthScore": score,
        "lastNudge": nudge,
        "healthDetails": health_details,
        "auditLog": audit,
    }


# ---------------------------------------------------------------------------
# Conditional edge
# ---------------------------------------------------------------------------

def route_after_consent(state: NexusState) -> str:
    """
    If consent is denied, skip to END with a consent_required signal.
    If granted, proceed to sandbox_node.
    """
    if state["consentStatus"] == "denied":
        print("\n  ⛔ Consent DENIED — routing to END (consent_required)")
        return "consent_required"
    return "proceed"


# ---------------------------------------------------------------------------
# Build the LangGraph state machine
# ---------------------------------------------------------------------------

def build_graph():
    """Construct and compile the SBI Nexus LangGraph state machine."""
    graph = StateGraph(NexusState)

    # Add nodes
    graph.add_node("consent_node", consent_node)
    graph.add_node("sandbox_node", sandbox_node)
    graph.add_node("health_node", health_node)

    # Edges
    graph.add_edge(START, "consent_node")

    graph.add_conditional_edges(
        "consent_node",
        route_after_consent,
        {
            "proceed": "sandbox_node",
            "consent_required": END,
        },
    )

    graph.add_edge("sandbox_node", "health_node")
    graph.add_edge("health_node", END)

    return graph.compile()


# ---------------------------------------------------------------------------
# Standalone demo (no LangGraph)
# ---------------------------------------------------------------------------

def run_standalone_demo(user_id: str):
    """Runs the pipeline without LangGraph — pure Python fallback."""
    print("\n📋 Running in standalone (no-LangGraph) mode\n")

    state: NexusState = {
        "userId": user_id,
        "consentStatus": "pending",
        "simulationCompleted": False,
        "healthScore": 0.0,
        "lastNudge": None,
        "consentId": None,
        "simulationDetails": None,
        "healthDetails": None,
        "auditLog": [],
    }

    state = consent_node(state)

    if state["consentStatus"] == "denied":
        print("\n🔚 Pipeline terminated: consent_required")
    else:
        state = sandbox_node(state)
        state = health_node(state)
        print("\n🔚 Pipeline complete: END")

    return state


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def print_banner():
    print("""
╔══════════════════════════════════════════════════════════╗
║          SBI Nexus — LangGraph Orchestrator v1.0        ║
║          Three-Agent Digital Banking Pipeline           ║
╚══════════════════════════════════════════════════════════╝

  Agents:  consent_node → sandbox_node → health_node
  State:   NexusState (DPDP-aligned)
  Flow:    START → consent → [conditional] → sandbox → health → END
""")


def print_final_state(state: NexusState):
    print("\n" + "═" * 58)
    print("  FINAL PIPELINE STATE")
    print("═" * 58)
    print(f"  userId:               {state['userId']}")
    print(f"  consentStatus:        {state['consentStatus'].upper()}")
    print(f"  consentId:            {state.get('consentId', 'N/A')}")
    print(f"  simulationCompleted:  {state['simulationCompleted']}")
    if state.get("simulationDetails"):
        sd = state["simulationDetails"]
        print(f"  simulationMaturity:   ₹{sd['maturityValue']:,.0f}")
    print(f"  healthScore:          {state['healthScore']}")
    print(f"  lastNudge:            {(state.get('lastNudge') or 'None')[:55]}")
    print(f"  auditLog entries:     {len(state.get('auditLog', []))}")
    print("═" * 58)

    print("\n  AUDIT LOG:")
    for entry in state.get("auditLog", []):
        print(f"    {entry}")
    print()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SBI Nexus LangGraph Orchestrator")
    parser.add_argument("--user", default="demo_user_001", help="User ID to run the demo for")
    parser.add_argument("--denied", action="store_true", help="Use demo_user_002 (consent denied flow)")
    args = parser.parse_args()

    user_id = "demo_user_002" if args.denied else args.user

    print_banner()
    print(f"  Demo user: {user_id}")
    print(f"  Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    if LANGGRAPH_AVAILABLE:
        print("\n  ✅ LangGraph detected — compiling state machine…\n")
        app = build_graph()

        initial_state: NexusState = {
            "userId": user_id,
            "consentStatus": "pending",
            "simulationCompleted": False,
            "healthScore": 0.0,
            "lastNudge": None,
            "consentId": None,
            "simulationDetails": None,
            "healthDetails": None,
            "auditLog": [],
        }

        print("  Invoking LangGraph pipeline…")
        final_state = app.invoke(initial_state)
        print("\n🔚 LangGraph pipeline reached END")
        print_final_state(final_state)
    else:
        final_state = run_standalone_demo(user_id)
        print_final_state(final_state)
