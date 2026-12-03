// Laver modellens JSON om til en læsbar review-kommentar på pull requesten. Ugyldigt svar = ærlig fejlbesked.
const t = $('Byg review-prompt').item.json;
const MODEL = /*@MODEL@*/;
const ikon = { 'opfyldt': '✅', 'ikke opfyldt': '❌', 'kan ikke vurderes': '❔' };
let j = null;
try { j = JSON.parse($json.message.content); } catch (e) { j = null; }
const head = `${MARK('review')}\n## 🔎 AI-review (${MODEL}) af commit \`${t.sha}\``;
if (!j || !Array.isArray(j.criteria)) {
  return { json: { pr: t.pr, comment: `${head}\n\n⚠️ Modellen gav ikke et gyldigt svar, så der er ingen AI-review af denne version. Review selv som normalt.` } };
}
// Modellen må ikke anbefale merge, hvis den selv har markeret et kriterium som ikke opfyldt.
const fejl = j.criteria.filter((c) => c.status === 'ikke opfyldt').length;
const verdict = fejl && j.verdict === 'anbefal merge' ? 'send tilbage' : (j.verdict || 'usikker');
const rows = j.criteria.map((c) => `| ${ikon[c.status] || '❔'} ${String(c.status || '')} | ${String(c.criterion || '').replace(/\|/g, '\\|')} | ${String(c.evidence || '').replace(/\|/g, '\\|')} |`);
const comment = [
  head,
  `**Vurdering:** ${verdict === 'anbefal merge' ? '🟢' : verdict === 'send tilbage' ? '🔴' : '🟡'} ${verdict}`,
  j.summary || '',
  rows.length ? ['| Status | Acceptkriterium | Evidens |', '|---|---|---|', ...rows].join('\n') : '',
  Array.isArray(j.risks) && j.risks.length ? '**Risici og fund:**\n' + j.risks.map((r) => `- ${r}`).join('\n') : '',
  '_AI-reviewet rådgiver kun. Du beslutter: merge, luk eller send tilbage med en kommentar på issuet og labelen **Approved**._',
].filter(Boolean).join('\n\n');
return { json: { pr: t.pr, comment } };
