// Bygger beskeden til modellen: systemprompten fra factory/prompts/refine-system-prompt.md
// og opgaven med hele dialogen indtil nu.
const SYSTEM = /*@SYSTEM@*/;
const t = $('Find opgaver').item.json;
const historik = t.comments.map((c) => (c.ai ? 'AI-trinnet' : 'Mennesket') + ':\n' + c.body).join('\n\n---\n\n') || 'ingen';
const user = `Titel: ${t.title}\n\nBeskrivelse:\n${t.body || '(tom)'}\n\nTidligere kommentarer:\n${historik}`;
return { json: { number: t.number, ollama: {
  model: /*@MODEL@*/, stream: false, format: 'json',
  options: { temperature: 0.2, num_ctx: 16384 },
  messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
} } };
