# Previous mistakes: TypeScript

Mistakes and rules for TypeScript and Node projects. Read this, together with `general.md` in this folder, before writing or reviewing TypeScript code, and don't repeat them.

It started from the rules already registered in `general.md` and `flutter.md`, rewritten where applying them takes TypeScript knowledge; each entry says where it came from. Mistakes caught in TypeScript work are added to it from now on. Rules about a specific package or framework only apply to projects that use it.

To add a mistake, follow "Adding a mistake" in `general.md`: rules that need TypeScript or Node knowledge to apply go here, the rest go there.

## General rules, in their TypeScript form

### Options objects instead of named arguments

**Why:** From "Don't use 1-letter names; skip named arguments when the position is obvious" in `general.md`. TypeScript has no named arguments, so `openThread(true, false)` hides which flag is which.

**How to apply:**
- Closure parameters and locals get real words in every callback: `messages.map((message) => …)`, not `(m) => …`. That includes tests.
- Import names too, even when a library's docs use one letter: `import * as zod from 'zod'`, not `import { z } from 'zod'`. A schema file written with `z` was flagged in review.
- A single parameter whose name says what it is stays positional: `setContactInApp(true)`.
- Two or more flags, or several optional arguments, become one options object: `openThread(threadId, { focus: true, scrollToEnd: false })`.

### Don't mark a parameter or property optional if every caller passes it

**Why:** From "Don't make a callback or field optional if it's always there" in `general.md`. In TypeScript the marker is `?` or `| undefined`, and it pushes an `undefined` check onto every reader.

**How to apply:** Before writing `onClose?: () => void`, `timeout?: number` or `x: T | undefined`, check every call site. If all of them pass it, make it required. Re-check after refactors.

### Derived data goes next to its type

**Why:** From "Derived data belongs on the model" in `general.md`. Most TypeScript models are plain types, often inferred from a schema, with nowhere to put a getter, so the derived logic ends up in whichever component or handler needed it first.

**How to apply:**
- A function that takes only one model's data goes in the module that defines the type, exported next to it: `getInitials(contact)` in `contact.ts`, not a private helper in a component.
- If the model is a class, use a getter (`contact.initials`).
- Never patch built-in prototypes, or augment another library's types to hang your own behaviour on them. Behaviour for your own types lives with those types.

### `fetch` rejects only when the server can't be reached

**Why:** From "A failed connection doesn't mean there's no internet" in `general.md`. `fetch` rejects with a `TypeError` for every network-level failure: DNS, refused or dropped connections, and blocked requests in browsers. It doesn't reject for HTTP errors at all: a 404 or 500 resolves normally.

**How to apply:**
- Word a rejected `fetch` so it's true in every case: "Couldn't reach the server", not "No internet connection".
- Check `response.ok` (or the status) before reading the body. A resolved `fetch` isn't a success.
- An aborted request rejects with an `AbortError`. Don't show it as a failure (see "Cancel outdated requests").

### Model request state as a discriminated union

**Why:** From "A failed load isn't an empty list or a spinner" in `general.md`. Separate `isLoading`, `error` and `data` fields allow combinations that mean nothing, and nothing makes the code handle the error case.

**How to apply:** Give request-backed state one `status` field that the type checker forces every reader to handle:

```ts
type Load<T> =
  | { status: 'loading' }
  | { status: 'failed'; error: string }
  | { status: 'ready'; data: T };
```

Empty is a `ready` with no items, shown with its own message, never the same as `failed`.

## Rules carried over from Flutter

### Never use the non-null assertion `!`

**Why:** From "Never force-unwrap with `!`" in `flutter.md`. TypeScript removes `!` when it compiles, so it checks nothing at runtime: an invariant broken by a later refactor becomes a crash far from its cause.

**How to apply:**
- Put the value in a local, check it, and let TypeScript narrow it:
  ```ts
  const thread = threads.get(threadId);
  if (!thread) return;
  ```
- With `noUncheckedIndexedAccess`, an array index is `T | undefined` too. Check it, don't assert it.
- Don't swap `!` for `as Thread`: a cast hides the same assumption (see "Don't silence the type checker or the linter").

### Doc comments: terse, reader-facing, patterned per kind

**Why:** From "Doc comments: terse, reader-facing, patterned per kind" and "Document everything you add" in `flutter.md`. Docs are for a reader who has never seen the code. Verbose wording and conversation context waste their time and go stale. In TypeScript work, a schema file documented only its exports, and its private schemas and helpers were flagged in review.

