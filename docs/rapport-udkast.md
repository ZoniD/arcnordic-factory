# ARCnordic-fabrikken – rapport (UDKAST)

_AI-Agenter E2026 · afsluttende projekt · repo: https://github.com/ZoniD/arcnordic-factory_
_Afsnit markeret ⏳ udfyldes, når de rigtige opgaver er kørt. Max 5 sider._

## 1. Arkitektur og valg af kodeagent (≈1 side)

Fabrikken har fire dele (diagram: `docs/arkitektur.md`):

- **GitHub** er fabrikkens hukommelse og grænseflade. Et issue er en opgave, labelen er tilstanden, kommentarerne er dialogen,
  og en pull request er resultatet. Jeg valgte labels frem for et Projects-board, fordi n8n's GitHub-integration kan sætte labels,
  mens et board kræver GraphQL.
- **n8n** orkestrerer med 5 workflows: refine, start, følg PR, hent resultater og AI-review. De poller GitHub hvert 1.–2. minut,
  fordi GitHub ikke kan kalde n8n på en laptop.
- **Runneren** (Python, kun standardbiblioteket) gør det, n8n ikke kan: tjekker repoet ud på `issue-N`, starter agenten,
  stopper den efter 30 minutter, tjekker selv resultatet og pusher.
- **Kodeagenten** er Claude Code i headless-tilstand (`claude -p`) i en container.

