# Design system

**Direction:** a console-style tile dashboard. Big flat colour tiles, condensed display numbers, near-black ground. Dark in every theme.

**Colour**
- Ground `#0a0b0d`, surfaces `#121418` / `#1a1d23` / `#23272f`, lines `#2b3039`, ink `#f4f1ec`.
- Accent: ember `#ff4a1c` (primary actions, today tile, focus ring).
- Tile and project colours: cobalt, teal, rose, lime, sky, amber, violet, slate.
- Priority: urgent ember, high amber, medium sky, low grey. Priority is also written as text, never colour alone.

**Type**
- Display: Sofia Sans Condensed 800 (titles, big numbers).
- Body: Instrument Sans; Arabic: IBM Plex Sans Arabic.
- Inputs 16px so iOS doesn't zoom.

**Motion**
- Tiles rise in with a short stagger, tiles lift and catch a light sweep on hover, rings and bars fill once.
- Views fade up on change (View Transitions where supported).
- All motion is off under `prefers-reduced-motion`.

**Rules we follow** (from the Impeccable, Taste and UI UX Pro Max checklists)
- SVG icons only, no emoji. Icon buttons carry labels.
- Visible focus on everything, 44px touch targets.
- No purple gradients, no cards inside cards, no grey text on coloured tiles.
- Every view has a designed empty state.
- Laid out for 390, 768, 1024 and 1440 px; nothing scrolls sideways except the board and project row.
