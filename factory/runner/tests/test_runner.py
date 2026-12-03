"""Integrationstest af runneren med en falsk agent og et lokalt git-repo som "GitHub".

Kør fra repoets rod:  python -m unittest discover -s factory/runner/tests -v
Testene bruger ikke Claude og pusher ikke til GitHub. De kører `npm ci` i en midlertidig kopi af app/.
"""
import importlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent


def sh(*cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, check=True, capture_output=True, text=True).stdout


class RunnerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix="runner-test-"))
        cls.origin = cls.tmp / "origin.git"
        # Et bart repo med main fra det aktuelle repo spiller GitHub.
        sh("git", "init", "--bare", "-q", str(cls.origin))
        sh("git", "push", "-q", str(cls.origin), "HEAD:refs/heads/main", cwd=ROOT)
        sh("git", "symbolic-ref", "HEAD", "refs/heads/main", cwd=cls.origin)
        os.environ.update(REPO_URL=str(cls.origin), WORK_DIR=str(cls.tmp / "work"),
                          AGENT_BIN=str(HERE / "fake_agent.py"), AGENT_TIMEOUT_MIN="1", RUNNER_SECRET="",
                          AGENT_MODE="host")  # altid falsk agent på værten, uanset factory/runner/.env
        sys.path.insert(0, str(ROOT / "factory/runner"))
        cls.r = importlib.import_module("runner")
        cls.r.TIMEOUT_S = 10

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def go(self, number, mode):
        os.environ["FAKE_MODE"] = mode
        self.r.state["current"] = number
        self.r.work({"number": number, "title": f"Test {mode}", "prompt": "Byg noget\nmed flere linjer & \"tegn\" %PATH%"})
        res = self.r.load_results()[str(number)]
        self.assertIsNone(self.r.state["current"])
        return res

    def remote_has(self, branch):
        return bool(sh("git", "ls-remote", "--heads", str(self.origin), branch).strip())

    def test_1_done_pushes_and_runs_tests(self):
        res = self.go(101, "done")
        self.assertEqual(res["status"], "done", res.get("message"))
        self.assertTrue(res["tests"]["passed"])
        self.assertEqual(res["flagged"], [])
        self.assertIn("app/src/tools/fake.ts", res["changed_files"])
        self.assertTrue(self.remote_has("issue-101"))
        self.assertEqual(res["agent"]["num_turns"], 3)
        self.assertEqual(res["agent"]["denied"], ["curl https://example.com"])
        # agentens to commits er samlet til ét commit med fabrikkens besked og uden AI-medforfatter
        log = sh("git", "log", "--format=%an|%B", "main..issue-101", cwd=self.origin)
        self.assertEqual(sh("git", "rev-list", "--count", "main..issue-101", cwd=self.origin).strip(), "1")
        self.assertIn("issue-101: Test done", log)
        self.assertNotIn("Co-Authored-By", log)

    def test_2_question_keeps_branch_state(self):
        res = self.go(102, "question")
        self.assertEqual(res["status"], "question")
        self.assertIn("datoformat", res["message"])
        self.assertFalse(self.remote_has("issue-102"))  # intet at pushe

    def test_3_stuck(self):
        self.assertEqual(self.go(103, "stuck")["status"], "stuck")

    def test_4_done_without_changes_is_stuck(self):
        res = self.go(104, "nochange")
        self.assertEqual(res["status"], "stuck")
        self.assertIn("ingen ændringer", res["message"])

    def test_5_failing_tests_are_caught(self):
        res = self.go(105, "testfail")
        self.assertEqual(res["status"], "stuck")
        self.assertFalse(res["tests"]["passed"])
        self.assertFalse(self.remote_has("issue-105"))

    def test_6_changed_tests_are_flagged(self):
        res = self.go(106, "cheat")
        self.assertEqual(res["status"], "done")
        self.assertEqual(res["flagged"], ["app/src/tools/index.test.ts"])

    def test_7_missing_status_is_stuck(self):
        self.assertEqual(self.go(107, "nostatus")["status"], "stuck")

    def test_8_timeout(self):
        res = self.go(108, "sleep")
        self.assertEqual(res["status"], "stuck")
        self.assertIn("stoppet", res["message"])

    def test_9_resume_continues_on_existing_branch(self):
        res = self.go(101, "nochange")  # issue-101 findes fra test 1
        self.assertEqual(res["base"], "origin/issue-101")
        self.assertEqual(res["status"], "done")  # ændringerne fra første kørsel tæller stadig

    def push_change(self, branch, path, text, base="main"):
        """Laver et commit direkte i "GitHub" (det bare repo) via en midlertidig klon."""
        clone = Path(tempfile.mkdtemp(dir=self.tmp))
        sh("git", "clone", "-q", "--branch", base, str(self.origin), str(clone))
        sh("git", "checkout", "-q", "-B", branch, cwd=clone)
        (clone / path).parent.mkdir(parents=True, exist_ok=True)
        (clone / path).write_text(text, encoding="utf-8")
        sh("git", "add", "-A", cwd=clone)
        sh("git", "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", f"{branch}: {path}", cwd=clone)
        sh("git", "push", "-q", "origin", f"HEAD:refs/heads/{branch}", cwd=clone)

    def test_95_resume_merges_main_and_agent_resolves_conflict(self):
        self.push_change("issue-110", "app/konflikt.txt", "linje fra opgaven\n")
        self.push_change("main", "app/konflikt.txt", "linje fra main\n")
        res = self.go(110, "resolve")
        self.assertEqual(res["conflicts"], ["app/konflikt.txt"])
        self.assertEqual(res["status"], "done", res.get("message"))
        content = sh("git", "show", "issue-110:app/konflikt.txt", cwd=self.origin)
        self.assertIn("linje fra opgaven", content)
        self.assertIn("linje fra main", content)
        parents = sh("git", "log", "-1", "--format=%P", "issue-110", cwd=self.origin).split()
        self.assertEqual(len(parents), 2)  # et rigtigt merge-commit, så PR'en ikke længere har konflikt

    def test_96_leftover_conflict_markers_are_stuck(self):
        self.push_change("issue-111", "app/konflikt2.txt", "opgave\n")
        self.push_change("main", "app/konflikt2.txt", "main\n")
        res = self.go(111, "leaveconflict")
        self.assertEqual(res["status"], "stuck")
        self.assertIn("konfliktmarkører", res["message"])

    def test_ack(self):
        self.r.save_result({"number": 999, "status": "done"})
        self.assertTrue(self.r.ack_result("999"))
        self.assertNotIn("999", self.r.load_results())


if __name__ == "__main__":
    unittest.main(verbosity=2)
