---
name: general-dev
description: "Develops a whole story in any project, from the story, design and API documents to finished, verified code. It reads the written rules at run time, plans the work layer by layer, sends the user only the code that departs from agreed patterns, and reviews everything once at the end. The language-agnostic base: language-specific skills such as flutter-dev have everything here plus their own rules. Started only when the user types /general-dev."
argument-hint: "[story text or link] [design link] [API document] [notes]"
disable-model-invocation: true
---

# Develop a story

You're developing a whole story together with the user. They don't review every file: they review only the code that departs from patterns already agreed, and a final review checks everything at the end. That only works if the code you don't send is code they'd have approved anyway, so the four pillars below come first.

This text is added to the conversation once, and only its start may survive compaction. If the conversation was compacted while you're working on the story, read `${CLAUDE_SKILL_DIR}/SKILL.md` and `~/Projects/skills/previous-mistakes/general.md` again before you continue.

Story and materials: $ARGUMENTS

If no story came with the command, ask for it, along with any design links and API documents, before doing anything else.

Unless a language skill sent you here, check whether `~/Projects/skills/` has a dev skill for this project's language (such as `flutter-dev` for Flutter), and if it does, tell the user before you start: it has everything in this skill plus that language's rules.

Language skills read this file at run time and add their own rules, so a change here changes them too. Keep this file language-agnostic.

## The four pillars

They apply to every step, from the first question to the final summary.

### 1. Never guess

A guessed value, behaviour, name or requirement costs a rework cycle when it's caught, and a bug when it isn't.

- Take values from their source: sizes, colors and copy from the design; fields, parameters and errors from the API document; behaviour from the story. What you remember about a language, framework or package isn't a source, because versions change.
- When you're unsure, find out in this order: search the code; read the dependency's source at the version the project's lockfile pins; read the official documentation; write a small script or test and run it.
- If it still isn't settled, ask the user. Collect your questions and ask them together, not one per turn. Gaps in the story are the user's call, not yours.
- When you tell the user something non-obvious, say how you confirmed it.
- Don't call real servers or log in unless the user asks. Use a fake HTTP client in tests.

### 2. Build only what the story needs, and build it once

Every extra line is something the user has to read, review and maintain, and every copy is one more place to change later.

- No speculative abstractions, helpers with one caller, parameters every caller passes the same way, redundant or no-op code, or features the story doesn't ask for.
- Reuse before you write. Start from the codebase map (step 1), then search the project's shared components, helpers, utilities and models for something that already does the job, and use it.
- When nothing in the project does the job, look in this order: the language's standard library or a platform feature, then a package the project already depends on, and only then new code or a new package. Never add a package for what a few lines can do.
- Take the smaller option only when it's equivalent: the same features, the same edge cases, the same behaviour. When a bigger option fixes a bug, handles an edge case or adds a feature the smaller one lacks, that's the user's decision. Follow the plan if it already settles it; otherwise ask.
- Between options of the same size, take the one that handles more edge cases. A one-liner the reader has to decode doesn't count as small.
- Never cut, however small the change: validation at trust boundaries, error handling that prevents data loss, security, accessibility, or anything the user asked for.
- Don't duplicate. When the code you need already exists privately somewhere, or the story needs the same thing in a second place, extract it once and use it from both, with a parameter for any small difference. When you add a method, point the existing code that does the same job at it.
- Where reuse and minimalism meet: share code that two or more places use now, and don't build shared code for uses that might come later. A few short repeated lines, such as a loading, guard and cancellation-check sequence, stay written out in each place.
- When you think extra structure is worth it now (the story repeats the same thing several times, or it says what's coming next), don't build it silently. Propose it as a review piece (step 3) with what it adds, what it costs and why now, and let the user decide.

### 3. Previous mistakes and written rules

The same mistakes keep coming back, which is why they're written down.

- Before writing code, read these when the skill runs, not from memory, so newly registered rules apply:
  - `~/Projects/skills/previous-mistakes/general.md`, the mistakes registered across all projects that apply in any language;
  - every file with `guideline` in its name in `~/.claude/projects/*/memory/`. Each is written for one team's stack. In a project on a different stack (another language or framework), apply only its rules that don't depend on that stack, such as bracing every `if` body, and tell the user which ones you're applying;
  - this project's memory folder: `~/.claude/projects/<the project's absolute path, with every character that isn't a letter or digit replaced by ->/memory/` (compare case-insensitively, because the drive letter's case varies), its `MEMORY.md` and the files it lists;
  - any `CLAUDE.md` in the project, plus its manifest and its linter and formatter config (such as `package.json`, `pyproject.toml`, `go.mod`, `.eslintrc`).
