// Laver runnerens resultater om til labels, kommentarer og evt. en ny pull request.
const raw = $('Hent resultater').first().json;
if (raw.error || !raw.data) return [];          // runneren kører ikke – prøv igen om et minut
let results;
try { results = JSON.parse(raw.data); } catch (e) { return []; }
if (!Array.isArray(results) || !results.length) return [];
const prs = parseData("Hent åbne PR'er");
const out = [];
for (const r of results) {
  const n = r.number;
  const pr = prs.find((p) => p.head.ref === r.branch);
  const a = r.agent || {};
  const denied = Array.isArray(a.denied) ? a.denied : [];
  const metrik = (denied.length ? `<details><summary>🚫 ${denied.length} afviste kommandoer</summary>\n\n` +
    denied.map((d) => '- `' + String(d).replace(/`/g, "'") + '`').join('\n') + '\n\n</details>\n\n' : '') +
    `<sub>⏱️ ${Math.max(1, Math.round((r.duration_s || 0) / 60))} min · ${a.num_turns ?? '?'} skridt` +
    (typeof a.total_cost_usd === 'number' ? ` · $${a.total_cost_usd.toFixed(2)} (API-pris)` : '') +
    ` · ${denied.length} afvist · ${r.agent_mode === 'docker' ? 'container' : 'vært'}</sub>`;
  if (r.status === 'done') {
    const flags = r.flagged || [];
    const t = r.tests || {};
    const tests = t.ran ? (t.passed ? '✅ Testene og builden består, kørt af runneren.' : '❌ Testene eller builden fejler.') : 'ℹ️ Ingen tests kørt.';
    const warn = flags.length ? `> [!WARNING]\n> **Flagged:** ændringen rører ${flags.map((f) => '`' + f + '`').join(', ')}. ` +
      'Agenten kan have fået testene til at bestå ved at ændre dem eller afhængighederne. Tjek ekstra grundigt.' : '';
    const files = (r.changed_files || []).map((f) => `- \`${f}\``).join('\n');
    const body = [`Closes #${n}`, '## Agentens opsummering', r.summary || r.message || '-',
      '## Runnerens eget tjek', tests, t.summary ? '```\n' + t.summary + '\n```' : '', warn,
      '## Ændrede filer', files, metrik].filter(Boolean).join('\n\n');
    out.push({ json: { number: n,
      patch: { labels: ['Your QA', ...(flags.length ? ['Flagged'] : [])] },
      pr: pr ? null : { title: `#${n}: ${r.title}`, head: r.branch, base: 'main', body },
      comment: `${MARK('done')}\n## ✅ Bygget – klar til din review\n` +
        (pr ? `Agenten har opdateret PR #${pr.number}.` : 'Fabrikken åbner en pull request.') +
        `\n\n${tests}\n\n${warn}\n\nMerge PR'en, luk den, eller skriv en kommentar her og sæt labelen **Approved** for at sende opgaven tilbage til agenten.\n\n${metrik}` } });
  } else if (r.status === 'question') {
    out.push({ json: { number: n, pr: null, patch: { labels: ['Waiting for you'] },
      comment: `${MARK('question')}\n## ❓ Agenten har et spørgsmål\n${r.message}\n\n` +
        `Svar i en kommentar. Fabrikken sætter opgaven tilbage til **Approved**, og agenten fortsætter med dit svar.\n\n${metrik}` } });
  } else {
    out.push({ json: { number: n, pr: null, patch: { labels: ['Stuck'] },
      comment: `${MARK('stuck')}\n## ⛔ Stuck\n${r.message}\n\n<details><summary>Agentens sidste tekst</summary>\n\n` +
        `${String(r.agent_text || '').slice(-1500)}\n\n</details>\n\n` +
        `Sæt labelen **Approved** for at prøve igen, eller luk issuet for at droppe opgaven.\n\n${metrik}` } });
  }
}
return out;
