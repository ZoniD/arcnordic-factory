# Fabrikkens metrics
_Genereret 2026-12-03 13:58 med `python factory/metrics.py`._

## Opsummering

| Måling | Værdi |
|---|---|
| opgaver i alt (uden tests) | 10 |
| bygget af agenten | 7 |
| merget | 7 |
| merget i første kørsel | 4 |
| AI-spec-runder i alt | 12 |
| ugyldige AI-svar (refine) | 1 |
| spørgsmål fra agenten | 1 |
| stuck | 0 |
| flagged | 0 |
| agent-minutter i alt | 39 |
| API-pris i alt (USD, kun til sammenligning) | 1.19 |

## Pr. opgave

| nr | titel | status | refine | refine_fejl | dine_svar | kørsler | spørgsmål | stuck | flagged | første_gang | agent_min | skridt | api_pris | afviste_kmd | til_resultat_min | idé_til_done_t | ai_review |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | Fiktive testdata: byggesager | merget | 1 | 1 | 1 | 1 |  |  |  | ✓ | 4 | 15 | 0.13 | 3 | 4.2 | 1.7 | anbefal merge |
| 4 | [Test af fabrikken] Firmanavn i overskriften | merget | 1 |  | 1 | 1 |  |  |  | ✓ | 1 | 8 | 0.24 |  | 20.2 | 1.2 | anbefal merge |
| 7 | [Test af fabrikken] Fodnote bygget i containeren | merget | 1 |  | 2 | 3 |  | 1 |  |  | 4 | 26 | 0.2 | 3 | 1.2 | 0.5 | anbefal merge |
| 11 | Sagsoversigt | merget | 1 |  | 2 | 2 | 1 |  |  |  | 7 | 40 | 0.24 | 8 | 3.2 | 1.0 |  |
| 12 | Filtrering og søgning i sagsoversigten | merget | 2 |  | 2 | 2 |  |  |  |  | 8 | 34 | 0.25 | 4 | 4.2 | 1.3 |  |
| 13 | Arealberegner | merget | 1 |  | 2 | 2 |  |  |  |  | 7 | 27 | 0.22 | 3 | 4.2 | 1.2 |  |
| 14 | Tjekliste pr. sag | merget | 2 |  | 1 | 1 |  |  |  | ✓ | 3 | 18 | 0.15 | 3 | 4.2 | 1.6 |  |
| 15 | Deadline-advarsler | merget | 1 |  | 1 | 1 |  |  |  | ✓ | 8 | 11 | 0.09 | 1 | 8.2 | 1.5 |  |
| 16 | Gem og indlæs tjeklister | Ready for approval | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 17 | Udskriv sag og tjekliste | Ready for approval | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 18 | Statistik over sager | merget | 1 |  | 1 | 1 |  |  |  | ✓ | 2 | 17 | 0.11 | 2 | 2.2 | 1.5 |  |
| 19 | Mørkt og lyst tema | Ready for approval | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |

Forklaring: `refine` = AI-specifikationer, `dine_svar` = dine kommentarer, `kørsler` = gange agenten er startet, `første_gang` = merget efter én kørsel, `til_resultat_min` = fra første start til første resultat, `idé_til_done_t` = timer fra issue til lukning. API-prisen er den pris, Claude Code melder; kørslerne betales af abonnementet. Opgaver med titel `[Test…]` er tests af selve fabrikken og tælles ikke med.
