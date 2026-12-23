# Tugeda website concept

A pitch site for Tugeda, a Kuala Lumpur baby carrier brand. Not their official site.
Static files, no build step. From the folder above, serve it and open http://localhost:8765:

    python3 -m http.server 8765 --directory website

## Files

- `carrier.js`: the 3D carrier and its seven prints, drawn in code from Tugeda's product photos.
- `stage.js`: moves the carriers between their places in the layout as you scroll. One canvas for the whole page.
- `main.js`: choosing a carrier, the rail, the order message, the menu.
- `prints.js`: names and background colours used by the page (`carrier.js` keeps its own copy with the artwork).
- `img/`: logo, worn photos, and pictures of each 3D carrier for thumbnails and for browsers without WebGL.
- `vendor/`: three.js r171. `fonts/`: Bagel Fat One and Figtree, both under the SIL Open Font License.

## Ask Tugeda before this goes live

- Prices and stock. The page has none and sends people to WhatsApp.
- Print names. Ladybug, Pink Star, Owl and the rest are placeholders.
- Which of these carriers are still sold.
- Sizes, weight range and the 600 g figure. They come from a retailer's listing of the Ideal.
- The safety wording.
- Rights to show Marvel, Avengers and similar character prints.
- Larger original photos. The worn photos were cut from small images.

The WhatsApp button opens a chat with Tugeda's real number.
