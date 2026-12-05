// Stoler ikke blindt på modellen: svaret skal være gyldig JSON med alle afsnit fra skabelonen.
// Små modeller varierer formatet, så tjekket er tolerant: "## Opgave", "### Opgave" og "**Opgave**"
// godtages og rettes til "## Opgave", og en spec sendt som objekt ({"Opgave": "..."}) bygges om til markdown.
const HEADINGS = /*@HEADINGS@*/;
const n = $('Byg prompt').item.json.number;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let j = null, fejl = null, spec = null;
try { j = JSON.parse($json.message.content); } catch (e) { fejl = 'ugyldig JSON'; }
if (!fejl && j && j.spec && typeof j.spec === 'object') {
  const key = (h) => Object.keys(j.spec).find((k) => k.toLowerCase().replace(/[^a-zæøå]/g, '') === h.toLowerCase().replace(/[^a-zæøå]/g, ''));
  spec = HEADINGS.map((h) => {
    const v = key(h) ? j.spec[key(h)] : '';
    return `## ${h}\n${Array.isArray(v) ? v.map((x) => '- ' + x).join('\n') : (v || '')}`;
  }).join('\n\n');
} else if (!fejl && j && typeof j.spec === 'string') {
  spec = j.spec;
  for (const h of HEADINGS) {
    spec = spec.replace(new RegExp(`^\\s*(?:#{1,4}\\s*|\\*\\*)${esc(h)}(?:\\*\\*)?:?\\s*$`, 'mi'), `## ${h}`);
  }
} else if (!fejl) fejl = 'mangler spec';
if (!fejl) {
  const mangler = HEADINGS.filter((h) => !new RegExp(`^## ${esc(h)}\\s*$`, 'm').test(spec));
  if (mangler.length) fejl = 'mangler afsnit: ' + mangler.join(', ');
}
if (fejl) return { json: { number: n, label: 'Ideas',
  comment: `${MARK('refine')}\n${MARK('refine-fejl')}\n⚠️ AI-trinnet gav et ugyldigt svar (${fejl}). Fabrikken prøver igen (højst 3 gange).` } };

// Mennesket skal ikke kende koden. Spørgsmål om filer, komponenter og kode fjernes, og det samme gør
// [AFKLARES] om dem. Kodeagenten kan se repoet og finder det selv.
// Ingen \b foran, så sammensatte ord som "knapkomponent" og "farvevariabel" også fanges.
const TEKNISK = /(\bfil(?:en|er|erne|navn\w*|sti\w*)?\b|\bfiles?\b|mappe|folder|komponent|component|kode(?!agent)|\bcode\b|variab|\bklassen?\b|\bclass|css|tailwind|styled|stilark|styling[‑-]?system|stylingsystem|tsx|jsx|\brepo|placering|location)/i;
const q = (Array.isArray(j.questions) ? j.questions.filter(Boolean) : []).filter((x) => !TEKNISK.test(x));
spec = spec.replace(/\[AFKLARES:([^\]]*)\]/g, (m, s) => (TEKNISK.test(s) ? '(kodeagenten finder det selv i koden)' : m));
// "L" betyder stor. gpt-oss skriver nogle gange "L (lille)".
spec = spec.replace(/^(## Størrelse\s*\n\s*)L\s*\(lille\)/m, '$1S (lille)');
const ready = !spec.includes('[AFKLARES') && q.length === 0 && (j.ready === true || q.length < (j.questions || []).length);
const comment = [
  MARK('refine'),
  '## 🤖 Forslag til specifikation',
  `**Klar til godkendelse:** ${ready ? '✅ ja' : '❌ ikke endnu'}`,
  `**Råd:** ${j.advice || '-'}`,
  q.length ? '### Spørgsmål til dig\n' + q.map((x, k) => `${k + 1}. ${x}`).join('\n') : '',
  '---',
  spec,
  '---',
  '_Svar i en kommentar for at få en ny version, eller sæt labelen **Approved**, når du er tilfreds. AI-trinnet godkender aldrig selv._',
].filter(Boolean).join('\n\n');
return { json: { number: n, label: 'Ready for approval', comment } };
