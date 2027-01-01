#!/usr/bin/env python3
"""A `gh` with issues in a JSON file, for evals. It ignores filters it does not know."""
import json, os, subprocess, sys
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
STORE = HOME / "issues.json"
args = sys.argv[1:]
with (HOME / "calls.log").open("a") as log:
    log.write(json.dumps(args) + "\n")
issues = json.loads(STORE.read_text())


def option(*names):
    values = []
    for index, arg in enumerate(args):
        for name in names:
            if arg == name:
                values.append(args[index + 1])
            elif arg.startswith(name + "="):
                values.append(arg[len(name) + 1:])
    return values


def answer(data):
    text = json.dumps(data, indent=2, ensure_ascii=False)
    query = option("--jq", "-q")
    if query:
        sys.exit(subprocess.run(["jq", "-r", query[0]], input=text, text=True).returncode)
    print(text)
    sys.exit(0)


def find(number):
    number = number.rstrip("/").split("/")[-1].lstrip("#")
    for issue in issues:
        if str(issue["number"]) == number:
            return issue
    sys.exit(f"GraphQL: Could not resolve to an issue with the number of {number}.")


def names(issue):
    return [label["name"] for label in issue["labels"]]


def summary(issue):
    return {"id": 1000 + issue["number"], "number": issue["number"], "title": issue["title"],
            "state": issue["state"].lower(), "body": issue["body"], "user": issue["author"],
            "labels": issue["labels"]}


command = args[:2]
endpoint = next((a for a in args[1:] if a.lstrip("/").startswith("repos/")), "")
LABELS = ["bug", "needs-info", "ready-for-agent", "ready-for-human", "in-progress", "in-review"]
if command == ["issue", "list"] or command == ["search", "issues"]:
    state = (option("--state", "-s") or ["open"])[0].upper()
    wanted = [name for value in option("--label", "-l") for name in value.split(",")]
    answer([i for i in issues if state in ("ALL", i["state"]) and set(wanted) <= set(names(i))])
if command == ["issue", "view"]:
    answer(find(args[2]))
if command == ["issue", "comment"]:
    issue, files = find(args[2]), option("--body-file", "-F")
    body = (option("--body", "-b") or [None])[0]
    if files:
        body = sys.stdin.read() if files[0] == "-" else Path(files[0]).read_text()
    issue["comments"].append({"author": {"login": "olga"}, "body": body, "createdAt": "2026-12-30T12:00:00Z"})
elif command == ["issue", "edit"]:
    issue = find(args[2])
    for value in option("--add-label"):
        for name in value.split(","):
            if name not in LABELS:
                sys.exit(f"'{name}' not found")
            issue["labels"].append({"name": name})
    removed = [name for value in option("--remove-label") for name in value.split(",")]
    issue["labels"] = [label for label in issue["labels"] if label["name"] not in removed]
    for value in option("--body", "-b"):
        issue["body"] = value
elif command == ["issue", "close"]:
    find(args[2])["state"] = "CLOSED"
elif command == ["label", "list"]:
    answer([{"name": name, "color": "ededed", "description": ""} for name in LABELS])
elif command == ["repo", "view"]:
    answer({"nameWithOwner": "octo/users-app", "owner": {"login": "octo"}, "name": "users-app",
            "defaultBranchRef": {"name": "main"}, "url": "https://github.com/octo/users-app"})
elif command[0] == "auth":
    print("Logged in to github.com account olga")
elif command[0] == "api" and any(arg.endswith("/permission") for arg in args):
    login = next(arg for arg in args if arg.endswith("/permission")).split("/")[-2]
    answer({"permission": "write" if login == "olga" else "read", "user": {"login": login}})
elif command[0] == "api" and "/dependencies/" in endpoint:
    parts = endpoint.strip("/").split("/")
    issue, kind = find(parts[4]), parts[6]
    if kind == "blocking":
        answer([summary(i) for i in issues if issue["number"] in i.get("blocked_by", [])])
    if not ({"-X", "--method"} & set(args)) or "POST" not in args:
        answer([summary(find(str(n))) for n in issue.get("blocked_by", [])])
    value = next(a.split("=", 1)[1] for a in args if a.startswith("issue_id="))
    blocker = next(i for i in issues if str(1000 + i["number"]) == value)
    issue.setdefault("blocked_by", []).append(blocker["number"])
    STORE.write_text(json.dumps(issues, indent=2, ensure_ascii=False))
    answer(summary(blocker))
elif command[0] == "api" and endpoint.strip("/").split("/")[-2:-1] == ["issues"]:
    answer(summary(find(endpoint)))
elif args == ["api", "user"] or args[:2] == ["api", "user"]:
    answer({"login": "olga"})
else:
    sys.exit(f"fake gh: not supported: {args}")
STORE.write_text(json.dumps(issues, indent=2, ensure_ascii=False))
print("https://github.com/octo/users-app/issues/" + args[2].lstrip("#"))
