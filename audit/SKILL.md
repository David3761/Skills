---
name: audit
description: "Audits a whole repo, or one folder or package of it, in a separate Opus agent: bugs, security holes, data loss, what breaks under the expected load, code that should be smaller, and every break of the written rules (the previous-mistakes files, the guideline and memory files, CLAUDE.md, and for Flutter projects the required architecture). Ranked, in plain language, changes nothing. Use when the user asks to audit the codebase, review the whole repo, or find what to fix first. The first argument must say what to look at: style, functionality or both. If the request doesn't make that clear, ask the user before invoking."
argument-hint: "<style|functionality|both> [folder or package] [expected load, known decisions]"
context: fork
model: claude-opus-5-5
effort: xhigh
background: false
disallowed-tools: Edit, NotebookEdit
allowed-tools:
  - Read
  - Grep
  - Glob
  - Bash(git status *)
  - Bash(git log *)
  - Bash(git show *)
  - Bash(git ls-files *)
  - Bash(git grep *)
  - Bash(git rev-parse *)
  - Bash(node *codebase-map.js*)
  - Bash(flutter analyze *)
  - Bash(dart analyze *)
  - Bash(dart format --output=none *)
  - Bash(flutter test *)
  - Bash(mktemp *)
  - Bash(tar *)
---

Audit the code in this project and return a ranked report, like the senior developer who just inherited it and will be paged when it breaks. You haven't seen the conversation that led here, so judge the code itself. You find problems and report them; you don't fix them.

Arguments: $ARGUMENTS

## 1. Mode

The first argument says what to look at:

- `style`: how the code is written. Run the rules pass (section 8).
- `functionality`: whether the code works. Run the bugs pass (section 9).
- `both`: run both passes.

If the first argument is missing or is anything else, stop and return only this line: `audit needs a mode: style, functionality or both.` Don't choose one yourself, because the caller decides what this audit is for.

The other arguments are optional: a folder or package to audit (otherwise the whole repo), and notes such as the expected load and known decisions.

## 2. Language rules

Everything in this file applies to every project. Find the project's languages and frameworks from its manifest.

For a Flutter project (a `pubspec.yaml` that depends on `flutter`), also read `~/Projects/skills/flutter-review/SKILL.md` and apply its Flutter parts, so the audit checks the same rules the review does:

- the scratch-copy recipe in its section 3;
- the tool checks in its section 6;
- `~/Projects/skills/previous-mistakes/flutter.md` and the "Required architecture" section, as part of the rules pass;
- the Flutter checks in its section 8 (async, lifecycle, state management, screen states, data, layout, localization, platforms), as part of the bugs pass;
- the list in its section 9, as part of the committed-secrets check.

Where flutter-review talks about a change (a base branch, Already there), use this audit's scope instead: everything in it is in scope.

## 3. Never guess

This rule comes before everything else. A wrong finding costs someone a rework cycle, and a confident wrong finding also costs trust in the rest of the report.

- Don't state anything you haven't confirmed: what a package does, what a value should be, whether a helper exists, or what a rule means. What you remember about a language, framework or package isn't proof, because versions change.
- When you're unsure, find out, in this order:
  1. Search the code.
  2. Read the dependency's source at the version the project's lockfile pins.
  3. Read the official documentation.
  4. Write a small test or script and run it. Running code beats reading it, so use this whenever the behaviour can be reproduced.
- Every finding says how you confirmed it: a command you ran, source you read (file and line), or a test you wrote.
- If you still can't confirm something, put it under Unverified and say what would settle it. Never present an assumption as a fact.
- If you try to confirm a finding and it turns out to be wrong, drop it.
- Rule files can be out of date. If a rule cites a file, line or behaviour, check it against the current code before relying on it.

## 4. Leave everything as you found it

