# Runner

Et lille Python-program (kun standardbiblioteket), som n8n kalder over HTTP. Det gør det, n8n ikke kan:
tjekker repoet ud, starter kodeagenten, stopper den efter 30 minutter, tjekker selv resultatet og pusher branchen.

```
n8n ──POST /tasks──▶ runner ──claude -p──▶ Claude Code (på branchen issue-N)
n8n ◀─GET /results── runner ◀──STATUS: DONE | QUESTION | STUCK
```

## Start
```sh
python factory/runner/runner.py
```
Indstillinger læses fra `factory/runner/.env` (git-ignoreret):

| Variabel | Standard | Betydning |
|---|---|---|
| `RUNNER_SECRET` | – | Delt nøgle. n8n sender den i `X-Runner-Token` (credential "Runner arcnordic-factory") |
| `RUNNER_PORT` | 8787 | n8n i Docker når runneren på `host.docker.internal:8787` |
| `AGENT_TIMEOUT_MIN` | 30 | Agenten stoppes (hele procestræet) og opgaven går til Stuck |
| `AGENT_MODE` | host | `host` = basic B. `docker` = agenten i en lukket container (advanced, se `factory/sandbox/`) |
| `AGENT_MODEL` | – | Valgfri model til Claude Code |

## Endpoints
| | |
|---|---|
| `GET /health` | `{"ok": true, "busy": false}` |
| `POST /tasks` | `{"number", "title", "prompt"}` → `202 started`, eller `409` hvis en opgave allerede kører (én ad gangen) |
| `GET /results` | Færdige resultater, som n8n ikke har kvitteret for (gemmes i `work/results.json`, så intet tabes ved genstart) |
| `POST /results/<n>/ack` | n8n har behandlet resultatet |

## Hvad runneren tjekker selv (advanced: "do not trust the agent")
Når agenten siger DONE, kontrollerer runneren:
1. **Er der ændringer** i forhold til `main`? Ellers → Stuck.
2. **Består testene og builden**, når runneren selv kører `npm ci`, `npm test` og `npm run build`? Ellers → Stuck.
3. **Flagged**, hvis eksisterende tests er ændret/slettet, eller hvis `.github/` eller `package.json` er ændret.
   Nye testfiler flagges ikke, de er ønskede.

Mangler STATUS-linjen, svarer agenten ikke med gyldig JSON, eller går der over 30 minutter → Stuck.

## Én commit pr. kørsel
Runneren samler agentens egne commits og det, den ikke nåede at committe, til **ét commit** med fabrikkens
besked (`issue-N: titel` + agentens opsummering). Historikken bliver let at reviewe, og Claude Codes automatiske
`Co-Authored-By`-linjer kommer ikke med.

## Rettigheder
- Agenten startes med `--permission-mode acceptEdits` og en **positivliste** af værktøjer: læse/skrive filer,
  `npm test/build/ci`, `git status/diff/log/add/commit`. Alt andet afvises automatisk i headless-tilstand.
- Forbudt: `git push`, `gh`, `curl`, `rm -rf`, WebFetch og WebSearch.
- Prompten sendes på stdin, ikke som argument. Så kan tekst i et issue ikke blive til kommandolinje-argumenter.
- `RUNNER_SECRET`, `GH_TOKEN` og `GITHUB_TOKEN` fjernes fra agentens miljø.
- Kun runneren pusher. Basic B kører dog stadig agenten som din bruger. Den lukkede container i advanced
  fjerner resten (filer, SSH-nøgler, netværk).

## Tests
```sh
python -m unittest discover -s factory/runner/tests -v
```
Bruger en falsk agent (`tests/fake_agent.py`) og et lokalt bart git-repo i stedet for GitHub. Den dækker done,
question, stuck, DONE uden ændringer, fejlende tests, ændrede tests (Flagged), manglende STATUS, timeout og genoptagelse.
