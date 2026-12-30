# R-021: Mobile Workspace Layout Research

Date: 2026-12-30

## Question

How can the mobile bill workspace use its width and vertical space better without making item assignment harder or changing desktop?

## Research method and limits

Reviewed the current workspace composition and the mobile/desktop section components, then compared three layout directions against the existing user flow. The prior [UI/UX design spike](../docs/product/claudeSpike.md) independently identified the narrow content column and nested bordered cards.

This is a source-based design review, not user testing. No new browser screenshots, external benchmark study, or physical-device checks were performed. The roadmap acceptance criteria require viewport checks during implementation.

## Current layout evidence

The review workspace already has a mobile bottom settlement bar and uses the full available column inside page gutters. The repeated framing comes from component shells:

- `CARD_CLASS` gives top-level People, Assign Items, Charges, and Receipt Summary sections a white background, border, rounded corners, and padding.
- Mobile item rows inside Assign Items each have their own bordered white card.
- Expanded mobile charge editors use `CARD_CLASS` inside the Charges section, creating a card inside a card.
- Receipt details and Detailed receipts use bordered `<details>` wrappers around sections that also render bordered card shells.
- Detailed receipts can then show per-person receipt cards inside that additional framing.

The main inefficiency is therefore duplicated container treatment, not the item rows themselves. The existing desktop layout uses the same section components and should not lose its desktop card treatment.

## Directions considered

### A. Flat mobile canvas — recommended

Remove decorative card treatment from top-level section shells on mobile. Keep section headings, deliberate spacing, and thin dividers for hierarchy. Preserve item-level cards because they make each tap target and its assignment chips easy to distinguish. Render charge editors as compact grouped rows rather than nested full cards. Remove redundant borders around mobile disclosure content. Restore the existing card shells at the desktop breakpoint.

```text
Receipt details  >
────────────────
People
names and controls
────────────────
Assign Items       3 unassigned
[item row card]
[item row card]
────────────────
Charges · RM 7.50  >
Detailed receipts  >

[existing sticky totals and Review & share]
```

**Benefits:** Addresses the card-on-card effect directly, keeps the current order and interaction model, and limits the change to responsive presentation.

**Tradeoff:** Needs careful spacing and dividers so the flat sections remain easy to scan.

### B. Tighter nested cards

Keep all current card boundaries but reduce padding, border contrast, and gaps.

**Benefits:** Smallest visual change and likely easiest to implement.

**Tradeoff:** The duplicate framing remains, and tighter padding can make forms and assignment chips feel crowded rather than genuinely freeing space.

### C. Assign-first mobile workspace

Make the item list the central surface, collapse People into a compact person strip/editor, and keep receipt metadata, charges, and detailed receipts secondary.

**Benefits:** Gives the most screen area to the repeated assignment task.

**Tradeoff:** Changes information hierarchy and possibly interaction patterns. This is a broader redesign than needed to fix nested cards and would need its own interaction validation.

## Recommendation

Start with Direction A. Flatten only the outer mobile shells and remove redundant disclosure wrappers; keep the individual item cards, controls, section order, desktop panels, and existing sticky settlement bar. Do not add another sticky control or move People/Charges in this first slice.

This isolates the layout fix from changes to bill behavior. If the flat canvas still feels too long after viewport review, consider Direction C as a separate design decision rather than combining it with the first implementation.

## Implementation checks

The matching backlog criteria are in [R-021](../docs/product/roadmap.md#r-021--reduce-nested-card-framing-on-mobile). In particular, inspect narrow mobile widths with multiple people/items and expanded charge/receipt content; confirm touch targets and sticky-bar clearance, and verify desktop remains unchanged.
