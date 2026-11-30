# Skills

My Claude Code skills and the rules they share.

| Path | What it is |
|---|---|
| `general-dev/` | `/general-dev`: develops a whole story in any language, from the story, design and API documents to verified code. Plans first, sends only code that departs from agreed patterns for review, verifies, and reviews once at the end. The base the language skills build on. |
| `flutter-dev/` | `/flutter-dev`: reads `general-dev` when it runs and adds the Flutter rules, the required architecture and `flutter-review`. |
| `typescript-dev/` | `/typescript-dev`: reads `general-dev` when it runs and adds the TypeScript and Node rules, package boundaries in monorepos, and the TypeScript checks. |
| `flutter-review/` | Reviews Flutter work (`style`, `functionality` or `both`) in a separate Opus agent: bugs, the layered architecture, and every written rule. |
| `audit/` | `/audit`: the same kind of check for a whole repo or folder, ranked. In Flutter projects it applies `flutter-review`'s Flutter rules. |
| `previous-mistakes/` | Mistakes caught in review, read by every skill: `general.md` for any language, `flutter.md` for Flutter and Dart, `typescript.md` for TypeScript and Node. |
| `tools/codebase-map.js` | Lists a project's top-level classes, functions and exports per folder, so a skill sees what already exists without searching. |

## How they fit together

- A language skill has everything `general-dev` has, plus its language's rules. `flutter-dev` loads `general-dev` at run time, so a general rule lives only in `general-dev`.
- Rules are read when a skill runs, not from memory: both mistakes files, every `*guideline*` file in `~/.claude/projects/*/memory/`, the project's own memory and its `CLAUDE.md`. A newly registered mistake applies straight away.
- A smaller solution is taken only when it keeps every feature and edge case of the bigger one; otherwise the plan or the user decides.

## Setup

The skills refer to `~/Projects/skills/...`, so clone this repo there. Claude Code looks for personal skills in `~/.claude/skills/`, so link each skill folder into it (Windows, no admin needed):

```powershell
foreach ($skill in 'general-dev', 'flutter-dev', 'typescript-dev', 'flutter-review', 'audit') {
  New-Item -ItemType Junction -Path "$HOME\.claude\skills\$skill" -Target "$HOME\Projects\skills\$skill"
}
```

In `~/.claude/CLAUDE.md`, point Claude at the mistakes files for everyday coding:

```markdown
`~/Projects/skills/previous-mistakes/` lists the mistakes registered across all projects: `general.md` applies to any code, `flutter.md` adds the Flutter and Dart ones, and `typescript.md` the TypeScript and Node ones. Read `general.md` before writing or reviewing code, plus `flutter.md` for Flutter code and `typescript.md` for TypeScript code. When someone corrects your work, add it to the right file there, as its "Adding a mistake" section says.
```

Optional: a hook in `~/.claude/settings.json` that reminds Claude to re-read the running skill after a compaction. It covers a Claude Code bug where resumed sessions lose skills at compaction ([anthropics/claude-code#94564](https://github.com/anthropics/claude-code/issues/94564)):

```json
"hooks": {
  "SessionStart": [{
    "matcher": "compact",
    "hooks": [{
      "type": "command",
      "command": "node",
      "args": ["-e", "console.log('Context was compacted. If a /flutter-dev, /typescript-dev or /general-dev story is in progress, re-read its SKILL.md in ~/Projects/skills/ (flutter-dev and typescript-dev also read general-dev/SKILL.md) and the previous-mistakes files it uses (general.md, plus flutter.md for Flutter or typescript.md for TypeScript) before you continue. Otherwise ignore this.')"],
      "timeout": 10
    }]
  }]
}
```

## Tests

```
node tools/codebase-map.test.js
```

## Credits

`tools/codebase-map.js` is adapted from [ponytail](https://github.com/DietrichGebert/ponytail) (MIT), which also inspired several of the review checks.
