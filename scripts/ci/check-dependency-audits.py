#!/usr/bin/env python3
"""CI hard gate: fail on unexempted critical/high dependency vulns (same rules as sanring-sso).

npm workspaces (root package-lock.json): `npm audit --omit=dev --json` (runtime deps).
npm audit reads package-lock.json directly, so `npm ci` is not required beforehand.

Named exemptions: docs/security/dependency-exemptions.yml
"""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXEMPTIONS_PATH = ROOT / "docs" / "security" / "dependency-exemptions.yml"
FRONTEND = ROOT  # npm workspaces root (package.json + package-lock.json)
BLOCK_SEVERITIES = {"critical", "high"}


def load_exemptions() -> list[dict]:
    text = EXEMPTIONS_PATH.read_text(encoding="utf-8")
    # Prefer PyYAML if present; otherwise parse the empty-list / simple entries we author.
    try:
        import yaml  # type: ignore

        data = yaml.safe_load(text) or {}
    except ImportError:
        data = _parse_exemptions_lite(text)
    items = data.get("exemptions") or []
    if not isinstance(items, list):
        raise SystemExit(f"{EXEMPTIONS_PATH}: `exemptions` must be a list")
    return items


def _parse_exemptions_lite(text: str) -> dict:
    """Parse our exemption file without PyYAML (CI images may lack it)."""
    lines = text.splitlines()
    if any(line.strip() == "exemptions: []" for line in lines):
        return {"exemptions": []}
    items: list[dict] = []
    current: dict | None = None
    in_list = False
    for raw in lines:
        line = raw.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        if line.strip() == "exemptions:":
            in_list = True
            continue
        if not in_list:
            continue
        stripped = line.lstrip()
        if stripped.startswith("- "):
            if current:
                items.append(current)
            current = {}
            rest = stripped[2:].strip()
            if rest and ":" in rest:
                k, v = rest.split(":", 1)
                current[k.strip()] = v.strip().strip("'\"")
            continue
        if current is not None and line.startswith("  ") and ":" in line:
            k, v = line.strip().split(":", 1)
            current[k.strip()] = v.strip().strip("'\"")
    if current:
        items.append(current)
    return {"exemptions": items}


def active_exemption_ids(ecosystem: str, today: date) -> set[str]:
    active: set[str] = set()
    for item in load_exemptions():
        if str(item.get("ecosystem", "")).lower() != ecosystem:
            continue
        advisory_id = str(item.get("id", "")).strip()
        review_by = str(item.get("review_by", "")).strip()
        reason = str(item.get("reason", "")).strip()
        package = str(item.get("package", "")).strip()
        if not advisory_id or not review_by or not reason or not package:
            raise SystemExit(
                f"Invalid exemption (need ecosystem/id/package/reason/review_by): {item}"
            )
        try:
            until = datetime.strptime(review_by, "%Y-%m-%d").date()
        except ValueError as exc:
            raise SystemExit(f"Invalid review_by {review_by!r}: {exc}") from exc
        if until < today:
            raise SystemExit(
                f"Expired exemption {advisory_id} ({package}) review_by={review_by}. "
                "Renew with a new reason/date or remove after upgrading."
            )
        active.add(advisory_id.upper())
    return active


def run(cmd: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)


def check_npm(today: date) -> list[str]:
    exempt = active_exemption_ids("npm", today)
    proc = run(["npm", "audit", "--omit=dev", "--json"], FRONTEND)
    # npm audit exits non-zero when vulns exist; still parse stdout.
    if not (proc.stdout or "").strip():
        raise SystemExit(f"npm audit produced no output ({proc.returncode}):\n{proc.stderr}")
    try:
        payload = json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        raise SystemExit(f"npm audit JSON parse failed: {exc}\n{proc.stdout[:500]}") from exc
    if "error" in payload:
        raise SystemExit(f"npm audit failed: {json.dumps(payload['error'])[:500]}")

    failures: list[str] = []
    seen: set[tuple[str, str]] = set()
    # auditReportVersion 2 (npm >= 7): vulnerabilities.<pkg>.via[] holds advisory objects
    # (or strings naming another vulnerable package, which is reported on its own entry).
    for vuln in (payload.get("vulnerabilities") or {}).values():
        for via in vuln.get("via") or []:
            if not isinstance(via, dict):
                continue
            severity = str(via.get("severity", "")).lower()
            if severity not in BLOCK_SEVERITIES:
                continue
            url = str(via.get("url") or "")
            ghsa = url.rstrip("/").split("/")[-1].upper() if url else ""
            module = str(via.get("name") or vuln.get("name") or "?")
            key = (ghsa or str(via.get("source", "?")), module)
            if key in seen:
                continue
            seen.add(key)
            title = via.get("title") or ""
            if ghsa and ghsa in exempt:
                print(f"OK (exempt): npm {severity} {ghsa} {module}")
                continue
            failures.append(f"npm {severity} {ghsa or '?'} {module} {via.get('range', '')}: {title}")
    return failures


def main() -> int:
    today = date.today()
    print(f"=== dependency audit hard gate ({today.isoformat()}) ===")
    print(f"exemptions: {EXEMPTIONS_PATH.relative_to(ROOT)}")

    failures = check_npm(today)
    if failures:
        print("\nBLOCKED critical/high findings (fix or add named exemption):")
        for line in failures:
            print(f"  - {line}")
        print(
            "\nExemption file: docs/security/dependency-exemptions.yml "
            "(id + package + reason + review_by required)."
        )
        return 1

    print("PASS: no unexempted critical/high dependency vulnerabilities.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
