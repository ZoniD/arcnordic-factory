// ---- fælles hjælpere (build.py sætter dem ind øverst i hver Code-node) ----
const OWNER = /*@OWNER@*/;
const MARK = (kind) => `<!-- factory:${kind} -->`;
const FACTORY_LABELS = ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA', 'Done'];
const isFactory = (c) => /<!-- factory:[a-z-]+ -->/.test(c.body || '');
// Repoet er offentligt: kun ejerens issues og kommentarer må styre fabrikken.
const isOwner = (x) => !!(x && x.user && x.user.login === OWNER);
const isHuman = (c) => isOwner(c) && !isFactory(c);
const stripMarks = (s) => (s || '').replace(/<!-- factory:[a-z-]+ -->\n?/g, '').trim();
const labelsOf = (i) => (i.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
const issueNo = (c) => Number(String(c.issue_url).split('/').pop());
const parseData = (name) => { const d = $(name).first().json.data; return typeof d === 'string' ? JSON.parse(d) : (d || []); };
const byIssue = (comments) => {
  const m = {};
  for (const c of comments) (m[issueNo(c)] ??= []).push(c);
  for (const k in m) m[k].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return m;
};
const fill = (tpl, values) => tpl.replace(/\{\{([A-Z]+)\}\}/g, (all, key) => (key in values ? String(values[key]) : all));
// ---- slut på fælles hjælpere ----
