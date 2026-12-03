# n8n-workflows

| Fil | Workflow | Tilstande |
|---|---|---|
| `1-refine.json` | Hvert 2. min: finder opgaver i **Ideas** og dine svar i **Ready for approval**, kører AI-trinnet (gpt-oss:20b via Ollama), tjekker svaret og skriver specifikationen som kommentar | Ideas → Refining → Ready for approval |
| `2-start.json` | Hvert minut: (a) dit svar på et agentspørgsmål → **Approved**. (b) Er intet i gang, startes den næste **Approved** på runneren | Waiting for you → Approved → Building |
| `3-track-prs.json` | Hvert 2. min: kobler pull requests til opgaver via branchen `issue-N` | Your QA → Done |
| `4-results.json` | Hvert minut: henter runnerens resultater, åbner pull request, sætter label og skriver kommentar, kvitterer | Building → Your QA / Waiting for you / Stuck |

JSON-filerne genereres af `build.py`. Den sætter JavaScript fra `js/` og prompts fra `factory/prompts/` ind i noderne.
Ret derfor `js/`, prompten eller `build.py`, ikke JSON'en:

```sh
python factory/n8n/build.py          # byg JSON
node factory/n8n/test/run-tests.mjs  # test logikken i alle Code-noder (uden n8n)
```

## Designvalg
- **Labels er tilstanden.** n8n læser og sætter dem. Kun mennesket sætter `Approved`.
- **Polling, ikke webhooks.** GitHub kan ikke kalde n8n på en laptop.
- **Kun ejeren styrer fabrikken.** Repoet er offentligt, så issues og kommentarer fra andre end `ZoniD` ignoreres.
  Ellers kunne en fremmed skrive instruktioner, der havnede i agentens prompt (prompt injection).
- **Markører i kommentarer** (`<!-- factory:refine -->` osv.): n8n skriver med samme token som dig, så markøren skiller
  fabrikkens kommentarer fra dine, og typen (refine, start, question, done, stuck …) bruges til at bygge agentens prompt.
- **AI-svaret valideres** (gyldig JSON og alle 10 afsnit). Afvigende overskrifter rettes, ellers tilbage til Ideas, højst 3 forsøg.
- **Ingen dobbeltkørsel:** en opgave flyttes til `Refining` eller `Building`, før det langsomme arbejde starter.
- **Én opgave ad gangen:** intet startes, mens noget er i `Building` eller `Waiting for you`. Genoptagne opgaver går forrest.
- **Intet går tabt:** runneren gemmer resultater, indtil n8n kvitterer. Fejler et GitHub-kald, kvitteres der ikke,
  og resultatet behandles igen næste minut.
- **Svar fra GitHub hentes som tekst**, så en liste ikke splittes i mange n8n-items; Code-noderne parser selv.

## Opsætning
1. Opret en **fine-grained token** på GitHub: Settings → Developer settings → Fine-grained tokens.
   Kun repoet `arcnordic-factory`. Rettigheder: **Issues: Read and write**, **Pull requests: Read and write**,
   **Contents: Read** (Metadata: Read sættes automatisk).
2. I n8n: Credentials → **GitHub arcnordic-factory** → Value: `Bearer <din token>`.
3. Credential **Runner arcnordic-factory** (header `X-Runner-Token`) skal have samme værdi som `RUNNER_SECRET` i `factory/runner/.env`.
4. Importér workflows (`n8n import:workflow`) og slå dem til (`n8n publish:workflow`, genstart n8n), eller gør det i UI'et.
5. Ollama skal køre på værten med `gpt-oss:20b`, og runneren skal køre (`python factory/runner/runner.py`).
   n8n i Docker når begge via `host.docker.internal`.
