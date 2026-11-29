# Grailyard — visual refinement

## What changed
- Removed the fixed animated sticker background and the timed promotional pop-up cards.
- Removed the scrolling black promotional ticker.
- Removed the per-character multicolour/rotating heading effect.
- Reworked the home carousel cards to use a fixed, responsive two-column layout on desktop and a stacked layout on smaller screens.
- Disabled automatic carousel rotation; the previous/next arrows and pagination dots remain available.
- Replaced the old color system with a restrained palette: `#121412`, `#FAF1EA`, `#6B6D76`, and `#76FF03`.
- Set Syne for display headings and Plus Jakarta Sans for body/UI text.
- Configured Dimitri as an accent-font fallback. The webfont itself is not bundled; provide a properly licensed Dimitri webfont file to make it load on every visitor's device.
- Simplified generated demo-product artwork to use neutral colors without the halftone pattern and decorative floating circles.

## Run locally
From this `grailyard` folder, run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

To generate the single-file preview:

```bash
python build.py grailyard-demo.html
```

## Notes
The supplied color `#9AOAIA` contains the letter `O`, so it is not a valid hexadecimal color and was not used. The Dimitri family name is configured in CSS, but no font binaries were added. The Fontalicious Dimitri listing is marked for personal use, so confirm the appropriate commercial/webfont license before embedding it in a marketplace website.

## Motion refinement (2026-11-26)
- Added a lightweight interaction layer in `js/motion.js` and loaded it from `index.html`.
- Added subtle pointer tilt and cursor-position highlight on product, promo and info cards (desktop).
- Added tap/click ripple feedback, tactile press states and a small heart-save pop animation.
- Added scroll-into-view reveals for key sections and cards as content is rendered.
- Added a restrained image sheen on product-card hover.
- Respects `prefers-reduced-motion` and uses touch-friendly active states on mobile.
- Left the page/background styling and background effects unchanged in this pass.

## Street / pop-up redesign pass (2026-11-26)
- Restored the intended neo-brutalist thrift-zine identity using warm paper, black ink, acid yellow, hot pink, cobalt and cyan accents.
- Set the requested type system: Syne for display, Plus Jakarta Sans for UI/body copy, and Space Mono for labels and microcopy. Space Mono is now imported from Google Fonts.
- Added low-amplitude animated cut-out stickers (megaphone, comic burst, speech bubbles, sneakers and bulb) extracted from the supplied `Refrence For UI & Theme` reference images. The layer sits behind the interface, uses transform-only motion, and is reduced/disabled for mobile or reduced-motion settings.
- Reworked the home feature carousel with colourful poster panels, halftone treatment, visible sticker tags, a softer spring transition, an arrival animation, and pointer-based swipe navigation for touch screens. No autoplay was added.
- Restored the SVG hold-progress ring around the brand mark and added a short orbit pulse while the account hold is in progress.
- Tuned product cards, controls, section headers, footer and seller navigation to the refreshed street-pop palette and hard-edge collage styling.
- Added a dedicated `css/street-pop.css` layer so the visual pass is isolated from the original component rules. Updated `build.py` to bundle it and include `motion.js`.
- Responsive overrides cover the customer header, vertical mobile feature poster, two-column product grid, seller bottom navigation, drawers and safe-area padding.

### Performance notes
- The background uses five small local PNG cut-outs with subtle transform/opacity animations; it does not use canvas, video, large blur fields or continuous JavaScript updates.
- Background stickers are smaller and fewer on narrow screens. `prefers-reduced-motion` disables the decorative animation and interaction transitions.
- The carousel remains manual; it does not auto-advance or run a perpetual animation.
