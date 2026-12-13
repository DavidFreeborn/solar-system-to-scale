# Spacecraft in Earth orbit

The International Space Station and Hubble circle Earth in roughly an hour and a half. Chandra takes nearly 64 hours. Its orbit is so elongated that its distance from Earth’s centre changes by a factor of about seven.

The spacecraft show orbital motion at the same scale as the rest of the Solar System. Their positions come from a **December 2026 snapshot**. They cannot tell you when the station will pass overhead.

## Dates and motion

The model uses orbital elements from [US Space Command’s Space-Track catalogue](https://www.space-track.org/documentation), retrieved through [CelesTrak](https://celestrak.org/NORAD/documentation/gp-data-formats.php) on 13 December 2026. These numbers describe the shape and orientation of an orbit and the spacecraft’s place along it at a reference time called the epoch. The links return the latest data. The [saved values](src/craft.js) give the precise inputs for this edition.

| Spacecraft | Catalogue number | Epoch in UTC | Mean period |
| --- | --- | --- | --- |
| International Space Station | [25544](https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=json) | 12 Dec 2026, 22:28:08 | 92.91 min |
| Hubble Space Telescope | [20580](https://celestrak.org/NORAD/elements/gp.php?CATNR=20580&FORMAT=json) | 13 Dec 2026, 04:39:23 | 93.96 min |
| Chandra X-ray Observatory | [25867](https://celestrak.org/NORAD/elements/gp.php?CATNR=25867&FORMAT=json) | 15 Dec 2026, 04:50:08 | 63.49 h |

Within three days of each epoch the viewer uses [SGP4](https://celestrak.org/publications/AIAA/2006-6753/), the model designed for these elements. It accounts for variations in Earth’s gravity and other effects such as atmospheric drag. Chandra uses the deep-space branch of the model. The three-day interval is a display choice. Even within that interval, atmospheric conditions and spacecraft manoeuvres can shift the actual position.

At other dates, each spacecraft follows a representative orbit. The viewer repeats a revolution near the edge of the three-day interval. It blends positions at the same phase on neighbouring revolutions to keep the path smooth, and retains the model’s mean rate of rotation of the orbital plane about Earth’s axis. This limits the accumulation of errors in the orbital size over many decades. The spacecraft remain available even on dates outside their missions. These dates illustrate the relative scales and periods only.

SGP4 gives positions in kilometres from Earth’s centre, using the true equator and mean equinox of the date. The viewer applies the equation of the equinoxes, the small angular correction between mean and true equinox, then uses [Astronomy Engine](https://github.com/cosinekitty/astronomy) to rotate into the Solar System model’s reference plane, the mean ecliptic at J2000.

## Models and scale

NASA’s [3D Resources](https://science.nasa.gov/3d-resources/) supply the meshes and surface images. The [media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) permit educational use. NASA has no affiliation with this viewer.

| Model | Dimension used to set the scale | Treatment |
| --- | --- | --- |
| [International Space Station D, IGOAL](https://github.com/nasa/NASA-3D-Resources/tree/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models/International%20Space%20Station%20%28ISS%29%20%28D%29%20%28IGOAL%29) | [109 m across the arrays](https://www.nasa.gov/international-space-station/space-station-facts-and-figures/) | Reduced to 517,516 triangles, with smaller textures, simplified materials and some fine hardware omitted. |
| [Hubble A](https://github.com/nasa/NASA-3D-Resources/tree/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models/Hubble%20Space%20Telescope%20%28A%29) | [13.2 m along the telescope](https://science.nasa.gov/mission/hubble/overview/about-hubble/) | Original mesh, 7,672 triangles, aperture door closed. |
| [Chandra](https://github.com/nasa/NASA-3D-Resources/tree/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models/Chandra%20X-ray%20Observatory) | [19.5 m across the arrays](https://chandra.harvard.edu/about/specs.html) | Original mesh, 30,132 triangles. |

The viewer measures the longest axis of each decoded model and scales all three axes by the same factor. Its centre is the midpoint of the bounding box. The station follows the [nominal flight orientation](https://ntrs.nasa.gov/api/citations/20130011352/downloads/20130011352.pdf) with the Cupola towards Earth and the US laboratory forward. The viewer corrects the negative scale in the IGOAL file so the [starboard truss](https://www.nasa.gov/international-space-station/integrated-truss-structure/) is on the right. Telescope pointing, array angles, docking configurations and surface finishes illustrate particular configurations. They do not track changes over the mission.

## Reproduction and checks

The application uses a local copy of [satellite.js 6.0.2](https://www.npmjs.com/package/satellite.js/v/6.0.2) under the [MIT licence](assets/craft/SATELLITE-LICENSE.txt). The build bundles its ES module. Three.js 0.180.0 provides the model loader and [Draco decoder](assets/craft/DRACO-LICENSE.txt). A browser with WebAssembly and WebP support loads the models on demand.

Run `node --test solar/test/craft.test.mjs` from the Scale-Universe folder with the project dependencies installed. The saved reference vectors come from Python with Skyfield 1.55 and sgp4 2.27. For each orbital record, the check used `EarthSatellite.from_omm` and `satellite.at(time).frame_xyz(ecliptic_J2000_frame).km` at the epoch and midnight UTC on 13 and 14 December. The largest differences from the JavaScript calculation were under 4 m for the two low orbiters and 70 m for Chandra. Both calculations use the same elements, so this comparison checks the implementations and coordinate conversions. It cannot establish the actual spacecraft positions to that accuracy.

To rebuild the reduced station model, download the GLB from the IGOAL link above and run `node solar/test/prepare-iss.mjs path/to/source.glb` with the project’s Sharp dependency installed. The script checks the input’s SHA-256 digest before writing the reduced file. The Hubble and Chandra files are byte-for-byte copies from NASA’s repository at the linked revision.