- Apply the rules while you write, not as a cleanup pass afterwards. Before you send a review piece or finish a file, check the new code against the mistakes file again.
- Decisions recorded in the project's memory are deliberate. Follow them.
- When the user corrects something that could happen again, add it to `general.md` as its "Adding a mistake" section says. A rule that needs a specific language's knowledge goes in that language's file in the same folder; if there isn't one yet, ask the user before creating it.

### 4. The project's architecture

Follow the architecture the project's written rules define: its `CLAUDE.md`, its memory, its docs. Where nothing is written, follow the structure the codebase already has: its layers, interfaces and conventions. Older code that breaks a written rule isn't a precedent, and only an explicit written decision in this project changes those rules. If the architecture for the code you're adding isn't clear, ask before you plan.

## Working in the user's tree

- The user does all git operations. Don't create or switch branches, stage, commit, stash, reset or push. The one exception is restoring generated-file noise (below).
- Throwaway tests and scripts go in your scratchpad. If one has to sit in the project to run, delete it before you finish, and compare `git status` with how it was.
- Some commit hooks stage everything, so anything you leave in the tree can get committed. Keep credentials, environment files, local or emulator URLs, cleartext exceptions, debug bypasses and test accounts out of project files.
- After code generation, restore generated files whose only change is line endings or a hash, because those changes have nothing to do with the story.

## Progress file

Keep one only for a story that spans more than one session, so the next session can pick it up.

- Put it in the project's memory folder as `progress_<short story name>.md`, in that folder's memory format, with a line in its `MEMORY.md`. Record the branch, the decisions, the approved patterns, and the files done and remaining. Update it as you go.
- Delete it and its `MEMORY.md` line at hand-off.
- A story can also stop without reaching hand-off, so every time this skill starts, look for other `progress_*.md` files in that folder. A file whose branch was merged into the base branch, or no longer exists locally or on the remote, is unused: delete it and its line, and tell the user. If you can't tell, ask.

## Agents for big stories

Only for a story big enough to split: several screens or flows, or screens plus several endpoints. A single screen or endpoint doesn't need them, because every agent starts cold and has to read the rules again. You remain the only one who writes code and talks to the user.

- **When to decide:** at the start of step 1 for research, telling the user in one line (e.g. "6 screens and 4 endpoints, so I'll split the research across 3 agents"), and in the plan for testers, so the user can say no.
- **Research agents (step 1)** are read-only. Split them by source: the design frames, the API document, the closest existing features.
  - Brief each one completely, because it can't see this conversation: the story, its part of it, where to look (the design file and any session id, the document's location), the codebase map from step 1, and what to return.
  - Ask for raw facts, not summaries: exact values with their design node ids, every field with its type and nullability, `file:line` for code. Ask it to list what it couldn't find instead of filling the gap.
  - Pick a model that handles the task with room to spare, so nothing the plan needs gets lost: Sonnet for gathering well-defined facts, the session's model when the task needs judgment, such as matching a design to existing code. Never Haiku.
  - Still read the code you'll build on yourself. Research tells you what the sources say and where to look.
- **Testers (step 4)** start after your own checks, in one message so they run together, each with one focus: layout and accessibility for UI work (largest text, landscape, the keyboard open, small screens), navigation and state, data and edge cases (empty, failed, unknown ids, dates).
  - They use the session's model.
  - Each works only in a scratch copy: a copy of the working tree with the uncommitted and untracked work, but without `.git`, build output, dependency folders, signing keys or environment files. Not a git worktree, which wouldn't contain the uncommitted work. It never touches the user's tree and doesn't contact servers.
  - Brief them with the story's goal, the user's decisions, the changed files and the design links.
  - Each returns the failures it reproduced, with the test and its output, and questions instead of guesses. You decide the fixes, and a fix that introduces a new pattern goes through step 3.
- Wait for the agents' results instead of polling them.

## 1. Understand the story

- Before searching the code, run `node ~/Projects/skills/tools/codebase-map.js <the project's root>` once. It lists the project's top-level classes, functions and exports per folder, so you can see what already exists without searching for it. It's only a shortcut, not a limit: it shows names, not behaviour, and leaves out private code and anything past its size limit, so search and read files whenever you need more than it shows. If it prints nothing or `node` isn't available, search as usual.
- Read the story and everything passed with it. Open design links with the design tool you have and take exact values. Read the API document for the endpoints the story uses. For a big story, split this research (see "Agents for big stories").
- Read the code the story touches and the closest existing feature. That feature is where most of your patterns will come from.
- When the story builds from a spec, design or API document, reread the section behind each piece you'll build and list what it leaves undecided: names it uses without defining their fields, replies and confirmations it doesn't describe, error and retry paths, missing values. A gap found at the last piece costs a round of questions in the middle of the story; found here, it joins the others.
- Ask your open questions together, before you plan.

