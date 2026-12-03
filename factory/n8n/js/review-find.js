// Finder fabrikkens åbne pull requests (branch issue-N), som ikke er reviewet i deres nuværende version.
// Hver review-kommentar indeholder commit-id'et, så en ny push giver en ny review.
const prs = parseData("Hent åbne PR'er").filter((p) => /^issue-\d+$/.test(p.head.ref));
const comments = parseData('Hent kommentarer');
const out = [];
for (const p of prs) {
  const sha = p.head.sha;
  const reviewed = comments.some((c) => issueNo(c) === p.number && c.body.includes(MARK('review')) && c.body.includes(sha));
  if (reviewed) continue;
  const issueNumber = Number(p.head.ref.split('-')[1]);
  const cs = comments.filter((c) => issueNo(c) === issueNumber).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const specs = cs.filter((c) => c.body.includes(MARK('refine')) && !c.body.includes(MARK('refine-fejl')));
  const spec = specs.length ? stripMarks(specs[specs.length - 1].body) : null;
  const svar = cs.filter((c) => isHuman(c) && (!specs.length || c.created_at > specs[specs.length - 1].created_at))
    .map((c) => stripMarks(c.body));
  out.push({ json: { pr: p.number, issue: issueNumber, sha, title: p.title, spec, svar } });
}
return out.slice(0, 1); // én review pr. kørsel – modellen er langsom på CPU
