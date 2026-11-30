#!/usr/bin/env python3
from __future__ import annotations

import json
import subprocess
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("block-git-reset.py")


def run_hook(tool_input: dict, tool_name: str = "execute_bash") -> subprocess.CompletedProcess[str]:
    payload = {"tool_name": tool_name, "tool_input": tool_input}
    return subprocess.run(
        ["python3", str(SCRIPT)],
        input=json.dumps(payload),
        text=True,
        capture_output=True,
        check=False,
    )


class BlockGitResetTest(unittest.TestCase):
    def assert_blocked(self, command: str, tool_name: str = "execute_bash") -> None:
        completed = run_hook({"command": command}, tool_name)
        self.assertEqual(completed.returncode, 2, command)
        self.assertIn("Blocked:", completed.stderr)

    def assert_allowed(self, command: str, tool_name: str = "execute_bash") -> None:
        completed = run_hook({"command": command}, tool_name)
        self.assertEqual(completed.returncode, 0, f"{command}\n{completed.stderr}")

    def test_direct_git_reset_stays_blocked(self) -> None:
        for command in (
            "git reset",
            "git reset --hard",
            "git reset --soft HEAD~1",
            "git reset HEAD",
            "git reset -- file.txt",
            "git -C /tmp reset --hard",
            "git -C/tmp reset --hard",
            "git --git-dir=/tmp/repo reset",
            "git --no-pager reset --hard",
            "/usr/bin/git reset --hard",
            "git.exe reset --hard",
            "FOO=bar git reset",
            "true && git reset --hard",
            "false || git reset --hard",
            "echo hi; git reset --hard",
            "echo hi | git reset --hard",
            "(git reset --hard)",
            "$(git reset --hard)",
            "echo $(git reset --hard)",
            "sudo git reset --hard",
            "sudo -u root git reset --hard",
            "command git reset",
            "exec git reset --hard",
            "env FOO=bar git reset --hard",
            "env -i git reset",
            "begin; git reset --hard; end",
            "2>/dev/null git reset --hard",
            "git reset --hard 2>&1",
        ):
            with self.subTest(command=command):
                self.assert_blocked(command)

    def test_fish_boundaries_block_git_reset(self) -> None:
        for command in (
            "true; and git reset --hard",
            "false; or git reset --hard",
            "echo hi |& git reset --hard",
            "git (echo reset)",
            "git --no-pager (echo reset)",
        ):
            with self.subTest(command=command):
                self.assert_blocked(command)

    def test_nested_shells_block_git_and_reset_text(self) -> None:
        for command in (
            "sh -c 'git reset --hard'",
            "bash -c 'git reset --hard'",
            "fish -c 'git reset --hard'",
            "eval git reset --hard",
            "eval 'git reset --hard'",
            "command sh -c 'git reset --hard'",
            "sh -c 'echo git reset'",
        ):
            with self.subTest(command=command):
                self.assert_blocked(command)

    def test_harmless_commands_stay_allowed(self) -> None:
        for command in (
            "git status",
            "echo git reset",
            "git help reset",
            "git restore .",
            "git checkout -- .",
            "git (echo status)",
            "git log (echo reset)",
            "sh -c 'echo hi'",
            "sh -c 'git status'",
            "eval 'echo hi'",
            "echo and goodbye",
            "grep reset README.md",
            "git clean -fd",
            "git revert HEAD",
            "echo \"git reset --hard\"",
            "git status; echo reset",
            "# git reset --hard",
            "timeout 5 git reset --hard",
            "time git reset --hard",
            "xargs git reset",
            "bash script.sh",
            "git -c alias.r=reset r --hard",
            "git-reset --hard",
        ):
            with self.subTest(command=command):
                self.assert_allowed(command)

    def test_tools_without_a_command_are_not_blocked(self) -> None:
        cases = (
            ("list_processes", {}),
            ("get_process_output", {"terminalId": "1"}),
            ("control_bash_process", {"action": "stop", "terminalId": "1"}),
            ("control_pwsh_process", {"action": "stop", "terminalId": "1"}),
        )
        for tool_name, tool_input in cases:
            with self.subTest(tool_name=tool_name):
                completed = run_hook(tool_input, tool_name)
                self.assertEqual(completed.returncode, 0, completed.stderr)

    def test_control_start_is_still_checked(self) -> None:
        blocked = run_hook(
            {"action": "start", "command": "git reset --hard"},
            "control_bash_process",
        )
        self.assertEqual(blocked.returncode, 2)

        allowed = run_hook(
            {"action": "start", "command": "git status"},
            "control_bash_process",
        )
        self.assertEqual(allowed.returncode, 0, allowed.stderr)

        missing = run_hook({"action": "start"}, "control_bash_process")
        self.assertEqual(missing.returncode, 2)

    def test_execute_bash_without_command_stays_blocked(self) -> None:
        completed = run_hook({}, "execute_bash")
        self.assertEqual(completed.returncode, 2)

    def test_powershell_still_fails_closed_on_both_words(self) -> None:
        blocked = run_hook({"command": "git help reset"}, "execute_pwsh")
        self.assertEqual(blocked.returncode, 2)
        allowed = run_hook({"command": "git status"}, "execute_pwsh")
        self.assertEqual(allowed.returncode, 0, allowed.stderr)


if __name__ == "__main__":
    unittest.main()
