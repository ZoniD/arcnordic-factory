"""Fabrikkens runner (basic B + advanced-tjek).

En lille HTTP-server, som n8n kalder. Den gør kun det, n8n ikke kan:
  1. tjekker repoet ud på branchen issue-N
  2. starter kodeagenten (Claude Code, `claude -p`) med specifikationen som prompt
  3. stopper agenten efter 30 minutter
  4. tjekker selv agentens arbejde: er der ændringer, og består testene, når runneren kører dem?
  5. committer og pusher branchen (agenten må ikke pushe)
  6. melder tilbage: done, question eller stuck

Kun standardbiblioteket. Start:  python factory/runner/runner.py
Endpoints (alle kræver headeren X-Runner-Token, hvis RUNNER_SECRET er sat):
  GET  /health                 -> {"ok": true, "busy": false, "current": null}
  POST /tasks                  {"number": 3, "title": "...", "prompt": "..."} -> 202 startet / 409 optaget
  GET  /results                -> liste af færdige resultater, som n8n ikke har kvitteret for
  POST /results/<number>/ack   -> fjerner resultatet, når n8n har behandlet det
"""
from __future__ import annotations

import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # æøå i Windows-konsollen


def load_env(path: Path) -> None:
    """Læser factory/runner/.env (KEY=VALUE), hvis den findes. Filen er git-ignoreret."""
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


load_env(HERE / ".env")

REPO_URL = os.environ.get("REPO_URL", "https://github.com/ZoniD/arcnordic-factory.git")
WORK_DIR = Path(os.environ.get("WORK_DIR", HERE / "work"))
PORT = int(os.environ.get("RUNNER_PORT", "8787"))
HOST = os.environ.get("RUNNER_HOST", "127.0.0.1")
SECRET = os.environ.get("RUNNER_SECRET", "")
TIMEOUT_S = int(os.environ.get("AGENT_TIMEOUT_MIN", "30")) * 60
# Hvordan agenten startes. "host" = claude på denne maskine (basic B).
# "docker" = i en container på et lukket netværk (advanced, se factory/sandbox/).
AGENT_MODE = os.environ.get("AGENT_MODE", "host")
AGENT_MODEL = os.environ.get("AGENT_MODEL", "")  # tom = Claude Codes standardmodel

REPO = WORK_DIR / "repo"
RESULTS_FILE = WORK_DIR / "results.json"
LOG_DIR = WORK_DIR / "logs"

# Hvad agenten må uden at spørge. Alt andet afvises automatisk i -p-tilstand.
ALLOWED_TOOLS = [
    "Read", "Edit", "Write", "Glob", "Grep",
    "Bash(npm test:*)", "Bash(npm run test:*)", "Bash(npm run build:*)", "Bash(npm ci:*)",
    "Bash(npm install)", "Bash(npx vitest:*)", "Bash(npx tsc:*)",
    "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(git add:*)", "Bash(git commit:*)",
    "Bash(ls:*)", "Bash(cat:*)",
]
# I containeren (advanced) er containeren selv sikkerhedsgrænsen: intet netværk ud over modellen og ingen
# hemmeligheder. Derfor må agenten dér også bruge harmløse hjælpekommandoer. Uden dem afvises fx
# `cd app && npm test 2>&1; echo $?` helt, fordi én del af kommandoen ikke er tilladt (set i issue #7).
SANDBOX_EXTRA_TOOLS = [
    "Bash(cd:*)", "Bash(echo:*)", "Bash(pwd)", "Bash(head:*)", "Bash(tail:*)", "Bash(grep:*)", "Bash(wc:*)",
    "Bash(find:*)", "Bash(sort:*)", "Bash(npm run:*)", "Bash(npx:*)", "Bash(git restore:*)", "Bash(git show:*)",
]
DISALLOWED_TOOLS = ["Bash(git push:*)", "Bash(gh:*)", "Bash(curl:*)", "Bash(rm -rf:*)", "WebFetch", "WebSearch"]

# Labelen Flagged: agenten kan have fået testene til at bestå ved at ændre dem (eller CI/afhængigheder).
FLAG_ALWAYS = [re.compile(p) for p in (r"^\.github/", r"^app/package(-lock)?\.json$")]
TEST_FILE = re.compile(r"\.(test|spec)\.[jt]sx?$")

STATUS_RE = re.compile(r"^\s*\**STATUS:\s*(DONE|QUESTION|STUCK)\**\s*[-–:]\s*(.*)$", re.IGNORECASE | re.MULTILINE)

