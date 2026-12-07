---
name: "SmartRide — Transit Operations Design System"
description: "Clean, authoritative SaaS design system for SmartRide's college bus tracking and intelligent dispatch platform across Student, Driver, and Admin experiences."
---

## Overview

SmartRide is a real-time college bus tracking and intelligent dispatch platform connecting students, bus drivers, and college transport administrators. The design system conveys institutional reliability, operational clarity, and calm precision.

- **Brand Personality:** Dependable, structured, and responsive — built for daily campus commutes and live fleet coordination without visual noise.
- **Target Audience:** College students checking morning shuttle arrivals, bus drivers managing route schedules, and transport administrators overseeing campus fleet operations.
- **Design Style:** Corporate / Modern SaaS. High-clarity light surfaces (`#F7F9FC`), crisp white elevated cards (`#FFFFFF`), deep institutional Navy Blue (`#17324D`) for authority and primary headings, and confident Accent Blue (`#2878B5`) for interactive actions and live route telemetry.
- **Iconography:** Inline SVG Lucide-style outline icons (`2px` stroke width, `stroke-linecap="round"`, `stroke-linejoin="round"`). Do not load or use icon fonts (such as Material Symbols) so that every icon remains crisp, uniform, and self-contained across all views.

## Colors

The palette anchors on SmartRide's institutional Navy Blue (`#17324D`) and interactive Accent Blue (`#2878B5`), resting on a cool slate-tinted light canvas (`#F7F9FC`) and pure white card surfaces (`#FFFFFF`).

- **Navy Blue (`#17324D`):** Brand anchor, primary headings, high-authority badges, and dark structural accents.
- **Accent Blue (`#2878B5`):** Primary interactive actions, active route indicators, focus rings, and links.
- **Canvas & Surfaces:** `#F7F9FC` page canvas separates cleanly from `#FFFFFF` cards and `#EEF1F8` subtle containers.
- **Semantic Status:** Reserved strictly for live fleet status, form validation, and system alerts (`success`, `warning`, `error`).

```yaml
colors:
  navy-blue: "#17324D"
  accent-blue: "#2878B5"
  canvas-bg: "#F7F9FC"
  primary: "#2878B5"
  on-primary: "#FFFFFF"
  primary-container: "#E8F1FF"
  on-primary-container: "#003354"
  secondary: "#17324D"
  on-secondary: "#FFFFFF"
  secondary-container: "#D1E4FF"
  on-secondary-container: "#17324D"
  surface: "#FFFFFF"
  surface-container-low: "#F7F9FC"
  surface-container: "#EEF1F8"
  surface-container-high: "#E0E2EA"
  on-surface: "#17324D"
  on-surface-variant: "#43474D"
  outline: "#74777E"
  outline-variant: "#D5DAE2"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#BF0715"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690005"
```

## Typography

SmartRide uses **Inter** across all display, heading, body, and UI label roles for maximum legibility at small sizes, tight tabular alignment for transit times, and clean geometric proportions. **JetBrains Mono** is reserved for route codes, vehicle IDs, and live dispatch timestamps across Student, Driver, and Admin dashboards.

Every display or headline level above `32px` includes a corresponding `-mobile` token (`<= 32px`). Apply `tabular-nums` to all schedules, ETAs, and fleet counts.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.025em
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: "Inter"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.015em
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0em
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0em
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0em
```

## Layout & Spacing

SmartRide uses a **12-column Fluid Grid** on desktop (`max-width: 1280px` for marketing/auth splits and full-bleed fluid containers for dispatch dashboards) collapsing cleanly to a **single-column stack** on mobile (`< 768px`) with `16px`–`24px` page margins. All spacing follows a strict `4px`/`8px` base grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

SmartRide establishes hierarchy through crisp tonal separation and subtle, diffused ambient shadows rather than heavy drop shadows or glassmorphism:

- **Primary Canvas (`#F7F9FC`):** Sits at the base layer.
- **Elevated Cards (`#FFFFFF`):** Use a 1px hairline border (`outline-variant`, `#D5DAE2`) paired with a soft ambient shadow (`0 10px 30px -10px rgba(23, 50, 77, 0.08), 0 4px 12px -4px rgba(23, 50, 77, 0.04)`) so cards float gently without visual heaviness.
- **Interactive Inputs & Feature Chips:** Flat `#FFFFFF` or `#EEF1F8` surfaces with crisp 1px borders that transition to a `2px` Accent Blue (`#2878B5`) focus ring on keyboard or pointer focus.

## Shapes

Rounded corners communicate approachability while preserving SaaS structure. Outer cards use generous `16px` (`lg`) corners; interactive controls (buttons, inputs) use `10px`–`12px` (`md`) corners; small badges and checkboxes use `6px` (`sm`); status pills and route indicators use `full` (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and restrained. Interactive controls respond immediately (`150ms`), while validation banners and state transitions decelerate smoothly (`220ms`). Never animate layout geometry; animate `opacity`, `transform`, `border-color`, and `background-color` only. Honour `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, calm, and operational. Speak directly to commuters and fleet staff ("Sign in to access your SmartRide account" rather than marketing fluff or buzzwords).
- **Capitalisation:** Title Case for primary headings, brand names, and primary button labels ("Welcome Back", "Sign In"); sentence case for subtitles, helper text, and error messages.
- **Terminology:** Use "college bus", "route", "dispatch", and "commute" consistently. Avoid generic consumer-ride terms like "cab", "driver partner", or "trip fare".
- **Error & Validation Copy:** State what went wrong and how to fix it in one concise sentence (e.g., "Please enter a valid college email address." or "Incorrect email or password. Try again or reset your password.").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Checkbox** → `@components/checkbox.html` — `checkbox-standard`, `checkbox-group`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
