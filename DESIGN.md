---
version: alpha
name: Portal-pengaju-dossier
description: An official proposal dossier presented as a gallery of full-bleed tiles. White and paper tiles alternate with logo-navy tiles; SF-style tight headlines are set in Newsreader; one gold action color carries every call to act. UI chrome recedes, the dossier tabs show progress, and the single drop-shadow rests under the letter preview.

colors:
  primary: "#FDC115"
  on-primary: "#081A4C"
  primary-text-on-light: "#8a6500"
  navy: "#081A4C"
  canvas: "#FFFFFF"
  canvas-paper: "#F2F5F9"
  ink: "#12192b"
  ink-muted: "#4a5570"
  hairline: "#d3dae6"
  body-on-dark: "#FFFFFF"
  body-muted-on-dark: "#cdd6ee"
  info: "#3E7EB7"
  success: "#4d7d0c"
  success-mark: "#81C421"
  error: "#B94003"

typography:
  display:      {fontFamily: "Newsreader, Georgia, serif", fontSize: 56px, fontWeight: 600, lineHeight: 1.07, letterSpacing: -0.56px}
  display-lg:   {fontFamily: "Newsreader, Georgia, serif", fontSize: 40px, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.4px}
  tagline:      {fontFamily: "Newsreader, Georgia, serif", fontSize: 21px, fontWeight: 600, lineHeight: 1.19, letterSpacing: 0}
  numeral:      {fontFamily: "Newsreader, Georgia, serif", fontSize: 38px, fontWeight: 600, lineHeight: 1, fontVariantNumeric: tabular-nums}
  lead:         {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 21px, fontWeight: 400, lineHeight: 1.4, letterSpacing: -0.17px}
  body:         {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 17px, fontWeight: 400, lineHeight: 1.5, letterSpacing: -0.17px}
  body-strong:  {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 17px, fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.17px}
  button:       {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 17px, fontWeight: 600, lineHeight: 1, letterSpacing: 0}
  button-utility: {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 14px, fontWeight: 600, lineHeight: 1.29, letterSpacing: -0.2px}
  label:        {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 14px, fontWeight: 600, lineHeight: 1.43, letterSpacing: -0.2px}
  caption:      {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 14px, fontWeight: 400, lineHeight: 1.43, letterSpacing: -0.2px}
  nav-link:     {fontFamily: "IBM Plex Sans, system-ui, sans-serif", fontSize: 12px, fontWeight: 400, lineHeight: 1, letterSpacing: -0.12px}

rounded: {none: 0px, sm: 8px, md: 10px, lg: 18px, pill: 9999px}
spacing: {xxs: 4px, xs: 8px, sm: 12px, md: 16px, lg: 24px, xl: 32px, xxl: 48px, section: 80px, section-tight: 56px}

