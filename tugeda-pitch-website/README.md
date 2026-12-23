# Tugeda pitch website

Everything for the Tugeda pitch. A concept, not their official site.

- `website/`: the 3D website. Its README lists what to confirm with Tugeda before it goes live.
- `promo-video/`: the 17-second vertical video, a cover image, and the source that makes them.

The site needs a web server; opening `website/index.html` by double-click will not load the 3D. From this folder:

    python3 -m http.server 8765 --directory website

then open http://localhost:8765
