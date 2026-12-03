"""Genererer fabrikkens n8n-workflows som JSON.

Kør:  python factory/n8n/build.py
Prompten til AI-trinnet læses fra factory/prompts/refine-system-prompt.md, så filen i repoet
og prompten i n8n altid er den samme. JavaScript i Code-noderne ligger i factory/n8n/js/, så det
kan testes uden n8n (node factory/n8n/test/run-tests.mjs). Importér derefter JSON-filerne i n8n
(se factory/n8n/README.md).
"""
import hashlib
import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
JS = OUT / "js"

OWNER = "ZoniD"                       # kun issues og kommentarer fra ejeren styrer fabrikken
REPO = f"{OWNER}/arcnordic-factory"
API = f"https://api.github.com/repos/{REPO}"
OLLAMA = "http://host.docker.internal:11434/api/chat"
RUNNER = "http://host.docker.internal:8787"
MODEL = "gpt-oss:20b"
GH_CRED = {"httpHeaderAuth": {"id": "ghFactoryCred001", "name": "GitHub arcnordic-factory"}}
RUNNER_CRED = {"httpHeaderAuth": {"id": "runnerFactCred01", "name": "Runner arcnordic-factory"}}

HEADINGS = ["Opgave", "Hvorfor", "Område", "Afhænger af", "Krav", "Data og regler",
            "Begrænsninger", "Acceptkriterier", "Uden for scope", "Størrelse"]

SYSTEM_PROMPT = (ROOT / "factory/prompts/refine-system-prompt.md").read_text(encoding="utf-8")
AGENT_PROMPT = (ROOT / "factory/prompts/agent-prompt.md").read_text(encoding="utf-8")


# ------------------------------------------------------------------ byggeklodser
class WF:
    def __init__(self, wid, name):
        self.wid, self.name, self.nodes, self.edges = wid, name, [], []

    def add(self, n, after=None, x=None, y=300):
        """Tilføjer en node. after = navnet på noden før (eller None for triggeren)."""
        if x is None:
            prev = next((m for m in self.nodes if m["name"] == after), None)
            x = prev["position"][0] + 240 if prev else 0
        n["position"] = [x, y]
        n["id"] = str(uuid.UUID(hashlib.md5(f"{self.wid}/{n['name']}".encode()).hexdigest()))
        self.nodes.append(n)
        if after:
            self.edges.append((after, n["name"]))
        return n["name"]

    def chain(self, after, *nodes, y=300):
        for n in nodes:
            after = self.add(n, after=after, y=y)
        return after

    def json(self):
        conns = {}
        for a, b in self.edges:
            conns.setdefault(a, {"main": [[]]})["main"][0].append({"node": b, "type": "main", "index": 0})
        return {"id": self.wid, "name": self.name, "active": False, "nodes": self.nodes,
                "connections": conns, "pinData": {}, "tags": [],
                "settings": {"executionOrder": "v1", "timezone": "Europe/Copenhagen",
                             "saveDataSuccessExecution": "all", "saveDataErrorExecution": "all"}}


def schedule(minutes):
    return {"name": f"Hvert {minutes}. minut", "type": "n8n-nodes-base.scheduleTrigger", "typeVersion": 1.2,
            "parameters": {"rule": {"interval": [{"field": "minutes", "minutesInterval": minutes}]}}}


def http(name, method, url, body_expr=None, cred=GH_CRED, execute_once=False, tolerant=False, timeout=None,
         accept="application/vnd.github+json"):
    """HTTP-kald. Svar hentes som tekst, så en liste ikke splittes i mange items; Code-noderne
    parser selv. tolerant=True: fejl (fx runner nede) sendes videre som data i stedet for at stoppe."""
    params = {"method": method, "url": url, "options": {
        "response": {"response": {"responseFormat": "text", "outputPropertyName": "data"}}}}
    if cred:
        params.update({"authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth"})
    if cred is GH_CRED:
        params.update({"sendHeaders": True, "headerParameters": {"parameters": [
            {"name": "Accept", "value": accept},
            {"name": "X-GitHub-Api-Version", "value": "2022-11-28"}]}})
    if body_expr:
        params.update({"sendBody": True, "specifyBody": "json", "jsonBody": body_expr})
    if timeout:
        params["options"]["timeout"] = timeout
    n = {"name": name, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2, "parameters": params}
    if cred:
        n["credentials"] = cred
    if tolerant:
        n["onError"] = "continueRegularOutput"
        n["alwaysOutputData"] = True
    else:
        n.update(retryOnFail=True, maxTries=3, waitBetweenTries=3000)
    if execute_once:
        n["executeOnce"] = True
    return n


