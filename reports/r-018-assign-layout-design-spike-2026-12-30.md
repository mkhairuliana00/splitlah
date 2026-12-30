# R-018: Assign Items Layout Design Research

Date: 2026-12-30

## Question

How can the Assign Items section reduce nested card framing while keeping both assignment views clear on mobile and desktop?

## Research method and limits

Reviewed the current workspace composition and the mobile/desktop section components, then compared three layout directions against the existing user flow. The prior [UI/UX design spike](../docs/product/claudeSpike.md) independently identified the narrow content column and nested bordered cards. The original R-018 roadmap entry was recorded in commit `e967880` on a separate feature branch; this entry restores and expands it on the current roadmap.

This is initial source-based research, not a completed visual spike or user testing. No new mobile/desktop mockups, browser screenshots, external benchmark study, or physical-device checks were performed. Those comparisons remain part of the roadmap acceptance criteria.

## Current layout evidence

The review workspace already has a mobile bottom settlement bar and uses the full available column inside page gutters. The Assign Items framing comes from component shells:

- `CARD_CLASS` gives top-level People, Assign Items, Charges, and Receipt Summary sections a white background, border, rounded corners, and padding.
- Mobile item rows inside Assign Items each have their own bordered white card.
- Expanded mobile charge editors use `CARD_CLASS` inside the Charges section, creating a card inside a card.
- Receipt details and Detailed receipts use bordered `<details>` wrappers around sections that also render bordered card shells.
- Detailed receipts can then show per-person receipt cards inside that additional framing.

The main inefficiency is therefore duplicated container treatment, not the item rows themselves. Items View uses individual item cards on mobile and a table on desktop; People View uses person cards and per-item checkbox rows. Both need to be considered. Desktop uses shared section components and should not lose its existing card treatment without a deliberate comparison.

## Directions considered

### A. Flat section shell with row dividers — recommended for comparison

Remove decorative card treatment from the Assign Items section shell on mobile. Keep its heading, deliberate spacing, and thin dividers for hierarchy. In Items View, preserve the current item-level tap targets while comparing them against flat rows with dividers. In People View, compare person section headings plus flat item checkbox rows against the current per-person cards. Compare desktop variants as well, retaining the table option for Items View and avoiding unnecessary changes to surrounding workspace sections.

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

### C. Flat list rows without item cards

Remove individual item cards as well as the outer section shell, using separators to distinguish rows in Items View and People View.

**Benefits:** Highest information density.

**Tradeoff:** Assignment chips, editing controls, and multiple assignees may become visually crowded. Needs explicit comparison at desktop and mobile breakpoints.

## Recommendation

Use Direction A as the starting candidate, but compare A, B, and C in both Items View and People View at mobile and desktop widths before deciding. Preserve all assignment behavior and keep unrelated workspace sections, the desktop settlement panel, and the mobile sticky settlement bar out of scope.

The current evidence supports testing the framing variants, but is not enough to call the visual spike complete. The research should include visual mockups or browser render comparisons that make card boundaries, row dividers, touch target size, long labels, and edit actions directly comparable.

## Implementation checks

The acceptance criteria are in [R-018](../docs/product/roadmap.md#r-018--design-spike-simplify-the-assign-items-layout). Complete visual comparisons for Items View and People View on mobile and desktop, then recommend a direction and record its tradeoffs. Implementation is a separate follow-up.
