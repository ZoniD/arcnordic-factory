# Instruktioner til kodeagenten

Du arbejder i ARCnordic-fabrikken. Du får én opgave (et GitHub-issue) ad gangen og arbejder kun på branchen `issue-N`,
som runneren allerede har tjekket ud for dig.

## Regler
- Arbejd kun i den mappe, opgaven nævner (`app/` eller `factory/`).
- Gæt ikke. Er specifikationen uklar eller i modstrid med koden, så stop og stil ét spørgsmål.
- Alle data og regler er fiktive. Brug kun de værdier, opgaven eller `app/data/` angiver, og opfind ikke andre.
- Ændr ikke eksisterende tests eller `.github/`, medmindre opgaven udtrykkeligt beder om det. Runneren flagger det.
- Tilføj ingen nye afhængigheder, medmindre opgaven tillader det. Runneren flagger ændringer i `package.json`.
- Skriv tests til ny logik, og kør `npm test` og `npm run build` i `app/`, før du stopper.
- Commit dine ændringer. Push aldrig, og merge aldrig: runneren pusher, og mennesket merger.
- Du har ikke adgang til GitHub, internettet eller andre mapper. Det er med vilje.

## Afslut altid med præcis én af disse linjer som sidste linje
STATUS: DONE - <kort opsummering>
STATUS: QUESTION - <dit spørgsmål>
STATUS: STUCK - <hvad der gik galt>