**Valg af modeller.** Kodeagenten er Claude Code, fordi den kører autonomt i et repo, har en fin-kornet rettighedsmodel
(positivliste af værktøjer) og kan returnere struktureret JSON med antal skridt og forbrug. Den betales af et abonnement,
så den marginale pris pr. opgave er 0 kr. Claude Code oplyser dog en tilsvarende API-pris (fx $0,24 for testopgave #4),
som jeg bruger som mål for omkostning. AI-trinnet og AI-reviewet kører på **gpt-oss:20b** lokalt via Ollama.
Det er gratis, holder specifikationerne på maskinen og er bevidst en **anden model end kodeagenten**, så reviewet ikke deler
kodeagentens blinde vinkler. Prisen er hastighed: 2–3 minutter pr. specifikation på CPU, og en lille model rammer formatet
mindre sikkert (se evaluering).

**Begrænsninger.** gpt-oss:20b er god til at følge en skabelon og stille spørgsmål, men svagere til at vurdere størrelse
(den kaldte en én-linjes-ændring "M"). Claude Code er stærk, men en abonnementsagent har kvoter. ⏳ Tal fra metrics.

## 2. Spec-skabelon og AI-trin (≈1 side)

**Skabelonen** (`factory/prompts/spec-template.md`) har 10 faste afsnit: Opgave, Hvorfor, Område, Afhænger af, Krav,
Data og regler, Begrænsninger, Acceptkriterier, Uden for scope, Størrelse. Valgene:
- *Fast rækkefølge og overskrifter*, så agent, runner og n8n kan stole på strukturen.
- *Hvorfor før hvordan* (spec-driven development, uge 10): teknologien overlades til agenten inden for begrænsningerne.
- *Acceptkriterier som Givet/Når/Så*, så de kan blive til tests, og "færdig" ikke bare betyder "agenten stoppede".
- *Data og regler eksplicit*: alle tal er fiktive og skal stå i opgaven, så agenten ikke opfinder dem.
- *Standardbegrænsninger altid med* (ingen nye afhængigheder, rør ikke eksisterende tests eller `.github/`, kun Område).
  De blev tilføjet, efter at den første test viste, at modellen skrev "ingen begrænsninger".
- *Uden for scope og Størrelse* holder pull requests små nok til en ordentlig review. L skal deles op.

**Prompten** (`factory/prompts/refine-system-prompt.md`) giver modellen en rolle (spec-forfatter), kontekst (repo, fiktiv
virksomhed, én opgave ad gangen, mennesket godkender), regler (opfind ikke tal, markér huller med `[AFKLARES: …]`,
højst 3 spørgsmål, brug menneskets svar) og et fast **JSON-output**: `spec`, `questions`, `ready`, `advice`.
JSON gør det muligt for n8n at **validere** svaret i stedet for at stole på det: er JSON'en ugyldig, eller mangler
et af de 10 afsnit, går opgaven tilbage til Ideas med en forklaring (højst 3 forsøg). Afvigende overskrifter
(`### Opgave`, `**Opgave**`) rettes, og `ready` tilsidesættes, hvis der stadig står `[AFKLARES]`.

**Eksempel** (issue #3, "Fiktive testdata"): ud fra én linje lavede AI-trinnet en fuld specifikation og stillede tre
præcise spørgsmål (filformat, gyldige værdier for type/status, datoformat for deadline) i stedet for at gætte.
⏳ Indsæt kort uddrag og menneskets svar.

## 3. Implementering (≈1 side)

- **n8n-workflows bygges fra kode.** `factory/n8n/build.py` samler JavaScript fra `factory/n8n/js/` og prompts fra
  `factory/prompts/` til workflow-JSON. Prompten findes derfor ét sted, og 28 tests (`run-tests.mjs`) kører Code-nodernes
  logik mod falske GitHub-data uden n8n. CI tjekker, at JSON'en er bygget fra kilden.
- **Markører i kommentarer.** n8n skriver med min token, så fabrikkens kommentarer kan ikke skelnes på afsender.
  Hver fabrikskommentar har en skjult markør (`<!-- factory:refine -->`, `start`, `question`, `done`, `stuck`, `review`),
  som bruges til at finde mine svar og bygge agentens prompt (spec + dialog efter spec).
- **Robusthed.** Labelen flyttes til Refining/Building, før det langsomme arbejde starter, så to kørsler ikke tager samme
  opgave. Runneren gemmer resultater på disk, indtil n8n kvitterer. Fejler et GitHub-kald, kvitteres der ikke, og
  resultatet behandles igen. Det skete i praksis: tokenen manglede PR-skriveret, og resultatet ventede, til den var rettet.
- **Svar og send tilbage.** Et svar på et agentspørgsmål eller en review-kommentar + Approved starter agenten igen på samme
  branch med hele dialogen. Genoptagne opgaver går forrest.
- **Runner-tests.** 10 integrationstests med en falsk agent og et lokalt git-repo som "GitHub" dækker done, question,
  stuck, DONE uden ændringer, fejlende tests, ændrede tests, manglende STATUS, timeout og genoptagelse.

## 4. Evaluering (≈1,5 side) ⏳

Kørt gennem fabrikken: ⏳ tabel fra `docs/metrics.md` (opgaver, merget i første kørsel, spørgsmål, stuck, flagged, tid).

Foreløbige observationer:
- **Hvor det virkede:** testopgave #4 gik fra idé til PR uden menneskelig indgriben ud over godkendelse: agenten brugte
  1 minut og 8 skridt, runneren kørte selv testene, fabrikken åbnede PR'en, og AI-reviewet anbefalede merge med evidens
  for alle 5 acceptkriterier.
- **Hvor det stoppede:** (1) det første AI-svar blev afvist, fordi modellen formaterede overskrifterne anderledes.
  Valideringen fangede det, og genforsøget lykkedes. (2) Fabrikken kunne ikke åbne PR'en, fordi tokenen kun havde læseret.
  Runneren holdt på resultatet, til rettigheden var givet.
- **Hvor jeg måtte gå ind:** ⏳ (svar på spørgsmål, send tilbage fra QA, stuck-opgaver).
- **Fejl fundet af egne tests:** runneren flaggede også nye testfiler. Kun ændrede eksisterende tests skal flagges.

## 5. Rettigheder og sikkerhed

| Hvad | Må agenten selv? |
|---|---|
| Læse/skrive filer i sit repo | Ja |
| `npm test/build/ci`, `git status/diff/log/add/commit` | Ja (positivliste) |
| `git push`, `gh`, `curl`, `rm -rf`, web | Nej (afvist i headless-tilstand) |
| Nå internettet | Nej. Internt Docker-netværk, proxy tillader kun `api.anthropic.com` |
| Se GitHub-token, SSH-nøgler, værtsfiler | Nej. Kun repoet er mountet, `--cap-drop ALL`, `no-new-privileges` |
| Erklære sig færdig | Nej. Runneren tjekker ændringer og kører selv tests og build |
| Ændre tests, CI eller afhængigheder ubemærket | Nej. Flagged + advarsel i PR |
| Godkende eller merge | Nej. Kun mennesket (branch protection også for admin) |

Repoet er offentligt, så **kun ejerens issues og kommentarer styrer fabrikken**. Ellers kunne en fremmed skrive en
kommentar, der havnede i agentens prompt (prompt injection). Prompten sendes på stdin, ikke som kommandolinje-argument.
n8n og runneren deler en hemmelig nøgle (`X-Runner-Token`). Proxy-loggen er et revisionsspor over, hvad agenten forsøgte at nå.

**Hændelse:** under opsætningen blev et model-token indsat i en chat. Det blev erstattet med et nyt, og det gamle skal
tilbagekaldes. Hemmeligheder ligger kun i git-ignorerede `.env` og n8n Credentials.

**Restrisiko:** model-tokenet er stadig i containeren. Proxyen ser kun værtsnavne. Agenten kan skrive dårlig kode,
der består dårlige tests, og derfor er menneskets review stadig nødvendigt.

## 6. Refleksion og fremtidigt arbejde (≈0,5 side) ⏳
- Hukommelse i Neo4j (lignende tidligere opgaver i refine-trinnet) og et MCP-tool til agenten.
- Valg af model pr. opgave efter størrelse. Flere agenter parallelt, når opgaverne ikke afhænger af hinanden.
- Webhooks via en tunnel i stedet for polling.
