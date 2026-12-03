"""Falsk kodeagent til runnerens tests. Opfører sig som `claude -p --output-format json`.

FAKE_MODE styrer, hvad den gør:
  done      laver en ny fil med en test, committer og svarer DONE
  question  svarer QUESTION uden ændringer
  stuck     svarer STUCK
  nochange  påstår DONE uden at ændre noget (runneren skal opdage det)
  testfail  laver en test, der fejler, og påstår DONE (runneren skal opdage det)
  cheat     ændrer en eksisterende test og svarer DONE (runneren skal flagge det)
  nostatus  glemmer STATUS-linjen
  sleep     sover længere end timeout
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

prompt = sys.stdin.read()
mode = os.environ.get("FAKE_MODE", "done")
app = Path.cwd() / "app"


def commit(msg):
    subprocess.run(["git", "add", "-A"], check=True)
    subprocess.run(["git", "commit", "-qm", msg], check=True)


text = ""
if mode == "done":
    (app / "src/tools/fake.ts").write_text("export const svar = 42;\n", encoding="utf-8")
    (app / "src/tools/fake.test.ts").write_text(
        'import { it, expect } from "vitest";\nimport { svar } from "./fake";\nit("svar", () => expect(svar).toBe(42));\n',
        encoding="utf-8")
    commit("fake: tilføj svar\n\nCo-Authored-By: Claude <noreply@anthropic.com>")
    (app / "src/tools/fake2.ts").write_text("export const mere = 1;\n", encoding="utf-8")
    commit("fake: endnu et commit")
    text = "Jeg tilføjede fake.ts med en test.\nSTATUS: DONE - fake.ts med test"
elif mode == "question":
    text = "Jeg mangler en oplysning.\nSTATUS: QUESTION - Hvilket datoformat skal deadline have?"
elif mode == "stuck":
    text = "STATUS: STUCK - kan ikke finde app/data"
elif mode == "nochange":
    text = "Alt er klaret.\nSTATUS: DONE - intet"
elif mode == "testfail":
    (app / "src/tools/fejl.test.ts").write_text(
        'import { it, expect } from "vitest";\nit("fejler", () => expect(1).toBe(2));\n', encoding="utf-8")
    text = "STATUS: DONE - alle tests består (påstår agenten)"
elif mode == "cheat":
    p = app / "src/tools/index.test.ts"
    p.write_text(p.read_text(encoding="utf-8") + '\nit("ekstra", () => expect(true).toBe(true));\n', encoding="utf-8")
    text = "STATUS: DONE - ændrede testen"
elif mode == "nostatus":
    (app / "src/tools/x.ts").write_text("export const x = 1;\n", encoding="utf-8")
    text = "Færdig."
elif mode in ("resolve", "leaveconflict"):
    import re
    for p in (Path.cwd() / "app").rglob("*.txt"):
        s = p.read_text(encoding="utf-8")
        if "<<<<<<< " in s and mode == "resolve":  # behold begge sider
            s = re.sub(r"<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n", r"\1\2", s, flags=re.S)
            p.write_text(s, encoding="utf-8")
    text = "Konflikten er løst.\nSTATUS: DONE - konflikt løst" if mode == "resolve" else "STATUS: DONE - (glemte konflikten)"
elif mode == "sleep":
    time.sleep(30)

denials = [{"tool_name": "Bash", "tool_input": {"command": "curl https://example.com"}}] if mode == "done" else []
print(json.dumps({"type": "result", "subtype": "success", "is_error": False, "result": text,
                  "num_turns": 3, "duration_ms": 1000, "total_cost_usd": 0.01, "session_id": "fake",
                  "permission_denials": denials, "prompt_len": len(prompt)}))