**How to apply:**
- Every declaration gets a `/** … */` doc, exported or not: functions, classes, types and interfaces (with their properties), constants and schemas, at the top level of source and test files. Skip only locals inside function bodies, including fixtures declared inside a `describe`.
- Before handing off, check every touched file for a top-level `const`, `function`, `interface`, `type` or `class` with no doc comment above it. Don't trust your memory of having documented things.
- First phrase by kind: functions start with a third-person verb (`Returns …`, `Normalizes …`); properties and constants with `The …`; types and classes follow their siblings in the file.
- One line when possible, and never more than three: a four-line schema doc was flagged as too long. Leave details the spec already explains to the spec. Use `{@link symbol}` for symbols, and backticks for `true`, `false`, `null` and `undefined`.
- Don't name people, refer to conversations or pull requests, or describe what changed or is planned. Docs describe current behaviour.

### Functions that return data start with `get`

**Why:** From "Methods that return data start with `get`" in `flutter.md`. A noun phrase like `projectKey(url)` reads like a value, not a call.

**How to apply:** Functions and methods with parameters that return data are `getXxx(...)`. Class getters stay nouns (`get initials()`), and actions keep their verbs (`normalizeRemoteUrl`, `markAsRead`). Builders count too: a function that returns a schema was named `idSchema(prefix)` and flagged, and became `createIdSchema(prefix)`. When renaming one, check its siblings.

### Name unused parameters with a leading underscore

**Why:** From "Name callback parameters `_` when you don't use them" in `flutter.md`. TypeScript doesn't allow two parameters named `_` in one list, so the bare `_` doesn't carry over.

**How to apply:** An unused parameter before a used one gets a leading underscore: `(_event, index) => …`. Unused parameters at the end are dropped.

### Arrow functions: a block body when a concise body would wrap

**Why:** From "Anonymous closures: use a block body when a fat arrow would wrap" in `flutter.md`.

**How to apply:** If Prettier would wrap a concise arrow body onto its own line, write a block body. A single call chain that Prettier spreads over several lines is the exception.

### Pass functions directly, not through forwarders

**Why:** From "Pass methods as tear-offs, not through anonymous forwarders" in `flutter.md`. `onClose={() => handleClose()}` only calls `handleClose`.

**How to apply:**
- Pass `handleClose`, not `() => handleClose()`. Wrap only to change the arguments, capture extra values or discard the return value.
- Two TypeScript traps: a class method passed directly loses `this`, which `@typescript-eslint/unbound-method` flags, so use an arrow-function property or a wrapper. And callers may pass extra arguments: `array.map(parseInt)` passes the index as the radix. Pass a function directly only when its parameters match what the caller passes.

### Check a package's age before adding it

**Why:** From "Check a package's last publish date before recommending it" in `flutter.md`. Packages can be abandoned, and brand-new releases are where compromised versions show up first.

**How to apply:**
- Before proposing a dependency, run `npm view <name> time --json`, and state when the version you'd pin was published, and when the package last had a release.
- Pin a version published at least 14 days ago, or whatever the project's minimum release age says (`minimumReleaseAge` in `pnpm-workspace.yaml`). If pnpm refuses one as too new, pin an older version. Don't add it to an exception list.
- If the package hasn't had a release in over a year, say so and offer an alternative.

### Required properties first, then optional, in the same order everywhere

**Why:** From "Constructor parameters: required first, then optional, with fields in the same order" in `flutter.md`. TypeScript already forces this order for positional parameters, but not inside object types, which is where options and component props live.

**How to apply:**
- In an object type, interface or props: required properties first, with required callbacks last among them, then optional properties, with optional callbacks last. Keep the same order where it's destructured and documented.
- Schemas count too, because they define object types: a Zod object, or a group of fields spread into one. In a review, three schemas had an optional field before required ones. An optional ID still comes first, because the ID-first rule below is more specific.

### In data models, the ID comes first, then the discriminator

