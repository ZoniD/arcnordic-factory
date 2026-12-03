// Finder opgaver til AI-trinnet:
//  - nye opgaver med labelen Ideas (højst 3 forsøg, hvis modellen svarer ugyldigt)
//  - opgaver i Ready for approval, hvor din seneste kommentar er nyere end AI'ens
const issues = parseData('Hent åbne issues').filter((i) => !i.pull_request && isOwner(i));
const comments = byIssue(parseData('Hent kommentarer'));
const out = [];
for (const i of issues) {
  const labels = labelsOf(i);
  const cs = comments[i.number] || [];
  const last = cs[cs.length - 1];
  const fejl = cs.filter((c) => c.body.includes(MARK('refine-fejl'))).length;
  const ny = labels.includes('Ideas') && fejl < 3;
  const svar = labels.includes('Ready for approval') && !!last && isHuman(last);
  if (!ny && !svar) continue;
  out.push({ json: {
    number: i.number, title: i.title, body: i.body || '', reason: ny ? 'ny opgave' : 'svar fra dig',
    comments: cs
      .filter((c) => !c.body.includes(MARK('refine-fejl')) && (isHuman(c) || c.body.includes(MARK('refine'))))
      .map((c) => ({ ai: isFactory(c), body: stripMarks(c.body) })),
  } });
}
return out;
