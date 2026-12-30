# Oslo in a Snow Globe

[Explore Oslo](https://oslosnowglobe.vercel.app/) · [Start the tour](https://oslosnowglobe.vercel.app/?tour) · [Download the 1080p film](https://github.com/burconsult/oslosnowglobe/releases/download/v1.0.0/Oslo-Winter-Tour.mp4) · [Made by burconsult](https://x.com/burconsult)

A Norwegian winter in one HTML file. Go inside the glass, catch the blue tram and try the ski jump at Holmenkollen. After dark, give the globe a shake. The snow briefly takes the shape of the rose knitted into the base.

![A star made of snow beneath the northern lights, above miniature Oslo](competition/astra/cover.jpg)

Open [index.html](index.html) in a browser with WebGL 2 and hardware acceleration. The entire scene runs offline. The image above is a frame from the renderer and is only used for sharing.

## A first visit

Start **Grand tour** for a 63-second trip from the room to the city and back. At any stop, drag to pause and look around. Resume to glide back to the moving camera. The tram driver’s view begins at 0:29, the ski jump at 0:39 and the night finale at 0:57.

| Control | Key | What to try |
| --- | --- | --- |
| Grand tour | G | Start the live tour. Use Space to pause or resume and the arrow keys to skip between stops. |
| Shake | Space | Lift snow from the rooftops. At night, watch it form a Selbu rose. Double-tapping works too. |
| Places | 1–8 | Choose a landmark or tap it through the glass. Use ← and → to visit the others. |
| Tram | T | Ride the whole loop. Drag to look through the side windows. |
| Ski jump | J | Start the run. Tap, press J or hit Space as the marker reaches gold. Try to beat 144 m. |
| Day, dusk, night | D | Change the light in the room and inside the glass. |
| Camera | P | Freeze the moment. Save a PNG or write a greeting on a postcard with an Oslo postmark. |
| Music box | M | Mute or unmute the music box, tram bell and wind. Sound is on by default. |
| Drag, pinch or scroll | | Orbit the globe and zoom in. |
| Back | Escape | Close the current view. |

If the browser pauses audio on arrival, use any control or tap the music note to start playback. The clocks follow Oslo time. A ski score stays on the device when local storage is available. Photos and greetings are composed locally. **Develop** progressively traces light through the scene. This can take a while on slower GPUs. The instant photo is available immediately.

## Build and test

Use a recent Node.js release and npm. The checked-in HTML opens without either.

```sh
npm ci
npm run build
npm test
npm run test:browser
```

The browser check uses desktop Chrome. Set `CHROME_PATH` to a Chromium executable if needed. It blocks external requests while testing the actual HTML file, including playback, the ski game, landmark navigation, responsive controls, reduced motion and a postcard download.

Run `npm run stage` to prepare `dist/` for static hosting. Only the page and the social preview image belong there.

## Direct views

Append a query to the URL or local file path.

| Query | View |
| --- | --- |
| `?tour` | Play from the beginning |
| `?tour=27` | Follow the tram and enter the cab |
| `?tour=39.6` | Follow a demonstration jump |
| `?tour=57.6` | Pull back under the northern lights |
| `?mood=night` | Start at the globe in night lighting |
| `?place=cityhall&mood=dusk` | Go straight to City Hall |
| `?muted` | Start quietly. Use M or the sound button to turn audio on. |
| `?compact` | Reduce the cost of shadows, reflections and blur |

Place IDs in keyboard order are `opera`, `cityhall`, `akershus`, `jump`, `palace`, `munch`, `tree` and `cathedral`.

## Render a film

With Chrome and FFmpeg on the machine, run the following for a silent 1920×1080 MP4.

```sh
npm run film
```

To reuse your own AAC track from a local file, pass it as an input. The optional soundtrack is separate from the source package.

```sh
npm run film -- --audio my-soundtrack.m4a --out oslo-with-audio.mp4
```

[The renderer](scripts/render.mjs) advances the live scene at a fixed cadence and blends four exposures within each 30 fps frame. It streams lossless PNG frames to FFmpeg, so it needs no frame directory. Try `--samples 1 --seconds 3` for a quick check. Use a new output filename for each run.

## Inside the glass

- [The room](src/room.js) is a procedural panorama calculated with a ray marcher. [A live pass](src/live.js) animates the fire, fairy lights and snow outside. The same room lights the city and reflects in the glass.
- [The city](src/city.js) is built from geometry, [procedural materials](src/surfaces.js) and [spruces](src/trees.js). The buildings, roof snow, fireplace, table, brass and knitted wool all come from code.
- [The optical model](src/refract.js) bends apparent positions through the water. [Picking](src/camera.js) bends a pointer ray in the other direction so a tap selects the building under your finger.
- [The snow](src/snow.js) uses an overhead height map to land 8,000 flakes on roofs and trees. At night 3,800 of them move toward [individual stitches](src/rose.js) with damped springs and then drift away. The same pattern appears on the knitted base and [postcard](src/postcard.js).
- [The tram](src/tram.js), its headlights and [the camera](src/views.js) follow the same track. [The skier](src/skier.js) moves from a tuck into a V, a staggered landing and a wave after a long jump.
- [The glass pass](src/globe.js) combines reflection, refraction, shading and depth of field. [Photo mode](src/photo.js) can freeze the scene and use a GPU path tracer.

I built the original globe and room with Opus 5.6 and used GPT-6.3 Astra in Codex for the first film tours. I then worked with Codex to bring the tour inside the globe and build this interactive edition. [Selected project prompts and process notes](competition/astra/prompts.md) document the collaboration. Runtime libraries are Three.js, three-mesh-bvh and three-gpu-pathtracer. Their notices are included in the built page.
