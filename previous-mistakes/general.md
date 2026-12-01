# Previous mistakes: general

Mistakes registered across all projects that apply in any language or stack: review comments and corrections, each one something that was shipped and then called out. Read this before writing or reviewing code in any project, and don't repeat them. Language-specific skills read this file too, plus their own file in this folder: `flutter.md` for Flutter, `typescript.md` for TypeScript.

Many examples are written in Dart because the rule was first caught in Flutter work; apply the rule in the language you're using. `typescript.md` has the TypeScript form of the rules that need one.

## Adding a mistake

When someone corrects your work, or a review flags something that could happen again, add it to this folder rather than to the project's memory, so every project benefits.

- Pick the file: here when the rule can be applied without knowing a specific language or framework; otherwise that language's file (`flutter.md` for Flutter and Dart, `typescript.md` for TypeScript and Node). A general rule caught in Flutter or TypeScript work still goes here, with its example in that language.
- Check this file and the language's file for an existing section first. Update it instead of adding a duplicate, and note when a newer rule replaces an older one.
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

**How to apply:**
- Types get the domain noun; booleans the literal state (`isEmpty`, `hasBeenEdited`). When renaming a type, sweep the whole file (variables, methods, docs) for the old metaphor.
- Don't build a name from a word that's also a state or value in the same model: next to an `open` state, `openedThread` reads as "the thread is open".

## Give names of the same kind one pattern

**Why:** A protocol's live message types were copied from a spec as `receipt.update`, `thread.updated`, `presence` and `settings`: one present tense, one past, two bare nouns. They were flagged as unclear, because a reader can't guess one name from another and has to learn each separately. A review then found the same in older names: an action `done` among the verbs `accept` and `close`, and an error code `invalid_frame` among `auth_invalid` and `project_unknown`.

**How to apply:**
- Names of the same kind (message or event types, routes, actions, error codes) follow one pattern, such as `<subject>.<what happened>` in the past tense: `message.added`, `thread.changed`.
- Before adding a name to a group, read the names already there. When names come from a document, check them as a set before copying them. When a naming rule is registered, check the names already in the code against it too.
- Names that are read together must not differ by a letter or two. A request `send` answered by `sent` was flagged as ambiguous and became `stored`, which also says what the other side did.

## Don't make a callback or field optional if it's always there

**Why:** A `VoidCallback?` that every call site fills falsely signals "optional" and pushes null handling onto readers. A do-not-disturb end time was made optional because a spec allowed do-not-disturb with no end, and was flagged as extra code for no practical reason.

**How to apply:**
- Grep the call sites before typing a parameter as nullable. If all pass one, make it `required` and non-null; keep it nullable only where a real caller omits it. Re-check after refactors.
- For a field a spec marks optional, ask whether the case without it is worth handling. If dropping that case loses nothing, require the field, and raise the product change with the user.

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

**How to apply:**
- After adding a method, grep its class and file for code that does the same job (older helpers, direct calls to the underlying API, inlined copies). Point them all at the new method and delete what becomes redundant; a helper that dug out one field becomes `(await newMethod())?.field`.
- The same goes for definitions of a field or pattern: a branch-name schema defined in two files, and a commit-hash pattern written twice, were flagged because a limit added to one copy would have been missing from the other. Before defining a field, search for an existing definition and reuse it.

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


## Answer questions in the reply; don't turn them into edits

**Why:** A list of answers to open points also held one question ("why X instead of Y?"). I treated it as a change request and edited the document to add the reasoning, and the edit was rejected.

**How to apply:** When feedback mixes decisions and questions, apply only the decisions. Answer the questions in the chat reply, and change a file because of a question only when the person asks for that change.

## Write code with the file tools, not through the shell

**Why:** Code written through shell heredocs and inline `node -e` scripts lost its backslashes three times in one story. Once it turned the regex `/\S/` into `/S/`, which silently refused valid messages and was caught only by the tests.

**How to apply:** Create and change source files with the file-writing and editing tools. Use the shell to run commands, not to write code. When a script has to change code (a rename across many files), check the changed lines before running anything else.

## Keep state simple: one state per meaning

**Why:** A thread model had both `cancelled` and `closed`, which meant the same thing (the thread is over) and differed only in who could cause them and for which thread types. The extra state doubled the rules to maintain and test, and hid a gap: an agent couldn't call off its own question. Every needless state multiplies the transitions, and the model gets messy quickly.

**How to apply:**
- Before adding a state, ask what it changes about what can happen next. If two states lead to the same behaviour and differ only in who caused them or why, make them one state, and record who and why in the event or the history.
- The same goes for actions and events: one action per outcome, with the permissions inside its rule, not one action per kind of actor.
- When reviewing a state model, try merging each state into its neighbours, and keep the split only when something breaks.

