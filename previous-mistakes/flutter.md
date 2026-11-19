# Previous mistakes: Flutter

Mistakes registered across all Flutter projects: review comments and corrections, each one something that was shipped and then called out. Read this, together with `general.md` in this folder, before writing or reviewing Flutter code, and don't repeat them.

Rules about a specific package only apply to projects that use it.

To add a mistake, follow "Adding a mistake" in `general.md`: rules that need Flutter or Dart knowledge to apply go here, the rest go there.

## Always use Directional layout classes

**Why:** Team convention for right-to-left support, applied to every layout primitive, not just padding.

**How to apply:** Ask "can this constructor express a left/right difference?" If yes, use the `Directional` class. If no, the dot shorthand is fine, because it resolves to the same edges in both directions. (This replaced an earlier "Directional even when symmetric" reading that merged code doesn't follow. A request for Directional on a symmetric value is a consistency preference, not a bug.)
- Directional required:
  - `EdgeInsets.only(...)` and `EdgeInsets.fromLTRB` → `.directional(start:, top:, end:, bottom:)` (`EdgeInsetsDirectional.only`), even for top-only padding (`.directional(top:)`, not `.only(top:)`). Not `.fromSTEB`: the guidelines prefer `.only` over it.
  - `Alignment.centerLeft` and similar → `AlignmentDirectional.centerStart`
  - `BorderRadius.only(topLeft:, topRight:)` → `BorderRadiusDirectional.only(topStart:, topEnd:)`; `BorderRadius.horizontal` → `BorderRadiusDirectional.horizontal`
  - `Positioned(left:, right:)` → `PositionedDirectional(start:, end:)`
- Shorthand is fine (both sides get the same value): `.symmetric(...)`, `.all(...)`, `.zero`, `BorderRadius.circular`, `.all(Radius)`, `.vertical(...)`, `Alignment.center`, `.topCenter`, `.bottomCenter`.
- Dot shorthands resolve to the non-directional class (`EdgeInsetsGeometry.symmetric` is `EdgeInsets.symmetric`). Only `.directional(start:, top:, end:, bottom:)` is directional. Verified in the Flutter source.
- The plain class is right only when:
  - the receiving API is typed as the non-directional class (`InkWell.borderRadius`, `OutlineInputBorder.borderRadius`, `GoogleMap.padding`);
  - the value is used in a paint phase with no `Directionality` ancestor, e.g. a `LinearGradient` in `ShaderMask.shaderCallback`, where `AlignmentDirectional.resolve` throws "No TextDirection found";
  - you truly need physical left/right positioning.

## Never write `Widget _buildXxx(...)` helper methods

**Why:** Reading UI shouldn't require jumping between methods, and reviews reject every `_build*` helper. I shipped one after this rule existed, so it has no exceptions.

**How to apply:**
- Simple tree → inline it where it's used.
- Complex or deeply indented tree → a private widget class (`class _Foo extends StatelessWidget`), not a method.
- That includes trees that read `State` fields: pass the values to the new widget's constructor.

## Tappable UI: buttons for actions, `InkWell` for custom boxes

**Why:** Accessibility: buttons bring the semantics screen readers announce and focus and keyboard handling; a bare `InkWell` is just a tap area. `GestureDetector` shows no ripple, so taps feel unresponsive.

**How to apply:**
- Anything that reads as an action → a button: icon only → `IconButton`; text, or icon and text → `TextButton`. Use a `Row`/`Column` child when the design's icon gap isn't 8 px, because `TextButton.icon` hardcodes it.
- Buttons bring their own padding, 48 px minimum size and stadium shape. Match the design with `TextButton.styleFrom(padding:, minimumSize: .zero, tapTargetSize: .shrinkWrap, shape:)` and `IconButton(padding: .zero, constraints: BoxConstraints.tightFor(...))`, so the UI looks (almost) identical to the design. Material 3 clamps `IconButton.styleFrom(fixedSize:)` to a 40×40 `minimumSize`; add `minimumSize: .zero` only when the difference is visible (a 38 px button left at 40 is fine: 2 px isn't worth the line). Share one `ButtonStyle` constant per screen.
- `InkWell` for custom tappable boxes that aren't buttons: a tappable QR code, list rows, bottom-navigation items, a custom-sized colored square. If the ripple doesn't show, check for a missing `Material` or `Ink` ancestor.
- `GestureDetector` only where no ripple is wanted, such as invisible tap-to-dismiss areas.

## Document everything you add

**Why:** Team rule: document every method, class and even variable you add, private or not. The linter (`public_member_api_docs`) only checks public members, so undocumented private declarations kept shipping (23 in one PR).

**How to apply:**
- Every declaration in the diff gets a `///` doc, even when the name says it all: private classes, constructors (`/// Creates a [_Foo].`, the one I miss most), fields, `State` fields, methods, top-level and `static const` constants. Skip only locals inside function bodies.
- Exceptions: `@override` members; classes extending `State`/`ConsumerState` (their fields and methods still need docs); a `State`'s typed form-value fields such as `var _email = '';` (matching the merged login screens).
- Before a PR, scan every touched file for a `class`, `void`, `Future`, `String`, `int`, `final`, `const` or `late` declaration with no `///` above it. Don't trust your memory of having documented things.
- Write them in the style of "Doc comments: terse, reader-facing, patterned per kind".
- Leave existing docs as they are, unless the code they describe changed and they're now wrong, so a diff doesn't grow with docs the change didn't touch. A renamed type still gets the sweep in "Prefer plain domain nouns over decorative names" (`general.md`).

## Doc comments: terse, reader-facing, patterned per kind

**Why:** Docs are for a reader who has never seen the code. Verbose wording, implied units, measurements, names and conversation context waste their time and go stale as the code changes.

**How to apply:**
- First phrase by kind: methods start with a third-person verb (`Returns …`, `Toggles …`); fields and properties with `The …`; widgets with `A widget that …`; models and other classes follow their siblings in the file.
- One line whenever possible. Two only for a non-obvious *why*.
- Link symbols as `[symbol]`, end with a period, and wrap `true`, `false` and `null` in backticks so dartdoc renders them as code: ``/// When `false`, only the button is shown.``, ``/// When non-`null`, the pill is tappable.``
- Describe the role, not the measurements: no pixel sizes, hex colors, font sizes, radii or other values the code already shows. Mention one only when it's a contract the caller must know (rare).
- Don't state units Flutter implies (`in logical pixels`), and don't narrate the code line by line.
- Don't name people, refer to conversations, PRs or agreements, or describe what changed, used to be, is missing or is planned. Docs describe current behaviour; answers to questions raised during development go in the reply.
- Bad → Good, from reviews:
  - `/// 80-px-tall translucent pill with a centered title and a 40 × 40 back button.` → `/// The screen's translucent app bar: centered title with a back button on the start.`
  - `/// Sentence-case label such as "Add photos"; rendered uppercase.` → `/// The add images button's label.`
  - `/// The corner radius applied to the [ClipRRect]. Pass a [BorderRadius.circular] for symmetric rounding, or …` → `/// The corner radius applied to the [ClipRRect].`
  - `/// The "ADD PHOTOS" / "UPLOAD PROOF OF ACQUISITION" composite.` → `/// A widget that displays a list of images with the option to add new images, delete an image or preview an image in a near full-screen overlay.`

See also [[feedback-terse-comments]].

## Use `localizations`, not `l10n`

**Why:** Team naming; the full word reads better than the jargon.

**How to apply:** `final localizations = AppLocalizations.of(context);`, then `localizations.fieldName`.

## Use `var` when the type is obvious from the initializer

**Why:** Dev-guidelines rule #1. `bool _isMenuOpen = false;` was flagged, then repeated in a later PR.

**How to apply:**
- Fields and locals with an initializer: `var _isMenuOpen = false;`, `final localizations = ...`.
- Keep the explicit type for late-initialized fields, nullable fields whose type isn't obvious, and function signatures.
- Before a PR, grep touched files for `^\s+(bool|int|double|String) _\w+ = `.

## Colors: exact hex from the design, as hex literals

**Why:** A reused similar constant (`0xFF373A43` where the design said `0xCC21232B`) was visibly different, and reviews check colors against the Figma inspector. Every `AppColors` entry is a `Color(0xAARRGGBB)` literal.

**How to apply:**
- Read the exact hex of every fill, border and shadow from the design inspector. If `AppColors` doesn't have it, add a constant; don't reuse a similar one.
- Write `Color(0x33FFFFFF)`, not `Color.fromARGB(51, 255, 255, 255)`. Put static alpha in the hex (`0xCC…` for 80%), not in `.withValues(alpha: 0.8)`.
- If a constant's doc mentions its hex, keep it matching. A copied stale doc once showed the wrong value.

## Cross-check font weights against the design

**Why:** I used w600 where the design said w700, and w400 for w500. Weight differences are visible.

**How to apply:** Read the weight from the design's text inspector and pick the matching `TextStyles.text<size><weight>`: R = 400, M = 500, SB = 600, B = 700. If that style doesn't exist, add it; don't fall back to the closest one.

## Don't write the same widget twice — extract it

**Why:** On a contacts story I wrote three widgets privately in two screens each (header action, back button, status badge), differing only in an icon size or padding. Every copy is a second place to update, and a reviewer can't tell whether the differences are intentional.

**How to apply:**
- Before writing a widget in a screen file, grep the flow's folder and `lib/widgets/` for one that does the job.
- When a second screen needs it, extract it right away: shared across flows → `lib/widgets/` (e.g. `AppHeader`, `AppBackButton`); within one flow → `lib/ui/<flow>/widgets/` (e.g. `ContactStatusBadge`).
- Small visual differences don't justify a copy: add one parameter (`iconSize`, a size enum) and keep colors, labels and logic in one place.
- Keep a widget private only while exactly one screen uses it.

## Order methods by call order, and widget classes by UI order

**Why:** Reading a file top to bottom should follow the code's flow and the screen's layout. The guidelines set the method order, and I still shipped helpers in the order I wrote them.

**How to apply:**
- Methods: `initState` → `dispose` → `build` → `_listenForProviders` → the rest in the order `build` calls them. A helper serving one method goes right after it. Re-check after every refactor that adds, removes or moves a call.
- Widget classes: the screen widget first, then sub-widgets in on-screen order, except that a sub-widget used inside another goes right after its parent. Example: `MainScreen` → `_MainHeader` → `_MenuItem` (used by the header) → `_PermissionContent` → `_ScanButton`.

## Don't guard `addPostFrameCallback` in `initState` with `if (!mounted) return;`

**Why:** The callback runs on the frame right after `initState`; there's no realistic window for the widget to unmount before it.

**How to apply:** Skip the check there. Check `mounted` / `context.mounted` only after awaits that take real time (requests, user interaction, animations).

## Read the app version with `package_info_plus`

**Why:** A hardcoded `versionOf('1.0')` goes stale on every release, and the base project already depends on `package_info_plus`.

**How to apply:** Keep a `String? _appVersion;`. In `initState`, call `addPostFrameCallback((_) async { final packageInfo = await PackageInfo.fromPlatform(); setState(() => _appVersion = packageInfo.version); });`. Show `localizations.versionOf(_appVersion ?? '')`, or skip the widget until it's loaded.

## Design for the largest accessibility settings and landscape

**Why:** UI that looked fine at default sizes broke at the largest font and display size (the title pushed the menu icon off-screen, a dropdown overflowed, the body didn't scroll) and in landscape. Both are hard requirements (guideline #6).

**How to apply:**
- Before pushing, set font scale and display size to max, rotate to landscape, and go through every interactive element on every screen. Open the keyboard in landscape too (in widget tests, `tester.view.viewInsets`): fixed bars plus a composer can leave the body no height.
- A body that could overflow → scrollable, with `Spacer`s still working at normal sizes: `FullScrollView` at the screen level (it's the `LayoutBuilder` + `SingleChildScrollView` + `ConstrainedBox(constraints: BoxConstraints(minHeight: maxHeight))` + `IntrinsicHeight` pattern).
- Text in a `Row` → `Expanded` (fills the rest, so a trailing icon stays at the end) or `Flexible` (shrinks to its natural width). Bare text there gets unbounded width and pushes later children off-screen.
- Dropdowns and pills with variable content → a parent with a bounded max height, and `Flexible(child: SingleChildScrollView(child: Column(...)))` around the variable part, so the fixed parts stay pinned.
- A `Column` inside a `SingleChildScrollView` that relies on `crossAxisAlignment.center` needs `SizedBox(width: double.infinity)`. The cross axis is loose, so the column otherwise shrinks to its widest child and lands at the start.

## Search shared widgets before hand-rolling a UI pattern

**Why:** A hand-built copy of what `FullScrollView` already did was flagged in review. Reinventing shared widgets wastes effort and makes the code look like many people wrote it.

**How to apply:** At the start of a UI task, read the whole `lib/ui/widgets/widgets.dart` once and grep `resources/`. The base project has `ScreenStack`, `FullScrollView`, `NetworkImageItem`, `LoaderImage`, `LocalImageItem`, shadow and card widgets, and dialog helpers (`showAlert`, `showYesNoAlert`). Reuse first; build new only when nothing fits.

## In data-model classes, the ID field comes first

**Why:** Team convention.

**How to apply:** In any data class (model, DTO, Drift row, JSON wrapper), the identifier comes first in the constructor's parameters, the field declarations, and any factory or parser that builds an instance. With several identifiers, the primary one leads and the others still come before the remaining fields.

## `FullScrollView` is for the screen's primary content, not for sub-cells

**Why:** One in a list row was rejected outright. It uses `IntrinsicHeight`, which Flutter's docs call expensive (a speculative layout pass, O(N²) in the worst case). In a list item that cost multiplies by the visible rows and repeats on every scroll.

**How to apply:**
- Use `FullScrollView` only at the top of a screen body, or as the scrolling part of a fixed-header layout. Never in a tile, list cell, drawer row, popup, sheet, or anything inside another scrollable.
- For a list row where a `Spacer` pushes the bottom line down: wrap the whole row in `IntrinsicHeight`, use `Row(crossAxisAlignment: stretch)` with a plain `Column(crossAxisAlignment: stretch)` for the text, and give the texts `maxLines: 1, overflow: TextOverflow.ellipsis`. No inner scroll view, `Align` wrappers or per-text `SizedBox`.
- Per-row `IntrinsicHeight` is acceptable while the list stays under about 100 items. Above that, revisit with measurements or a precomputed row height.
- Inside it, `ConstrainedBox(maxWidth:)` doesn't narrow the width `IntrinsicHeight` measures text at (`RenderConstrainedBox` passes the full width on), so wrapped text overflows at large text sizes. Narrow text with padding instead.

## Don't write style constants as inline fractions

**Why:** `height: 20 / 14` (a 20 px line height on a 14 px font, as a `TextStyle.height` ratio) makes the reader do the math and leaves the design's numbers unnamed.

**How to apply:** Write the computed literal (`height: 1.43`). If the source values matter, note them in a comment above the line. Same for sizes: `width: 60`, not `100 - 20 * 2`. Keep arithmetic for values computed at runtime (`MediaQuery`, responsive sizing).

## Debounce requests in the provider, and check disposal after the delay

**Why:** Debouncing belongs at the Riverpod level, following Riverpod's "Debouncing requests" guide, not in a widget `Timer`; this replaces an older "debounce in the widget" rule. The disposal check matters: a family provider that fired its request after `Future.delayed` without it sent a request for every orphaned delay.

**How to apply:**
- In the family provider's `build`: `await Future<void>.delayed(...)`, then stop if the instance was disposed meanwhile (`ref.mounted`, or the guide's `didDispose` flag set in `ref.onDispose`), and only then make the request. Each query is its own instance, so a newer keystroke disposes the older one.
- The widget passes every change straight to the provider, with no `Timer`.
- The delay runs on every build, so decide whether loads that aren't typing (first open, filter changes, invalidation) should skip it.

## Never force-unwrap with `!`

**Why:** Even when a value is provably non-null now, `!` turns an invariant broken by a later refactor into a runtime crash instead of an analysis error. I shipped `_viewerStrip!`, relying on a flag checked elsewhere.

**How to apply:** Assign the nullable to a local, check it, and let flow analysis promote it:
```dart
final strip = _viewerStrip;
if (strip == null) {
  return const SizedBox.shrink();
}
```
Exceptions are rare (framework-boundary casts, `late` fields whose initialization order Dart can't see). "I'm sure it's not null" isn't one.

## Watch every provider a screen reads

**Why:** Team rule: every provider a screen reads anywhere must also be watched or listened to in `build`. Otherwise auto-dispose can drop it between reads: a stream callback calling `ref.read` threw "Cannot use the Ref … after it has been disposed", and a debounced `.search()` ran on a provider about to be disposed, so the first suggestions were silently lost. It also spares reviewers from checking whether each `read` is safe.

**How to apply:**
- At the top of `build`, watch every provider the screen reads (from `initState`, handlers, callbacks, listeners) in one cascade: `ref..watch(aProvider)..watch(bProvider);`. The return value isn't used; the subscription is the point.
- A provider already listened to in `_listenForProviders` doesn't also need a watch.
- It applies to function providers too: an object a function provider returns can carry a `ref` that goes stale.
- Watch it even when the one read is technically safe (a single `.notifier` call right before `context.pop()`).
- Providers used only inside another provider (a repository called by a notifier) aren't read by the widget, so they don't need watching.

## Never restrict the height of a `TextField`

**Why:** I copied a design's `SizedBox(height: 60)` around a chat input, and at large text scales the text clipped. The children already produced 60 anyway.

**How to apply:** No fixed height on a `TextField` or any ancestor that sizes it. For a minimum, use `ConstrainedBox(constraints: BoxConstraints(minHeight: …))` or `contentPadding`, so the field can still grow. Before hard-coding a design height, check whether the children already produce it.

## Center overflowing `AlertDialog` actions

**Why:** When the actions don't fit in a row, Flutter stacks them aligned to the end, which looks off.

**How to apply:** Give any `AlertDialog` whose actions could overflow (3+ buttons, long labels, large text) `actionsOverflowAlignment: .center`, right after `title`.

## Let `Material` do the clipping

**Why:** An `InkWell` doesn't need the `Material`'s `borderRadius` again if the `Material` uses `Clip.antiAlias`. A radius written twice can drift, and a `ClipRRect` around a `Material` is a redundant layer.

**How to apply:**
- Rounded tappable surface → `Material(color: …, borderRadius: …, clipBehavior: .antiAlias, child: InkWell(onTap: …))`, with no radius on the `InkWell` and no `ClipRRect` around it.
- Keep `InkWell.borderRadius` only when the `InkWell` has no `Material` of its own and sits on an ancestor surface; there it shapes the ripple. Use `ClipRRect` only where no `Material` can clip.
- When fixing one, sweep the file and sibling widgets.

## Collection-`if` in widget lists: always `if (cond) ...[ widget ]`

**Why:** A bare `if (cond)` followed by an indented widget has no delimiters, so it's hard to see where the conditional part ends.

**How to apply:** Use `if (x) ...[A()]` and `if (x) ...[A()] else ...[B()]` in every `children` or list literal, even for one widget. Before a PR, grep touched files for `^\s+if \(.*\)\s*$`.

## One widget per item: map the list

**Why:** It reads simpler; two sheets building one tile per status with a collection-`for` were rewritten this way in review.

**How to apply:** When `children` is exactly one widget per item, write `children: items.map((item) => Tile(...)).toList()`. Keep collection-`for` when the list mixes items with other widgets.

## Animate opacity with `FadeTransition`, not a rebuilt `Opacity`

**Why:** A review measured my typing dots (an `AnimatedBuilder` rebuilding `Opacity` widgets inside a `Text.rich`) at one full layout per frame for as long as they showed. Flutter's `Opacity` docs warn against animating it directly; inside `WidgetSpan`s a new child widget even forces the text to lay out again.

**How to apply:** Drive the controller into a `FadeTransition` (`opacity: controller.drive(animatable)`), built once, so each frame only repaints. Put custom per-frame math in an `Animatable` subclass's `transform`. Use `AnimatedBuilder` only when the animated value really changes the layout.

## Don't fake layout with invisible widgets

**Why:** An empty `Text('')` used to give typing dots a text line's height was called a hack: it works by a side effect, and the reader can't tell why it's there.

**How to apply:** Use the API built for the effect: widgets that must sit in a line of text go in `Text.rich` as `WidgetSpan`s, which take the line's height and follow the text scale. Measure the result against the real thing (`tester.getSize`) before claiming it matches.

## Use `SizedBox.square(dimension:)` when width == height

**Why:** Writing the same value twice can drift; `.square` says it directly.

**How to apply:** Same value or expression for both → `SizedBox.square(dimension: …)`. Keep a plain `SizedBox` when they're only equal at runtime (a video's size).

## `CircleBorder` for circles, `StadiumBorder` only for pills

**Why:** A `StadiumBorder` on a square button only looks round because width == height; `CircleBorder` states the intent.

**How to apply:** Perfect circle → `CircleBorder()` (or `shape: .circle` on a `BoxDecoration`). `StadiumBorder` for elongated pills, chips and bars.

## Methods that return data start with `get`

**Why:** Review: `messagesFor(reportId)` → `getMessagesFor(reportId)`, "since this returns some data". A noun phrase reads like a field.

**How to apply:** Methods with parameters that return data → `getXxx(...)`. Parameterless Dart getters stay nouns (`int get totalCount`), and actions keep verbs (`markAsRead`). When renaming one, check its siblings (`unreadCountFor` had the same shape).

## Name callback parameters `_` when you don't use them

**Why:** A named parameter promises it's used; `_` tells the reader only some are needed.

**How to apply:**
- Every unused closure parameter (builders, `onChanged`, `ref.listen`, `where`) → `_`. Since Dart 3.7, several `_` in one list are legal, so no `__`.
- Inside a `State`, an unused builder parameter named `context` shadows the member, which hides that it's unused.

## Anonymous closures: use a block body when a fat arrow would wrap

**Why:** A wrapped fat arrow sends the reader to the next line to find the body.

**How to apply:** If the body fits on the arrow's line, use a fat arrow; otherwise a block body. This applies to every callback and builder.

Exception: when the body is one call chain whose block body would need `unawaited(...)` or `return` just to handle its `Future`, a wrapped fat arrow is fine, e.g. `onRefresh: () => ref.read(provider.notifier).reload(),` spread over several lines.

## Pass methods as tear-offs, not through anonymous forwarders

**Why:** `onCameraIdle: () => unawaited(_onCameraIdle())` only calls the method; `onCameraIdle: _onCameraIdle` says the same. If the wrapper fixes a `Future<void>` → `VoidCallback` mismatch, fix the method's signature instead.

**How to apply:** Pass `foo` directly, never `(x) => foo(x)` or `() => _onConfirm()`. Wrap only to transform arguments, capture extra state or discard the return value. This applies to methods that already earn their place; see "Don't extract 1–2 line methods that have a single call site" in `general.md`.

## Check a package's last publish date before recommending it

**Why:** I called `qr_flutter` well maintained without checking. Its last release was May 2023, which breaks the 5-month plugin rule, and `qr` was picked instead.

**How to apply:** Before proposing a dependency, check `https://pub.dev/api/packages/<name>` (`latest.published`) and state the date. If it's older than 5 months, say so and offer a compliant alternative.

## When adding to `pubspec.yaml`, keep group comments above their packages

**Why:** Free-standing `#` comments explain the package group below them (the Firebase note, `# The riverpod's annotation processor`). Inserting a dependency alphabetically can orphan a comment above an unrelated package.

**How to apply:** After adding a dependency, check 5–10 lines around it. If the nearest comment describes something else, move the dependency past that comment's packages, or move the comment back above its package. Sort alphabetically within each `#`-headed group, not across groups. Same in `dev_dependencies`.

## Don't set `width`/`height` on an `Image.asset` that's already that size

**Why:** Images are exported at their design size, so restating it is redundant; sizes make sense only when scaling. Restated sizes also hide which images really are scaled.

**How to apply:**
- Before writing `width:`/`height:`, check the 1x file's pixel size (`images/<name>.webp`). If it matches what you'd type, omit both.
- Keep them only for a real rescale, such as a 174 px photo shown at 58 with `fit: .cover`.
- Inside a fixed-size box they're inert anyway (see the next rule).
- When fixing one, sweep the whole screen or PR.

## Don't wrap an icon in `Center` / `alignment` inside a fixed-size box

**Why:** I added `Center`/`alignment: .center` around icons in three fixed-size boxes and defended it until a golden test showed pixel-identical output. A fixed-size box passes tight constraints, so the `RenderImage` fills it, and an `Image` without a `fit` paints with `BoxFit.scaleDown` and `Alignment.center`: an asset smaller than the box already paints at its own size, centered.

**How to apply:**
- Icon in a fixed-size box → just `child: Image.asset(...)`, with no `Center`, `Align` or `alignment`.
- The wrapper only matters when the asset is larger than the box, or when a stretching `fit` is set. The asset's logical size is its 1x file's pixel size.
- When a line is called useless, measure before defending it. `tester.getSize` measures the render box, not pixels: render a golden and diff it, or check the asset's size. See [[feedback-never-guess]].

## Navigate through `go_router`, never `Navigator.of(context)`

**Why:** The project routes through `go_router`, and `Navigator` calls bypass its state, `redirect` guards and `StatefulShellRoute` branches.

**How to apply:**
- Use `context.pop(result)`, `context.go(...)`, `context.goNamed(...)`, `context.pushNamed(...)`, `context.canPop()`. Prefer `.go()` over `.push()`.
- Before a PR, grep touched files for `Navigator.of(` and `Navigator.push`.
- `rootNavigatorKey` is for places without a `BuildContext`, not a licence to use `Navigator` where one exists.
- `context.pop(someValue)` can hit a type-inference problem with dot shorthands; see [[feedback-dot-shorthands]].

## Constructor parameters: required first, then optional, with fields in the same order

**Why:** A reader should see what they must pass before what they may. It was fixed on one branch and left on another, so it was raised twice.

**How to apply:**
- Order: `super.key`; required parameters, with required callbacks last among them; then optional parameters, with optional callbacks last. A required `onTap` goes above optional non-callbacks (this refines the older "callbacks at the bottom").
- Reorder the `final` fields and their docs to match the constructor. Changing only the constructor gets flagged again.
- Write it right when typing the constructor. Before a PR, scan every branch with open work for a `required` after an optional parameter; a fix on one branch says nothing about the others.
- Vendored base-project code (such as `lib/widgets/rating_bar.dart`) is out of scope; reordering it is diff noise.

## Extensions are only for types you don't own

**Why:** Extensions are for types you don't control (`String`, `DateTime`); behaviour of your own type goes on it. An `extension ContactStatusLabel on ContactStatus` in a UI file split the enum's behaviour across files and was flagged twice.

**How to apply:**
- Methods for a project-defined type go on that type; in an enum, after the values and a `;`.
- Use `extension` only on Dart, Flutter or package types. Their home is `lib/core/utils/utils.dart` (`ObjectExt<T>`, `StringExtension`, `IntExtension`).
- A model importing `AppLocalizations` for a label method is accepted.
- After moving, remove the old file's now-unused imports at every call site.

## Don't pass `context` or `ref` into a `State`'s own methods

**Why:** `State` has `context` and `ConsumerState` has `ref`, so the parameter can never differ, and it makes readers wonder whether it does.

**How to apply:**
- In a `State`/`ConsumerState`, private methods take neither; use the members (`_listenForProviders()`).
- `StatelessWidget`/`ConsumerWidget` have no such members, so their helpers do receive them (`_listenForProviders(context, ref)`).
- Before a PR, grep touched files for `(context)` / `(context, ref)` calls and check the enclosing class.

## Providers return `Future<T>`, never `AsyncValue<T>`

**Why:** With `Future<T>`, Riverpod builds the loading, data and error states itself, the code reads sequentially, and other providers can use `.future`. It was flagged on three providers across three branches.

**How to apply:**
```dart
@riverpod
Future<List<Chat>> chatSearchResults(Ref ref, String query) async {
  final chats = await ref.watch(chatsProvider.future);
  return chats.where(...).toList();
}
```
- No `whenData` or hand-built `AsyncValue` inside providers; `AsyncValue` is what widgets read.
- When fixing one, grep every open branch for `AsyncValue<` return types and `whenData(` in providers.

## Call collection methods on the collection

**Why:** Team preference: `<collection>.groupListsBy(...)`, not `groupBy(<collection>, ...)`.

**How to apply:** Use `package:collection`'s `IterableExtension` methods (`groupListsBy`, `firstWhereOrNull`, `sortedBy`) instead of top-level functions that take the collection.

## Clip with `ClipOval` / `ClipRect` / `ClipRRect`, not `ClipPath`

**Why:** `ClipOval` is more efficient for circles, and Flutter's docs call path clipping expensive.

**How to apply:**
- Circle or oval → `ClipOval` (for a custom circle, with a `CustomClipper<Rect>` returning `.fromCircle(center:, radius:)`); rectangle → `ClipRect`; rounded rectangle → `ClipRRect`. `ClipPath` only for shapes none of them can express.
- A clip that ends up covering the whole child (reveal transitions) turns off when done: `clipBehavior: animation.isCompleted ? .none : .antiAlias`. Transition widgets stay around the page for its whole life, so an always-on clip costs work on every repaint.
- Compute geometry directly: the farthest corner from a point is `sqrt(dx * dx + dy * dy)` with the larger gap per axis, not `map(distance).reduce(max)` over four corners.

## `AsyncError` also matches a refreshing provider, and `ref.mounted` doesn't catch a rebuild

**Why:** Both were reproduced in a paginated list's review. After a failed load, `ref.invalidate` re-emits the old error with `isLoading: true`, so a listener matching `AsyncError` showed a stale alert as an action succeeded. And a notifier's `ref.mounted` stays `true` across a rebuild, so a slow next-page response overwrote the fresh list and brought an archived row back.

**How to apply:**
- In `_listenForProviders`, match `AsyncError(:final error, isLoading: false)` when the provider can be refreshed or invalidated.
- A notifier's `ref` always returns the current build's `Ref`, so `ref.mounted` only guards against disposal, not against a rebuild. When requests can overlap a rebuild, cancel them; see "Cancel outdated requests instead of detecting stale responses".

## Cancel outdated requests instead of detecting stale responses

**Why:** A build counter that dropped responses from older builds was rejected as a hack: the outdated request still runs, and every method has to remember the check. Cancelling makes stale responses impossible.

**How to apply:**
- Follow Riverpod's "Cancelling requests" guide: in `build`, create a `Completer<void>` and complete it in `ref.onDispose`, which runs before every rebuild and on disposal. Pass its future to every request the notifier starts, including later ones such as next pages.
- With Chopper 8.7+, declare the trigger on the API method as `@AbortTrigger() Future<void>? abortTrigger` (not combinable with a method `timeout:`). An aborted request throws `RequestAbortedException`; don't show it as an error.
- An aborted request in `build` is harmless, because Riverpod ignores a replaced build's result. But a method that writes `state` after an `await` (reload, next page) would write the abort error into the new build. Capture the build's completer before the `await` and return if it `isCompleted`.

## Convert server dates to local time when deserializing

**Why:** Calling `.toLocal()` in formatters is bug-prone; every `DateTime` from the server must already be local when the model is built, so the rest of the app never converts.

**How to apply:**
- Annotate every model with server dates with a `LocalDateTimeConverter` (`DateTime.parse(json).toLocal()` in, `formatRfc3339(dateTime.toUtc())` out), kept in `lib/core/converters/` (not `lib/core/type_converters/`).
- Formatters and widgets use the dates as they are, with no `.toLocal()`.

## Give load-more triggers a failed state, and don't start them during layout

**Why:** With no failed state, a scroll listener (`extentAfter < threshold`) retried each failed page on the next notification: up to 13 requests and 13 stacked alerts in one fling. The notification can also fire during layout, where changing a provider throws in debug builds and left the list stuck loading.

**How to apply:**
- After a next-page failure, stop loading automatically until the user retries, and show that state instead of a spinner.
- Defer provider changes from a scroll notification with `scheduleMicrotask`, not `addPostFrameCallback`: a post-frame callback can run after a response has landed, so a check made when the notification arrived is out of date.
- Remove duplicates by id when joining pages, because offset paging shifts rows when sort values change between loads.

## Riverpod 3 retries a failing `build` by default

**Why:** Read in Riverpod 3.4.3's source (`ProviderContainer.defaultRetry`): with no `retry` set, a failing `build` retries up to 10 times, about 38 seconds of spinner and 11 requests, before `AsyncError` reaches the listener. It retries every `Exception`, including errors that can't succeed, such as a 404.

**How to apply:** Choose a retry policy for request-backed providers, on `ProviderScope` or with `@Riverpod(retry: ...)`, instead of inheriting the default by accident.

## `showDatePicker` with no `initialDate` ignores OK

**Why:** Found by running the flow, not by reading it: with nothing selected, OK returned `null` and the reminder flow silently stopped.

**How to apply:** Pass `initialDate`, and run picker flows in a widget test.

## Don't copy an older pattern that breaks the architecture

**Why:** I suggested moving JSON building from a new repository into its provider, only because an older repository did that. The new code was right: repositories own the backend's format, as Flutter's architecture guide says.

**How to apply:**
- Match surrounding code for style and idiom, not for architecture: API services declare requests, repositories build and parse the JSON, the state layer works with domain types, and widgets stay UI only.
- When new code differs from older code for this reason, keep the new code, leave the older code out of the change, and point out the difference so the team can decide.
- Before recommending a pattern, say whether it's the better design or only the existing one.

## Write family providers in the long form

**Why:** A provider held in a getter or variable, with no `ref` in sight, is unfamiliar and isn't how the project writes them. One kept that way to shorten four uses had to go back to the long form.

**How to apply:** Pass `someProvider(args)` straight to `ref.watch`, `ref.listen` and `ref.read`, even when the arguments repeat. Don't add a getter or a local variable to shorten it.

## Cross-reference with [[project-dev-guidelines]]

These mistakes are concrete cases of the guidelines' broader rules, so read their spirit, not just the letter. "Use start/end, not left/right" means Directional classes for everything, not just padding. "Omit explicit types when inferred" includes `bool` fields.
