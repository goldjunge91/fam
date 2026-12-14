# Domain-Dokumente

Engineering-Skills lesen vor dem Erkunden die passenden Domänenquellen.

## Vor dem Erkunden

- `CONTEXT.md` im Repo-Root beschreibt Begriffe und Datenbesitz.
- Falls vorhanden, verweist `CONTEXT-MAP.md` auf einzelne Contexts.
- Lies passende ADRs in `docs/adr/`.
- In Multi-Context-Repos prüfe zusätzlich `src/<context>/docs/adr/`.
- Fehlende Dateien blockieren die Arbeit nicht.
- Schlage fehlende Dateien nicht vorab vor.
- `/domain-modeling` ergänzt sie, wenn Begriffe oder Entscheidungen geklärt werden.

## Begriffe verwenden

Nutze die Begriffe aus `CONTEXT.md`.
Falls ein Begriff fehlt, prüfe die Formulierung erneut.
Notiere eine echte Lücke für `/domain-modeling`.

## ADR-Konflikte

Zeige Widersprüche zu bestehenden ADRs klar auf.
Überschreibe keine Entscheidung stillschweigend.

## Layout

Dieses Repo nutzt einen Context:

```text
/
├── CONTEXT.md
├── docs/adr/
└── src/
```
