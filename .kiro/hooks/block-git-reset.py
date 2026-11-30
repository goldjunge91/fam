#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import shlex
import sys

COMMAND_WRAPPERS = {"builtin", "command", "doas", "env", "exec", "nice", "nohup", "setsid", "sudo"}
GIT_OPTIONS_WITH_VALUES = {"-C", "-c", "--exec-path", "--git-dir", "--namespace", "--super-prefix", "--work-tree"}
REDIRECTION_OPERATORS = {"&>", "&>>", "<", "<<", "<<<", "<&", ">", ">>", ">&", ">|"}
SHELL_BOUNDARIES = {"(", ")", ";", "&&", "||", "|", "&", "{", "}", "|&"}
WORD_BOUNDARIES = {"and", "or"}
COMMAND_SPLITS = (SHELL_BOUNDARIES - {"(", ")"}) | WORD_BOUNDARIES
SHELL_KEYWORDS = {"case", "do", "done", "elif", "else", "esac", "fi", "for", "if", "in", "then", "until", "while"}
NESTED_SHELLS = {"sh", "bash", "fish"}
READ_ONLY_SHELL_TOOLS = {"list_processes", "get_process_output"}
CONTROL_SHELL_TOOLS = {"control_bash_process", "control_pwsh_process"}
ASSIGNMENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=.*$")
GIT_WORD = re.compile(r"(?i)(?<![\w.-])git(?:\.exe)?(?![\w.-])")
RESET_WORD = re.compile(r"(?i)(?<![\w-])reset(?![\w-])")
POLICY_REASON = "git reset is disabled by repository policy."
NESTED_REASON = "Nested shell command contains git and reset tokens and cannot be safely validated."
UNCLOSED_REASON = "Shell command could not be tokenized safely: unclosed command substitution"


def reject(reason: str) -> None:
    print(f"Blocked: {reason}", file=sys.stderr)
    raise SystemExit(2)


def is_assignment(token: str) -> bool:
    return bool(ASSIGNMENT.fullmatch(token))


def executable_name(token: str) -> str:
    return token.rsplit("/", maxsplit=1)[-1]


def is_segment_boundary(token: str) -> bool:
    return token in SHELL_BOUNDARIES or token in WORD_BOUNDARIES


def split_segments(tokens: list[str]) -> list[list[str]]:
    segments: list[list[str]] = []
    current: list[str] = []
    for token in tokens:
        if is_segment_boundary(token):
            if current:
                segments.append(current)
                current = []
        else:
            current.append(token)
    if current:
        segments.append(current)
    return segments


def skip_redirection(segment: list[str], index: int) -> int | None:
    token = segment[index]
    if token in REDIRECTION_OPERATORS:
        return min(index + 2, len(segment))
    if token.isdigit() and index + 1 < len(segment) and segment[index + 1] in REDIRECTION_OPERATORS:
        return min(index + 3, len(segment))
    return None


def command_index(segment: list[str]) -> int | None:
    index = 0
    while index < len(segment):
        token = segment[index]
        redirection_end = skip_redirection(segment, index)
        if redirection_end is not None:
            index = redirection_end
            continue
        if token in SHELL_KEYWORDS or is_assignment(token):
            index += 1
            continue
        if token in COMMAND_WRAPPERS:
            index += 1
            while index < len(segment):
                wrapper_token = segment[index]
                if wrapper_token == "--":
                    index += 1
                    break
                if is_assignment(wrapper_token):
                    index += 1
                    continue
                if not wrapper_token.startswith("-"):
                    break
                index += 1
                if wrapper_token in {"-a", "-C", "-n", "-u", "--chdir", "--user"} and index < len(segment):
                    index += 1
            continue
        return index
    return None


def is_git_reset(segment: list[str]) -> bool:
    index = command_index(segment)
    if index is None or executable_name(segment[index]) not in {"git", "git.exe"}:
        return False

    index += 1
    while index < len(segment):
        token = segment[index]
        if token == "reset":
            return True
        if token == "--":
            return index + 1 < len(segment) and segment[index + 1] == "reset"
        if token in GIT_OPTIONS_WITH_VALUES:
            index += 2
            continue
        if token.startswith(("--exec-path=", "--git-dir=", "--namespace=", "--super-prefix=", "--work-tree=")):
            index += 1
            continue
        if token.startswith("-C") or token.startswith("-c"):
            index += 1
            continue
        if token.startswith("-"):
            index += 1
            continue
        return False
    return False


def command_index_pieces(command: list[str | tuple]) -> int | None:
    prefix: list[str] = []
    for piece in command:
        if not isinstance(piece, str):
            break
        prefix.append(piece)
    if len(prefix) == len(command):
        return command_index(prefix)
    probed = command_index([*prefix, "placeholder"])
    if probed is None or probed > len(prefix):
        return None
    return probed


def read_group(tokens: list[str], index: int) -> tuple[list[str], int, bool]:
    depth = 1
    inner: list[str] = []
    index += 1
    while index < len(tokens):
        token = tokens[index]
        if token == "(":
            depth += 1
            inner.append(token)
        elif token == ")":
            depth -= 1
            if depth == 0:
                return inner, index + 1, True
            inner.append(token)
        else:
            inner.append(token)
        index += 1
    return inner, index, False


def iter_commands(tokens: list[str]):
    index = 0
    while index < len(tokens):
        token = tokens[index]
        if token in COMMAND_SPLITS or token == ")":
            index += 1
            continue
        if token == "(":
            inner, index, closed = read_group(tokens, index)
            yield "group", inner, closed
            continue
        command: list[str | tuple] = []
        while index < len(tokens) and tokens[index] not in COMMAND_SPLITS and tokens[index] != ")":
            if tokens[index] == "(":
                inner, index, closed = read_group(tokens, index)
                command.append(("group", inner, closed))
                continue
            command.append(tokens[index])
            index += 1
        if command:
            yield "command", command, True


