# Tugeda website concept

A one-page pitch site for Tugeda, a baby carrier brand from Kuala Lumpur. It is a proposal, not their official site.

Plain HTML, CSS and JS, no build step. Serve the folder with any static server, for example `python3 -m http.server`, and open it in a browser.

## What's in it
- **Hero:** a 3D carrier you can drag to spin (three.js, vendored in `vendor/`, MIT). The front of each carrier is Tugeda's own product photo, cut out. `img/*-height.webp` puffs it into a padded panel and `img/*-normal.webp` shades it. Picking a print spins the carrier and swaps it. Without WebGL the plain photo shows instead.
- **Pick your character:** hanging cards that turn around to show the carrier worn.
- **Built for Mum and Dad, Check before you walk, Which hero is yours?:** worn photos, key facts, safety steps and a WhatsApp call to action.

## Still to confirm with Tugeda
- Prices: they show as `RM [ price ]`.
- Print names. "Bat", "Pink Star" and so on are my labels.
- Size, age and weight figures. They come from retailer listings of the Ideal model.
- Whether Marvel, Avengers, Batman-style and football club prints are licensed. Showing them on a public site may need permission.
- Higher-resolution product photos. The current ones are cropped from small collages, so the 3D model looks soft up close.
- WhatsApp links go to the number on their Instagram (011-3229 4935) with a pre-filled message.
