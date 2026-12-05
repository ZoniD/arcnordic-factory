<div class="forside">
<div class="fs-fag">AI-agenter og automatisering E26 · Afsluttende projekt</div>
<div class="fs-titel">ARCnordic-fabrikken</div>
<div class="fs-under">En lille softwarefabrik: fra GitHub-issue til gennemgået pull request</div>
<div class="fs-streg"></div>
<table class="fs-info">
<tr><td>Navn</td><td>Deniz Bardakci</td></tr>
<tr><td>E-mail</td><td>deba0001@stud.ek.dk</td></tr>
<tr><td>Fag</td><td>AI-agenter og automatisering E26</td></tr>
<tr><td>Uddannelse</td><td>Datamatiker, Erhvervsakademi København (EK)</td></tr>
<tr><td>Repository</td><td>https://github.com/ZoniD/arcnordic-factory</td></tr>
<tr><td>Afleveret</td><td>December 2026</td></tr>
</table>
</div>

# ARCnordic-fabrikken

Idéen med projektet er, at jeg kun skal gøre det, et menneske er bedst til: beskrive hvad jeg vil have, svare på spørgsmål,
godkende og tjekke resultatet. Resten klarer fabrikken. Jeg skriver en grov opgave som et issue på GitHub, en sprogmodel
laver den om til en rigtig specifikation, og når jeg har godkendt den, bygger Claude Code opgaven i en lukket container.
Til sidst ligger der en pull request, som jeg selv gennemgår og merger.

Det, fabrikken bygger, er et lille sagsværktøj i React til en opdigtet rådgivningsvirksomhed, *Fiktiv Rådgivning A/S*.
Alle data er fiktive. Jeg nåede Basic A, Basic B og Advanced og valgte udvidelserne AI-review, review-kommentarer tilbage
til agenten og metrics. I alt er 13 rigtige opgaver gået hele vejen igennem og blevet merget. Bagerst er en lille oversigt
over, hvor de vigtigste filer ligger i repoet.

## 1. Arkitektur og valg af kodeagent

```mermaid
flowchart LR
  DU(["Mig"]) -->|"issue + labels<br/>svar, review, merge"| GH
  subgraph GH["GitHub"]
    I["Issues<br/>label = tilstand"]
    P["Pull requests"]
  end
  N8N["n8n<br/>5 workflows"] <-->|"læs, sæt labels,<br/>kommentér, åbn PR"| GH
  N8N -->|"spec og review"| OL["Ollama<br/>gpt-oss:20b"]
  N8N <-->|"opgave / resultat"| R["Runner<br/>(Python)"]
  R -->|"git push"| GH
  R -->|"docker run"| AG
  subgraph BOX["Lukket Docker-netværk"]
    AG["Claude Code<br/>(kodeagent)"]
  end
  AG --> PX["Proxy: kun<br/>Anthropic"]
```

GitHub er fabrikkens "database". Et issue er en opgave, og dens label viser, hvor den er: Ideas, Refining, Ready for
approval, Approved, Building, Your QA og Done, plus Waiting for you og Stuck, når agenten spørger eller går i stå. Jeg
overvejede et Projects-board, men n8n kan ikke ændre feltet Status der, så labels var det enkleste.

n8n styrer flowet med fem workflows: et der forbedrer opgaven, et der starter den, et der følger pull requests, et der
henter resultater fra runneren og et der laver AI-review. De spørger GitHub hvert 1.–2. minut, fordi GitHub ikke kan
kalde ind på min laptop. Runneren er et lille Python-program, som gør det, n8n ikke kan: laver en ny branch til opgaven,
starter agenten, stopper den efter 30 minutter, tjekker resultatet og pusher.

Som kodeagent valgte jeg Claude Code, fordi den kan arbejde selvstændigt i et repo uden at jeg sidder med, fordi jeg kan
give den en præcis liste over hvilke kommandoer den må køre, og fordi den efter hver kørsel fortæller, hvor mange skridt
den brugte, hvad det ville have kostet, og hvilke kommandoer den fik nej til. Det kunne jeg bruge i mine metrics. Den kører
på mit abonnement, så hver kørsel har ikke kostet noget ekstra. Hvis jeg havde betalt pr. kørsel i stedet, ville de 18
kørsler have kostet omkring 2,35 dollar, altså ca. 13 cent pr. gang.