lock = threading.Lock()
state = {"current": None}


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def log(msg: str) -> None:
    print(f"[{datetime.now():%H:%M:%S}] {msg}", flush=True)


# ------------------------------------------------------------------ resultater (gemmes på disk)
def load_results() -> dict:
    if RESULTS_FILE.exists():
        return json.loads(RESULTS_FILE.read_text(encoding="utf-8"))
    return {}


def save_result(res: dict) -> None:
    with lock:
        allr = load_results()
        allr[str(res["number"])] = res
        RESULTS_FILE.write_text(json.dumps(allr, ensure_ascii=False, indent=2), encoding="utf-8")


def ack_result(number: str) -> bool:
    with lock:
        allr = load_results()
        found = allr.pop(number, None) is not None
        RESULTS_FILE.write_text(json.dumps(allr, ensure_ascii=False, indent=2), encoding="utf-8")
        return found


# ------------------------------------------------------------------ hjælpere
def run(cmd: list[str], cwd: Path | None = None, timeout: int = 600, check: bool = True) -> subprocess.CompletedProcess:
    exe = shutil.which(cmd[0]) or cmd[0]
    p = subprocess.run([exe, *cmd[1:]], cwd=cwd, capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=timeout)
    if check and p.returncode != 0:
        raise RuntimeError(f"{' '.join(cmd)} fejlede ({p.returncode}): {(p.stderr or p.stdout)[-800:]}")
    return p


def git(*args: str, check: bool = True, timeout: int = 300) -> subprocess.CompletedProcess:
    return run(["git", *args], cwd=REPO, check=check, timeout=timeout)


def kill_tree(proc: subprocess.Popen) -> None:
    if os.name == "nt":
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)
    else:
        os.killpg(proc.pid, signal.SIGKILL)


def prepare_branch(branch: str) -> tuple[str, list[str]]:
    """Frisk kopi af repoet på branchen. Findes branchen på GitHub (opgaven er sendt tilbage
    eller agenten havde et spørgsmål), fortsættes der på den. Ellers startes fra main.

    Ved genoptagelse merges den nyeste main ind først, så agenten arbejder oven på det, der er merget
    siden. Giver det konflikter, efterlades de i arbejdsmappen, og agenten får besked om at løse dem.
    Returnerer (base, filer med konflikt)."""
    if not (REPO / ".git").exists():
        WORK_DIR.mkdir(parents=True, exist_ok=True)
        run(["git", "clone", REPO_URL, str(REPO)], timeout=600)
    git("fetch", "--prune", "origin")
    # Altid LF i arbejdskopien. Med Windows' core.autocrlf=true får filerne CRLF, og git i Linux-containeren
    # ser så ALLE filer som ændrede, og agentens commit fik linjeskift-ændringer med (set i issue #11).
    git("config", "core.autocrlf", "false")
    git("config", "core.eol", "lf")
    git("rm", "-r", "-q", "--cached", ".", check=False)  # tving ny checkout af alle filer med LF
    git("reset", "--hard")  # rydder også en halvfærdig merge fra en tidligere kørsel
    git("clean", "-fdx", "-e", "node_modules")
    remote = git("ls-remote", "--heads", "origin", branch).stdout.strip()
    base = f"origin/{branch}" if remote else "origin/main"
    git("checkout", "-B", branch, base)
    git("config", "user.name", "arcnordic-factory runner")
    git("config", "user.email", "runner@arcnordic-factory.invalid")
    conflicts: list[str] = []
    if remote:
        merged = git("merge", "--no-edit", "-m", f"Merge main ind i {branch}", "origin/main", check=False)
        if merged.returncode != 0:
            conflicts = [f for f in git("diff", "--name-only", "--diff-filter=U").stdout.splitlines() if f.strip()]
            if not conflicts:
                raise RuntimeError(f"merge af main fejlede: {(merged.stderr or merged.stdout)[-500:]}")
    return base, conflicts


def merging() -> bool:
    return (REPO / ".git" / "MERGE_HEAD").exists()


def conflict_markers(files: list[str]) -> list[str]:
    """Filer, der stadig indeholder konfliktmarkører, efter at agenten er færdig."""
    bad = []
    for f in files:
        p = REPO / f
        if p.is_file() and re.search(r"^(<<<<<<<|>>>>>>>) ", p.read_text(encoding="utf-8", errors="replace"), re.M):
            bad.append(f)
    return bad


