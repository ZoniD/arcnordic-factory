"""Metrics for fabrikken (advanced-udvidelse), beregnet direkte fra GitHub.

Alt fabrikken gør, står som labels og markerede kommentarer på issues og pull requests,
så tallene kan regnes ud bagefter uden en ekstra database.

Kør:  python factory/metrics.py            -> skriver docs/metrics.md og viser opsummeringen
Kræver GitHub CLI (gh) logget ind.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

REPO = "ZoniD/arcnordic-factory"
ROOT = Path(__file__).resolve().parents[1]
GH = shutil.which("gh") or r"C:\Program Files\GitHub CLI\gh.exe"
MARK = re.compile(r"<!-- factory:([a-z-]+) -->")
METRIK = re.compile(r"⏱️ (\d+) min · (\S+) skridt(?: · \$([\d.]+) \(API-pris\))?(?: · (\d+) afvist)?")
FACTORY_LABELS = {"Ideas", "Refining", "Ready for approval", "Approved", "Building", "Waiting for you",
                  "Stuck", "Your QA", "Done"}

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def api(path: str) -> list:
    out = subprocess.run([GH, "api", "--paginate", "--slurp", path], capture_output=True, text=True,
                         encoding="utf-8", check=True).stdout
    pages = json.loads(out)
    return [x for page in pages for x in page]


def ts(s: str | None) -> datetime | None:
    return datetime.fromisoformat(s.replace("Z", "+00:00")) if s else None


def minutes(a, b) -> float | None:
    return round((b - a).total_seconds() / 60, 1) if a and b else None


def main() -> None:
    issues = [i for i in api(f"repos/{REPO}/issues?state=all&per_page=100") if "pull_request" not in i]
    prs = api(f"repos/{REPO}/pulls?state=all&per_page=100")
    comments = api(f"repos/{REPO}/issues/comments?per_page=100")
    by_no: dict[int, list] = {}
    for c in comments:
        by_no.setdefault(int(c["issue_url"].rsplit("/", 1)[1]), []).append(c)
    for cs in by_no.values():
        cs.sort(key=lambda c: c["created_at"])

    rows = []
    for i in sorted(issues, key=lambda x: x["number"]):
        labels = {l["name"] for l in i["labels"]}
        cs = by_no.get(i["number"], [])
        kinds = [k for c in cs for k in MARK.findall(c["body"] or "")]  # alle markører, fx refine + refine-fejl
        if not (labels & FACTORY_LABELS) and not kinds:
            continue
        pr = next((p for p in prs if p["head"]["ref"] == f"issue-{i['number']}"), None)
        reviews = [c for c in by_no.get(pr["number"], []) if "<!-- factory:review -->" in c["body"]] if pr else []
        verdict = None
        if reviews:
            m = re.search(r"\*\*Vurdering:\*\* \S+ ([a-zæøå ]+)", reviews[-1]["body"])
            verdict = m.group(1).strip() if m else None
        agent_min, turns, cost, denied = 0, 0, 0.0, 0
        for c in cs:
            m = METRIK.search(c["body"] or "")
            if m:
                agent_min += int(m.group(1))
                turns += int(m.group(2)) if m.group(2).isdigit() else 0
                cost += float(m.group(3) or 0)
                denied += int(m.group(4) or 0)
        first_start = next((ts(c["created_at"]) for c in cs if "<!-- factory:start -->" in c["body"]), None)
        # Første resultat EFTER første start (en Stuck fra før start, fx når runneren var nede, tæller ikke)
        first_result = next((ts(c["created_at"]) for c in cs if re.search(r"<!-- factory:(done|question|stuck) -->", c["body"])
                             and first_start and ts(c["created_at"]) >= first_start), None)
        starts = kinds.count("start")
        merged = bool(pr and pr["merged_at"])
        rows.append({
            "nr": i["number"], "titel": i["title"][:50], "status": "merget" if merged else ("lukket" if i["state"] == "closed" else
                     next((l for l in ["Your QA", "Stuck", "Waiting for you", "Building", "Approved", "Ready for approval", "Refining", "Ideas"] if l in labels), "åben")),
            "refine": kinds.count("refine") - kinds.count("refine-fejl"), "refine_fejl": kinds.count("refine-fejl"),
            "dine_svar": sum(1 for c in cs if not MARK.search(c["body"] or "") and c["user"]["login"] == REPO.split("/")[0]),
            "kørsler": starts, "spørgsmål": kinds.count("question"), "stuck": kinds.count("stuck"),
            "flagged": "Flagged" in labels, "første_gang": merged and starts == 1,
            "agent_min": agent_min, "skridt": turns, "api_pris": round(cost, 2), "afviste_kmd": denied,
            "til_resultat_min": minutes(first_start, first_result),
            "idé_til_done_t": round((ts(i["closed_at"]) - ts(i["created_at"])).total_seconds() / 3600, 1) if i["closed_at"] else None,
            "ai_review": verdict, "test": i["title"].lower().startswith("[test"),
        })

    real = [r for r in rows if not r["test"]]
    built = [r for r in real if r["kørsler"]]
    merged = [r for r in real if r["status"] == "merget"]
    summary = {
        "opgaver i alt (uden tests)": len(real),
        "bygget af agenten": len(built),
        "merget": len(merged),
        "merget i første kørsel": sum(r["første_gang"] for r in real),
        "AI-spec-runder i alt": sum(r["refine"] for r in real),
        "ugyldige AI-svar (refine)": sum(r["refine_fejl"] for r in real),
        "spørgsmål fra agenten": sum(r["spørgsmål"] for r in real),
        "stuck": sum(r["stuck"] for r in real),
        "flagged": sum(r["flagged"] for r in real),
        "agent-minutter i alt": sum(r["agent_min"] for r in real),
        "API-pris i alt (USD, kun til sammenligning)": round(sum(r["api_pris"] for r in real), 2),
    }
    cols = ["nr", "titel", "status", "refine", "refine_fejl", "dine_svar", "kørsler", "spørgsmål", "stuck", "flagged",
            "første_gang", "agent_min", "skridt", "api_pris", "afviste_kmd", "til_resultat_min", "idé_til_done_t", "ai_review"]
    fmt = lambda v: "✓" if v is True else ("" if v in (False, None) else str(v))
    lines = [f"# Fabrikkens metrics", f"_Genereret {datetime.now():%Y-%m-%d %H:%M} med `python factory/metrics.py`._", "",
             "## Opsummering", "", "| Måling | Værdi |", "|---|---|",
             *[f"| {k} | {v} |" for k, v in summary.items()], "",
             "## Pr. opgave", "", "| " + " | ".join(cols) + " |", "|" + "---|" * len(cols),
             *["| " + " | ".join(fmt(r[c]) for c in cols) + " |" for r in rows], "",
             "Forklaring: `refine` = AI-specifikationer, `dine_svar` = dine kommentarer, `kørsler` = gange agenten er startet, "
             "`første_gang` = merget efter én kørsel, `til_resultat_min` = fra første start til første resultat, "
             "`idé_til_done_t` = timer fra issue til lukning. API-prisen er den pris, Claude Code melder; "
             "kørslerne betales af abonnementet. Opgaver med titel `[Test…]` er tests af selve fabrikken og tælles ikke med."]
    out = ROOT / "docs/metrics.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    for k, v in summary.items():
        print(f"{k}: {v}")
    print(f"\nSkrev {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