def piece_text(piece: str | tuple) -> str:
    if isinstance(piece, str):
        return piece
    _kind, inner, _closed = piece
    return " ".join(token for token in inner if isinstance(token, str))


def contains_git_and_reset_words(text: str) -> bool:
    return bool(GIT_WORD.search(text) and RESET_WORD.search(text))


def shell_dash_c_script(args: list[str | tuple]) -> str | None:
    index = 0
    while index < len(args):
        piece = args[index]
        if not isinstance(piece, str):
            return None
        if piece == "--" or piece in {"-o", "-O"}:
            if piece in {"-o", "-O"}:
                index += 2
                continue
            return None
        if piece == "-c":
            if index + 1 >= len(args):
                return None
            return piece_text(args[index + 1])
        if piece.startswith("-") and not piece.startswith("--") and "c" in piece[1:]:
            flags = piece[1:]
            after = flags[flags.find("c") + 1 :]
            if after:
                return after
            if index + 1 >= len(args):
                return None
            return piece_text(args[index + 1])
        if piece.startswith("-"):
            index += 1
            continue
        return None
    return None


def git_group_reason(command: list[str | tuple]) -> str | None:
    if not any(isinstance(piece, tuple) for piece in command):
        return None
    index = command_index_pieces(command)
    if index is None:
        return None
    name = command[index]
    if not isinstance(name, str) or executable_name(name) not in {"git", "git.exe"}:
        return None

    index += 1
    while index < len(command):
        piece = command[index]
        if isinstance(piece, tuple):
            _kind, inner, closed = piece
            if not closed:
                return UNCLOSED_REASON
            if any(token == "reset" for token in inner):
                return POLICY_REASON
            return None
        if piece == "reset":
            return POLICY_REASON
        if piece == "--":
            if index + 1 >= len(command):
                return None
            nxt = command[index + 1]
            if isinstance(nxt, tuple):
                _kind, inner, closed = nxt
                if not closed:
                    return UNCLOSED_REASON
                if any(token == "reset" for token in inner):
                    return POLICY_REASON
                return None
            return POLICY_REASON if nxt == "reset" else None
        if piece in GIT_OPTIONS_WITH_VALUES:
            index += 2
            continue
        if piece.startswith(("--exec-path=", "--git-dir=", "--namespace=", "--super-prefix=", "--work-tree=")):
            index += 1
            continue
        if piece.startswith("-C") or piece.startswith("-c"):
            index += 1
            continue
        if piece.startswith("-"):
            index += 1
            continue
        return None
    return None


def nested_shell_reason(command: list[str | tuple]) -> str | None:
    index = command_index_pieces(command)
    if index is None:
        return None
    name_piece = command[index]
    if not isinstance(name_piece, str):
        return None
    name = executable_name(name_piece)
    rest = command[index + 1 :]
    if name == "eval":
        text = " ".join(piece_text(part) for part in rest)
        return NESTED_REASON if contains_git_and_reset_words(text) else None
    if name in NESTED_SHELLS:
        script = shell_dash_c_script(rest)
        if script is not None and contains_git_and_reset_words(script):
            return NESTED_REASON
    return None


def extra_block_reason(tokens: list[str]) -> str | None:
    for kind, payload, _closed in iter_commands(tokens):
        if kind == "group":
            reason = extra_block_reason(payload)
            if reason is not None:
                return reason
            continue
        reason = git_group_reason(payload) or nested_shell_reason(payload)
        if reason is not None:
            return reason
        for piece in payload:
            if isinstance(piece, tuple):
                reason = extra_block_reason(piece[1])
                if reason is not None:
                    return reason
    return None


def is_powershell_command(tool_name: object) -> bool:
    return isinstance(tool_name, str) and tool_name.lower() in {"execute_pwsh", "powershell", "pwsh"}


def allows_missing_command(tool_name: object, tool_input: dict) -> bool:
    if not isinstance(tool_name, str):
        return False
    name = tool_name.lower()
    if name in READ_ONLY_SHELL_TOOLS:
        return True
    if name not in CONTROL_SHELL_TOOLS:
        return False
    action = tool_input.get("action")
    return isinstance(action, str) and action.lower() != "start"


try:
    payload = json.load(sys.stdin)
except (json.JSONDecodeError, OSError, UnicodeDecodeError) as error:
    reject(f"Hook input could not be parsed: {error}")

if not isinstance(payload, dict):
    reject("Hook input must be a JSON object.")

tool_input = payload.get("tool_input")
if not isinstance(tool_input, dict):
    reject("Hook input did not contain a readable shell command.")

command = tool_input.get("command")
if not isinstance(command, str) or not command:
    if allows_missing_command(payload.get("tool_name"), tool_input):
        raise SystemExit(0)
    reject("Hook input did not contain a readable shell command.")

if is_powershell_command(payload.get("tool_name")):
    if contains_git_and_reset_words(command):
        reject("PowerShell command contains git and reset tokens and cannot be safely validated.")
    raise SystemExit(0)

try:
    lexer = shlex.shlex(command, posix=True, punctuation_chars="();<>|&{}")
    lexer.commenters = ""
    lexer.whitespace_split = True
    tokens = list(lexer)
except ValueError as error:
    reject(f"Shell command could not be tokenized safely: {error}")

if any(is_git_reset(segment) for segment in split_segments(tokens)):
    reject(POLICY_REASON)

extra_reason = extra_block_reason(tokens)
if extra_reason is not None:
    reject(extra_reason)
