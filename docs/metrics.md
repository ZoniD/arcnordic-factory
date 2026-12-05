# Fabrikkens metrics
_Genereret 2026-12-05 17:06 med `python factory/metrics.py`._

## Opsummering

| Måling | Værdi |
|---|---|
| opgaver i alt (uden tests) | 16 |
| bygget af agenten | 13 |
| merget | 13 |
| merget i første kørsel | 8 |
| AI-spec-runder i alt | 30 |
| ugyldige AI-svar (refine) | 2 |
| spørgsmål fra agenten | 2 |
| stuck | 4 |
| flagged | 0 |
| agent-minutter i alt | 53 |
| API-pris i alt (USD, kun til sammenligning) | 2.35 |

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
| 16 | Gem og indlæs tjeklister | merget | 1 |  |  | 1 |  |  |  | ✓ | 1 | 15 | 0.14 | 2 | 2.2 | 48.4 | anbefal merge |
| 17 | Udskriv sag og tjekliste | merget | 1 |  | 1 | 2 | 1 |  |  |  | 3 | 31 | 0.27 | 2 | 1.2 | 48.6 | send tilbage |
| 18 | Statistik over sager | merget | 1 |  | 1 | 1 |  |  |  | ✓ | 2 | 17 | 0.11 | 2 | 2.2 | 1.5 |  |
| 19 | Mørkt og lyst tema | merget | 1 |  |  | 1 |  |  |  | ✓ | 2 | 26 | 0.18 | 3 | 2.2 | 48.6 | anbefal merge |
| 32 | Flot, rent design i rød og hvid | merget | 2 |  | 3 | 2 |  |  |  |  | 5 | 33 | 0.34 | 5 | 2.2 | 0.4 |  |
| 35 | DELETE BUTTON | lukket | 4 |  | 3 |  |  | 2 |  |  |  |  |  |  |  | 44.1 |  |
| 36 | Knap til at nulstille filtre i sagsoversigten | merget | 2 |  | 1 | 1 |  | 2 |  | ✓ | 2 | 17 | 0.14 | 2 | 2.2 | 42.3 | send tilbage |
| 41 | Tjek liste mangler teskt der viser knappen kan nul | lukket | 3 |  | 4 |  |  |  |  |  |  |  |  |  |  | 3.7 |  |
| 43 | Knappen under tjeklisten kan ikke læses i mørkt te | merget | 3 | 1 | 2 | 1 |  |  |  | ✓ | 1 | 13 | 0.09 | 1 | 1.2 | 2.7 | anbefal merge |
| 44 | Knappen under tjeklisten kan ikke læses i mørkt te | lukket | 4 |  | 4 |  |  |  |  |  |  |  |  |  |  | 1.9 |  |

Forklaring: `refine` = AI-specifikationer, `dine_svar` = dine kommentarer, `kørsler` = gange agenten er startet, `første_gang` = merget efter én kørsel, `til_resultat_min` = fra første start til første resultat, `idé_til_done_t` = timer fra issue til lukning. API-prisen er den pris, Claude Code melder; kørslerne betales af abonnementet. Opgaver med titel `[Test…]` er tests af selve fabrikken og tælles ikke med.
