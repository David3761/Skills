# Previous mistakes: general

Mistakes registered across all projects that apply in any language or stack: review comments and corrections, each one something that was shipped and then called out. Read this before writing or reviewing code in any project, and don't repeat them. Language-specific skills read this file too, plus their own file (Flutter: `flutter.md` in this folder).

Many examples are written in Dart because the rule was first caught in Flutter work; apply the rule in the language you're using.

## Adding a mistake

When someone corrects your work, or a review flags something that could happen again, add it to this folder rather than to the project's memory, so every project benefits.

- Pick the file: here when the rule can be applied without knowing a specific language or framework; otherwise that language's file (`flutter.md` for Flutter and Dart). A general rule caught in Flutter work still goes here, with its Dart example.
- Check both files for an existing section first. Update it instead of adding a duplicate, and note when a newer rule replaces an older one.
- Use this shape: `## The rule`, then `**Why:**` with what happened, then `**How to apply:**`.
- Don't name people. Describe what happened to the code instead ("a hand-built copy was flagged in review").
- Keep each entry short. These files are read in full before every task, and they only grow.
  - **Why:** one or two sentences: what went wrong and why it matters.
  - **How to apply:** the rule in its concrete form, with its exact conditions and exceptions. Add a short Bad/Good example only when the rule is easier to show than to describe.
  - Cut anything that doesn't change how the rule is applied, such as the backstory, every place it happened, or the same point repeated in other words. Never cut the reason, a condition or an exception, because then the rule gets misapplied.
- When updating a section, tighten it the same way instead of adding to it.
- Keep project-only values, such as URLs and account names, in that project's memory.

## Don't leave comments in code that talk to the reader of the chat

**Why:** Registered on non-Flutter projects; applies everywhere. Source code is a production artifact, so asides like "swap this later" and tutorial-style comment blocks in stub files were rejected.

**How to apply:** "Here's what I did" and "do this later" notes go in the chat reply. In code, write only docs that describe the symbol itself. Config and env files stay bare, with no per-variable comments.

## Prefer plain domain nouns over decorative names

**Why:** Names like `_PhotoStrip` or `isPristine` make the reader translate them; `_PhotoSource` and `isEmpty` say it directly.

**How to apply:** Types get the domain noun; booleans the literal state (`isEmpty`, `hasBeenEdited`). When renaming a type, sweep the whole file (variables, methods, docs) for the old metaphor.

## Don't make a callback nullable if every caller passes one

**Why:** A `VoidCallback?` that every call site fills falsely signals "optional" and pushes null handling onto readers.

**How to apply:** Grep the call sites before typing a parameter as nullable. If all pass one, make it `required` and non-null; keep it nullable only where a real caller omits it. Re-check after refactors.

## Don't use 1-letter names; skip named arguments when the position is obvious

**Why:** `(i) => …` and `setContactInApp(value: v)` trade readability for keystrokes.

**How to apply:**
- Closure parameters and locals get real words: `index`, `photo`, not `i`, `p`.
- Skip the name when the parameter's own name already describes the argument: `setContactInApp(true)` for `void setContactInApp(bool contactInApp)`.
- Keep named arguments when the meaning isn't obvious from position, such as two adjacent bools or optional-only arguments.

## Don't extract 1–2 line methods that have a single call site

**Why:** Single-use 1–2 line methods pollute the code as the project grows: each costs a declaration, a doc and a jump for the reader.

**How to apply:**
- A 1–2 line body with one call site → inline it as a closure (block body if a fat arrow would wrap). Extract only when it's reused, or long enough that its name explains something.
- Don't create a one-liner just to have something to tear off.
- Exception: keep the method when inlining reads worse after `dart format`, e.g. `onPressed: isLoading ? null : _onLoginPressed`, where the inlined call would spread over about 8 nested lines in the ternary. Short callbacks like `() => context.goNamed(...)` still get inlined.
- Before a PR, count each private method's call sites and lines.

## Derived data belongs on the model

**Why:** A method that takes only a model's data and produces an output most likely belongs on the model, where other widgets can use it. An `_initials(fullName)` helper in a widget was moved to `Contact` for this.

**How to apply:**
- Before writing a private helper in a screen, check its parameters. If they're all fields of one model, it belongs on that model.
- With no arguments left, it usually becomes a noun getter (`contact.initials`, not `getInitials()`). Methods that still take arguments keep `get` (`ContactStatus.getLabel(localizations)`).
- The same goes for logic such as filtering: `filters.matches(contact)`.
- Anything needing `BuildContext`, widget state or a provider stays in the widget.

## When adding a method, route the existing duplicates through it

**Why:** I added `AuthTokenController.getAuthDetails()` but left a private helper and direct `SharedPrefUtils` calls in the same class doing the same thing, so there were two ways to read the same data.

**How to apply:** After adding a method, grep its class and file for code that does the same job (older helpers, direct calls to the underlying API, inlined copies). Point them all at the new method and delete what becomes redundant; a helper that dug out one field becomes `(await newMethod())?.field`.

## A failed load isn't an empty list or a spinner

**Why:** A failed first load showed "No contacts found", so a search looked like the contact didn't exist. A failed details load left an endless spinner after the alert.

**How to apply:** Give every request-backed screen separate loading, empty, error and retry states, and check what stays on screen after the alert is dismissed.

## A failed connection doesn't mean there's no internet

**Why:** I mapped `ClientException` to a "no internet" message, copying an older provider. In `package:http` it also covers a server that's down, a domain that can't be resolved and a connection dropped mid-response, so users with working internet were told to check it. Wrapping every request also made the repository depend on UI exceptions.

**How to apply:**
- Word connection errors so they're true in every case, e.g. "Couldn't reach the server".
- Let the data layer's exceptions pass through, and turn them into messages in one place at the UI boundary.
- Before naming a cause in an error message, check which failures that exception covers.

## Don't extract a short shared sequence into a helper that takes a closure

**Why:** A `_load(request)` helper shared by two notifier methods had to be inlined, after a similar `_send(request)` was already scrapped. A helper like this hides a method's steps behind a closure, so the reader has to jump to see what it does.

**How to apply:** Write the short steps (`state = const .loading()`, the guard, the `ref.mounted` check) directly in each method, even if two methods repeat them. A helper taking a request closure needs a clear reason beyond a few repeated lines.

## Don't create or switch git branches on your own

**Why:** A branch created because the checked-out one was already merged, and an unwanted `git checkout`, were both rejected: the user manages branches and commits.

**How to apply:** Work on the checked-out branch. If it looks wrong for the change (already merged, unrelated), say so and ask where the change should go, instead of creating, switching or deleting branches.

