---
name: Applausometer
description: A dark, stage-ready console for measuring and comparing crowd reactions.
colors:
  page: "#111a28"
  surface: "#192638"
  instrument: "#101927"
  line: "#39495e"
  text: "#f3f5fa"
  muted: "#b4c1d3"
  amber: "#ffca68"
  ink: "#1e1920"
  danger: "#ffc1af"
typography:
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-.035em"
  headline:
    fontFamily: "system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.65vw, 3.7rem)"
    fontWeight: 750
    lineHeight: 1.08
    letterSpacing: "-.04em"
  label:
    fontFamily: "system-ui, sans-serif"
    fontSize: ".75rem"
    fontWeight: 650
rounded:
  segment: "2px"
  control: "6px"
  instrument: "8px"
  panel: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: ".65rem 1rem"
  button-secondary:
    backgroundColor: "{colors.instrument}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: ".65rem 1rem"
  text-input:
    backgroundColor: "{colors.instrument}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: ".625rem .75rem"
  console-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
  meter-instrument:
    backgroundColor: "{colors.instrument}"
    textColor: "{colors.text}"
    rounded: "{rounded.instrument}"
    padding: ".875rem .75rem"
---

# Design System: Applausometer

## Overview

**Creative North Star: "The Stage Console"**

Applausometer is a working instrument for a live room: a large, legible clock and segmented level meter lead, while the leaderboard supports the decision after each round. The visual world is a dark ink-blue console with quiet blue-gray structure and a clear amber signal. It favors readable type, deliberate contrast, and controls that remain easy to find on a phone or from across a room.

The room display extends the same console, palette, and system type into a larger stage view. Its team name, timer, and meter scale up for presentation, while management controls recede when presentation mode is active. The interface remains an instrument first, not a decorative dashboard.

**Key Characteristics:**
- Ink-blue surfaces with blue-gray rules keep the live instrument calm and legible.
- Amber carries the active signal, the leading score, and the primary action.
- A segmented meter, tabular timer, and compact scoreboard make the round readable at a glance.

## Colors

The palette pairs deep blue-charcoal surfaces and cool pale text with a single warm signal accent; muted blue-gray supports secondary information, and soft apricot marks errors.

### Primary
- **Signal Amber:** Reserved for the primary action, live/countdown states, active meter segments, and leading scores.

### Neutral
- **Midnight Blue:** The page canvas behind the working surfaces.
- **Console Slate:** The default surface for consoles, leaderboard panels, and dialogs.
- **Instrument Ink:** The recessed field behind the clock, meter, and text inputs.
- **Blue-Gray Rule:** Thin dividers and outlines separating adjacent parts of the console.
- **Cool White:** Primary text and high-priority links.
- **Muted Blue-Gray:** Labels, supporting copy, idle states, and secondary counts.
- **Warm Ink:** Text placed on the amber primary action.

### Named Rules
**The Signal-Not-Decoration Rule.** Amber marks a live or leading state and the primary action; keep passive structure in the blue-gray neutrals.

## Typography

**Display Font:** System UI (with sans-serif fallback)

**Body Font:** System UI (with sans-serif fallback)

**Character:** A compact, familiar sans-serif keeps operational labels quiet and familiar. Heavier, tightly tracked headings and tabular timer numerals give the live readout authority without introducing a separate display face.

### Hierarchy
- **Display** (weight 750, fluid 2.6–5.75rem, line-height 1): The room clock scales with the viewport; the team name grows further in presentation mode.
- **Headline** (weight 750, fluid 1.75–3.7rem, line-height 1.08): The queued team name on the room stage.
- **Title** (weight 700, 1.5rem mobile / 1.875rem wide, line-height 1.1): The product name in the masthead.
- **Body** (weight 400, 1rem, line-height 1.5): Default reading text and interface copy.
- **Label** (weight 650, .75rem): Instrument labels and compact table headings; supporting labels use muted color.
- **Section heading** (weight inherited, 1.125rem, line-height 1.2): Console and leaderboard section titles.

