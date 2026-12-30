# R-020 Personalized WhatsApp Receipt Design

Date: 2026-12-30

## Layout comparison and decision

The receipt header remains left-aligned. WhatsApp plain-text sharing does not
provide text alignment, so adding leading spaces would not reliably center it.
WhatsApp does render `*bold*` markers as bold text.

### Previous itemized layout

```text
🧾 Warung Kopi
📅 2026-12-20

🦊 Alice
Nasi Lemak RM 12.00
Subtotal: RM 12.00
Service: RM 1.20
Total: RM 13.20
```

### Chosen layout D — per-person total in bold heading

```text
🧾 Warung Kopi
📅 2026-12-20

*🦊 Alice — RM 13.20*

Items
• Nasi Lemak — RM 12.00

Subtotal: RM 12.00
Service: RM 1.20
```

The heading keeps the person's total prominent, followed by item details and
the subtotal/charge breakdown. Item names and prices remain on the same logical
line; a long item wraps as a single row rather than splitting an amount onto an
unrelated row. Shared items are reflected in each assignee's individual share.

### Consolidated totals

```text
🧾 Warung Kopi
📅 2026-12-20

*Per-person totals*

*🦊 Alice:* RM 13.20
*🐢 Bob:* RM 8.80
─────────────
*Total: RM 22.00*
```

### Original receipt

```text
🧾 Warung Kopi
📅 2026-12-20

*Original receipt*

Nasi Lemak — RM 12.00
→ 🦊 Alice

Truffle Fries — RM 16.00
→ Split between 🦊 Alice & 🐢 Bob

Sambal — RM 2.00
Unassigned

Subtotal: RM 30.00
Extra Charges: RM 2.00
─────────────
*Total: RM 32.00*
```

## Assignment usability research

The assignment control in `src/components/item-row.tsx` displayed only each
person's emoji, although its accessible button label contained the person's
name. The People View cards show emoji and name, but a user assigning from
Items View had to remember the emoji-to-person mapping. The chosen fix renders
the person's name beside the emoji in the assignment button, preserving
selection state and the existing accessible label. The shared `ItemRow` is
used by both mobile cards and desktop table rows.

## Verification

- The generated preview was opened in the app at a 390x844 mobile viewport;
  long receipt rows and multi-assignee status lines wrapped without inserting
  line breaks between a label and its amount.
- Personalized, consolidated, and original output were checked through the
  share sheet; the heading and date remain left-aligned.
- Assignment labels were checked in the mobile card layout at 390px and the
  desktop table at 1365px.
- `node --test src/lib/share-text.test.ts` passed.
- `npm run lint` passed with 0 errors and 3 existing warnings.
- `npm run build` passed, including TypeScript and static generation.

The browser check used the app's narrow-screen share preview. WhatsApp itself
was not opened on a physical phone, so device-specific rendering remains
unverified.
