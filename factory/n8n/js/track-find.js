// Følger pull requests og lukkede issues (koblet via branchen issue-N):
//  Your QA + PR merget/lukket -> Done (issuet lukkes)
//  fabriksopgave lukket       -> Done
// Labelen Flagged bevares, så den kan tælles i metrics.
const prs = parseData('Hent pull requests');
const issues = parseData('Hent alle issues').filter((i) => !i.pull_request);
const out = [];
for (const i of issues) {
  const labels = labelsOf(i);
  if (labels.includes('Done') || !labels.some((l) => FACTORY_LABELS.includes(l))) continue;
  const keep = labels.filter((l) => l === 'Flagged');
  const pr = prs.find((p) => p.head.ref === `issue-${i.number}`);
  if (i.state === 'closed') {
    const txt = pr && pr.merged_at ? `✅ PR #${pr.number} er merget. Opgaven er færdig.` : '🗑️ Issuet er lukket uden merge.';
    out.push({ json: { number: i.number, patch: { labels: ['Done', ...keep] }, comment: `${MARK('pr')}\n${txt}` } });
  } else if (pr && pr.state === 'closed' && labels.includes('Your QA')) {
    const txt = pr.merged_at ? `✅ PR #${pr.number} er merget. Opgaven er færdig.` : `🗑️ PR #${pr.number} blev lukket uden merge.`;
    out.push({ json: { number: i.number, comment: `${MARK('pr')}\n${txt}`,
      patch: { labels: ['Done', ...keep], state: 'closed', state_reason: pr.merged_at ? 'completed' : 'not_planned' } } });
  }
}
return out;