**Why:** From "In data-model classes, the ID field comes first" in `flutter.md`. In TypeScript work, a reference to another record (an audience's `member`) was put first as if it were the record's own ID. That left the variants of one union in different orders, with `kind` first in some and last in others.

**How to apply:** In any type, interface, schema, database table or class that models data:
- The record's own ID comes first.
- In a discriminated union, the discriminator (`kind`) comes next, or first when the record has no ID of its own. A reader needs to know which variant it is before the fields that depend on it.
- Then references to other records (their IDs), then the remaining fields.
- Object literals that build one follow the same order.

### Cancel outdated requests instead of detecting stale responses

**Why:** From "Cancel outdated requests instead of detecting stale responses" in `flutter.md`. A counter that drops old responses still lets the old request run, and every caller has to remember the check.

**How to apply:**
- Create an `AbortController` per request, pass its `signal` to `fetch` and to your own async functions, and call `abort()` when the request is outdated: new input arrives, a React effect is cleaned up, a connection closes.
- An aborted request rejects with an `AbortError`. Ignore it rather than showing it as a failure.

### Parse dates once, at the boundary

**Why:** From "Convert server dates to local time when deserializing" in `flutter.md`. JSON has no date type, so dates travel as strings. Converting them deep in formatting code is bug-prone.

**How to apply:**
- Turn date strings into `Date` objects in the one place that parses incoming data, such as the schema. Send them back as UTC ISO strings (`toISOString()`).
- Code past that boundary works with `Date` objects and never parses strings.
- A `Date` is a moment in time without a time zone. Convert to the viewer's time only when displaying it (`Intl.DateTimeFormat`).

## Rules from TypeScript reviews

### Module layout: constants first, types last

**Why:** Within one package, some schema files put each inferred type under its schema and others grouped all types at the end, so readers had to learn two layouts. The team chose constants at the top, as in most languages, and every type together at the bottom, where they're easy to find. This replaces a short-lived rule that put each type right under its schema, as Zod's docs do.

**How to apply:** In any module, in this order:
1. imports;
2. every constant, exported or private: limits, alphabets, error messages, fixed result objects. The only exception is a value built from the file's own schemas (a group of schema fields), which can't exist before those schemas and so goes right before the schema that uses it;
3. schemas. The functions a schema is built from (an ID-schema builder, refinement checks) go right before it, because schemas are values and must be defined before they're used;
4. functions: each exported function, followed by the private helpers it calls, in the order it calls them;
5. **every type, at the bottom:** first the types inferred from schemas (`export type X = zod.output<typeof xSchema>;`), in the same order as their schemas, then hand-written types (interfaces, unions of changes and results). That includes private interfaces used by a single function: one left at the top of a file was flagged in review. TypeScript lets code use a type declared further down, so nothing above needs them first.

## Baseline rules

Set when this file was created, from the project setup rather than from review. They're also what the type-aware lint rules check.

### Never leave a promise floating

**Why:** In Node, an unhandled promise rejection ends the process, and a missing `await` runs code out of order without any error. `@typescript-eslint/no-floating-promises` and `no-misused-promises` catch most cases.

**How to apply:**
- `await` a promise, `return` it, or pass it to something that handles its rejection.
- Fire-and-forget only on purpose, and with a rejection handler: `void sendReceipt().catch(logError)`. A bare `void sendReceipt()` silences the linter, but a rejection still ends the process.
- Don't pass an async function where nothing waits for it, such as `forEach` or an event emitter. Use `for … of` with `await`, or `Promise.all`.

### Don't silence the type checker or the linter

**Why:** Every `any`, forced cast or disabled rule removes a check exactly where the code is least sure of itself.

**How to apply:**
- No `any`: use `unknown` and narrow it.
- No `as` to force a type. `as const` is fine.
- No `@ts-ignore`, and no `@ts-expect-error` or `eslint-disable` without a reason after it (`// eslint-disable-next-line rule-name -- why`).
- Data from outside the process (HTTP bodies, WebSocket frames, files, environment variables, `JSON.parse`) is `unknown` until a schema has validated it.

### Catch errors as `unknown`, and narrow before using them

**Why:** Anything can be thrown in JavaScript, not only `Error` objects. In strict mode a caught value is `unknown`, and reading `.message` off a guess fails at runtime.

**How to apply:** Check `error instanceof Error` (or a more specific class) before reading its properties. Rethrow what you don't handle, and don't catch an error just to log it and carry on as if nothing happened.

### Handle every case of a union

**Why:** When a new case is added to a union type, every `switch` over it should fail to compile until it handles the new case, rather than silently falling through.

**How to apply:** End a `switch` over a union with a `never` check, or enable `@typescript-eslint/switch-exhaustiveness-check`:

```ts
default: {
  const unhandled: never = event;
  throw new Error(`Unhandled event: ${JSON.stringify(unhandled)}`);
}
```

### Union types, not `enum`

**Why:** A TypeScript `enum` produces runtime code, unlike the rest of TypeScript's types, so tools that only strip types (such as Node's built-in TypeScript support) can't run it.

**How to apply:** Use a union of string literals (`type ThreadType = 'question' | 'request' | 'update' | 'handoff'`), or an `as const` object when the values are also needed at runtime.
