# Issue-Tracker: Beads

Engineering-Aufgaben liegen in Beads. Nutze `bd` als Schnittstelle und folge `AGENTS.md`.
GitHub-Pull-Requests sind keine automatische Anfragefläche für `/triage`.

## Arbeitsablauf

- Kontext laden: `bd prime`.
- Arbeit finden: `bd ready` und `bd list --status=open`.
- Ticket prüfen: `bd show <id>`. Kommentare liest du mit `bd comments <id>`.
- Ticket übernehmen: `bd update <id> --claim --actor <agent-name>`.
- Ticket erstellen: `bd create "<titel>" --description="<grund und ziel>" --type=task --priority=2 --assignee <agent-name> --actor <agent-name>`.
- Label hinzufügen: `bd label add <id> <label> --actor <agent-name>`.
- Kommentar hinzufügen: `bd comment <id> "<text>" --actor <agent-name>`.
- Ticket schließen: `bd close <id> --reason="<grund>" --actor <agent-name>`.

Jede Agentenmutation nutzt den Agent-Namen als Actor.
Jeder neue Bead erhält den Agenten als Assignee.
`AGENTS.md` enthält die vollständigen Regeln.

## Triage

- Triage-Art `bug` entspricht Beads `type=bug`.
- Triage-Art `enhancement` entspricht Beads `type=feature`.
- Der Triagestatus kommt aus `docs/agents/triage-labels.md`.
- Kommentare von `/triage` beginnen mit dem KI-Hinweis aus dem Triage-Skill.
- Wenn ein Skill ein Ticket veröffentlichen soll, erstelle einen Bead.
- Wenn ein Skill ein Ticket abrufen soll, nutze `bd show <id>`.
