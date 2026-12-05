// Bygger beskeden til modellen: systemprompten fra factory/prompts/refine-system-prompt.md
// og opgaven med dialogen indtil nu.
const SYSTEM = /*@SYSTEM@*/;
const t = $('Find opgaver').item.json;
// Modellens tidligere specifikationer sendes IKKE med, kun de spørgsmål den stillede. Ellers kopierer den lille
// model bare sin gamle version, også med de fejl og spørgsmål, mennesket allerede har svaret på (set på #41 og #43).
const kunSpoergsmaal = (body) => {
  const m = body.match(/### Spørgsmål til dig\n([\s\S]*?)(?:\n---|$)/);
  return m ? 'Jeg spurgte:\n' + m[1].trim() : null;
};
const historik = t.comments
  .map((c) => (c.ai ? (kunSpoergsmaal(c.body) && 'AI-trinnet:\n' + kunSpoergsmaal(c.body)) : 'Mennesket:\n' + c.body))
  .filter(Boolean).join('\n\n---\n\n') || 'ingen';
// Reglerne om ikke-tekniske spørgsmål gentages til sidst, fordi den lille model ellers glemmer dem.
const HUSK = 'Husk: spørg aldrig om filer, mapper, komponenter, variabler, farvenavne eller kode, og heller ikke om hvordan appen ' +
  'ser ud i dag (agenten finder det selv). Område er kun mappen. Skriv specifikationen forfra. ' +
  'Har mennesket svaret "ved ikke" eller "bestem selv", så skriv en Antagelse i stedet for at spørge igen.';
const user = `Titel: ${t.title}\n\nBeskrivelse:\n${t.body || '(tom)'}\n\nTidligere kommentarer:\n${historik}\n\n${HUSK}`;
return { json: { number: t.number, ollama: {
  model: /*@MODEL@*/, stream: false, format: 'json',
  options: { temperature: 0.2, num_ctx: 16384 },
  messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
} } };
