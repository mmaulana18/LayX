---
name: modula-presentation-system
description: Design and compile editorial presentation decks, bento grids, data visualizations, and Figma/PPTX/RTL-ready layouts using Modula's curated pattern registry and mathematical design tokens.
---

# Modula — Editorial Presentation & Layout System Skill

Use this skill whenever an AI coding or design agent is asked to generate presentation slides, pitch decks, product hero layouts, brand guidelines sheets, data visualization slides, or structured `modula_deck_v1` JSON decks.

## 1. Source Registry (Static Zero-Backend Catalog)
- Live Registry Index: `https://mmaulana18.github.io/LayX/registry/index.json`
- Agent Discovery Index: `https://mmaulana18.github.io/LayX/llms.txt`
- Studio App: `https://mmaulana18.github.io/LayX/`

## 2. Core Design Rules
1. **60-30-10 Color Discipline**:
   - 60% Canvas Background (`palette.background`)
   - 30% Structural Surfaces (`palette.surface`, `palette.surfaceAlt`)
   - 10% Focal Accent (`palette.accent`, `palette.accentSoft`)
   - Every text/surface pair must maintain WCAG AA/AAA contrast (`>= 4.5:1` for body, `>= 3.0:1` for large display).
2. **8px Grid & Proportional Geometry**:
   - Default 16:9 canvas is `1920 × 1080 px` (supports custom ratios: `4:3`, `1:1`, `4:5`, `9:16`, `A4`, and custom `px / pt / cm / mm`).
   - Safe margins: `64–96 px`; gutters: `16–32 px`.
   - Maintain clear typographic hierarchy (Eyebrow → Display/H1 → Subtitle/Body → Metadata).
3. **Writing Direction (LTR & RTL)**:
   - When producing Arabic, Hebrew, Urdu, or Persian decks, set `"direction": "rtl"`.
   - Mirror horizontal coordinates (`x' = canvasWidth - (x + w)`).
   - Pair with RTL-native Google Fonts such as `Cairo`, `IBM Plex Sans Arabic`, `Tajawal`, or `Almarai`.
4. **Interactive Data Visualization & Custom SVG Charts**:
   - Prefer `chart-bars` elements with `chartKind`: `"bar" | "horizontal-bar" | "line" | "area" | "donut" | "funnel" | "custom-svg"`.
   - For custom Figma SVG charts, instruct users to name layers `bar-1..N`, `label-1..N`, `value-1..N`, or `ring-1` with Figma's **Include "id" attribute** SVG export option enabled.

## 3. Portable Deck Schema (`modula_deck_v1`)
When outputting a presentation deck for Modula's **AI Compiler**, return strict JSON matching:

```json
{
  "schema": "modula_deck_v1",
  "deckTitle": "Series A Product Vision",
  "style": "minimal-editorial",
  "headingFont": "Space Grotesk",
  "bodyFont": "Inter",
  "direction": "ltr",
  "slides": [
    {
      "archetype": "cover",
      "structure": "editorial",
      "title": "Design Systems at Editorial Velocity",
      "subtitle": "From raw outline to Figma, PPTX, and interactive web decks in seconds."
    },
    {
      "archetype": "infographic",
      "structure": "bento",
      "bentoCount": 5,
      "title": "Q4 Adoption Metrics"
    }
  ]
}
```

## 4. Available MCP Tools (`modula-mcp`)
If connected to the Modula MCP Server, prefer calling these tools directly:
- `list_patterns` — Search and filter curated slide patterns by archetype, structure, or density.
- `get_pattern` — Retrieve full metadata and topology rules for a specific pattern ID.
- `recommend_deck` — Given a topic and slide count, recommend an editorial deck sequence.
- `get_design_tokens` — Fetch 60-30-10 style tokens, typography pairings, and spacing specs.
- `validate_deck_json` — Validate a `modula_deck_v1` JSON payload before handing it to the user.
