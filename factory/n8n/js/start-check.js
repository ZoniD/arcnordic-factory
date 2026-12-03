// Tjekker runnerens svar. Er runneren nede eller optaget, går opgaven til Stuck med en forklaring.
const t = $('Kun start').item.json;
let svar = null;
try { svar = typeof $json.data === 'string' ? JSON.parse($json.data) : $json.data; } catch (e) { svar = null; }
if (svar && svar.status === 'started') {
  return { json: { number: t.number, label: 'Building', comment: `${MARK('start')}\n## 🏭 Bygger (issue #${t.number})\n` +
    `Runneren har startet kodeagenten på branchen \`issue-${t.number}\`${t.resumed ? ' og fortsætter på det eksisterende arbejde' : ''}. ` +
    'Den stoppes efter 30 minutter.' } };
}
const fejl = $json.error ? ($json.error.message || JSON.stringify($json.error)) : ($json.data || 'intet svar');
return { json: { number: t.number, label: 'Stuck', comment: `${MARK('stuck')}\n## ⛔ Kunne ikke starte\n` +
  `Runneren svarede ikke som forventet: ${String(fejl).slice(0, 400)}\n\n` +
  'Start runneren (`python factory/runner/runner.py`) og sæt labelen **Approved** igen.' } };