## A yes-or-no field is a boolean

**Why:** A message field `expects: 'answer' | 'none'` was copied from a planning document into the code, so every reader compared it against a string, though no third value was planned. It was flagged as complicating the code for no reason.

**How to apply:**
- A field, parameter or setting whose two values mean yes and no is a boolean named for the yes case (`expectsReply`). Judge by what the code asks of it: if every check is "is it X?", it's a boolean. If it's optional, document what leaving it out means.
- Keep a list of named values (an enum or a string union) for three or more values, for two values the code treats as different things with their own fields or behaviour, or when more options are expected, such as a setting the product may extend.
- A planning document that names a field gives its meaning, not its type.

## A shared package holds only what its consumers share

**Why:** A server's starting timing values were put in a contract package shared by the server and its clients, because the spec listed them there. Only the server uses them (the clients receive the values from it), so the package exported a constant that only its own tests used.

**How to apply:**
- Before adding an export to a shared package (a contract, a common library), name each consumer that will use it. If only one will, it belongs in that consumer.
- A spec or plan that puts something in a package doesn't settle where it goes. Check who uses it, and raise it when the answer disagrees with the document.
- An export that only the package's own tests use is a sign it's in the wrong place.

## Give every field from outside a size limit

**Why:** A protocol's schemas limited a message's subject and body but not its paths, branches, names or number of code references, though the spec asked for a limit on every field. A client could send a 5 MB branch name, which the server would store and rebroadcast to every client in the project.

**How to apply:**
- Every string and list that crosses a trust boundary (network input, files, user input) gets a maximum length or count, not only the obvious big fields. Numbers that would only be server-generated still get one when it's cheap.
- When adding a field, add its limit in the same change, and a test that refuses a value one past it.
- When reviewing a schema, list its unbounded strings and lists; each one needs a limit or a written reason.

## Check a permission on every path that makes the change

**Why:** A thread state machine refused actions from agents outside the thread, but accepted their messages, which also changed the thread (they counted toward its loop breaker). The same rule was applied on one path and missed on the other.

**How to apply:**
- When a rule says who may change something, list every way it can be changed (messages, actions, imports, admin tools) and apply the rule on each.
- Test the refused actor on every path, not just the first one written.

## A refusal must name what it refuses

**Why:** A sender kept frames in an outbox until the server confirmed or refused them by ID. A frame that failed validation was refused without its ID, on the theory that its ID couldn't be trusted, so the sender could never drop it and would resend it forever. The theory was wrong: the ID was only sent back to the connection it came from, so a wrong one could harm nobody else.

**How to apply:**
- When a sender retries until it hears back, every outcome has to name the item it's about, including refusals of malformed input. Read the ID with a minimal check when the full check fails, and leave it out only when it can't be read at all.
- Before designing around a risk, check that it exists: who receives the value, and what a wrong one could do there.

## Keep numbered lists in order when adding to them

**Why:** New items were inserted in the middle of a numbered to-do list, three times, leaving it reading 1, 2, 3, 4, 7, 8, 5, 6. Readers refer to items by number, so a list out of order sends them to the wrong item.

**How to apply:** Add a new item at the end with the next number, or renumber the whole list. After editing a numbered list in a document or memory file, read the numbers back in order.

## When a set changes, update every list of it

**Why:** After a contract gained an error code (`workspace_suspended`) and a message field (`repo`), a spec's table of connection errors and a feature list's description of the message stamp still showed the old set. A consistency check missed both, because it only searched for removed names, never for lists missing a new one.

**How to apply:**
- When adding or removing a member of a set (error codes, fields, frames, settings, states), search the docs and code for the set's other members to find every list of it, and update each one.
- A consistency check compares each list against the full current set, not only for names that should be gone.

## Normalize an identifier the way its owner compares it

**Why:** A repository key lower-cased a remote URL's host but kept its path's case, and a test pinned that. GitHub, GitLab and Bitbucket ignore case in owner and repository names, so teammates who cloned `Acme/Checkout` and `acme/checkout` got different keys and silently ended up apart.

**How to apply:**
- Before normalizing, hashing or comparing an identifier that matches things up (URLs, emails, user names, paths), check how the system that owns it compares it: case, trailing slashes, suffixes such as `.git`, Unicode forms. Normalize every part that system treats as equal, not only the obvious one.
- Test variants that differ in each of those ways, in every part of the identifier.
- A test that pins a quirk isn't a reason to keep it. Find the reason behind it, or change it.
