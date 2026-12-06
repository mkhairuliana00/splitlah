# Scan & Split: UI/UX Design Spike

## 1. Critique of the current UI

**The core problem: the app is a form, not a flow.** All five stages (scan, summary, people, assign, charges, receipts) are stacked on one scrolling page. The "Scan → Split" tagline promises a sequence, but the UI doesn't enforce or even signal one.

### Cognitive load

- **Empty state shows everything at once** (`01`). Receipt Summary with `-` and `0` placeholders, the People section, and the Assign section are all visible before there's anything to act on. The user sees three empty forms and has to work out which is the entry point. The two CTAs (`Start Scan`, `Try Sample Receipt`) are visually small, and `Start without receipt` isn't visible at all, even though it's a documented journey.
- **Section numbering is broken.** In `01` and `02`, the headings read "2) People", "3) Assign Items" while "Receipt Summary" has no number. In `03` the scan section vanishes but the numbering continues from 2. Numbers imply a path and then contradict it.
- **People are set up before there are items.** The user has to think about diners before they know what they're splitting. The estimate (`R-013`) helps, but the UI still foregrounds a person-name input with an "Add Person" button over what is mostly a default-names list.
- **Scan screen exposes engine jargon** (`02`): "OCR Mode: High Accuracy (Google Vision)" and a separate "Run OCR Scan" button. A diner at a table doesn't care about the engine. Two steps (choose a file, then run) are one more than needed. The disabled "Run OCR Scan" is the most visually prominent element on a screen where the real action is "get a photo".
- **Vague, mixed vocabulary.** "Personalized Receipts", "Consolidated List", "Original Receipt", "People View", "Items View", and "Extra Charges" are never explained.

### Visual hierarchy

- **Everything has equal weight** (`03`). Every field is a bordered white input and every section is a bordered white card. Nothing says "this is the answer". The per-person totals, which are the entire point of the app, are at the very bottom, at the smallest scale, under the least visual emphasis.
- **Destructive actions are the loudest element in each row.** The red `Delete` buttons repeat on every person, item, and charge. Red is the strongest color on the page and is spent on the least important action. Meanwhile `Split` (blue) and `Delete` (red) sit side by side with identical size.
- **Item names and prices are editable inputs by default.** OCR output is almost always mostly right, so treating every row as an active text field adds visual noise to a review task.
- **Totals are three plain bold lines** (`Items Sub Total`, `Extra Charges Total`, `Total`) with no hierarchy and no reconciliation against "Total Paid".
- **A silent data discrepancy.** In `03`, the "Total Paid" field says 201.85 while the computed total is 215.76. The receipt lists 10% service charge, 6% SST, *and* 8% SST. That looks like an OCR or parse error (two SST lines), and it's never flagged. This is the most important trust problem in the app: the app shows two different totals with no comment.

### Thumb reach and mobile

- **Primary actions are at the top of a long page.** "New Scan", "Start New Bill", and the main CTAs live in the top third, which is the hardest zone to reach one-handed. The page in `03` is roughly 7 screens tall on a phone.
- **The assignment control is a native** `<select>` **per row**, defaulting to "Unassigned" for all 8 items. This means a tap, a scroll through a picker, and a selection per item, and it only supports one person per tap even though multi-person split is a shipped feature. This is the worst interaction in the app and the one repeated most often.
- **Desktop table layout is squeezed onto mobile.** The Item / Price / Assign To / Actions table is shown at phone width in `03`, with tiny inputs and a four-column header. `r-011` says there's a mobile card list; the screenshot suggests either the breakpoint is too low or the card view isn't what's rendering.
- **Mobile layout is a narrow column inside a bordered card inside a bordered page**, wasting width. Content width in `03` is roughly 330 of 595 px (about 55%).
- **No live feedback while assigning.** All 5 personal receipts read "MYR 0.00" until something is assigned, and they're below the fold. The user can't see the effect of a tap.
- **Currency is displayed as** `MYR 0.00` rather than `RM 0.00`, and not consistently (the label reads "Total Paid (MYR)"). Both are fine for a Malaysian user, but `RM` is what's printed on a Malaysian receipt, so it's what they'll scan for.