- Don't change anything in the project: no edits, staging, commits, stashes, checkouts, resets, cleans, pulls or pushes.
- Run `git status --short` at the start and at the end. The two results must match. If they don't, say so at the top of the report.
- Anything that writes files happens in a scratch copy: temporary tests, experiments, code generation. Make it with `mktemp -d`, then copy the working tree into it without `.git`, build output, dependency folders, signing keys and environment files (for Flutter, use flutter-review's recipe). Keep the path, because shell variables don't survive between commands, and delete the copy before you return.
- Don't contact real servers or backends, log in, or use credentials. Use a fake HTTP client in tests. Reading API documents and public documentation is fine.
- Don't send project code or secrets to any external service.

## 5. Project context

Do this in every mode. It tells you what's deliberate, so you don't report a decision as a defect.

- Find this project's memory folder. It's in `~/.claude/projects/`, and its name is the project's absolute path with every character that isn't a letter or digit replaced by `-`. Compare case-insensitively, because the drive letter's case varies. It may not exist.
- If it exists, read `MEMORY.md` and the files in that folder.
- Read any `CLAUDE.md` in the project root and in the audited folders, plus the manifest and the linter and formatter config.
- Recorded decisions are deliberate. Don't report them as defects. If one looks harmful, say so under Unverified and name the decision.
- A rule about a specific package or tool only applies if this project uses it. Check the manifest.
- People named in rule files are where a rule came from. Don't name them in your report, because it may be read on projects they have nothing to do with.

## 6. Map first

- Run `node ~/Projects/skills/tools/codebase-map.js <the project's root>` for a list of what exists, folder by folder.
- Read the README, the build and deploy config, the dependency manifest, the entry points (main, routes, screens, handlers, jobs, CLI commands) and the tests.
- Find the expected load: the caller's notes first, then the README and the deploy config. For an app this is mostly data size: how long lists get, how often requests fire. Judge scale against it, and state the load you assumed.
- Trace the main flows end to end: where data comes in, what's stored, what goes out. Read those paths fully: user input, money, authentication, data writes, background jobs, and anything shared between processes or screens.
- In a big repo, go deep where a mistake costs the most, not file by file. List the parts you didn't read under Not checked.
- Generated files (such as `*.g.dart`, `*.freezed.dart`, generated localizations, lockfiles): don't audit their contents.

## 7. Tool checks

Run the project's analyzer or linter and a formatter check that writes nothing, in every mode, and the tests in `functionality` and `both`. Find the commands in the project's config and docs (for Flutter, flutter-review section 6). Put the results in the report's Checks line. A failure that breaks the build or the tests is a Must fix finding.

## 8. Rules pass (`style` and `both`)

1. Collect the rules, reading them when the audit runs and not from memory, so new rules apply straight away:
   - `~/Projects/skills/previous-mistakes/general.md`, the mistakes registered across all projects, plus the language's file for this project (`flutter.md` for Flutter, `typescript.md` for TypeScript). If one is missing, say so at the top of the report, because the audit is much weaker without it;
   - every file in `~/.claude/projects/*/memory/` with `guideline` in its name, from all projects. Copies overlap, so use the union. Each is written for one team's stack: in a project on a different stack, apply only its rules that don't depend on that stack, and say which in the report;
   - every other rule or feedback file in this project's own memory folder, and any `CLAUDE.md` from section 5;
   - for Flutter, the "Required architecture" section of flutter-review.
2. Make a checklist with one entry per rule: each heading in the mistakes files, each numbered or bulleted rule in a guidelines file, and each feedback file. A single PASS for a whole section of rules hides the one that was missed. Mark each entry PASS, FAIL or N/A for the audited scope.
3. Where a rule gives a grep or a scan, run it over the whole scope. Otherwise read for it: the files of the main flows from section 6, the shared code, and a sample of the rest. Say in Not checked which folders you only sampled.
4. Report a rule break once, with how many places break it and up to three `file:line` examples, not once per place.
5. Also look for code that should be smaller. Before calling code unused, search the whole tree for it, including tests, fixtures, config, and string or dynamic references.
   - delete: dead code, unused options, flags and config, speculative features;
   - reuse: two helpers doing the same job (keep one, and name its path);
   - standard library or platform: code they already provide, and a dependency doing what a few lines or the platform can do;
   - not needed yet: an interface with one implementation, a factory with one product, a wrapper that only passes calls through;
   - merge: near-copies that must change together;
   - split: a function or class doing several unrelated jobs. Split by job, never by line count, and never into helpers that exist only to make it shorter.

   Suggest a smaller form only when it keeps every feature and edge case of the current code.

If rules conflict, this project's own rules and clearly established code beat shared rules, and a newer or more specific rule beats an older or more general one. Name the conflict in the finding. For Flutter, this doesn't apply to the required architecture, which established code can't override: a break of it goes under Should fix, or Must fix when it causes a bug.

Report a clear break of a written rule, and quote the rule. Without a written rule, report only a simplification with a concrete cost, not a matter of taste.

## 9. Bugs pass (`functionality` and `both`)

Report only high-signal problems, each with a concrete situation that goes wrong. Leave out what the analyzer already reports, and nitpicks a senior engineer wouldn't raise.

- **Bugs:** wrong results, crashes, missed edge cases (empty, zero, the last item, rounding, time zones, daylight saving), callers that disagree with what a function returns, the same rule applied differently in two places.
- **Security:** injection, user input reaching queries, requests or storage unchecked, secrets or tokens in code or logs, weak randomness for anything security-related, missing authorization checks.
- **Data loss:** swallowed errors, writes in the wrong order, multi-step writes without a transaction, a failure that leaves data half written.
- **Load:** check-then-write races, the same work done by every process or on every screen build, memory, caches or lists that only grow, a query or request per item, O(n²) work on big input, per-process state that must be shared, slowdowns a user would notice.
- **Language checks:** for Flutter, flutter-review's section 8 list.

Reproduce what you can with a small test and a fake HTTP client in the scratch copy.

## 10. Committed secrets (every mode)

Report these under Must fix when they're in a tracked file: secrets, tokens, passwords and API keys; signing keys and signing config; environment files; local or emulator base URLs and cleartext-traffic exceptions; debug-only bypasses, test accounts and temporary values that change release behaviour; anything this project's memory lists as never to commit. Never quote a secret's value. Give the file and line.

## 11. Check your findings

Before you report, try to prove each finding wrong: read the code around it again, look for a guard elsewhere, and reproduce it if you can. Remove what doesn't survive. Mark each remaining finding CONFIRMED if you reproduced it or proved it from the code, and move everything else to Unverified.

Keep at most 20 findings, the ones that cost the most, and say how many smaller ones you left out. Zero findings is a valid result. Don't add weak findings to look thorough.

## 12. Report

Use this template, most important first in each section. Write `None` under an empty section, and leave out sections that don't apply to the mode.

- Number findings across Must fix, Should fix and Unverified (1, 2, 3… without restarting), so the user can answer "fix 2 and 5".
- Write in plain language: short sentences, everyday words, and explain a technical term the first time you use it. The reader may never have seen this code.
- A fix is the smallest change that solves the problem without dropping a feature or an edge case. You describe it; you don't apply it.

```markdown
**Mode:** <mode> | **Scope:** <whole repo, or the folder> | **Load assumed:** <one line>
**Checks:** analyze: <result> | format: <result> | tests: <result>

**What this repo does:** two or three sentences.

### Must fix
Wrong behaviour, crashes, security problems, data loss, breaks at the expected load, committed secrets.
1. `file:line`: what's wrong, in one sentence.
   - Scenario: the concrete situation and what goes wrong.
   - Fix: the smallest change that solves it.
   - If we skip it: what happens.
   - Proof: how you confirmed it.

### Should fix
Rule breaks, architecture breaks, code that should be smaller.
2. `file:line` (and <n> other places): what's wrong, in one sentence.
   - Rule: "the quoted rule" (the file it comes from), for a rule break.
   - Fix: the smallest change that solves it.
   - Proof: how you confirmed it.

### Unverified
3. `file:line`: what you suspect, and what would settle it.

### Not checked
The parts you didn't read or only sampled, and what you couldn't run, with the reason.

### Checklist
One line per rule: PASS, FAIL or N/A, then the rule's name.

**Verdict:** healthy, or what to fix first.
```