def claude_bin() -> str:
    """Finder claude-programmet. På Windows er `claude` en .cmd-fil; den springes over, og
    claude.exe kaldes direkte, så ingen argumenter fortolkes af cmd.exe."""
    if os.environ.get("AGENT_BIN"):
        return os.environ["AGENT_BIN"]
    found = shutil.which("claude") or "claude"
    if found.lower().endswith(".cmd"):
        exe = Path(found).parent / "node_modules/@anthropic-ai/claude-code/bin/claude.exe"
        if exe.exists():
            return str(exe)
    return found


SANDBOX_IMAGE = os.environ.get("SANDBOX_IMAGE", "arcnordic-factory-agent")
SANDBOX_NETWORK = os.environ.get("SANDBOX_NETWORK", "factory-closed")


def container_name(number: int) -> str:
    return f"factory-agent-issue-{number}"


def sandbox_install() -> None:
    """Advanced: afhængighederne installeres af runneren, FØR agenten starter, i en container med netværk.
    Selve agenten får bagefter kun adgang til modellen. (Linux-pakker, derfor ikke værtens npm ci.)"""
    run(["docker", "run", "--rm", "-v", f"{REPO}:/work", "-w", "/work/app", SANDBOX_IMAGE,
         "npm", "ci", "--no-audit", "--no-fund"], timeout=900)


def agent_command(number: int) -> list[str]:
    # Prompten sendes på stdin (se run_agent), ikke som argument.
    allowed = ALLOWED_TOOLS + (SANDBOX_EXTRA_TOOLS if AGENT_MODE == "docker" else [])
    args = ["-p", "--output-format", "json", "--permission-mode", "acceptEdits",
            "--allowedTools", *allowed, "--disallowedTools", *DISALLOWED_TOOLS]
    if AGENT_MODEL:
        args += ["--model", AGENT_MODEL]
    if AGENT_MODE == "docker":
        # Advanced: agenten kører i en container på et internt netværk. Den eneste vej ud er
        # egress-proxyen, som kun tillader modellens API. Kun repoet er mountet; ingen GitHub-token,
        # ingen SSH-nøgler. Den eneste hemmelighed er model-tokenet (CLAUDE_CODE_OAUTH_TOKEN).
        return ["docker", "run", "--rm", "-i", "--name", container_name(number),
                "--network", SANDBOX_NETWORK, "--memory", "4g", "--pids-limit", "512", "--cap-drop", "ALL",
                "--security-opt", "no-new-privileges",
                "-e", "HTTPS_PROXY=http://egress-proxy:3128", "-e", "HTTP_PROXY=http://egress-proxy:3128",
                "-e", "NO_PROXY=", "-e", "CLAUDE_CODE_OAUTH_TOKEN",
                "-v", f"{REPO}:/work", "-w", "/work", SANDBOX_IMAGE, "claude", *args]
    agent = claude_bin()
    if agent.endswith(".py"):  # bruges af testene: en falsk agent skrevet i Python
        return [sys.executable, agent, *args]
    return [agent, *args]


