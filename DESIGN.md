---
name: Clapometer
description: A stage-ready crowd meter in the Climate + Health Hackathon colors.
colors:
  page: "#122a20"
  surface: "#19392a"
  instrument: "#0e241a"
  line: "#416450"
  text: "#f8f8ec"
  muted: "#bbcdbd"
  amber: "#edcc43"
  ink: "#141807"
  danger: "#ffc1af"
  event-green: "#23462d"
  signal-idle: "#30503d"
  control-outline: "#6c8c75"
  primary-hover: "#ffe478"
  primary-active: "#ddba30"
  secondary-hover: "#254533"
  scrim: "#09180fd6"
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

# Design System: Clapometer

## Overview

**Creative North Star: "The Stage Console"**

Clapometer is a working instrument for a live room: a large, legible clock and segmented level meter lead, while the leaderboard supports the decision after each round. The Climate + Health Hackathon banner supplies the gold masthead, near-black title, tracked event name, and green palette. The forest-green work area keeps controls and live readings easy to find on a phone or from across a room.

The room display extends the same console, palette, and system type into a larger stage view. Its team name, timer, and meter scale up for presentation, while management controls recede when presentation mode is active. The interface remains an instrument first, not a decorative dashboard.

**Key Characteristics:**
- Forest-green surfaces with sage rules keep the live instrument legible.
- Hackathon gold owns the masthead, leading score, and primary action; the live meter progresses from green through gold to red.
- A segmented meter, tabular timer, and compact scoreboard make the round readable at a glance.

## Colors

The palette pairs forest-green surfaces and warm white text with hackathon gold; muted sage supports secondary information, and soft apricot marks errors.

### Primary
- **Hackathon Gold:** The masthead field, primary action, live/countdown states, middle meter segments, and leading scores.

### Neutral
- **Deep Forest:** The page canvas behind the working surfaces.
- **Console Green:** The default surface for consoles, leaderboard panels, and dialogs.
- **Instrument Ink:** The recessed field behind the clock, meter, and text inputs.
- **Sage Rule:** Thin dividers and outlines separating adjacent parts of the console.
- **Warm White:** Primary text and high-priority links on dark green.
- **Muted Sage:** Labels, supporting copy, idle states, and secondary counts.
- **Warm Ink:** Title and primary action text on gold; secondary masthead text uses Event Green.

### Named Rules
**The Signal-Not-Decoration Rule.** Outside the masthead, gold marks a live or leading state and the primary action; keep passive structure in the forest-green neutrals.

## Typography

**Display Font:** System UI (with sans-serif fallback)

**Body Font:** System UI (with sans-serif fallback)

**Character:** A compact, familiar sans-serif keeps operational labels quiet and familiar. Heavier, tightly tracked headings and tabular timer numerals give the live readout authority without introducing a separate display face.

### Hierarchy
- **Display** (weight 750, fluid 2.6–5.75rem, line-height 1): The room clock scales with the viewport; the team name grows further in presentation mode.
- **Headline** (weight 750, fluid 1.75–3.7rem, line-height 1.08): The team being measured.
- **Title** (weight 700, 1.5rem mobile / 1.875rem wide, line-height 1.1): The product name in the masthead.
- **Body** (weight 400, 1rem, line-height 1.5): Default reading text and interface copy.
- **Label** (weight 650, .75rem): Instrument labels and compact table headings; supporting labels use muted color.
- **Section heading** (weight inherited, 1.125rem, line-height 1.2): Console and leaderboard section titles.

**The Read-at-a-Glance Rule.** Keep timer digits tabular and high contrast; the active timer shifts to amber without changing its layout.

## Layout

The dashboard is a centered, bounded console with a masthead, working area, and supporting footer. On phones, the meter precedes the leaderboard in a single column; the primary action spans the console width. At 56rem, the stage and leaderboard sit side by side. The shell can widen to 90rem for projection.

Spacing uses a compact progression from 4px through 24px, with 40px available for larger outer breathing room. Phone controls and summaries retain generous minimum heights, while labels, table metadata, and dividers stay compact. At 32rem and below, the masthead tightens; at very narrow widths, room management forms stack.

## Elevation & Depth

The system is flat: no box shadows are defined. Depth comes from the contrast between the page canvas, panel surface, and darker inset instrument, reinforced by thin sage borders. Dialogs use a darker translucent backdrop rather than a shadow stack.

**The Flat Instrument Rule.** Separate resting surfaces with tone and a fine border, not ornamental shadows.

## Shapes

The form language uses softly rounded rectangular panels, smaller rounded instrument wells, and compact control corners. Meter segments stay nearly square, so the signal reads as a row of marks rather than a pill-shaped progress bar. Outlines are thin and functional; no decorative clipping or capsule treatment is used.

## Components

### Buttons
- **Character:** Confident, high-contrast controls with clear primary/secondary distinction.
- **Shape:** Gently rounded corners (6px); controls are at least 48px high.
- **Primary:** Amber fill with warm-ink text; approximately 10px × 16px inner padding. The round-start action fills its form width.
- **Hover / Active:** Primary lightens on hover and deepens on press; secondary shifts to a slightly lighter instrument tone.
- **Focus / Disabled:** A 2px gold focus outline sits 3px outside the control, switching to dark green on the gold masthead. Disabled primary controls use a subdued green fill and muted text.
- **Secondary / Text:** Secondary controls use an outlined dark instrument surface. Text actions remain unfilled and underlined, with amber hover feedback.

### Cards / Containers
- **Corner Style:** Rounded console and leaderboard panels (12px), with a rounded instrument inset (8px).
- **Background:** Panels use console green; instrument wells use instrument ink.
- **Shadow Strategy:** Flat; separation comes from tone and a 1px rule.
- **Border:** Sage outline around major panels and the inset meter.
- **Internal Padding:** Console padding increases from 14px on phones to 20–24px on wide screens; leaderboard headings and rows keep a tighter rhythm.

### Inputs / Fields
- **Style:** Dark instrument surface, 1px sage outline, 6px corners, and at least 48px height.
- **Focus:** Shared 2px amber outline with 3px offset.
- **Error / Read-only:** Invalid fields use the soft danger color for their border; read-only fields return to the quiet panel rule.

### Navigation
- **Style:** The masthead keeps the Clapometer mark and title alongside the supplied University of Alberta botanical emblem. Its transparent artwork sits on a rounded tile in pale hackathon gold (`#f7e28a`). The [official transparent Microsoft logo](https://github.com/microsoft/opensource.microsoft.com/blob/main/src/assets/images/Microsoft-logo-white.svg) sits directly on the dark green footer in both host and Presentation views, without a badge.
- **Footer credit:** “Built with GitHub Copilot” is centered independently of the right-aligned Microsoft logo and followed by the unmodified `GitHub Logos/SVG/GitHub_Invertocat_White_Clearspace.svg` from the [official GitHub logo bundle](https://brand.github.com/GitHub_Logos.zip). At narrow widths the credit sits centered below the Microsoft logo.

### Stage Instrument
The meter pairs a tabular elapsed clock with a live dBFS readout and twenty discrete level segments on a −90 to 0 dBFS scale. Lit segments 1–10 are green, 11–15 are gold, and 16–20 are red; they indicate relative digital signal level, not room volume or hearing safety. Leaderboard bars reflect the 0–100 Clap Score, with average dBFS shown beneath it. Presentation mode enlarges the stage and results and hides secondary management controls.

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
- **Don't** introduce a second display typeface or use the meter's signal colors as unrelated room-display accents.