Til AI-trinnet og AI-reviewet bruger jeg gpt-oss:20b lokalt via Ollama. Det er gratis, specifikationerne forlader ikke
min maskine, og det er bevidst en anden model end den, der skriver koden, så reviewet ikke bare er enig med sig selv.
Ulempen er, at den er langsom på min computer (3–5 minutter pr. specifikation), at Ollama kun kan lave én ting ad gangen,
og at modellen ikke kan se koden. Det sidste kom til at fylde meget, som evalueringen viser.

## 2. Spec-skabelon og AI-trin

Skabelonen har ti faste afsnit: Opgave, Hvorfor, Område, Afhænger af, Krav, Data og regler, Begrænsninger,
Acceptkriterier, Uden for scope og Størrelse. Jeg ville have faste overskrifter, så både agenten, runneren og n8n ved, hvor
de skal kigge. "Hvorfor" står før kravene, fordi agenten træffer bedre små beslutninger, når den ved, hvad formålet er.
Acceptkriterierne skrives som Givet/Når/Så, fordi de så næsten kan oversættes direkte til tests, og fordi "færdig" ellers
bare betyder, at agenten holdt op.

To afsnit kom til undervejs. "Data og regler" fordi agenten ellers selv fandt på tal, og en fast liste med begrænsninger
(ingen nye pakker, rør ikke de eksisterende tests, bliv i din mappe), fordi modellen i min første test skrev "ingen
begrænsninger". "Uden for scope" og "Størrelse" har holdt opgaverne små; ingen af de mergede PR'er ændrede mere end fem filer.

Prompten til AI-trinnet fortæller modellen, at den skal skrive specifikationer, at virksomheden er fiktiv, og at det er et
menneske, der godkender. Reglerne er korte: find ikke på tal, stil højst tre spørgsmål, og brug mine svar. Hvor modellen
mangler en oplysning, skal den skrive ordet AFKLARES i teksten, så jeg kan se hullet. Modellen svarer i et fast format,
som n8n kan tjekke. Er svaret ugyldigt, eller mangler et afsnit, prøver n8n igen op til tre gange, og så længe der står
AFKLARES et sted, bliver opgaven ikke markeret som klar. Modellen kan aldrig selv godkende. Det gør kun jeg.

Et eksempel fra opgave 18. Jeg skrev: *"Vis antal sager pr. status og pr. type som en simpel tabel. Optællingen i en ren
funktion med tests. Afhænger af #3."* AI-trinnet svarede, at opgaven ikke var klar endnu, og stillede tre spørgsmål:
hvordan en sag ser ud, om opgave 3 var en funktion eller en datafil, og hvor koden skulle ligge. Under "Data og regler"
skrev den, at status og type er tekst, men at det skulle afklares, om der er en fast liste af værdier. Og den foreslog et
acceptkriterium: *givet en liste af sager, når jeg tæller dem, så får jeg antal pr. status og antal pr. type.*

Det er sådan, jeg gerne vil have det: hellere et spørgsmål for meget end et gæt. Efter mine svar blev opgaven bygget og
merget i første forsøg.

## 3. Implementering

n8n-workflows er svære at holde styr på som store JSON-filer, så jeg skriver dem ikke i hånden. Koden til n8n's
Code-noder ligger som almindelige JavaScript-filer, og et lille Python-script samler dem med prompterne til de filer, jeg
importerer i n8n. På den måde findes prompten kun ét sted, og jeg har kunnet skrive 36 tests til logikken uden at starte n8n.

Fabrikkens kommentarer på GitHub har et skjult mærke, så den kan kende forskel på det, den selv har skrevet, og det, jeg
har skrevet. De samme mærker bruger jeg til at tælle hændelser i mine metrics. Agenten får den godkendte specifikation
plus samtalen efter den og skal altid slutte med at sige, om den er færdig, har et spørgsmål eller sidder fast.