def code(name, file, each=False, **inject):
    js = (JS / "common.js").read_text(encoding="utf-8") + "\n" + (JS / file).read_text(encoding="utf-8")
    js = js.replace("/*@OWNER@*/", json.dumps(OWNER))
    for k, v in inject.items():
        js = js.replace(f"/*@{k}@*/", json.dumps(v, ensure_ascii=False))
    params = {"jsCode": js.strip()}
    if each:
        params["mode"] = "runOnceForEachItem"
    return {"name": name, "type": "n8n-nodes-base.code", "typeVersion": 2, "parameters": params}


def patch_issue(name, num_expr, body_expr):
    return http(name, "PATCH", f"={API}/issues/{{{{ {num_expr} }}}}", f"={{{{ JSON.stringify({body_expr}) }}}}")


def comment(name, num_expr, body_expr):
    return http(name, "POST", f"={API}/issues/{{{{ {num_expr} }}}}/comments",
                f"={{{{ JSON.stringify({{ body: {body_expr} }}) }}}}")


ISSUES_OPEN = f"{API}/issues?state=open&per_page=100"
ISSUES_ALL = f"{API}/issues?state=all&per_page=100"
COMMENTS = f"{API}/issues/comments?sort=created&direction=desc&per_page=100"

# ------------------------------------------------------------------ 1. Refine
w1 = WF("factoryRefine001", "Fabrik 1 – Refine (Ideas → Ready for approval)")
last = w1.add(schedule(2))
last = w1.chain(last,
    http("Hent åbne issues", "GET", ISSUES_OPEN),
    http("Hent kommentarer", "GET", COMMENTS, execute_once=True),
    code("Find opgaver", "refine-find.js"),
    patch_issue("Sæt Refining", "$json.number", "{ labels: ['Refining'] }"),
    code("Byg prompt", "refine-prompt.js", each=True, SYSTEM=SYSTEM_PROMPT, MODEL=MODEL),
    {"name": f"AI-trin ({MODEL})", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2,
     "parameters": {"method": "POST", "url": OLLAMA, "sendBody": True, "specifyBody": "json",
                    "jsonBody": "={{ JSON.stringify($json.ollama) }}", "options": {"timeout": 900000}},
     "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 5000},
    code("Tjek svar", "refine-check.js", each=True, HEADINGS=HEADINGS),
    comment("Skriv kommentar", "$json.number", "$json.comment"),
    patch_issue("Sæt label", "$('Tjek svar').item.json.number", "{ labels: [$('Tjek svar').item.json.label] }"),
)

# ------------------------------------------------------------------ 2. Start (basic B)
w2 = WF("factoryStart0001", "Fabrik 2 – Start opgave (Approved → Building → runner)")
t = w2.add(schedule(1))
t = w2.chain(t,
    http("Hent åbne issues", "GET", ISSUES_OPEN),
    http("Hent kommentarer", "GET", COMMENTS, execute_once=True),
    code("Vælg handlinger", "start-select.js", AGENT_PROMPT=AGENT_PROMPT),
)
# Gren 1: du har svaret på agentens spørgsmål -> Approved
w2.chain(t,
    code("Kun svar", "only-kind.js", KIND="answer"),
    patch_issue("Sæt Approved", "$json.number", "{ labels: ['Approved'] }"),
    comment("Skriv kvittering", "$('Kun svar').item.json.number", "$('Kun svar').item.json.comment"),
    y=120)
# Gren 2: start næste opgave på runneren
w2.chain(t,
    code("Kun start", "only-kind.js", KIND="start"),
    patch_issue("Sæt Building", "$json.number", "{ labels: ['Building'] }"),
    http("Send til runner", "POST", f"{RUNNER}/tasks",
         "={{ JSON.stringify({ number: $('Kun start').item.json.number, title: $('Kun start').item.json.title, prompt: $('Kun start').item.json.prompt }) }}",
         cred=RUNNER_CRED, tolerant=True, timeout=30000),
    code("Tjek runner", "start-check.js", each=True),
    patch_issue("Sæt status", "$json.number", "{ labels: [$('Tjek runner').item.json.label] }"),
    comment("Skriv start", "$('Tjek runner').item.json.number", "$('Tjek runner').item.json.comment"),
    y=480)

# ------------------------------------------------------------------ 3. Følg pull requests
w3 = WF("factoryTrackPR01", "Fabrik 3 – Følg pull requests (Your QA → Done)")
t = w3.add(schedule(2))
w3.chain(t,
    http("Hent pull requests", "GET", f"{API}/pulls?state=all&sort=updated&direction=desc&per_page=50"),
    http("Hent alle issues", "GET", ISSUES_ALL, execute_once=True),
    code("Find ændringer", "track-find.js"),
    patch_issue("Opdatér issue", "$json.number", "$json.patch"),
    comment("Skriv status", "$('Find ændringer').item.json.number", "$('Find ændringer').item.json.comment"),
)

# ------------------------------------------------------------------ 4. Hent resultater fra runneren (basic B)
w4 = WF("factoryResults01", "Fabrik 4 – Resultater fra runneren (→ Your QA / Waiting for you / Stuck)")
t = w4.add(schedule(1))
t = w4.chain(t,
    http("Hent resultater", "GET", f"{RUNNER}/results", cred=RUNNER_CRED, tolerant=True, timeout=15000),
    http("Hent åbne PR'er", "GET", f"{API}/pulls?state=open&per_page=50", execute_once=True),
    code("Behandl resultater", "results-handle.js"),
)
# Gren 1 (først): åbn pull request, hvis opgaven ikke har en
w4.chain(t,
    code("Kun nye PR'er", "results-only-new-pr.js"),
    http("Åbn pull request", "POST", f"{API}/pulls", "={{ JSON.stringify($json.pr) }}"),
    y=120)
# Gren 2: label, kommentar og kvittering til runneren
w4.chain(t,
    patch_issue("Sæt label", "$json.number", "$json.patch"),
    comment("Skriv resultat", "$('Behandl resultater').item.json.number", "$('Behandl resultater').item.json.comment"),
    http("Kvittér til runner", "POST", f"={RUNNER}/results/{{{{ $('Behandl resultater').item.json.number }}}}/ack",
         cred=RUNNER_CRED),
    y=480)

# ------------------------------------------------------------------ 5. AI-review af pull requests (advanced)
REVIEW_PROMPT = (ROOT / "factory/prompts/review-system-prompt.md").read_text(encoding="utf-8")
w5 = WF("factoryReview001", f"Fabrik 5 – AI-review af pull requests ({MODEL})")
t = w5.add(schedule(2))
w5.chain(t,
    http("Hent åbne PR'er", "GET", f"{API}/pulls?state=open&per_page=50"),
    http("Hent kommentarer", "GET", COMMENTS, execute_once=True),
    code("Find PR til review", "review-find.js"),
    # Pladsholder først: den indeholder markøren og commit-id'et, så næste kørsel ikke tager samme PR.
    comment("Skriv 'review i gang'", "$json.pr",
            "'<!-- factory:review -->\\n## 🔎 AI-review af commit `' + $json.sha + '`\\n\\n⏳ Review i gang …'"),
    http("Hent diff", "GET", f"={API}/pulls/{{{{ $('Find PR til review').item.json.pr }}}}",
         accept="application/vnd.github.diff"),
    code("Byg review-prompt", "review-prompt.js", each=True, SYSTEM=REVIEW_PROMPT, MODEL=MODEL),
    {"name": f"AI-review ({MODEL})", "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2,
     "parameters": {"method": "POST", "url": OLLAMA, "sendBody": True, "specifyBody": "json",
                    "jsonBody": "={{ JSON.stringify($json.ollama) }}", "options": {"timeout": 1200000}},
     "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 5000},
    code("Formatér review", "review-format.js", each=True, MODEL=MODEL),
    http("Opdatér review på PR", "PATCH",
         f"={API}/issues/comments/{{{{ JSON.parse($(\"Skriv 'review i gang'\").item.json.data).id }}}}",
         "={{ JSON.stringify({ body: $json.comment }) }}"),
)

for fname, wf in [("1-refine.json", w1), ("2-start.json", w2), ("3-track-prs.json", w3), ("4-results.json", w4),
                  ("5-review.json", w5)]:
    (OUT / fname).write_text(json.dumps(wf.json(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("skrev", fname, len(wf.nodes), "noder")