**The Read-at-a-Glance Rule.** Keep timer digits tabular and high contrast; the active timer shifts to amber without changing its layout.

## Layout

The interface is a centered, bounded console with a masthead, working area, and supporting footer. On phones, the meter/console precedes the leaderboard in a single column; the primary round action spans the console width. At 48rem, the working console and leaderboard sit side by side. The room display remains single-column until 56rem, then pairs its stage with the board; its outer shell can widen to 90rem for projection.

Spacing uses a compact progression from 4px through 24px, with 40px available for larger outer breathing room. Phone controls and summaries retain generous minimum heights, while labels, table metadata, and dividers stay compact. At 32rem and below, the masthead tightens; at very narrow widths, room management forms stack.

## Elevation & Depth

The system is flat: no box shadows are defined. Depth comes from the contrast between the page canvas, panel surface, and darker inset instrument, reinforced by thin blue-gray borders. Dialogs use a darker translucent backdrop rather than a shadow stack.

**The Flat Instrument Rule.** Separate resting surfaces with tone and a fine border, not ornamental shadows.

## Shapes

The form language uses softly rounded rectangular panels, smaller rounded instrument wells, and compact control corners. Meter segments stay nearly square, so the signal reads as a row of marks rather than a pill-shaped progress bar. Outlines are thin and functional; no decorative clipping or capsule treatment is used.

## Components

### Buttons
- **Character:** Confident, high-contrast controls with clear primary/secondary distinction.
- **Shape:** Gently rounded corners (6px); controls are at least 48px high.
- **Primary:** Amber fill with warm-ink text; approximately 10px × 16px inner padding. The round-start action fills its form width.
- **Hover / Active:** Primary lightens on hover and deepens on press; secondary shifts to a slightly lighter instrument tone.
- **Focus / Disabled:** A 2px amber focus outline sits 3px outside the control. Disabled primary controls use a subdued slate fill and muted text.
- **Secondary / Text:** Secondary controls use an outlined dark instrument surface. Text actions remain unfilled and underlined, with amber hover feedback.

### Cards / Containers
- **Corner Style:** Rounded console and leaderboard panels (12px), with a rounded instrument inset (8px).
- **Background:** Panels use console slate; instrument wells use instrument ink.
- **Shadow Strategy:** Flat; separation comes from tone and a 1px rule.
- **Border:** Blue-gray outline around major panels and the inset meter.
- **Internal Padding:** Console padding increases from 14px on phones to 20–24px on wide screens; leaderboard headings and rows keep a tighter rhythm.

### Inputs / Fields
- **Style:** Dark instrument surface, 1px blue-gray outline, 6px corners, and at least 48px height.
- **Focus:** Shared 2px amber outline with 3px offset.
- **Error / Read-only:** Invalid fields use the soft danger color for their border; read-only fields return to the quiet panel rule.

### Navigation
- **Style:** A compact masthead pairs the wordmark with a single context link or display label. Links use the main text color and turn amber on hover; at narrow widths the note shrinks rather than adding a separate navigation bar.

### Stage Instrument
The distinctive meter pairs a tabular countdown with twenty discrete level segments and quiet/loud endpoints. The room display keeps the same instrument but gives the clock and segments more room; presentation mode enlarges the stage information and hides room-management sections.

### Leaderboard
The scoreboard is a bordered companion panel with a quiet header, compact three-column table, and a concise leader callout. The highest score is highlighted in amber; rank and score remain easy to scan without adding chart decoration.

## Do's and Don'ts

### Do:
- **Do** keep the working meter and countdown visually ahead of the leaderboard.
- **Do** use amber for live/countdown states, the leading result, and primary actions.
- **Do** preserve the single-column phone flow and move the board beside the console only at the established wide breakpoints.
- **Do** give the room stage more scale for presentation without changing its palette or type family.

### Don't:
- **Don't** turn the meter into a continuous gradient or remove its discrete signal segments.
- **Don't** add shadows to resting panels; use tonal contrast and fine borders.
- **Don't** introduce a second display typeface or a new accent color for the room display.
