// Bygger beskeden til modellen: systemprompten fra factory/prompts/refine-system-prompt.md
// og opgaven med hele dialogen indtil nu.
const SYSTEM = /*@SYSTEM@*/;
const t = $('Find opgaver').item.json;
const historik = t.comments.map((c) => (c.ai ? 'AI-trinnet' : 'Mennesket') + ':\n' + c.body).join('\n\n---\n\n') || 'ingen';
// Reglerne om ikke-tekniske spørgsmål gentages til sidst, så den lille model ikke bare kopierer en tidligere version.
const HUSK = 'Husk: spørg aldrig om filer, mapper, komponenter eller kode (agenten finder dem selv). Område er kun mappen. ' +
  'Har mennesket svaret "ved ikke" eller "bestem selv", så skriv en Antagelse i stedet for at spørge igen.';
const user = `Titel: ${t.title}\n\nBeskrivelse:\n${t.body || '(tom)'}\n\nTidligere kommentarer:\n${historik}\n\n${HUSK}`;
return { json: { number: t.number, ollama: {
  model: /*@MODEL@*/, stream: false, format: 'json',
  options: { temperature: 0.2, num_ctx: 16384 },
  messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
} } };
