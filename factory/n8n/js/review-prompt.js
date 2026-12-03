// Bygger review-beskeden: specifikation, menneskets svar og diffen (afkortet, hvis den er stor).
const SYSTEM = /*@SYSTEM@*/;
const MAX = 30000;
const t = $('Find PR til review').item.json;
const diff = String($json.data || '');
const user = [
  `Pull request #${t.pr} for issue #${t.issue}: ${t.title}`,
  '# Godkendt specifikation',
  t.spec || '(ingen specifikation fundet)',
  '# Menneskets svar efter specifikationen',
  t.svar.length ? t.svar.join('\n---\n') : 'ingen',
  `# Diff${diff.length > MAX ? ` (AFKORTET: viser ${MAX} af ${diff.length} tegn)` : ''}`,
  diff.slice(0, MAX),
].join('\n\n');
return { json: { pr: t.pr, sha: t.sha, ollama: {
  model: /*@MODEL@*/, stream: false, format: 'json',
  options: { temperature: 0.1, num_ctx: 32768 },
  messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
} } };
