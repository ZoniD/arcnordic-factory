// Finder opgaver til AI-trinnet:
//  - nye opgaver med labelen Ideas (højst 3 forsøg, hvis modellen svarer ugyldigt)
//  - opgaver i Ready for approval, hvor din seneste kommentar er nyere end AI'ens
const issues = parseData('Hent åbne issues').filter((i) => !i.pull_request && isOwner(i));
const comments = byIssue(parseData('Hent kommentarer'));
// Lås: Ollama kan kun lave én specifikation ad gangen. Er en opgave allerede i gang (Refining og ikke
// hængende), startes ingen ny. Uden låsen startede en ny kørsel hvert 2. minut, og køen hos Ollama voksede.
const iGang = issues.some((i) => labelsOf(i).includes('Refining') && Date.now() - Date.parse(i.updated_at) <= 12 * 60 * 1000);
if (iGang) return [];
const out = [];
for (const i of issues) {
  const labels = labelsOf(i);
  const cs = comments[i.number] || [];
  const last = cs[cs.length - 1];
  const fejl = cs.filter((c) => c.body.includes(MARK('refine-fejl'))).length;
  // Hænger en opgave i Refining (fx fordi Ollama afbrød forbindelsen midt i kørslen), prøves den igen
  // efter 12 minutter uden ændringer. Når den tages, sættes Refining igen, så updated_at nulstilles.
  const haenger = labels.includes('Refining') && Date.now() - Date.parse(i.updated_at) > 12 * 60 * 1000;
  const ny = (labels.includes('Ideas') || haenger) && fejl < 3;
  const svar = labels.includes('Ready for approval') && !!last && isHuman(last);
  if (!ny && !svar) continue;
  out.push({ json: {
    number: i.number, title: i.title, body: i.body || '', reason: ny ? 'ny opgave' : 'svar fra dig',
    comments: cs
      .filter((c) => !c.body.includes(MARK('refine-fejl')) && (isHuman(c) || c.body.includes(MARK('refine'))))
      .map((c) => ({ ai: isFactory(c), body: stripMarks(c.body) })),
  } });
}
// Én opgave pr. kørsel. n8n kører alle items gennem hver node samlet, så 9 opgaver på én gang gav
// ingen specifikationer, før alle 9 var færdige (~30 min). Nu kommer de løbende, og en fejl rammer kun én.
// Svar fra dig går forrest, så en igangværende dialog ikke venter bag nye idéer.
out.sort((a, b) => (a.json.reason === b.json.reason ? a.json.number - b.json.number : (a.json.reason === 'svar fra dig' ? -1 : 1)));
return out.slice(0, 1);