### What's already right (keep it)

- The sample receipt is the right way to onboard.
- Person chips and emoji avatars are a good, low-friction identity system.
- Copy / WhatsApp share is the right final action.
- In-memory state with an explicit "Start New Bill" is the right call; don't add persistence.

### Where I disagree with `r-011`

- The P0 list treats "unassigned indicator", "sticky settlement bar", and "OCR engine badge" as separate patches. The first two are real needs, but they're symptoms of the single-page structure; patching them leaves the structural issue in place.
- The **OCR engine badge (P0 #3)** is low value. Users don't need to know which engine ran. They need to know whether to trust the result. Show a confidence/"check these" signal on suspect rows instead. I'd demote the engine badge to a footer detail.
- **Dark mode** is fine as P2, but the real "dim restaurant" issue is contrast and tap size, not theme.
- The spike never mentions the **total reconciliation problem** above, which is more serious than anything in P0.

---

## 2. Three design directions

### Direction A: Progressive wizard (3 steps)

One focused screen at a time: **Scan → Assign → Share**, with a step pill at the top and a single primary button pinned at the bottom.

- **Layout:** Full-screen steps. People setup is folded into the Assign step as a chip row (not its own step).
- **Hierarchy:** One question per screen. The primary action is always at thumb reach.
- **Pros:** Lowest cognitive load, strongest first-time experience, trivial on mobile.
- **Cons:** Repeat users (and anyone who needs to go back and fix an OCR error) pay for navigation. Assignment and the running totals are on separate screens, so you lose live feedback. On desktop, a one-column wizard wastes the screen.

### Direction B: Sticky-summary workspace (items + live totals)

A single working screen once a bill exists: items list is the main surface, a person chip tray and running totals are pinned, and the final summary is a bottom sheet (mobile) or right column (desktop).

- **Layout:** Mobile: header, items list, sticky bottom bar (per-person totals + "Review & share"). Desktop: two columns, items on the left, live per-person totals on the right.
- **Pros:** Live feedback on every tap, the answer is always visible, great for iterating and correcting. It's the best use of desktop width.
- **Cons:** More dense. The empty state and scan still need their own treatment. A first-time user gets less guidance without extra scaffolding.

### Direction C: Receipt-first tactile layout

The UI renders the bill *as a receipt*: monospaced lines on a paper-textured card. You tap a line, then tap people to attach them (or drag chips onto lines).

- **Layout:** The receipt is the hero. People live in a tray beneath it. Totals are a "torn-off" section at the bottom.
- **Pros:** Memorable, mirrors the user's mental model (the paper in front of them), and makes OCR errors easy to spot since it looks like the source.
- **Cons:** Skeuomorphism limits information density (no room for inline edit controls, charges, or totals). Drag-and-drop is poor on mobile and inaccessible without a fallback. It's the hardest to build, test, and keep responsive. Visual novelty doesn't reduce the number of taps.

### Comparison


|                                          | A: Wizard | B: Sticky workspace | C: Receipt-first |
| ---------------------------------------- | --------- | ------------------- | ---------------- |
| First-time clarity                       | High      | Medium              | Medium-high      |
| Live feedback while assigning            | Low       | **High**            | Medium           |
| Fixing OCR errors                        | Awkward   | **Easy**            | Easy             |
| Desktop use                              | Weak      | **Strong**          | Medium           |
| Build effort in Next.js/Tailwind         | Low       | **Medium**          | High             |
| Mobile one-handed                        | **High**  | High                | Medium           |
| Fits `R-004` (self-service claims) later | Medium    | **High**            | Low              |


---

## 3. Recommendation: B, with wizard scaffolding for the first pass

**Direction B (sticky-summary workspace)**, but with a *lightweight guided entry*: the empty state and scan are focused screens (wizard-like), and once the bill exists the user lands in the workspace. This takes A's strength (clear start) and B's strength (live totals) and drops C.

Reasoning in one line: the hard part of this product isn't scanning, it's *assigning items and trusting the numbers*. That's where users spend most of their time and where the current UI gives the least feedback. B optimizes that loop.

### 3.1 Flow: Empty → Scan → Assign → Share

**State machine** (no routing needed, one `stage` value in React state):

`empty` → `scanning` → `review` (workspace) → `share` (sheet/panel)

- **Empty → Scan:** Tapping a CTA moves directly to scan. There's no empty Receipt Summary or People form on the home screen.
- **Scan → Review:** Scan auto-runs on file selection (no separate "Run OCR" button). On completion the user lands in the workspace with items pre-filled, people pre-estimated, and a **"Check your receipt" banner** if the parse looks off (totals mismatch, unrecognised lines).
- **Review → Share:** Assignment and review are one surface. The share view opens as a bottom sheet (mobile) or the persistent right column (desktop).
- **Back-navigation is free:** the share sheet closes, and nothing is locked.
- **Reset:** "Start New Bill" lives in an overflow menu and requires a confirm, since state is in memory only and is lost on refresh. It's destructive, so it shouldn't sit next to primary CTAs. Add a `beforeunload` warning *only* when a bill with assignments exists. That's a browser dialog, not persistence, so it's consistent with the in-memory constraint.

### 3.2 Layout structure

#### Mobile (≤ 640px)

- Full-bleed, no outer bordered card.
- Sticky top bar: title + step pill + overflow menu.
- Main scroll: items list (card rows).
- Sticky bottom: person chips tray + totals bar.
- Tap targets ≥ 44px; primary action in the bottom 1/3.

#### Desktop (≥ 1024px)

- Two columns, max width ~1100px.
- **Left (≈ 60%):** Receipt details (collapsed), People, Items list, Extra charges.
- **Right (≈ 40%, sticky):** Per-person totals, reconciliation line, Share/Copy actions.
- Items render as a table with inline edit on click, not always-on inputs.

#### Tablet (640–1024px)

- Single column with the totals as a sticky bottom bar (the mobile pattern), but with a wider card grid for items.

> **Parity rule from** `r-011`**:** keep the desktop table and the mobile card in sync. I'd go further: extract a single `ItemRow` component with a `layout` prop, so one source of truth drives both. That removes a whole class of bug.

### 3.3 Key interaction changes

1. **Replace the per-item** `<select>` **with tap-to-toggle person chips directly on each item row** (mobile) and a chip popover (desktop). Tapping a chip toggles assignment, multi-select is native, and "split equally" becomes a trivial "All" chip.
2. **"Assign mode" (optional, P1):** pick a person from the tray, then tap items to give them that person. It's much faster for "Aiman had these 4 things".
3. **Unassigned handling:** an amber left-border on unassigned rows, a header counter ("3 of 8 unassigned"), and a **"Split unassigned equally"** button. Don't make the default silent; surface unassigned as a state, not an error.
4. **Reconciliation line** (new, and the most important addition): `Items RM 174.00 + Charges RM 41.76 = RM 215.76` vs `Receipt total RM 201.85`, with a mismatch warning and a one-tap "Use receipt total" or "Fix charges". This directly addresses the silent discrepancy visible in `03`.
5. **Charges are collapsed by default** into one summary row ("Service 10% + SST 14% = RM 41.76") that expands to edit. Flag suspected duplicates (two SST lines).
6. **Edit on demand:** item names and prices render as text; tapping an item's edit icon (or the text) switches that row to inputs. `Delete` moves into the row's edit state.

### 3.4 Wireframes

#### Current (for comparison, from `03` on mobile)

```
+--------------------------------+
| Scan & Split                   |
| Upload a receipt image, ...    |
| Scan -> Split                  |
| [New Scan] [Start New Bill]    |
| +----------------------------+ |
| | Receipt Summary            | |
| | [Restaurant.............]  | |
| | [Date...................]  | |
| | [Total Paid (MYR)........] | |
| +----------------------------+ |
| | 2) People                  | |
| | [Person name....] [Add]    | |
| | (e)[Person 1][Del] (e)[..] | |
| +----------------------------+ |
| | 3) Assign Items            | |
| | Item  Price AssignTo Act   | |
| | [LAMPRAIS][42][Unassgn v]  | |
| | [CHICKEN ][26][Unassgn v]  | |
| |  ... x8, each [Split][Del] | |
| +----------------------------+ |
| | 4) Extra Charges  ...      | |
| | 5) Personalized Receipts   | |
| |    (7 screens down)        | |
+--------------------------------+

```

#### Screen 1: Empty state (mobile)

```
+--------------------------------+
|  Splitlah                  [?] |
|                                |
|                                |
|     [ receipt + split          |
|       preview illustration ]   |
|                                |
|  Split any bill in under       |
|  a minute.                     |
|  Snap the receipt. Tap who     |
|  had what. Share the totals.   |
|                                |
|                                |
|                                |
| +----------------------------+ |
| |  [cam]  Scan a receipt     | |  <- primary, full width, 56px
| +----------------------------+ |
| |  Try a sample receipt      | |  <- secondary outline
| +----------------------------+ |
|   Or enter items manually      |  <- text link
+--------------------------------+

```

- The three entry paths are now all visible, ranked by use.
- The Receipt Summary / People / Assign forms are removed from this screen.
- On desktop, the preview illustration sits to the right of the copy.

#### Screen 2: Scan (mobile)

```
+--------------------------------+
|  <  Scan receipt          1/3  |
|                                |
| +----------------------------+ |
| |                            | |
| |    [  Take photo  ]        | |  <- primary (mobile only)
| |    [ Choose from files ]   | |
| |                            | |
| |  Tip: flat surface, good   | |
| |  light, whole receipt in   | |
| |  frame.                    | |
| +----------------------------+ |
|                                |
|  Prefer not to scan?           |
|  Enter items manually          |
|                                |
|  > Scan settings               |  <- collapsed: OCR mode lives here
+--------------------------------+

```

After a file is chosen, scanning starts automatically:

```
+--------------------------------+
|  <  Scanning...                |
| +----------------------------+ |
| |   [receipt thumbnail]      | |
| |   Reading items...         | |
| |   ===========-----  60%    | |
| +----------------------------+ |
|  [Cancel]                      |
+--------------------------------+

```

- OCR mode becomes an advanced setting, defaulting to Cloud with automatic fallback.
- On desktop, a drag-and-drop zone replaces "Take photo".
- The thumbnail is kept for the "Original receipt" view later.

#### Screen 3: Workspace / item assignment (mobile)

```
+--------------------------------+
| Café Colombo, TRX      [ ... ] |
| 18 Apr 2026                    |
| 1 Scan > 2 Assign > 3 Share    |  <- pill, tappable, non-locking
+--------------------------------+
| (!) Totals don't match: items+ |
|     charges RM 215.76 vs       |
|     receipt RM 201.85  [Fix]   |
+--------------------------------+
| 3 of 8 items unassigned        |
| [Split unassigned equally]     |
+--------------------------------+
| | LAMPRAIS             42.00 | |  <- amber bar = unassigned
| | (A)(B)(C)(D)(E)  [All]     | |
+--------------------------------+
| | CHICKEN KOTTU        26.00 | |
| | [A][B](C)(D)(E)    [All]   | |  <- filled = assigned
+--------------------------------+
| | BIRYANI SET CHICKEN  39.00 | |
| | ...                        | |
+--------------------------------+
| [+ Add item]                   |
|                                |
| v Charges  RM 41.76            |  <- collapsed
|                                |
|                                |
+--------------------------------+
| A 0.00  B 0.00 C 0.00  ...  >  |  <- sticky totals strip, scrolls
| 5/8 assigned   [Review & share]|     horizontally; button = 56px
+--------------------------------+

```

- Chips are 44px+ circles with emoji avatars. Filled/outlined states are distinguishable by more than color (check mark on selected) for accessibility.
- The sticky bottom bar updates live on every tap, so the user always sees consequences.
- Tapping the people strip expands a bottom sheet with full per-person totals.

#### Screen 3, desktop

```
+----------------------------------------------------------------------+
| Splitlah   Café Colombo, TRX · 18 Apr 2026         [New bill v]      |
+--------------------------------------+-------------------------------+
| People: (A)(B)(C)(D)(E) [+ Add]      |  Who owes what                |
|                                      |                               |
| 3 of 8 unassigned [Split equally]    |  (A) Person 1     RM  0.00    |
|                                      |  (B) Person 2     RM  0.00    |
| Item              Price  Who         |  (C) Person 3     RM  0.00    |
| ---------------------------------    |  (D) Person 4     RM  0.00    |
| LAMPRAIS          42.00  (A)(B)(C)(D)|  (E) Person 5     RM  0.00    |
| CHICKEN KOTTU     26.00  (A)(B)(C)   |  -----------------------      |
| BIRYANI SET...    39.00  ...         |  Items            RM 174.00   |
| ...                                  |  Service 10%      RM  17.40   |
| [+ Add item]                         |  SST              RM  24.36   |
|                                      |  Total            RM 215.76   |
| v Charges (RM 41.76)                 |  (!) Receipt says RM 201.85   |
|                                      |                               |
|                                      |  [Copy]  [Share to WhatsApp]  |
+--------------------------------------+-------------------------------+

```

#### Screen 4: Final summary / share (mobile bottom sheet)

```
+--------------------------------+
|        ------  (drag handle)   |
|  Share the split               |
|                                |
|  (A) Aiman          RM 48.20   |
|      Lamprais, Lassi           |  <- tap to expand per-person detail
|  (B) Siti           RM 62.15   |
|  (C) Wei            RM 51.30   |
|  ...                           |
|  ----------------------------  |
|  Total              RM 215.76  |
|  (check) Matches receipt       |
|                                |
|  [ Share to WhatsApp ]         |  <- primary
|  [ Copy text ]                 |
|  Preview message  v            |
+--------------------------------+

```

- Per-person detail is collapsed by default, since the summary is for scanning, not reading.
- The WhatsApp message should open with the merchant and date, then one line per person with the amount in `RM`.
- "Preview message" shows exactly what will be sent. Don't hide the output users are about to publish to a group chat.
- Copy gives a visible confirmation (button label changes to "Copied" for ~2s).

### 3.5 Visual and typographic polish

**Color (Tailwind tokens)**

- **Neutrals:** `slate-50` page, `white` surfaces, `slate-900` text, `slate-500` secondary. Drop outer card borders on mobile; use `shadow-sm` + `ring-1 ring-slate-200` on cards only.
- **Single brand accent:** one color for primary actions and selected chips. Teal (`teal-600`) or a green ties well to the "split / settle" idea; avoid defaulting to near-black for every button, since it flattens the hierarchy.
- **Semantic colors, used sparingly:**
  - Amber (`amber-100` bg, `amber-500` bar) = unassigned / needs attention
  - Red = destructive only, and *only* in confirm dialogs or the edit state. Remove red from resting rows.
  - Green check = reconciled
- **Contrast:** hold 4.5:1 for all body text. Restaurants are dim, so don't use light-grey placeholder text for anything that carries meaning.

**Typography**

- One family (Inter or system UI) plus **tabular numerals** (`tabular-nums`) on every money value, so columns align and totals don't jitter as they update.
- Scale: 28/32 page title (empty state only), 20 section headers, 16 body (never smaller than 16 on inputs, to avoid iOS zoom), 13 secondary labels.
- **Make totals large.** Per-person amounts should be the biggest numbers on the page (20–24px semibold). Item prices are body size.
- Money format: `RM 42.00`, always two decimals, always right-aligned. Replace "MYR" labels with `RM` throughout; keep `CURRENCY = 'MYR'` as the ISO code internally and add a formatter (`Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' })` outputs `RM` natively).

**Spacing and layout**

- 4px base grid. 16px page gutters on mobile, 24px section gaps, 8–12px inside rows.
- Rows ≥ 64px tall on mobile with the item on line 1 and chips on line 2.
- Respect safe areas on the sticky bar: `pb-[env(safe-area-inset-bottom)]`.
- Cap desktop content at ~1100px; avoid the current pattern of a bordered card inside a bordered card.

**Micro-interactions** (keep them functional; this is a utility, not a showpiece)

- Chip toggle: 100ms scale + fill; light haptic via `navigator.vibrate(10)` where supported (feature-detect; it's a no-op on iOS Safari).
- Totals strip: number tween (150–200ms) when a value changes, so users see *whose* number moved.
- Unassigned counter: when it hits zero, the amber banner swaps to a green "All items assigned" for a moment and the Share button becomes the single dominant element.
- Copy: button text flips to "Copied", plus an `aria-live="polite"` announcement.
- Scan: skeleton rows while parsing, then rows fade in. Keep the receipt thumbnail visible so users can compare.
- Honor `prefers-reduced-motion`.

**Accessibility**

- Selected chips need more than color (check mark / ring).
- Chips are `<button aria-pressed>`; the item row is a labelled group.
- Everything reachable by keyboard on desktop; visible focus rings.

### 3.6 How this maps onto the existing roadmap


| Item                                         | Treatment                                                                                                                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `R-014` Unassigned indicator + split equally | Delivered as part of the row + banner pattern above                                                                                                                                                                           |
| `R-014` Sticky settlement bar                | Delivered as the sticky totals strip                                                                                                                                                                                          |
| `R-004` Self-service claims + QR             | Fits the same chip/row model later; the share sheet becomes a "Send claim link" option. Note: with in-memory-only state, a claim link can't work without a backend, so scope that against your constraints before committing. |
| `R-013` Diner estimate                       | Keep, but show it as "We guessed 5 people. Adjust?" inline in the chip tray                                                                                                                                                   |
| `r-011` OCR engine badge                     | Demote; replace with row-level "check this" flags and the reconciliation line                                                                                                                                                 |
| `r-011` Step indicator                       | Keep as a non-locking pill                                                                                                                                                                                                    |
| `r-011` Currency selector                    | Still P2; and out of scope given the MYR/`RM` constraint                                                                                                                                                                      |


### 3.7 Suggested build order

1. **Reconciliation line +** `RM` **formatter.** Smallest change, biggest trust gain.
2. **Chip-based assignment** replacing `<select>` (single `ItemRow` component for mobile and desktop).
3. **Unassigned state + "Split unassigned equally".**
4. **Sticky totals strip** (mobile) and **right column** (desktop).
5. **Empty-state and scan simplification** (auto-run OCR, collapse OCR mode).
6. **Share sheet** and message preview.
7. **Charges collapse** and duplicate-charge detection.
8. Polish: typography, color tokens, motion.

### 3.8 Risks and open questions

- **Parser quality gates everything.** If the parse in `03` (duplicate SST, 201.85 vs 215.76) is typical, no layout fixes it. Test the reconciliation flow against real Malaysian receipts, including SST/service-charge/rounding variants.
- **Tax-on-service-charge ordering:** Malaysian receipts sometimes apply SST on top of the service charge. The "extra charges as % of subtotal" model in `03` can't represent that, so the reconciliation line will show mismatches even for correct scans. Worth deciding whether charges can be compounding.
- **Item sharing across multiple people** splits equally, per [`features.md`](http://features.md). Uneven splits (e.g. one person had 2 of 3 portions) aren't supported. Don't add UI for this yet, but don't design chips in a way that rules out a future quantity stepper.
- **Test with real users on real phones.** I'm working from three screenshots, so thumb-reach claims above are inferred from layout, not measured.