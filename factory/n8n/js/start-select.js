// To slags handlinger:
//  answer: du har svaret på agentens spørgsmål (Waiting for you) -> tilbage til Approved
//  start:  intet er i Building/Waiting for you -> start den næste Approved-opgave på runneren.
//          Opgaver, der allerede har været startet (svar eller sendt tilbage fra QA), går forrest.
const AGENT_PROMPT = /*@AGENT_PROMPT@*/;
const issues = parseData('Hent åbne issues').filter((i) => !i.pull_request);
const comments = byIssue(parseData('Hent kommentarer'));
const has = (i, l) => labelsOf(i).includes(l);
const lastOf = (i) => { const cs = comments[i.number] || []; return cs[cs.length - 1]; };
const out = [];

for (const i of issues.filter((x) => has(x, 'Waiting for you') && isOwner(x))) {
  const last = lastOf(i);
  if (last && isHuman(last)) out.push({ json: { kind: 'answer', number: i.number,
    comment: `${MARK('answer')}\n↩️ Tak for svaret. Opgaven er tilbage i **Approved**, og agenten fortsætter med dit svar.` } });
}

const busy = issues.some((i) => has(i, 'Building') || has(i, 'Waiting for you'));
if (!busy) {
  const resumed = (i) => ((comments[i.number] || []).some((c) => c.body.includes(MARK('start'))) ? 1 : 0);
  const ready = issues.filter((i) => has(i, 'Approved') && isOwner(i))
    .sort((a, b) => (resumed(b) - resumed(a)) || (a.number - b.number));
  const i = ready[0];
  if (i) {
    const cs = comments[i.number] || [];
    const specs = cs.filter((c) => c.body.includes(MARK('refine')) && !c.body.includes(MARK('refine-fejl')));
    const spec = specs[specs.length - 1];
    const dialog = cs
      .filter((c) => !spec || c.created_at > spec.created_at)
      .filter((c) => isHuman(c) || /<!-- factory:(question|stuck|done|review) -->/.test(c.body))
      .map((c) => `**${isHuman(c) ? 'Mennesket' : 'Fabrikken'}** (${c.created_at}):\n${stripMarks(c.body)}`);
    const prompt = fill(AGENT_PROMPT, {
      NUMBER: i.number,
      TITLE: i.title,
      SPEC: spec ? stripMarks(spec.body) : `(Ingen specifikation fra AI-trinnet. Issuets tekst:)\n${i.body || ''}`,
      DIALOG: dialog.join('\n\n---\n\n') || 'ingen',
    });
    out.push({ json: { kind: 'start', number: i.number, title: i.title, prompt, resumed: !!resumed(i) } });
  }
}
return out;
