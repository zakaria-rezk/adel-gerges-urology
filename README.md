# د/ عادل جرجس رسمي — جراحة ومناظير المسالك البولية

Static marketing site for Dr. Adel Gerges Rasmy, consultant urologist (Cairo).
Arabic (RTL) by default with an English toggle. No build step, no dependencies.

- Live: https://adel-gerges-urology.vercel.app
- Stack: plain HTML + CSS + vanilla JS, self-hosted fonts, images in `assets/`
- Deploy: every push to `main` deploys through Vercel

## Structure

```
index.html      markup for both languages (Arabic inline, English in data-en attributes)
styles.css      design system + layout (mobile first, logical properties for RTL/LTR)
main.js         language toggle, reveal-on-scroll, hero depth, accordion, mobile bar
fonts.css       @font-face for the self-hosted Almarai / Outfit subsets
assets/         photos, favicon, OG image
fonts/          woff2 subsets (Google Fonts, OFL)
```

## Content rules (do not break these)

- Only facts from the doctor's own page are used. No opening hours, prices,
  insurance, patient numbers or testimonials are published, because none are
  published by the doctor. Where hours would go, the site says to call the clinic.
- The WhatsApp number shown on Facebook differs from both clinic numbers, so the
  site never publishes a WhatsApp link. Each clinic's own number is used.
- Health-education text is general and ends with a "consult a doctor" note. No
  outcome claims.

## Adding more photos

1. Put the files in `assets/` (e.g. `clinic-1.jpg`).
2. Open `main.js`, set `SLOTS = ['clinic-1.jpg', 'clinic-2.jpg']`.
   The gallery row under the About portrait renders itself (`.photo-slots`).
3. To replace the hero or about portrait, overwrite `assets/portrait.jpg`
   (4:5 crop, ~880x1100) or `assets/about.jpg`.

## Editing text

Each translatable element carries `data-en="..."`; the Arabic lives in the markup.
Keep both in sync when editing.