Jeg stoler ikke blindt på, at agenten er færdig, når den siger det. Runneren tjekker selv, at der er ændret noget, og kører
selv tests og build. Fejler noget, går opgaven i Stuck. Har agenten ændret de eksisterende tests, GitHub-opsætningen eller
listen over pakker, får PR'en labelen Flagged og en advarsel. Sender jeg en opgave tilbage med en kommentar, fortsætter
agenten på samme branch, og runneren henter først det nyeste fra main ind. Runneren har sine egne 12 tests, hvor en falsk
agent spiller de forskellige forløb igennem.

## 4. Evaluering

Tallene kommer fra mit metrics-script. To testopgaver, jeg brugte til at prøve selve fabrikken af, er ikke med.
Agentens arbejdstid er den tid, Claude Code selv melder efter hver kørsel. Tiden fra idé til merget PR er ikke med,
fordi den mest er ventetid på mig: nogle opgaver stod to dage og ventede på, at jeg godkendte dem.

| Måling | Resultat |
|---|---|
| Rigtige opgaver | 16, heraf 13 merget (tre lukket: en testopgave og to dubletter) |
| Merget i første kørsel | 8 af 13 |
| Kørsler af agenten | 18, i snit 1,4 pr. opgave |
| Agentens arbejdstid | ca. 3 minutter pr. kørsel (53 minutter i alt) |
| Spørgsmål fra agenten | 2 |
| Stuck | 4, alle fordi jeg ikke havde startet runneren |
| Flagged | 0 |

Det fungerede bedst på små opgaver med en tydelig afgrænsning, især hvor logikken kunne ligge i en ren funktion: deadline-
advarsler, statistik, gem tjekliste og mørkt tema. De gik igennem i første forsøg, og testene dækkede også kanttilfælde
som 0, 7 og 8 dage og årsskiftet. Jeg har ikke selv skrevet kode i appen.

Det, jeg er gladest for, er de to gange agenten stoppede og spurgte. På opgave 11 så alle filer ændrede ud, fordi Windows
havde lavet linjeskiftene om, og i stedet for at committe det hele spurgte den. På opgave 17 opdagede den, at
specifikationen nævnte en sag-detaljeside, som slet ikke findes. Jeg svarede i en kommentar, og to minutter senere lå der
en PR.

Der var også ting, der ikke virkede første gang. Problemet med linjeskift løste jeg ved at låse linjeskiftene i runneren.
Agenten gik i Stuck, fordi en helt harmløs kommando blev afvist, fordi den var sat sammen af flere små kommandoer. Nu er
den slags tilladt, og afviste kommandoer bliver vist på issuet. Opgaver, der blev bygget før den forrige var merget, gav
konflikter i den samme fil, så nu henter runneren main ind først, og agenten løste selv konflikten. Og Ollama endte med en
kø på syv kørsler, fordi n8n startede en ny hvert andet minut. Det løste jeg med en lås, så der kun kører én ad gangen.

AI-reviewet var mere blandet. Det er så langsomt, at jeg ofte havde merget, før det var færdigt, så det nåede kun fire PR'er.
På opgave 36 havde det ret i, at testen ikke klikkede på knappen. På opgave 17 tog det fejl, fordi det kun læser den
godkendte specifikation og ikke mit svar til agenten, som netop flyttede knappen. Det er en fin rådgiver, men ikke mere.

Det sted, jeg selv måtte gå mest ind, var AI-trinnet. Fordi det ikke kan se koden, spurgte det om ting, der allerede
fandtes, og jeg svarede på spørgsmål ved næsten alle opgaver. Det blev tydeligt, da jeg prøvede at bruge fabrikken som en
ikke-teknisk bruger. På opgave 41 og 43 blev AI-trinnet ved med at spørge, hvilken fil knappen lå i, og hvad den røde
farve hed, selv om jeg svarede, at det vidste jeg ikke, og at agenten måtte finde det. Det var ikke mine svar, der var
problemet. Den lille model fik hele samtalen med og kopierede bare sin første version igen og igen. Jeg rettede det i to
omgange. Først fik prompten at vide, at alt, der står i koden, er agentens opgave, og n8n fjerner nu spørgsmål om filer,
komponenter og variabler, uanset hvad modellen svarer. Det hjalp ikke nok, så nu får modellen kun mine kommentarer og
sine egne spørgsmål med, ikke sine gamle specifikationer. Med samme opgave og samme svar fra mig kom den derefter tilbage
med en specifikation uden spørgsmål, klar til godkendelse, og agenten byggede den i første forsøg. Undervejs glemte jeg at
importere det nye workflow i n8n efter merge, så den gamle version kørte videre. Det manuelle trin er en god
kvalitetskontrol, men fabrikken kan ikke selv se, om n8n kører den nyeste version.

