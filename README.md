# ARCnordic-fabrikken

Afsluttende projekt i AI-Agenter E2026: en lille softwarefabrik. Du skriver en grov opgave som et GitHub-issue.
Et AI-trin i n8n gør den til en specifikation, du godkender den, en kodeagent bygger den i en lukket container,
runneren tjekker selv resultatet, og du reviewer og merger pull requesten.

Fabrikken bygger `app/`: små byggeværktøjer for det opdigtede firma **Fiktiv Rådgivning A/S**.
Alle data og regler er fiktive. Intet stammer fra ARCnordic.

**Basic A ✅ · Basic B ✅ · Advanced ✅** (tjek af agentens arbejde, sikker agent i container, AI-review, metrics)

## Her finder du afleveringen

| Krav | Placering |
|---|---|
| Arkitekturdiagram | [`docs/arkitektur.md`](docs/arkitektur.md) |
| Spec-skabelon og begrundelser | [`factory/prompts/spec-template.md`](factory/prompts/spec-template.md) |
| Prompt til AI-trinnet i n8n | [`factory/prompts/refine-system-prompt.md`](factory/prompts/refine-system-prompt.md) |
| Prompt til kodeagenten / AI-review | [`factory/prompts/agent-prompt.md`](factory/prompts/agent-prompt.md) · [`review-system-prompt.md`](factory/prompts/review-system-prompt.md) |
| n8n-workflows (JSON) | [`factory/n8n/`](factory/n8n/) – 5 workflows, bygget af `build.py` fra `js/` og `prompts/` |
| Runner | [`factory/runner/`](factory/runner/) |
| Sikker agent (container + proxy) | [`factory/sandbox/`](factory/sandbox/) |
| Kodeagentens regler | [`CLAUDE.md`](CLAUDE.md) |
| Opgaver kørt gennem fabrikken | [Issues](https://github.com/ZoniD/arcnordic-factory/issues?q=is%3Aissue) og [pull requests](https://github.com/ZoniD/arcnordic-factory/pulls?q=is%3Apr) |
| Metrics | [`docs/metrics.md`](docs/metrics.md) (`python factory/metrics.py`) |

## Opgavens tilstande
Hver opgave er et issue, og dets label er dets tilstand:
Ideas → Refining → Ready for approval → Approved → Building → (Waiting for you | Stuck) → Your QA → Done.
Kun et menneske sætter **Approved**, og intet merges til `main` uden review (branch protection, også for admin).

## Start fabrikken
Dobbeltklik **`Start fabrikken.cmd`**. Den starter Docker, Ollama, n8n, det lukkede netværk med proxy, runneren
og appen i den rigtige rækkefølge, viser en statusliste og åbner issues, n8n og appen i browseren.
**`Stop fabrikken.cmd`** stopper det hele og frigør hukommelsen igen (gpt-oss bruger ca. 14 GB).

Manuelt i stedet:
```sh
docker compose -f factory/sandbox/docker-compose.yml up -d egress-proxy   # lukket netværk + proxy
python factory/runner/runner.py                                           # runneren
cd app && npm run dev                                                     # appen på localhost:5173
```
Første gang: se opsætning i [`factory/n8n/README.md`](factory/n8n/README.md), [`factory/runner/README.md`](factory/runner/README.md)
og [`factory/sandbox/README.md`](factory/sandbox/README.md).

## Tests
```sh
node factory/n8n/test/run-tests.mjs                       # logikken i alle n8n Code-noder
python -m unittest discover -s factory/runner/tests -v    # runneren med en falsk agent
cd app && npm test                                        # det fabrikken har bygget
```
Alle tre kører i CI på hver pull request.