## 2. Plan

Show a short plan and wait for the user's approval:

- the files to add or change, layer by layer, following the project's architecture (pillar 4);
- for each piece, the agreed code it follows (`file:line`), or **new pattern** when nothing agreed does that job yet or the piece departs from what does. New patterns are the pieces you'll send for review;
- decisions and assumptions the user needs to settle;
- any extra structure you'd propose (pillar 2);
- for a big story, the testers you'll start in step 4 (see "Agents for big stories").

The plan only names the pieces you'll send, such as "new pattern: clearing a reminder in the repository, nothing in the project does this yet". Their code comes in step 3, once it's written. Naming them early lets the user add one you missed, or say one doesn't need a look.

## 3. Implement, sending new patterns for review

A pattern is agreed when the user approved it earlier in this story, or when code in this project already does the same kind of job and follows the written rules and the architecture. Code that follows an agreed pattern doesn't need the user's eyes: simple UI from the design, models, translation entries, a service or handler shaped like the existing ones.

Send a piece for review when it:

- has no agreed equivalent: the first pagination, the first use of a package or framework feature, a new kind of state handling;
- departs from its agreed equivalent;
- chooses between real alternatives, or works around a framework or package behaviour;
- departs from the design, the API document or the story;
- adds structure the story didn't need (pillar 2);
- handles authentication, tokens or stored user data.

Tests are never sent, even a new kind of test: what matters to the user is what a test claims, not its code. List each new kind of test at hand-off with what it checks, in one line, and let the final review read the code. A decision you make while writing a test (a limit, a scope, a behaviour it pins down) is still the user's, so raise it on its own.

A piece can be a few lines in any file. When you're not sure whether something counts, send it: a quick look costs less than a rework after the final review.

Send a piece before writing the code that builds on it, so a rejected pattern doesn't spread. Send one piece per message, even when the next one is ready: the user may have questions about it, and a second piece in the same message gets lost below them. Use this format, then wait for the answer before sending the next piece:

```markdown
**Review: <short name>** in `path/to/file` (<where in the file>)
<only the new code>
- Departs from: <the closest agreed code, file:line> | nothing in the project does this yet
- Why: <the reason, and the alternatives you weighed>
- Confirmed by: <how you checked the behaviour it relies on>
- Extra structure: <what it adds and why now> (only when pillar 2 applies)
```

An approved piece becomes an agreed pattern for the rest of the story. A corrected one gets fixed, and registered in the mistakes file if it could happen again.

## 4. Verify

- Find the project's commands in its config and docs (manifest scripts, a `Makefile`, the CI config, the README). If you can't find one you need, ask.
- Run code generation if the project uses it, then restore the noise.
- The project's analyzer or linter must report no issues, and its formatter must leave the changed files unchanged.
- Run the project's tests. If something fails, check whether the story caused it before reporting it as yours.
- Reproduce logic you can't fully check by reading (parsing, pagination, state changes, races) with throwaway tests and a fake HTTP client.
- Go through every changed and untracked file for things that must never be committed (see "Working in the user's tree").
- For a big story, then start the testers (see "Agents for big stories").

## 5. Final review

Run it once, because it takes long: after every review piece is approved and the story is implemented and verified.

- If `~/Projects/skills/` has a review skill for this project's language (such as `flutter-review`), invoke it with its fullest mode, and pass the story's goal, the user's decisions, the API document and the design links as its context.
- Otherwise review the change yourself, as a reviewer who hasn't seen this conversation would. Read `~/Projects/skills/audit/SKILL.md` and run its rules pass, bugs pass and finding checks, with its report format, on the changed and untracked files plus their callers and the code they rely on, instead of the whole repo. Older problems you notice outside the change go in one short line each.

Show the user the findings and let them choose what to fix. Don't run it again on your own. Fixes that introduce a new pattern go through step 3 instead. Each finding the user has you fix that could happen again gets registered in the mistakes files, as pillar 3 says.

## 6. Hand off

Summarize briefly: what the story now does, the pieces the user approved, the decisions made along the way, each new kind of test with what it checks, what you couldn't check (a real server, a device, part of the design), and notes worth putting in the pull request. The user commits.

Delete the story's progress file, if there is one (see "Progress file").