Den største fejl var dog min egen. På opgave 12 tabte den nye version af specifikationen mit krav om dropdowns og
søgefelt, og jeg godkendte uden at læse den ordentligt. Agenten byggede præcis det, der stod, og jeg opdagede det først i
review. Efter det læser jeg hele specifikationen, før jeg godkender.

Til sidst fandt jeg en fejl, som ingen test fangede: efter opgave 16 og 19 var merget, kunne man ikke læse teksten på
knappen "Ryd tjekliste" i mørkt tema. Hver PR var fin for sig, men sammen gav de lys tekst på en lys knap. Den slags
opdager man kun ved at prøve appen. Fejlen blev rettet af fabrikken selv som opgave 43.

## 5. Rettigheder og sikkerhed

| Hvad | Må agenten det? |
|---|---|
| Læse og skrive filer i sit eget repo | Ja |
| Køre tests, bygge appen og committe | Ja |
| Pushe, slette mapper, hente ting fra nettet | Nej |
| Nå internettet | Nej, kun Anthropic gennem en proxy |
| Se mine nøgler, mit GitHub-login og mine filer | Nej, den kan kun se repoet |
| Ændre tests eller pakker uden at det ses | Nej, PR'en bliver Flagged |
| Godkende eller merge | Nej, kun mig |

Agenten kører i sin egen container på et lukket Docker-netværk, og containeren har frataget alle ekstra rettigheder. Den
kan ikke pushe, og det er kun runneren, der har adgang til GitHub. Main er beskyttet, også mod mig som admin, så alt går
gennem en PR. Fordi repoet er offentligt, reagerer fabrikken kun på mine egne issues og kommentarer. Ellers kunne en
fremmed skrive en kommentar, der endte i agentens prompt.

Under opsætningen kom jeg til at sætte et model-token ind i en chat. Jeg lavede et nyt og har lukket det gamle. Der er
stadig risici tilbage: model-tokenet ligger i containeren, proxyen kan kun se, hvilken adresse der kaldes, ikke hvad der
sendes, og tests skrevet af den samme agent kan være for svage. Derfor er mit eget review stadig nødvendigt, og opgave 12
viste, at jeg også kan overse noget.

## 6. Refleksion og fremtidigt arbejde

Fabrikken virker, og agenten var sjældent problemet. Det, der kostede mig mest tid, var at AI-trinnet ikke kender koden,
og den største risiko var mig selv, når jeg godkendte for hurtigt. Hvis jeg skulle arbejde videre, ville jeg starte med at
give AI-trinnet adgang til repoet, enten med et MCP-tool eller en hukommelse i Neo4j over tidligere opgaver og filer.
Jeg ville også vise forskellen mellem to versioner af en specifikation, så et tabt krav som på opgave 12 springer i
øjnene, og give AI-reviewet hele samtalen med, så det ikke afviser noget, jeg selv har bedt om. Endelig ville en hurtigere
model eller et grafikkort gøre ventetiden på AI-trin og review meget kortere.

## Hvor finder man hvad i repoet

| Hvad | Hvor |
|---|---|
| Spec-skabelonen | factory/prompts/spec-template.md |
| Prompten til AI-trinnet | factory/prompts/refine-system-prompt.md |
| n8n-workflows | factory/n8n/ |
| Runneren | factory/runner/runner.py |
| Containeren og proxyen | factory/sandbox/ |
| Metrics | docs/metrics.md |
| Appen, som fabrikken har bygget | app/ |
