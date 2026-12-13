# The Solar System to scale

[Explore the Solar System](https://davidfreeborn.github.io/solar-system-to-scale/) · [David Freeborn’s Interactive Tools](https://www.davidpeterwallisfreeborn.com/fun/)

The model opens on [Earth](https://davidfreeborn.github.io/solar-system-to-scale/#earth). Select **Earth & Moon** to see the gap between them. Select **Overview** to see all eight planets. A single kilometre scale governs sizes, distances and the camera. The hollow circles and fine guide lines locate objects that can be smaller than a pixel.

Use **Find** to visit any of the 57 objects. Drag to rotate, pinch or scroll to zoom and drag with two fingers or the right mouse button to pan. The button between + and − centres the view. On a keyboard use the arrow keys, + and −, F to centre, / to search, Home for the overview and Space to pause or resume.

The date opens a clock with two eclipse examples. You can reverse time or choose a speed from one tenth of real time to ten years per second. Views have different starting speeds. Selecting a rate yourself keeps it across views. If an object is eclipsed, **Add light** lets you inspect it. The view settings let you hide markers, paths and the star field.

## Views

- [The planetary system](https://davidfreeborn.github.io/solar-system-to-scale/#system) and [the inner planets](https://davidfreeborn.github.io/solar-system-to-scale/#inner)
- [Earth and the Moon](https://davidfreeborn.github.io/solar-system-to-scale/#earth-moons) and [spacecraft orbits](https://davidfreeborn.github.io/solar-system-to-scale/#satellites)
- [The Galilean moons](https://davidfreeborn.github.io/solar-system-to-scale/#jupiter-moons), [Saturn’s rings](https://davidfreeborn.github.io/solar-system-to-scale/#saturn) and [Pan](https://davidfreeborn.github.io/solar-system-to-scale/#pan)
- [Comet 67P](https://davidfreeborn.github.io/solar-system-to-scale/#comet), [Bennu](https://davidfreeborn.github.io/solar-system-to-scale/#bennu) and [objects beyond Neptune](https://davidfreeborn.github.io/solar-system-to-scale/#outer)

## Scientific scope

The catalogue includes the Sun, eight planets, five dwarf planets, five other small bodies, 35 natural satellites and three artificial satellites. It samples a much larger population. Each position refers to the same instant. The model does not account for the time light takes to reach an observer.

See [planetary orbits and JPL data](PLANETS.md), [satellite positions and validation](MOONS.md) and [the December 2026 spacecraft snapshot](CRAFT.md). The available dates run from 1 January 1900 to 1 January 2100. The six small Saturnian moons with shorter source coverage have extrapolated paths outside about 1950–2050. Spacecraft paths beyond three days on either side of each reference time are representative, even outside the spacecraft’s operating life.

The renderer subtracts the camera position in double precision and divides every length by the same camera distance before sending geometry to WebGL. The scale bar measures the plane through the current target. Foreshortening and perspective change the apparent sizes. The Sun uses the [nominal radius](https://aa.usno.navy.mil/downloads/publications/Constants_2021.pdf) of 695,700 km and the [JPL rotation convention](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc). For a spherical blocker the shading calculation estimates how much of the Sun’s disc is obscured from each point. It uses the common area of two angular discs, with up to six blockers per target. Saturn’s rings use an oblate planet shadow and an approximate optical profile registered to [ring boundaries](https://pds-rings.seti.org/saturn/saturn_rings_table.html). The model includes selected other rings with enhanced contrast.

The planetary textures, 20 mission meshes and two radial asteroid models adapt material from [Orders of Magnitude](https://github.com/DavidFreeborn/orders-of-magnitude/). For irregular moons the mesh has the volume of a sphere with the quoted mean diameter. The long spans of Itokawa, Arrokoth and Comet 67P set their scales. Surface maps can have seams, interpolated areas, baked shadows and missing coverage. Plain grey regions on partial maps mark missing data. Rotational phases, cloud patterns, visual exposure, atmospheric scattering and eclipse colours are approximate. Night lighting and the inspection light are visual aids. The model cannot predict spacecraft passes or local eclipse contact times.

## Running and testing

The distributed site is static. Serve the repository root over HTTP or HTTPS and open it in a WebGL 2 browser. For a local preview run `python -m http.server 8080 --bind 127.0.0.1` and open [the local address](http://127.0.0.1:8080/). Assets load from the same site as the page.

For source changes use Node.js 22 or newer. Run `npm ci`, `npm run build` and `npm test`. The data and meshes needed to build the viewer are included. The optional data conversion scripts require the original inputs described in the data notes.

Run `npm run browser` with a Chromium installation accessible to Playwright Core or set `CHROME_PATH` to the executable. The browser checks exercise navigation, dates, speed, reduced motion, keyboard interaction, touch selection and narrow layouts. To inspect every body, set `ALL_MODELS=1` and set `SOLAR_REVIEW` to an output directory for screenshots.

## Credits

[Map, model and image credits](SPACE-CREDITS.txt) include NASA, JPL, mission teams, Solar System Scope, the Celestia project and the original shape modellers. Licences apply to the individual assets. The distribution includes the notices for [Three.js](THREE-LICENSE.txt), [Astronomy Engine](src/planet-data/astronomy.js), [satellite.js](assets/craft/SATELLITE-LICENSE.txt), [Draco](assets/craft/DRACO-LICENSE.txt) and [EB Garamond](EB-GARAMOND-OFL.txt).