def run_agent(number: int, prompt_file: Path, log_file: Path) -> tuple[str, dict | None, bool]:
    """Starter agenten. Returnerer (tekstsvar, json-metadata, timeout?)."""
    if AGENT_MODE == "docker":
        sandbox_install()
    cmd = agent_command(number)
    prompt = prompt_file.read_text(encoding="utf-8")
    kwargs = {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if os.name == "nt" else {"start_new_session": True}
    env = dict(os.environ)
    env.pop("RUNNER_SECRET", None)
    env.pop("GH_TOKEN", None)
    env.pop("GITHUB_TOKEN", None)
    with open(log_file, "w", encoding="utf-8") as out:
        proc = subprocess.Popen(cmd, cwd=REPO, stdout=subprocess.PIPE, stderr=out, stdin=subprocess.PIPE,
                                text=True, encoding="utf-8", errors="replace", env=env, **kwargs)
        try:
            stdout, _ = proc.communicate(input=prompt, timeout=TIMEOUT_S)
        except subprocess.TimeoutExpired:
            kill_tree(proc)
            if AGENT_MODE == "docker":  # docker-klienten er dræbt; containeren skal også stoppes
                subprocess.run(["docker", "rm", "-f", container_name(number)], capture_output=True)
            proc.communicate()
            return "", None, True
    try:
        meta = json.loads(stdout)
        return str(meta.get("result", "")), meta, False
    except json.JSONDecodeError:
        return stdout, None, False


def changed_files() -> list[str]:
    out = git("diff", "--name-only", "origin/main...HEAD").stdout
    return [f for f in out.splitlines() if f.strip()]


def flagged_files() -> list[str]:
    """Filer, der kræver ekstra opmærksomhed i review:
    - alt under .github/ og ændrede afhængigheder (package.json / package-lock.json)
    - EKSISTERENDE tests, der er ændret eller slettet. Nye testfiler er ønskede og flagges ikke."""
    flags = set()
    for line in git("diff", "--name-status", "origin/main...HEAD").stdout.splitlines():
        parts = line.split("\t")
        if len(parts) < 2:
            continue
        status, paths = parts[0], parts[1:]
        path = paths[0]  # ved omdøbning (R) er det den gamle sti, der var en eksisterende test
        if any(p.search(f) for p in FLAG_ALWAYS for f in paths):
            flags.update(f for f in paths if any(p.search(f) for p in FLAG_ALWAYS))
        elif status[0] in "MDR" and TEST_FILE.search(path):
            flags.add(path)
    return sorted(flags)


def run_tests() -> dict:
    """Runneren kører selv testene. Agentens egen påstand om, at testene består, tæller ikke."""
    app = REPO / "app"
    if not (app / "package.json").exists():
        return {"ran": False, "passed": None, "summary": "ingen app/package.json"}
    try:
        run(["npm", "ci", "--no-audit", "--no-fund"], cwd=app, timeout=900)
        p = run(["npm", "test"], cwd=app, timeout=900, check=False)
        b = run(["npm", "run", "build"], cwd=app, timeout=900, check=False)
    except Exception as e:  # noqa: BLE001
        return {"ran": True, "passed": False, "summary": f"kunne ikke køre tests: {e}"[:1500]}
    text = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)
    lines = [ln.strip() for ln in text.splitlines() if re.search(r"Test Files|Tests\s|FAIL|✓|×", ln)]
    return {"ran": True, "passed": p.returncode == 0 and b.returncode == 0,
            "tests_exit": p.returncode, "build_exit": b.returncode,
            "summary": "\n".join(lines[-15:])[-1500:],
            "build_error": "" if b.returncode == 0 else re.sub(r"\x1b\[[0-9;]*m", "", b.stdout + b.stderr)[-800:]}


