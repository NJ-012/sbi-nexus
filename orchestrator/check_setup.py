#!/usr/bin/env python3
"""
SBI Nexus Orchestrator — Quick setup verification script.
Run this after creating your venv to confirm everything is ready.
"""

import sys
import subprocess

def check(package, import_name=None):
    import_name = import_name or package
    try:
        __import__(import_name)
        print(f"  ✅ {package}")
        return True
    except ImportError:
        print(f"  ❌ {package} — run: pip install {package}")
        return False

print("\n╔══════════════════════════════════╗")
print("║  SBI Nexus — Setup Checker      ║")
print("╚══════════════════════════════════╝\n")

print(f"Python: {sys.version}\n")

print("Required packages:")
ok = all([
    check("langgraph"),
    check("langchain-core", "langchain_core"),
    check("typing-extensions", "typing_extensions"),
])

if ok:
    print("\n✅ All dependencies installed — run: python orchestrator.py")
else:
    print("\n⚠  Install missing packages: pip install -r requirements.txt")
    print("   Or in venv: source venv/bin/activate && pip install -r requirements.txt")
