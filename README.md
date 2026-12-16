# Shutterbug

A browser-based purikura booth for making a four-frame sticker-photo strip. Camera permission is requested only after you press **Start camera**; choosing an image upload is always available as a fallback.

**Planned live demo:** https://astafofo.github.io/shutterbug/

## Features

- Explicit, user-initiated camera access, countdown, mirrored preview, and sequential four-frame capture.
- Replace an individual frame by selecting it in the strip and capturing or uploading a new image.
- Upload local images, choose one of four photo finishes, three strip arrangements, and five paper colors.
- Drag sticker designs from the tray, position them on the strip, add a short handwritten-style caption, and export a PNG.
- Camera and uploaded photos are processed locally in the browser; this app does not upload or persist photos.

## Technologies

Semantic HTML, custom CSS, plain JavaScript, Canvas 2D, browser MediaDevices and File APIs, and Google Fonts (Cherry Bomb One and Zen Maru Gothic). Google Fonts require an internet connection; the booth itself uses no paid services or build tools.

## Controls

1. Press **Start camera** to grant camera access, or select **Upload photo**.
2. Press the shutter to take the next frame after the countdown. Select a frame in the preview to target it for retaking.
3. Choose layout, color, and finish. Drag a sticker into the preview or tap one in the tray; drag it to reposition. Use **Delete** while focused on a sticker to remove it.
4. Add a caption and press **Print my strip** to download a PNG.

## Local use

Open `index.html` from a local web server or a browser that permits camera access in the current context. Camera permission generally requires HTTPS or localhost. Without camera access, use the image upload control. No package installation or build step is needed.

## Limitations

The four-frame set is held in page memory only and is lost when the page closes. The canvas export is a digital keepsake, not a physical printer integration. Filters are simple browser color effects. Sticker placement and caption are composed for the exported strip; no image leaves the device. Google Fonts load from Google when online.

## Licensing

MIT. See [LICENSE](LICENSE).
