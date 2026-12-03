# Arkitektur

## Overblik

```mermaid
flowchart LR
  subgraph GH["GitHub (ZoniD/arcnordic-factory)"]
    I[("Issues<br/>label = tilstand")]
    C[("Kommentarer<br/>spec, spørgsmål, svar")]
    P[("Pull requests<br/>+ CI-tests")]
  end

  subgraph HOST["Din maskine"]
    subgraph D["Docker"]
      N8N["n8n<br/>5 workflows"]
      subgraph CLOSED["factory-closed (internt netværk)"]
        AG["Kodeagent<br/>Claude Code i container"]
      end
      PX["egress-proxy<br/>kun api.anthropic.com"]
    end
    OL["Ollama<br/>gpt-oss:20b"]
    R["Runner (Python)<br/>tjekker, tester, pusher"]
  end

  ANT[("Anthropic API<br/>(Claude)")]

  N8N <-->|"REST: læs issues,<br/>sæt labels, kommentér, åbn PR"| GH
  N8N -->|"spec / review"| OL
  N8N <-->|"HTTP + X-Runner-Token:<br/>opgave / resultat"| R
  R -->|"docker run, prompt på stdin"| AG
  R -->|"git push issue-N<br/>(kun runneren har adgang)"| GH
  AG --> PX --> ANT

  classDef human fill:#FDE7C8,stroke:#D9822B,color:#1a1a1a
  classDef ai fill:#E9DDFB,stroke:#7E57C2,color:#1a1a1a
  classDef n8n fill:#FCE1E8,stroke:#EA4B71,color:#1a1a1a
  class OL,AG ai
  class N8N n8n
```

| Del | Ansvar | Har adgang til |
|---|---|---|
| **GitHub** | Al tilstand: issue = opgave, label = tilstand, kommentarer = dialog, PR = resultat | – |
| **n8n** | Orkestrering: poller GitHub, kører AI-trinnet og AI-review, flytter labels, åbner PR'er | GitHub-token (issues + PR), runner-nøgle |
| **Ollama / gpt-oss:20b** | AI-trin (refine) og AI-review. Lokalt og gratis, og en anden model end kodeagenten | intet |
| **Runner** | Starter agenten, stopper den efter 30 min, kører selv tests, flagger, pusher | git-adgang til GitHub |
| **Kodeagent** | Bygger opgaven på branchen `issue-N` | repoets filer + modellens API, intet andet |

## En opgaves vej gennem fabrikken

```mermaid
sequenceDiagram
  actor Du
  participant GH as GitHub
  participant N as n8n
  participant O as Ollama (gpt-oss)
  participant R as Runner
  participant A as Agent (container)

  Du->>GH: issue, label Ideas
  N->>GH: (1) label Refining
  N->>O: grov opgave + skabelon
  O-->>N: JSON: spec, spørgsmål, råd
  N->>N: valider (JSON, 10 afsnit)
  N->>GH: kommentar, label Ready for approval
  Du->>GH: svar i kommentar (tilbage til Refining) eller label Approved
  N->>GH: (2) label Building
  N->>R: POST /tasks (spec + dialog)
  R->>R: frisk kopi, branch issue-N, npm ci
  R->>A: claude -p (stdin), positivliste af værktøjer
  A-->>R: STATUS: DONE / QUESTION / STUCK
  R->>R: ændringer? npm test + build? ændrede tests?
  R->>GH: git push issue-N
  N->>R: (4) GET /results
  alt done
    N->>GH: åbn PR (runnerens testresultat, evt. Flagged), label Your QA
    N->>O: (5) AI-review: diff mod acceptkriterier
    N->>GH: review-kommentar på PR
    Du->>GH: merge, luk, eller kommentar + Approved (agenten fortsætter på branchen)
    N->>GH: (3) label Done
  else spørgsmål
    N->>GH: spørgsmål, label Waiting for you
    Du->>GH: svar
    N->>GH: (2) label Approved, agenten starter igen med svaret
  else stuck eller over 30 min
    N->>GH: begrundelse, label Stuck
  end
  N->>R: POST /results/N/ack
```

Tallene i parentes er workflowets nummer i `factory/n8n/`.

## Hvem bestemmer hvad

| Beslutning | Hvem |
|---|---|
| Hvad skal bygges (Ideas) | Mennesket |
| Specifikationen | AI-trinnet foreslår, mennesket retter via kommentarer |
| **Approved** | **Kun mennesket** |
| Hvordan koden skrives | Agenten, inden for positivlisten og CLAUDE.md |
| Om agenten er færdig | **Runneren** (ændringer + egne tests), ikke agenten |
| Merge til `main` | **Kun mennesket** (branch protection, også for admin) |
