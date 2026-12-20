# R-015: Malaysian food imagery design spike

Status: queued; exploration has not started. [Backlog and acceptance criteria](../product/roadmap.md#r-015--design-spike-malaysian-food-imagery-on-the-main-page).

## Brief

Give the main page a picture of Malaysian food that makes the app feel connected to shared Malaysian meals. The target is the `empty` stage in `src/components/scan-split-app.tsx`, before scanning begins.

Explore these starting directions, without treating either as selected:

1. **Food beside the introduction:** a distinct photo panel on desktop, with a compact crop above or beside the introduction on mobile.
2. **Food within a hero card:** a contained image integrated with the headline and actions, with a mobile crop that keeps controls legible and easy to reach.

Use recognizable food such as nasi lemak, roti canai, or a shared spread as candidate subjects. Choose the subject during exploration; avoid embedding text or product controls into the image itself.

## Work and deliverables

1. Inspect the current main page at mobile and desktop sizes. Record the space occupied by the headline, actions, and active OCR warning.
2. Produce two visual directions with representative imagery and mobile/desktop mockups. Label placeholder imagery and record its source or generation provenance.
3. Compare image prominence, cropping, text readability, action visibility, warning placement, and how much scrolling is needed to start scanning. Include narrow mobile and image-loading/failure states.
4. Recommend one direction with a short rationale. Specify image subject/style, crop/focal point, responsive placement, decorative versus informative alt-text treatment, and an optimized asset/loading approach with explicit dimensions to avoid layout shift.
5. Deliver a reviewable design report with mockups and the recommended implementation scope. Identify the candidate asset's usage rights or generation provenance and any unresolved selection questions.

## Boundaries and completion

Keep the existing Scan a receipt, Try a sample receipt, and manual entry actions. Preserve space for session OCR warnings. Restrict exploration to the main-page presentation; scanning, diner confirmation, assignment, and share behavior remain outside the spike.

No production asset or layout is selected by this brief. The spike is complete when the alternatives and recommendation can be reviewed against the roadmap acceptance criteria. Record the resulting decision before implementing the chosen design. If implementation is requested later, follow [QA Pipeline gate 2](../qa-pipeline.md#gate-2--done) and verify the relevant responsive main-page flows.
