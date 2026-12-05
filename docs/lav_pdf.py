"""Laver rapporten om til PDF med Edge (headless). Brug: python docs/lav_pdf.py docs/rapport.md rapport.pdf"""
import json, pathlib, subprocess, sys
md_path = pathlib.Path(sys.argv[1]); out_pdf = pathlib.Path(sys.argv[2])
md = md_path.read_text(encoding="utf-8")
html = """<!DOCTYPE html><html lang="da"><head><meta charset="utf-8"><title>Rapport</title>
<script src="https://cdn.jsdelivr.net/npm/marked@12/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
<style>
@page { size: A4; margin: 16mm 17mm; }
body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 10.3pt; line-height: 1.38; color: #1a1a1a; }
h1 { font-size: 20pt; margin: 0 0 2px; color: #b3261e; }
h2 { font-size: 13pt; margin: 14px 0 5px; color: #b3261e; border-bottom: 1px solid #e5c7c5; padding-bottom: 2px; break-after: avoid; }
p { margin: 4px 0 6px; }
ul, ol { margin: 3px 0 6px; padding-left: 20px; } li { margin: 1px 0; }
table { border-collapse: collapse; width: 100%; margin: 6px 0 8px; font-size: 9.5pt; break-inside: avoid; }
th, td { border: 1px solid #ddd; padding: 3px 6px; text-align: left; vertical-align: top; }
th { background: #f7ecec; }
code { font-family: Consolas, monospace; font-size: 9pt; background: #f4f4f4; padding: 0 2px; border-radius: 2px; }
blockquote { margin: 6px 0; padding: 4px 10px; border-left: 3px solid #b3261e; background: #faf5f5; font-size: 9.6pt; }
blockquote p { margin: 2px 0; }
.mermaid { text-align: center; margin: 4px 0 8px; } .mermaid svg { max-height: 62mm; max-width: 100%; }
a { color: #1a1a1a; text-decoration: none; }
@page { @bottom-right { content: counter(page); font-family: Calibri, Arial, sans-serif; font-size: 9pt; color: #777; } }
@page :first { @bottom-right { content: none; } }
.forside { height: 255mm; display: flex; flex-direction: column; justify-content: center; break-after: page; padding: 0 8mm; }
.fs-fag { font-size: 11pt; letter-spacing: .08em; text-transform: uppercase; color: #b3261e; font-weight: 600; }
.fs-titel { font-size: 34pt; font-weight: 700; color: #1a1a1a; margin: 10px 0 6px; line-height: 1.1; }
.fs-under { font-size: 15pt; color: #444; }
.fs-streg { width: 70mm; height: 4px; background: #b3261e; margin: 22px 0 26px; }
table.fs-info { width: 140mm; font-size: 11pt; border-collapse: collapse; margin: 0; }
table.fs-info td { border: 1px solid #d9c4c3; padding: 7px 12px; }
table.fs-info td:first-child { width: 34mm; background: #f7ecec; color: #8a1c15; font-weight: 600; }
.forside + h1 { display: none; }
</style></head><body><div id="c"></div>
<script>
const md = __MD__;
const r = new marked.Renderer();
const orig = r.code.bind(r);
r.code = (a, b, c) => { const text = (typeof a === 'object') ? a.text : a; const lang = (typeof a === 'object') ? a.lang : b; return lang === 'mermaid' ? '<div class="mermaid">' + text + '</div>' : orig(a, b, c); };
document.getElementById('c').innerHTML = marked.parse(md, { renderer: r });
mermaid.initialize({ startOnLoad: false, theme: 'neutral', flowchart: { htmlLabels: true } });
mermaid.run();
</script></body></html>""".replace("__MD__", json.dumps(md))
html_path = out_pdf.with_suffix(".html")
html_path.write_text(html, encoding="utf-8")
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
subprocess.run([edge, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=20000",
                f"--print-to-pdf={out_pdf}", html_path.as_uri()], check=True, capture_output=True)
html_path.unlink()
print("ok", out_pdf, out_pdf.stat().st_size)