components:
  global-nav:        {backgroundColor: "{colors.navy}", textColor: "{colors.body-on-dark}", typography: "{typography.nav-link}", height: 44px}
  sub-nav-frosted:   {backgroundColor: "{colors.canvas-paper}", textColor: "{colors.navy}", typography: "{typography.tagline}", height: 52px}
  button-primary:    {backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", typography: "{typography.button}", rounded: "{rounded.pill}", padding: 11px 22px}
  button-secondary-pill: {backgroundColor: transparent, textColor: "{colors.navy}", typography: "{typography.button}", rounded: "{rounded.pill}", padding: 11px 22px}
  tile-dark:         {backgroundColor: "{colors.navy}", textColor: "{colors.body-on-dark}", typography: "{typography.display-lg}", rounded: "{rounded.none}", padding: 80px}
  tile-light:        {backgroundColor: "{colors.canvas}", textColor: "{colors.ink}", rounded: "{rounded.none}", padding: 80px}
  tile-paper:        {backgroundColor: "{colors.canvas-paper}", textColor: "{colors.ink}", rounded: "{rounded.none}", padding: 80px}
  dossier-tab:       {backgroundColor: "{colors.canvas-paper}", textColor: "{colors.ink-muted}", typography: "{typography.label}", rounded: 8px 8px 0 0}
  dossier-tab-active: {backgroundColor: "{colors.navy}", textColor: "{colors.body-on-dark}", rounded: 8px 8px 0 0}
  folio:             {backgroundColor: "{colors.canvas}", textColor: "{colors.ink}", rounded: "{rounded.md}"}
  floating-action-bar: {backgroundColor: "{colors.canvas-paper}", textColor: "{colors.ink}", typography: "{typography.body}", padding: 12px 22px}
  field:             {backgroundColor: "{colors.canvas}", textColor: "{colors.ink}", typography: "{typography.body}", rounded: "{rounded.sm}", height: 44px}
  utility-card:      {backgroundColor: "{colors.canvas}", textColor: "{colors.ink}", rounded: "{rounded.lg}", padding: 24px}
  letter-sheet:      {backgroundColor: "{colors.canvas}", textColor: "{colors.ink}", typography: "{typography.body}", rounded: 4px, padding: 34px}
  footer:            {backgroundColor: "{colors.canvas-paper}", textColor: "{colors.ink-muted}", typography: "{typography.caption}", padding: 36px}
---

## Overview

The portal helps ATR/BPN civil servants prepare a Satyalancana Karya Satya proposal. One official dossier progresses from eligibility through preparation, entry, preview, and delivery. This file merges two sources: the **proposal-dossier direction** (palette, concept, workflow structure) and the **tile-gallery system** (full-bleed alternating surfaces, tight display type, pill actions, single shadow). Where they differ, the dossier palette and workflow facts win and the gallery system supplies structure.

- **Surface:** pengaju portal, a task-focused application flow.
- **Audience:** ATR/BPN civil servants.
- **Job:** check eligibility, prepare attachments, enter data, preview letters, follow delivery steps.
- **Constraints:** preserve Indonesian terminology, the React/Vite stack, real requirements, autosave, validation.
- **Metaphor:** the ordered folio and its register of attachments.
- **Signature:** the form stepper reads as labeled dossier tabs. Second signature: navy and white tiles alternate so the colour change itself divides sections.
- **Emotion:** composed, clear, trustworthy.
- **Motion verb:** settle into register. Panels slide a few pixels into alignment; presses shrink to 95%.
- **Anchor:** four named attachments, a four-step form, a three-stage verification route.

### Concept comparison

Scores 1 to 5. Portability is better when lower.

| Concept | Idea | Signature | O / F / Fe / P |
|---|---|---|---|
| **The proposal dossier** | One ordered official folio. | Wizard step tabs; title and deadline register. | 4 / 5 / 5 / 2 |
| **The service counter** | A calm desk for one application. | Eligibility check hands into the form. | 3 / 4 / 4 / 4 |
| **The review chain** | Three verification stops as the site path. | Three-stage path. | 3 / 4 / 4 / 3 |

**Chosen:** the proposal dossier, because it follows the real attachment and step structure without inventing process facts.

## Colors

The palette is the logo palette. No colour was added beyond neutral text tones.

- **Gold** (`{colors.primary}` #FDC115): the single action colour and the deadline. Text on gold is navy. Gold is never used for plain decoration.
- **Dark gold** (`{colors.primary-text-on-light}` #8a6500): gold when it must carry text on white or paper.
- **Navy** (`{colors.navy}` #081A4C): structure. Global nav, hero, dark tiles, active tabs, headings on light surfaces.
- **White** (`{colors.canvas}`) and **Paper** (`{colors.canvas-paper}` #F2F5F9): reading surfaces. They alternate with navy so every section change is a surface change.
- **Rust, green, blue** (`#B94003`, `#81C421` with text step `#4d7d0c`, `#3E7EB7`): semantic only. Rust is error or missing, green is success or eligible, blue is information and rules above fact groups.
- **Ink / muted / hairline** (`#12192b`, `#4a5570`, `#d3dae6`): neutral text and dividers.
- **On dark:** white text, secondary text `#cdd6ee`, gold for in-copy links and focus.

Target mix: about 70% white and paper, 20% navy, under 10% gold and semantic colours combined. No gradients anywhere.

## Typography

- **Display and headings:** Newsreader 600, compact line-height, balanced wrapping, slight negative tracking from 21px up.
- **Body and UI:** IBM Plex Sans. Body runs at **17px / 1.5**, not 16px, to slow the reading pace.
- **Weights:** 400 and 600 only. 500 is not used; mid-weight reads always use 600.
- **Numerals:** Newsreader tabular for counters, years, and attachment numbers.
- No all-caps labels. Body lines stay under 70 characters.

| Token | Size | Use |
|---|---|---|
| `display` | 56px (fluid down to 38px) | Hero title |
| `display-lg` | 40px (fluid down to 30px) | Section titles |
| `tagline` | 21px | Group titles, sub-nav title, route stages |
| `numeral` | 38px | Attachment numbers |
| `lead` | 21px | Hero and section intro |
| `body` / `body-strong` | 17px | Instructions, field values |
| `label` / `caption` | 14px | Labels, hints, errors, autosave |
| `nav-link` | 12px | Global nav |

## Layout

- **Base unit:** 8px; 4px for tight type adjustments. Tokens: 4, 8, 12, 16, 24, 32, 48, 80.
- **Tiles:** every section is a full-bleed tile with 80px vertical padding (56px for compact sections and on mobile). Tiles touch edge to edge with no gap and no divider line.
- **Rhythm:** navy hero, white, paper, navy form, white, paper, navy delivery, paper footer. Compact instruction sections alternate with open reading sections.
- **Container:** 1160px content width. 12-column desktop composition, hero split 7/5, four attachment columns.
- **Alignment:** left-aligned text. Centre only for the letter title.

```text
GLOBAL NAV (44px, navy)  + SUB-NAV (52px, frosted paper, title + gold CTA)

HERO / navy tile / split register
[proposal title + purpose, 7 cols] [deadline + count, 5 cols]

ELIGIBILITY / white tile
[10 years] [20 years] [30 years]  tabs switch the rules, plus a year checker

ATTACHMENTS / paper tile / numbered index
[01 DRH] [02 Rekap] [03 Berita acara] [04 Penerbitan kedua]

APPLICATION / navy tile / white working folio
[title + intro + dossier step tabs] [fields + upload] [floating action bar]

LETTER PREVIEW / white tile / document index
[Lampiran I] [II] [III] [IV]  sheet carries the single shadow

INTEGRATION / paper tile / two utility cards
[SIMPEG] [SIASN]

DELIVERY / navy tile / nested route
[folder tree] [physical + digital destinations]
[Kantor Pertanahan -> Kanwil -> Biro SDM]

FOOTER / paper / [program name] [ministry]
```

## Elevation and depth

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow, no border | Tiles, navs, footer, text |
| Hairline | 1px `{colors.hairline}` | Folio, fields, utility cards |
| Backdrop blur | `saturate(180%) blur(20px)` on paper at 80% | Sub-nav and floating action bar |
| Document shadow | `rgba(0,0,0,0.22) 3px 5px 30px` | The letter sheet only |

There is exactly **one** drop-shadow, and it sits under the letter preview, the one object in this portal that behaves like a document resting on a desk. No shadows on cards, buttons, or text. Elevation otherwise comes from surface change.

## Shapes

| Token | Value | Use |
|---|---|---|
| `none` | 0 | Tiles |
| `sm` | 8px | Fields, dossier tab tops |
| `md` | 10px | Folio, deadline card |
| `lg` | 18px | Utility cards |
| `pill` | 9999px | Every button and call to action |

Attachment entries use open rules, not card shells. Do not mix radii outside this scale.

## Components

- **Global nav:** navy, 44px, 12px white links. Sections only, no actions. Mark the section in view with a quiet filled surface and `aria-current="location"`.
- **Sub-nav frosted:** sticky below the global nav. Title in `{typography.tagline}` on the left, one gold pill on the right ("Lanjutkan pengajuan").
- **Primary button:** gold pill, navy text, 11px by 22px. Press shrinks to `scale(0.95)`. Hover lifts 1px with no shadow. One per view.
- **Secondary pill:** transparent with a 1.5px outline in navy (white on navy tiles).
- **Dossier tabs:** paper, muted text, 8px top corners. Active is solid navy and joins the rule beneath. Arrow keys move between tabs. Used for the jenjang selector, the form steps, and the letter index.
- **Folio:** white panel on the navy form tile. Progress bar and step tabs on top, fields in an auto-fit grid, floating action bar at the bottom. The wizard is a semantic form: Enter advances through a valid step, and submits from the review step.
- **Form actions:** use 44px icon buttons for the secondary save and preview actions, named for assistive technology; keep the destructive reset and primary next/send actions text-labeled. On phones, keep previous/save/preview in one utility row, give next/send a full-width primary row, place reset in its own full-width row, and keep draft status below. The previous-step label may collapse to its back icon.
- **Fields:** label above, 44px minimum height, hairline border, navy on focus, rust when invalid, error text below.
- **Upload zone:** dashed hairline, gold-dark edge on hover or focus.
- **Utility card:** white, hairline, 18px radius, 24px padding, one ghost pill.
- **Letter sheet:** white serif sheet, filled values on pale gold, missing values in rust with the field name in brackets.
- **Verification route:** a line with three nodes (horizontal on desktop, stacked on mobile). Gold node, white line on navy.

## Visual hierarchy

| Level | Role | Treatment |
|---|---|---|
| L1 | Page identity, deadline | `display`, white on navy, gold deadline card edge |
| L2 | Section title, primary action | `display-lg`; gold pill |
| L3 | Group titles, numerals | `tagline`, `numeral` |
| L4 | Instructions, labels, controls | `body`, `label` |
| L5 | Support and system feedback | `caption`; semantic colour for status |

Reading order per screen: where am I (nav, active tab), what is the job (heading), what is next (one gold pill), what do I need (supporting columns). Each level differs from its neighbour by at least two properties.

| Section | Primary action | Structure |
|---|---|---|
| Hero | Periksa kelayakan | Deadline, count of attachments and steps |
| Eligibility | Cek jenjang | Three-fact rule set under tabs |
| Attachments | none (reference) | Four numbered columns |
| Application | Simpan dan lanjut | Progress, step tabs, fields |
| Letter preview | none (live) | Lampiran I to IV index |
| Integration | Isi dari SIMPEG / Cocokkan dengan SIASN | Paired cards |
| Delivery | none (instructions) | Tree, three-stage route |

## Design principles

1. **One dossier, one path.** Nothing is introduced that is not part of the real workflow.
2. **Surface change is the divider.** No section borders; the tile colour alternates.
3. **Structure carries information.** Numbers only for real sequences (attachments, steps).
4. **Gold means act or be on time.** One gold action per view.
5. **Colour never works alone.** Pair status colour with text or shape.
6. **Users never lose work.** Visible autosave, field-level validation, errors that name the fix.
7. **Indonesian first.** Keep DRH, SIMPEG, SIASN, Kanwil, Biro SDM, Lampiran. Sentence case, active verbs, one name per action.
8. **Motion answers the person.** Panels settle a few pixels on tab change; presses shrink. Nothing animates on its own.
9. **Operational before promotional.** No marketing pages, metrics, awards, or imagery.

## Do and don't

| Do | Don't |
|---|---|
| Alternate navy and white or paper tiles | Add borders or gradients between sections |
| Use gold only for the next action and the deadline | Add a second gold button or a second accent |
| Set body at 17px, weights 400 and 600 | Use weight 500 or body below 16px |
| Use pill shape for every action | Mix radii outside the scale |
| Keep the one shadow under the letter sheet | Put shadows on cards, buttons, or text |
| Use open rules for attachments | Wrap every item in a shadowed card |
| Pair every status colour with text | Signal errors by colour alone |

## Responsive behavior

| Width | Key changes |
|---|---|
| Above 860px | Full layout, hero 7/5, four attachment columns, two utility cards |
| 521 to 860px | Hero stacks (title first); attachments in two columns; letter index becomes a horizontal tab row; global nav title hides |
| 520px and below | Single column; tab rows scroll horizontally; tile padding 56px; floating action bar keeps the primary action |

Touch targets are at least 44px. Content order never changes between breakpoints.

## Interaction states

| State | Treatment |
|---|---|
| Press | `scale(0.95)` on buttons |
| Hover (primary) | 1px lift, no shadow |
| Hover (other) | Underline or border colour change |
| Focus | 3px outline, navy on light surfaces and gold on navy, offset 2px, always visible |
| Active tab | Solid navy |
| Invalid | Rust border, message below, focus moves to first invalid field |
| Saved | "Tersimpan otomatis" in muted caption |
| Disabled | 50% opacity, not focusable |

## Accessibility

Text contrast at least 4.5:1 (3:1 for large text and control borders). Full keyboard operation with arrow-key tabs. Landmarks for navigation, main, footer. Live regions for autosave, eligibility results, submission status, and Admin loading/errors. Admin detail toggles expose expanded state; mobile Admin controls keep 44px minimum touch targets. Reduced motion removes the settle animation and smooth scroll. Dark mode follows the system and keeps the hierarchy.

## Scope and genericness check

The design uses the real four-attachment, four-step, three-stage workflow as its structure. It keeps the authenticated role-based app and does not add public marketing pages or a standalone 404 route. No metrics, awards, credentials, or imagery were added. The deadline date is not specified and must come from Biro SDM.

## Standalone applicant page

`frontend/src/pengaju/index.html` follows the same palette, typography, tile rhythm, and dossier tabs. Native buttons and landmarks support keyboard use; mobile navigation and form panels expose their expanded state to assistive technology.

## Iteration guide

1. Work on one component at a time and reference its YAML key.
2. Use token references, never inline hex.
3. Display stays Newsreader 600; body stays IBM Plex Sans 400 at 17px.
4. When in doubt about emphasis, change the tile surface before adding chrome.

## Known gaps

- Real deadline date, eligibility rule text, and attachment requirements come from Biro SDM and are placeholders.
- SIMPEG and SIASN connections are not specified.
- Error states beyond field validation (upload failure, server rejection) are not yet designed.