# ------------------------------------------------------------------ selve kørslen
def work(task: dict) -> None:
    number = int(task["number"])
    branch = f"issue-{number}"
    started = time.time()
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    prompt_file = LOG_DIR / f"{branch}-{stamp}-prompt.md"
    agent_log = LOG_DIR / f"{branch}-{stamp}-agent.log"
    prompt_file.write_text(task["prompt"], encoding="utf-8")
    res = {"number": number, "branch": branch, "title": task.get("title", ""), "started_at": now(),
           "agent_mode": AGENT_MODE}
    try:
        res["base"], conflicts = prepare_branch(branch)
        start_sha = git("rev-parse", "HEAD").stdout.strip()
        if conflicts:
            res["conflicts"] = conflicts
            prompt_file.write_text(task["prompt"] + "\n\n# Merge-konflikt\nRunneren har merget den nyeste `main` ind i "
                                   f"`{branch}`, og det gav konflikter i: {', '.join(conflicts)}.\n"
                                   "Løs konflikterne, så både main's ændringer og opgavens ændringer bevares, og fjern alle "
                                   "konfliktmarkører. Commit IKKE selv – runneren afslutter merge-commit'et.\n",
                                   encoding="utf-8")
        log(f"#{number}: agent startet på {branch} (fra {res['base']}{', konflikt: ' + ', '.join(conflicts) if conflicts else ''})")
        text, meta, timed_out = run_agent(number, prompt_file, agent_log)
        res["agent"] = {k: meta.get(k) for k in ("num_turns", "duration_ms", "total_cost_usd", "session_id", "is_error")} if meta else None
        if meta:
            # Afviste kommandoer: viser hvor rettighederne var for stramme (eller agenten forsøgte noget forbudt).
            denials = meta.get("permission_denials") or []
            res["agent"]["denied"] = [str((d.get("tool_input") or {}).get("command") or d.get("tool_name"))[:200] for d in denials]
            (LOG_DIR / f"{branch}-{stamp}-meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
        (LOG_DIR / f"{branch}-{stamp}-result.md").write_text(text, encoding="utf-8")

        m = list(STATUS_RE.finditer(text))
        status, msg = (m[-1].group(1).upper(), m[-1].group(2).strip()) if m else (None, "")

        # Saml alt fra denne kørsel (agentens egne commits + det, den ikke nåede at committe) til ÉT commit
        # med fabrikkens egen besked. Historikken bliver én commit pr. kørsel, og agentens automatiske
        # "Co-Authored-By"-linjer kommer ikke med. Det sker også ved spørgsmål, så arbejdet ikke går tabt.
        title = f"issue-{number}: {task.get('title', '')}".strip()[:72]
        if conflicts:
            left = conflict_markers(conflicts)
            if left:
                raise RuntimeError(f"agenten efterlod konfliktmarkører i: {', '.join(left)}")
            git("add", "-A")
            if merging():  # agenten har (som bedt om) ikke committet: afslut merge-commit'et
                git("commit", "--no-edit", "-m", f"Merge main ind i {branch} og løs konflikter",
                    "-m", (msg or "konflikter løst")[:1000])
        else:
            git("reset", "--soft", start_sha)
            git("add", "-A")
            if git("diff", "--cached", "--quiet", check=False).returncode != 0:
                git("commit", "-m", title, "-m", (msg or status or "delvist arbejde")[:1000])
        files = changed_files()
        res["changed_files"] = files
        res["agent_text"] = text[-3000:]

        if timed_out:
            res.update(status="stuck", message=f"Agenten blev stoppet efter {TIMEOUT_S // 60} minutter.")
        elif meta is None:
            res.update(status="stuck", message="Agenten svarede ikke med gyldig JSON. Se runnerens log.")
        elif meta.get("is_error"):
            res.update(status="stuck", message=f"Agenten fejlede: {text[-500:]}")
        elif status == "QUESTION":
            res.update(status="question", message=msg or text[-800:])
        elif status == "STUCK":
            res.update(status="stuck", message=msg or "Agenten meldte stuck uden begrundelse.")
        elif status is None:
            res.update(status="stuck", message="Agenten sluttede uden en STATUS-linje.")
        else:
            # DONE: tro ikke på agenten – tjek selv.
            res["summary"] = msg
            if not files:
                res.update(status="stuck", message="Agenten sagde DONE, men der er ingen ændringer i forhold til main.")
            else:
                tests = run_tests()
                res["tests"] = tests
                res["flagged"] = flagged_files()
                if tests["ran"] and not tests["passed"]:
                    res.update(status="stuck", message="Agenten sagde DONE, men testene eller builden fejler, når runneren kører dem.")
                else:
                    res.update(status="done", message=msg)

        # Kun runneren pusher (agenten har hverken token eller lov).
        if res.get("changed_files") and res["status"] in ("done", "question"):
            git("push", "-u", "origin", f"HEAD:refs/heads/{branch}", timeout=300)
            res["pushed"] = True
    except Exception as e:  # noqa: BLE001
        res.update(status="stuck", message=f"Runneren fejlede: {e}"[:1500])
    finally:
        res["finished_at"] = now()
        res["duration_s"] = round(time.time() - started)
        save_result(res)
        log(f"#{number}: {res['status']} på {res['duration_s']} s – {res.get('message', '')[:120]}")
        with lock:
            state["current"] = None


# ------------------------------------------------------------------ HTTP
class Handler(BaseHTTPRequestHandler):
    def _send(self, code: int, body: object) -> None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _authorized(self) -> bool:
        if SECRET and self.headers.get("X-Runner-Token") != SECRET:
            self._send(401, {"error": "forkert eller manglende X-Runner-Token"})
            return False
        return True

    def log_message(self, fmt, *args):  # mindre støj i konsollen
        pass

    def do_GET(self):
        if not self._authorized():
            return
        if self.path == "/health":
            return self._send(200, {"ok": True, "busy": state["current"] is not None, "current": state["current"]})
        if self.path == "/results":
            return self._send(200, list(load_results().values()))
        self._send(404, {"error": "ukendt sti"})

    def do_POST(self):
        if not self._authorized():
            return
        m = re.fullmatch(r"/results/(\d+)/ack", self.path)
        if m:
            return self._send(200, {"acked": ack_result(m.group(1))})
        if self.path != "/tasks":
            return self._send(404, {"error": "ukendt sti"})
        try:
            task = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            int(task["number"])
            assert isinstance(task.get("prompt"), str) and task["prompt"].strip()
        except Exception:  # noqa: BLE001
            return self._send(400, {"error": "forventer JSON med number og prompt"})
        with lock:
            if state["current"] is not None:
                return self._send(409, {"error": "optaget", "current": state["current"]})
            state["current"] = int(task["number"])
        threading.Thread(target=work, args=(task,), daemon=True).start()
        self._send(202, {"status": "started", "number": int(task["number"])})


def main() -> None:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    if not SECRET:
        log("ADVARSEL: RUNNER_SECRET er ikke sat – alle på maskinen kan starte agenten.")
    log(f"Runner lytter på http://{HOST}:{PORT} (agent: {AGENT_MODE}, timeout {TIMEOUT_S // 60} min)")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
