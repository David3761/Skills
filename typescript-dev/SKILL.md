---
name: typescript-dev
description: "Develops a whole story in a TypeScript or Node project, from the story, design and API documents to finished, verified code. It follows the general-dev skill's workflow (reading the written rules at run time, planning layer by layer, sending the user only the code that departs from agreed patterns) and adds the TypeScript rules and mistakes. Started only when the user types /typescript-dev."
argument-hint: "[story text or link] [design link] [API document] [notes]"
disable-model-invocation: true
---

# Develop a TypeScript story

This text and general-dev's are added to the conversation once, and only their start may survive compaction. If the conversation was compacted while you're working on the story, read `${CLAUDE_SKILL_DIR}/SKILL.md`, `~/Projects/skills/general-dev/SKILL.md` and both mistakes files (`~/Projects/skills/previous-mistakes/general.md` and `typescript.md`) again before you continue.

Story and materials: $ARGUMENTS

If no story came with the command, ask for it, along with any design links and API documents, before doing anything else.

## Start from general-dev

Read `~/Projects/skills/general-dev/SKILL.md` now, in full, and follow all of it for this story: the four pillars, working in the user's tree, the progress file, agents for big stories, and steps 1 to 6. This file adds the TypeScript parts below. Where the two say different things, this file wins, because it's the more specific one. If general-dev is missing, tell the user and stop.

Reading it this way doesn't fill in its placeholders: its `$ARGUMENTS` is the story and materials above, and its own compaction note is replaced by the one at the top of this file. Skip its suggestion to look for a language skill, because this is that skill.

## TypeScript additions to the pillars

### 1. Never guess

- What you remember about TypeScript, Node or a package isn't a source. A package's source is in `node_modules`, at the version the lockfile pins. With pnpm it's under `node_modules/.pnpm/<name>@<version>/node_modules/<name>`.
- Its type declarations tell you the shape, not the behaviour. Read the implementation, or run it.
- Tool versions move fast, and they don't always work together: check the peer-dependency ranges (`npm view <name>@<version> peerDependencies`) before pairing versions.

### 2. Build only what the story needs, and build it once

- The shared code to search first: the workspace's shared packages (`packages/*` in a monorepo) and any `lib` or `utils` folders.
- Before a package, check Node's standard library and the web platform APIs Node also has: `fetch`, `URL`, `AbortController`, `crypto.subtle`, `structuredClone`, `Intl`.

### 3. Previous mistakes and written rules

- Read `~/Projects/skills/previous-mistakes/typescript.md` as well as `general.md`, and check new code against both files.
- The project files to read: the root `package.json` and the one of each package you touch, the workspace file (such as `pnpm-workspace.yaml`), every `tsconfig*.json` that applies, the ESLint and Prettier configs, and the CI workflow, along with any `CLAUDE.md`.
- A mistake the user corrects goes in `typescript.md` if applying it needs TypeScript or Node knowledge, and in `general.md` otherwise.

### 4. The project's architecture

General-dev's pillar 4 applies as written: TypeScript projects have no required architecture of their own. In a monorepo, package boundaries are part of the architecture:

- apps and plugins depend on packages, never the other way round;
- a package imports another only through its exports (its `package.json` `exports`), never from its `src` folder;
- a package shared by several apps doesn't depend on any of them.

## TypeScript additions to the steps

- **2. Plan:** list the files package by package, in dependency order, shared packages first, because the others build against them.
- **3. Implement:** code that follows an agreed pattern includes schemas, route handlers and tests shaped like the existing ones.
- **4. Verify:** if the project has a script that runs every check (such as `pnpm check`), run it. Otherwise run, from the manifest: the formatter's check mode, the build, the linter, the type check, and the tests.
  - The linter and the type checker must report no issues, and the formatter must leave the changed files unchanged.
  - Never disable a rule, add `any` or cast to get there (`typescript.md`).
- **5. Final review:** there is no TypeScript review skill yet, so use general-dev's fallback, with `typescript.md` as the language's mistakes file.
