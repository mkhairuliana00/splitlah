# R-018: Assign Items Layout Design Research

Date: 2026-12-30

## Question

How can the Assign Items section reduce nested card framing while keeping both assignment views clear on mobile and desktop?

## Research method and limits

Reviewed the current workspace composition and the mobile/desktop section components, then built a responsive [layout comparison prototype](r-018-layout-comparison.html) for the three framing directions in Items View and People View. The prototype was rendered at 390 × 844 and 1440 × 1100 to compare mobile stacking, desktop grouping, row dividers, long labels, prices, assignment states, and edit actions. The prior [UI/UX design spike](../docs/product/claudeSpike.md) independently identified the narrow content column and nested bordered cards. The original R-018 roadmap entry was recorded in commit `e967880` on a separate feature branch; this entry restores and expands it on the current roadmap.

The prototype is static: controls illustrate hierarchy and density but do not change app state. This comparison is not usability testing, an external benchmark study, or physical-device testing.

## Current layout evidence

The review workspace already has a mobile bottom settlement bar and uses the full available column inside page gutters. The Assign Items framing comes from component shells:

- `CARD_CLASS` gives top-level People, Assign Items, Charges, and Receipt Summary sections a white background, border, rounded corners, and padding.
- Mobile item rows inside Assign Items each have their own bordered white card.
- Expanded mobile charge editors use `CARD_CLASS` inside the Charges section, creating a card inside a card.
- Receipt details and Detailed receipts use bordered `<details>` wrappers around sections that also render bordered card shells.
- Detailed receipts can then show per-person receipt cards inside that additional framing.

The main inefficiency is therefore duplicated container treatment, not the item rows themselves. Items View uses individual item cards on mobile and a table on desktop; People View uses person cards and per-item checkbox rows. Both need to be considered. Desktop uses shared section components and should not lose its existing card treatment without a deliberate comparison.

## Directions considered

### A. Flatten the section shell; retain touchable item rows — recommended

Remove decorative card treatment from the Assign Items section shell on mobile. Keep its heading, deliberate spacing, and thin dividers for hierarchy. In Items View, retain the current item-level tap targets. In People View, use person headings plus flat item checkbox rows with separators instead of per-person cards. At desktop widths, preserve the Items table and compare it with the tighter-shell and headerless flat-row variants.

```text
Assign Items       3 unassigned
Items View | People View
Item name                 RM 12.00
──────────── divider ────────────
Item name                 RM 18.00
──────────── divider ────────────
People View:
🦊 Alice
☑ item name              RM 12.00
──────────── divider ────────────
☐ item name              RM 18.00
```

**Benefits:** Addresses card-on-card framing directly and preserves the assignment workflow. Options can be compared without changing assignment behavior.

**Tradeoff:** Needs deliberate spacing and dividers so both person groups and item boundaries remain scannable.

### B. Tighter nested cards

Keep current section and row card boundaries but reduce padding, border contrast, and gaps on mobile and desktop.

**Benefits:** Smallest visual change and likely easiest to implement.

**Tradeoff:** The duplicate framing remains, and tighter padding can make forms and assignment chips feel crowded rather than genuinely freeing space.

### C. Flat list rows without item cards or table headings

Remove individual item cards as well as the outer section shell, using separators to distinguish rows in Items View and People View. On desktop, omit the Items table headings as well.

**Benefits:** Highest information density.

**Tradeoff:** Assignment chips, editing controls, and multiple assignees may become visually crowded. Needs explicit comparison at desktop and mobile breakpoints.

## Recommendation

Use Direction A. In the mobile comparison it removes one enclosing surface without shrinking the item tap targets; person headings and row dividers retain grouping without the per-person card borders. B still reads as nested cards even with reduced padding. C is denser, but long names and assignment controls sit in a more crowded, less clearly grouped list. At desktop widths, retaining the Items table headings gives useful column orientation; removing the section shell is less disruptive than also dropping those headings.

Preserve assignment behavior and keep unrelated workspace sections, the desktop settlement panel, and the mobile sticky settlement bar out of scope. The static comparison supports a design recommendation, not implementation approval; any production UI change should be a separate follow-up.

## Implementation checks

R-018 is complete. The [responsive comparison prototype](r-018-layout-comparison.html) records the three alternatives in both views; this report records the selected direction and its tradeoffs. Direction A was selected and applied: the section shell and People View person cards are flattened, while Items View mobile item boundaries and desktop table headings remain. Assignment behavior is unchanged.
