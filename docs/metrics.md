# Fabrikkens metrics
_Genereret 2026-12-03 12:06 med `python factory/metrics.py`._

## Opsummering

| Måling | Værdi |
|---|---|
| opgaver i alt (uden tests) | 1 |
| bygget af agenten | 0 |
| merget | 0 |
| merget i første kørsel | 0 |
| AI-spec-runder i alt | 2 |
| ugyldige AI-svar (refine) | 0 |
| spørgsmål fra agenten | 0 |
| stuck | 0 |
| flagged | 0 |
| agent-minutter i alt | 0 |
| API-pris i alt (USD, kun til sammenligning) | 0.0 |

## Pr. opgave

| nr | titel | status | refine | refine_fejl | dine_svar | kørsler | spørgsmål | stuck | flagged | første_gang | agent_min | skridt | api_pris | afviste_kmd | til_resultat_min | idé_til_done_t | ai_review |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | Fiktive testdata: byggesager | Ready for approval | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 4 | [Test af fabrikken] Firmanavn i overskriften | Your QA | 1 |  | 1 | 1 |  |  |  |  | 1 | 8 | 0.24 |  | 20.2 |  | anbefal merge |
| 7 | [Test af fabrikken] Fodnote bygget i containeren | Your QA | 1 |  | 1 | 2 |  | 1 |  |  | 2 | 20 | 0.15 | 2 | 1.2 |  |  |

Forklaring: `refine` = AI-specifikationer, `dine_svar` = dine kommentarer, `kørsler` = gange agenten er startet, `første_gang` = merget efter én kørsel, `til_resultat_min` = fra første start til første resultat, `idé_til_done_t` = timer fra issue til lukning. API-prisen er den pris, Claude Code melder; kørslerne betales af abonnementet. Opgaver med titel `[Test…]` er tests af selve fabrikken og tælles ikke med.
