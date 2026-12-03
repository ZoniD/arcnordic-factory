# ARCnordic-fabrikken – rapport (UDKAST)

_AI-Agenter E2026 · afsluttende projekt · repo: https://github.com/ZoniD/arcnordic-factory_
_Max 5 sider. Afsnit markeret ⏳ opdateres, når de sidste opgaver (#16, #17, #19) er kørt._

## 1. Arkitektur og valg af kodeagent (≈1 side)

Fabrikken har fire dele (diagram: `docs/arkitektur.md`):

- **GitHub** er fabrikkens hukommelse og grænseflade. Et issue er en opgave, labelen er tilstanden, kommentarerne er dialogen,
  og en pull request er resultatet. Jeg valgte labels frem for et Projects-board, fordi n8n kan sætte labels via REST,
  mens et board kræver GraphQL.
- **n8n** orkestrerer med 5 workflows: refine, start, følg PR, hent resultater og AI-review. De poller GitHub hvert 1.–2. minut,
  fordi GitHub ikke kan kalde n8n på en laptop.
- **Runneren** (Python, kun standardbiblioteket) gør det, n8n ikke kan: tjekker repoet ud på `issue-N`, merger nyeste main ind
  ved genoptagelse, starter agenten, stopper den efter 30 minutter, tjekker selv resultatet og pusher.
- **Kodeagenten** er Claude Code i headless-tilstand (`claude -p`) i en lukket Docker-container.

**Valg af modeller.** Kodeagenten er Claude Code, fordi den arbejder selvstændigt i et repo, har en fin-kornet rettighedsmodel
(positivliste af værktøjer) og returnerer struktureret JSON med skridt, forbrug og afviste kommandoer. Den kører på et
abonnement, så den marginale pris er 0 kr. Til sammenligning melder Claude Code en API-pris: **$1,19 for alle 10 kørsler**
(gns. ca. $0,12 pr. kørsel). AI-trinnet og AI-reviewet kører på **gpt-oss:20b** lokalt via Ollama. Det er gratis, holder
specifikationerne på maskinen og er bevidst en **anden model end kodeagenten**, så reviewet ikke deler kodeagentens blinde vinkler.

**Begrænsninger.** gpt-oss:20b er god til at følge en skabelon og stille spørgsmål, men den er langsom på CPU (3–5 min pr.
specifikation, mere under belastning) og kan ikke se repoet. Den spurgte derfor gentagne gange om datastrukturen fra #3
(#12, #15 og #18). Ollama kan kun lave én ting ad gangen, og det styrede meget af designet (se evaluering).

## 2. Spec-skabelon og AI-trin (≈1 side)

**Skabelonen** (`factory/prompts/spec-template.md`) har 10 faste afsnit: Opgave, Hvorfor, Område, Afhænger af, Krav,
Data og regler, Begrænsninger, Acceptkriterier, Uden for scope, Størrelse. Valgene:
- *Fast rækkefølge og overskrifter*, så agent, runner og n8n kan stole på strukturen.
- *Hvorfor før hvordan* (spec-driven development, uge 10).
- *Acceptkriterier som Givet/Når/Så*, så de kan blive til tests, og "færdig" ikke bare betyder "agenten stoppede".
- *Data og regler eksplicit*: alle tal er fiktive og skal stå i opgaven, så agenten ikke opfinder dem.
- *Standardbegrænsninger altid med* (ingen nye afhængigheder, rør ikke eksisterende tests eller `.github/`, kun Område).
  De blev tilføjet, efter at den første test viste, at modellen skrev "ingen begrænsninger".
- *Uden for scope og Størrelse* holder pull requests små. Alle 7 merge-PR'er ændrede 2–5 filer.

**Prompten** (`factory/prompts/refine-system-prompt.md`) giver modellen en rolle (spec-forfatter), kontekst (repo, fiktiv
virksomhed, mennesket godkender), regler (opfind ikke tal, markér huller med `[AFKLARES: …]`, højst 3 spørgsmål, brug
menneskets svar) og et fast **JSON-output** (`spec`, `questions`, `ready`, `advice`). JSON gør det muligt for n8n at
**validere** svaret: ugyldig JSON eller manglende afsnit sender opgaven tilbage til Ideas (højst 3 forsøg). Afvigende
overskrifter rettes, og `ready` tilsidesættes, hvis der stadig står `[AFKLARES]`.

**Eksempel** (#3 "Fiktive testdata"): ud fra én linje lavede AI-trinnet en fuld specifikation og stillede tre præcise
spørgsmål (filformat, gyldige værdier for type/status, datoformat) i stedet for at gætte. Efter mine svar blev opgaven
bygget, testet og merget i første kørsel.

## 3. Implementering (≈1 side)

- **n8n-workflows bygges fra kode.** `factory/n8n/build.py` samler JavaScript fra `factory/n8n/js/` og prompts fra
  `factory/prompts/` til workflow-JSON. Prompten findes derfor ét sted, og **32 tests** kører Code-nodernes logik mod falske
  GitHub-data uden n8n. CI tjekker, at JSON'en er bygget fra kilden.
- **Markører i kommentarer.** n8n skriver med min token, så fabrikkens kommentarer har en skjult markør
  (`<!-- factory:refine -->`, `start`, `question`, `done`, `stuck`, `review`). Markørerne bruges til at finde mine svar og
  bygge agentens prompt (godkendt spec + dialogen efter den), og `factory/metrics.py` tæller dem.
- **Robusthed.** Én specifikation ad gangen (lås), hængende opgaver samles op efter 12 min, runneren gemmer resultater,
  indtil n8n kvitterer, og fejlede GitHub-kald gentages næste minut.
- **Send tilbage og konflikter.** Et svar eller en review-kommentar + Approved starter agenten igen på samme branch.
  Runneren merger først nyeste main ind, og ved konflikt beder den agenten løse den (sket på #7 og #13).
- **Én commit pr. kørsel.** Runneren samler agentens commits med fabrikkens egen besked.
- **Runner-tests:** 12 integrationstests med en falsk agent og et lokalt git-repo dækker done, question, stuck, DONE uden
  ændringer, fejlende tests, ændrede tests, manglende STATUS, timeout, genoptagelse og merge-konflikter.

## 4. Evaluering (≈1,5 side)

Tal fra `docs/metrics.md` (8 rigtige opgaver kørt, 2 test-opgaver af selve fabrikken talt fra):

| Måling | Værdi |
|---|---|
| Rigtige opgaver bygget og merget | **7** (#3, #11, #12, #13, #14, #15, #18) ⏳ |
| Merget i første kørsel | 4 af 7 |
| Kørsler af agenten | 10 (≈ 1,4 pr. opgave) |
| Agent-tid i alt / pr. kørsel | 39 min / ca. 4 min |
| Spørgsmål fra agenten | 1 (#11) |
| Flagged (ændrede tests/CI/afhængigheder) | 0 |
| Ugyldige AI-svar i refine | 1 (fanget af valideringen, lykkedes ved genforsøg) |
| Tid fra idé til merget | 1,0–1,7 timer (mest ventetid på AI-trin og min review) |

**Hvor det virkede.** Små, afgrænsede opgaver med rene funktioner (#15 advarsler, #18 statistik, #14 tjekliste) gik igennem i
første kørsel med gode tests, også grænsetilfælde som 0/7/8 dage og års-skifte. Runneren kørte selv tests og build hver gang,
og ingen PR blev flagget. Ingen opgave krævede, at jeg rettede kode selv.

**Hvor det stoppede, og hvad jeg ændrede** (alle fundet ved rigtige kørsler):
1. **Linjeskift (#11).** Med Windows' `core.autocrlf` så git i Linux-containeren alle filer som ændrede. **Agenten opdagede
   det og spurgte i stedet for at gætte**. Runneren bruger nu altid LF.
2. **Kommando-afvisninger (#7).** `cd app && npm test; echo $?` blev afvist som helhed, og agenten gik i Stuck. Containeren
   tillader nu harmløse hjælpekommandoer, og afviste kommandoer vises på issuet (i alt 27 afvisninger, alle uden skade).
3. **Merge-konflikter (#7, #13).** Opgaver, der bygges, mens den forrige endnu ikke er merget, støder sammen i `App.tsx`.
   Runneren merger nu main ind ved genoptagelse, og agenten løste begge konflikter selv.
4. **Ollama-kø.** Hvert 2. minut startede en ny AI-kørsel, også mens den forrige ventede. Op til 7 stod i kø, og en kørsel
   afbrød forbindelsen og efterlod 9 opgaver i Refining. Løst med én opgave pr. kørsel, en lås og opsamling efter 12 min.
5. **AI-reviewet var for langsomt** under belastning. Flere PR'er blev merget, før reviewet var færdigt.

**Hvor jeg måtte gå ind.**
- Svar på AI-trinnets spørgsmål ved næsten alle opgaver. AI-trinnet kan ikke se repoet, så det spurgte om ting, der allerede fandtes.
- **#12:** AI-trinnets nye version af specifikationen tabte mit krav om dropdowns og søgefelt, og **jeg godkendte uden at læse
  hele specifikationen**. Agenten byggede korrekt efter den godkendte spec, og jeg opdagede det i review og sendte den tilbage.
  Læring: mennesket skal læse specifikationen, ikke kun "Klar til godkendelse".
- #7 og #13 sendt tilbage pga. konflikter. #11 svar på agentens spørgsmål.

## 5. Rettigheder og sikkerhed

| Hvad | Må agenten selv? |
|---|---|
| Læse/skrive filer i sit repo | Ja |
| `npm test/build/ci`, `git status/diff/log/add/commit/restore` | Ja (positivliste) |
| `git push`, `gh`, `curl`, `rm -rf`, web | Nej (afvist i headless-tilstand) |
| Nå internettet | Nej. Internt Docker-netværk, proxy tillader kun `api.anthropic.com` (verificeret, logget) |
| Se GitHub-token, SSH-nøgler, værtsfiler | Nej. Kun repoet er mountet, `--cap-drop ALL`, `no-new-privileges` |
| Erklære sig færdig | Nej. Runneren tjekker ændringer og kører selv tests og build |
| Ændre tests, CI eller afhængigheder ubemærket | Nej. Flagged + advarsel i PR |
| Godkende eller merge | Nej. Kun mennesket (branch protection også for admin) |

Repoet er offentligt, så **kun ejerens issues og kommentarer styrer fabrikken**. Ellers kunne en fremmed skrive en kommentar,
der havnede i agentens prompt (prompt injection). Prompten sendes på stdin. n8n og runneren deler en hemmelig nøgle.

**Hændelse:** under opsætningen blev et model-token indsat i en chat. Et nyt blev lavet. Det gamle skal tilbagekaldes.

**Restrisiko:** model-tokenet er stadig i containeren. Proxyen ser kun værtsnavne. Tests skrevet af samme agent kan være for
svage, og derfor er menneskets review stadig nødvendigt. #12 viste, at også mennesket kan overse noget.

## 6. Refleksion og fremtidigt arbejde (≈0,5 side)
- **Kontekst til AI-trinnet.** Den største kilde til ekstra arbejde var, at AI-trinnet ikke kender repoet. Neo4j-hukommelse
  over tidligere opgaver og filer, eller et MCP-tool, der kan læse repoet, ville fjerne de fleste spørgsmål.
- **Diff mellem spec-versioner.** Vis hvad der er ændret fra forrige specifikation, så et tabt krav (som på #12) ses med det samme.
- **Merge før næste start** eller automatisk rebase, så opgaver i samme fil ikke giver konflikter.
- Hurtigere model eller GPU til AI-trin og review. Valg af model pr. opgave efter størrelse.
- Webhooks via en tunnel i stedet for polling.
