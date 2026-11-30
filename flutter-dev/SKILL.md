---
name: flutter-dev
description: "Develops a whole story in a Flutter project, from the story, design and API documents to finished, reviewed code. It follows the general-dev skill's workflow (reading the written rules at run time, planning layer by layer, sending the user only the code that departs from agreed patterns) and adds the Flutter rules, the Flutter mistakes and the required architecture, then runs flutter-review once the pieces are approved. Use it only when the user asks for it, by typing /flutter-dev or by asking for the flutter-dev skill."
argument-hint: "[story text or link] [design link] [API document] [notes]"
disable-model-invocation: false
---

# Develop a Flutter story

This text and general-dev's are added to the conversation once, and only their start may survive compaction. If the conversation was compacted while you're working on the story, read `${CLAUDE_SKILL_DIR}/SKILL.md`, `~/Projects/skills/general-dev/SKILL.md` and both mistakes files (`~/Projects/skills/previous-mistakes/general.md` and `flutter.md`) again before you continue.

Story and materials: $ARGUMENTS

If no story came with the command, ask for it, along with any design links and API documents, before doing anything else.

## Start from general-dev

Read `~/Projects/skills/general-dev/SKILL.md` now, in full, and follow all of it for this story: the four pillars, working in the user's tree, the progress file, agents for big stories, and steps 1 to 6. This file adds the Flutter parts below. Where the two say different things, this file wins, because it's the more specific one. If general-dev is missing, tell the user and stop.

Reading it this way doesn't fill in its placeholders: its `$ARGUMENTS` is the story and materials above, and its own compaction note is replaced by the one at the top of this file. Skip its suggestion to look for a language skill, because this is that skill.

## Flutter additions to the pillars

### 1. Never guess

- What you remember about Flutter or a package isn't a source. A package's source is in the pub cache, at the version in `pubspec.lock`.

### 2. Build only what the story needs, and build it once

- The shared code to search first: the project's shared widgets, helpers, extensions and models.
- The short sequence that stays written out in each place is typically the loading, guard and `ref.mounted` steps.

### 3. Previous mistakes and written rules

- Read `~/Projects/skills/previous-mistakes/flutter.md` as well as `general.md`, and check new code against both files.
- The project files to read are `pubspec.yaml` and `analysis_options.yaml`, along with any `CLAUDE.md`.
- A mistake the user corrects goes in `flutter.md` if applying it needs Flutter or Dart knowledge, and in `general.md` otherwise.

### 4. The agreed architecture

This replaces general-dev's pillar 4. Follow the layers in the "Required architecture" section of `~/Projects/skills/flutter-review/SKILL.md`. Read them there, so you build to the same definition the reviewer checks. Older code that breaks those layers isn't a precedent, and only an explicit written decision in this project changes them. If that file is missing, tell the user before you plan.

## Flutter additions to the agents

- **Research agents:** for designs in Figma, brief them with the Figma file key and session id.
- **Testers:** make each one's scratch copy as in section 3 of `~/Projects/skills/flutter-review/SKILL.md`. Tell them to load the app's fonts in widget tests, because the default test font draws every character as a square and reports overflows that don't exist.

## Flutter additions to the steps

- **2. Plan:** the layers are API service, repository, state, widgets and localization.
- **3. Implement:** code that follows an agreed pattern includes localization entries and a provider shaped like the existing ones.
- **4. Verify:** use these commands.
  - Code generation: `dart run build_runner build -d` when `pubspec.yaml` has `build_runner`, and `flutter gen-l10n` when `l10n.yaml` exists. Then restore the noise.
  - `flutter analyze` must report no issues, and `dart format` must leave the changed files unchanged.
  - `flutter test`.
- **5. Final review:** always invoke the `flutter-review` skill with mode `both`, and pass the story's goal, the user's decisions, the API document and the design links as its context. General-dev's fallback of reviewing the change yourself doesn't apply.
