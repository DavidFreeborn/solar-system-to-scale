# The 35 natural satellites

Janus and Epimetheus take almost the same time to orbit Saturn. The inner moon gains on its neighbour until their mutual gravity changes both orbits. They exchange places about every four years. Compare their positions near January 2022, January 2024 and January 2026. They start close together, move to opposite sides of Saturn and come close again. [Cassini observed this motion](https://science.nasa.gov/resource/janus-epimetheus-swing/).

The model includes Earth's Moon, both Martian moons, six moons of Jupiter, fifteen of Saturn, five of Uranus, three of Neptune and three of Pluto. Their centres move in the same three-dimensional coordinate system as the planets. The [catalogue](src/moons.js) gives each moon a radius in kilometres, a nominal orbital semimajor axis in kilometres and a representative orbital period in days. The semimajor axis is half the long diameter of an orbital ellipse. The distance to the planet changes along the orbit.

## Sources and coordinates

The [NASA Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) gives the Moon's dimensions and orbital period. Its positions come from DE440s, the planetary ephemeris used by [the planet model](src/planets.js). An ephemeris gives positions as a function of time.

For the other 34 moons, [JPL's satellite tables](https://ssd.jpl.nasa.gov/sats/phys_par/) give the radius of a sphere with the same volume. The [mean orbital elements](https://ssd.jpl.nasa.gov/sats/elem/) supply the nominal semimajor axes. The displayed periods describe the dominant orbital motion in the fitted positions, with a representative period for Triton. Perturbations can make successive revolutions take slightly different times.

The orbital fits use position records from the [JPL Navigation and Ancillary Information Facility archive](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/). The filenames identify the specific orbit solutions.

| System | Source files | Satellites |
| --- | --- | --- |
| Mars | `mar099.bsp` | Phobos, Deimos |
| Jupiter | `jup365.bsp` | Amalthea, Thebe, Io, Europa, Ganymede, Callisto |
| Saturn | `sat415.bsp` | Pan, Atlas, Prometheus, Pandora, Epimetheus, Janus |
| Saturn | `sat441.bsp` | Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Hyperion, Iapetus, Phoebe |
| Uranus | `ura184_part-3.bsp` | Miranda, Ariel, Umbriel, Titania, Oberon |
| Neptune | `nep098_part-1.bsp`, `nep098_part-3.bsp` | Larissa, Proteus, Triton |
| Pluto | `plu060.bsp` | Charon, Nix, Hydra |

The source vectors refer to the centre of mass of each planetary system, called its barycentre. The model also fits the motion of Jupiter, Saturn, Uranus, Neptune and Pluto about these centres. Pluto's displacement is about 2,130 km, more than its radius. The displacement of Mars is less than a metre, so the model treats Mars as stationary relative to its barycentre.

The program converts the displayed UTC date to barycentric dynamical time, the time scale of the orbit files. The axes follow the J2000 ecliptic, the reference plane of Earth's orbit at the start of 2000. An obliquity of 84,381.448 arcseconds relates that plane to the equatorial reference frame. The map gives positions at the same instant. The observer views account for the different times light takes to reach the camera.

The [rotation model](PLANETS.md#size-and-rotation) lets an observer on Earth see slightly different parts of the Moon over a month. This apparent rocking is called libration. Most other moons keep the same face towards their planet in the model. The orientation of a surface map is less certain than the position of the moon's centre, especially for irregularly rotating bodies such as Hyperion.

## Accuracy and limits

The browser evaluates a short sum of sine and cosine terms for each coordinate. For ten moons, cubic interpolation also accounts for a slow change in orbital phase, the moon's position along its path. This captures, for example, the changing relative speeds of Janus and Epimetheus. The [coefficient file](src/moon-data.js) contains these fits. The original files use the [SPK format](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html), which stores the trajectories as polynomials over short intervals.

The model covers 1900 to 2100. **The six moons from [SAT415](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/sat415.cmt) have a shorter source interval, approximately 1950 to 2050.** The fits use the central 18,265 dynamical days on either side of J2000. Beyond these dates Pan's fitted frequencies continue, and for the other five moons the slower changes in phase repeat from within the available interval. Their positions outside this interval are illustrative.

The [numerical tests](test/moons.test.mjs) compared 3,607 vectors from the JavaScript model against separate samples of the JPL source files. These checks cover the 34 satellite fits and five planet offsets within their respective source intervals. The [lunar tests](test/planets.test.mjs) check Earth's Moon separately.

| Largest discrepancy in the sampled vectors | Result |
| --- | --- |
| Satellite position relative to the nominal semimajor axis | 0.0494% for Epimetheus, about 75 km |
| Satellite position in kilometres | 2,380 km for Phoebe, at a nominal semimajor axis of 12.9 million km |
| Planet displacement from the system barycentre | 0.324 km for Neptune |

These figures measure the compression error at the sampled dates. Errors at other times can be larger. Observational uncertainty in the underlying trajectories, uncertainty in the future relation between time scales, and the placement of surface features introduce further limits. Use [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) for precise predictions, especially for occultations or shadow crossings where a small position error matters.

## The closed orbit guides

The [guide lines](src/paths.js) use each moon's current position and an estimate of its velocity. A closed ellipse shows the shape of the orbit near the displayed time. Perturbations change the path that the moon actually follows. The model calculates the position of the moon independently of the line.

For Pan, treating Saturn as a point mass makes the opposite end of the ellipse cut into the A ring. Pan actually travels inside the [Encke gap](https://science.nasa.gov/resource/resonant-effects/), about 325 km wide. The six innermost moons orbit close enough to Saturn's equator that the shape of the planet matters. Their guides use the strength of gravity at the moon's current distance in Saturn's equatorial plane. This approximation omits changes in the field along the ellipse.

The calculation uses the radius, gravitational parameter and first three even zonal harmonics in [JPL's SAT415 solution](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/sat415.cmt). These harmonics, labelled J₂, J₄ and J₆, describe how Saturn's gravity departs from that of a sphere. Let `q` be the square of the ratio of the reference radius (60,330 km) to the moon's distance from Saturn's centre. We multiply Saturn's gravitational parameter by `1 + (3/2) J₂ q − (15/8) J₄ q² + (35/16) J₆ q³`. For most other moons the guides approximate the parent by a point with the [JPL system mass](https://ssd.jpl.nasa.gov/astro_par.html). The lunar guide uses the combined mass of Earth and the Moon.

Pluto and Charon share a focus slightly displaced from the centre of mass of the whole system. Their guides split the relative orbit using the [PLU060 mass ratio](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/plu060.cmt). Nix and Hydra orbit the pair. Their guides use positions and velocities relative to the whole system's centre of mass.

## Reproducing the checks

Run `node --test test/moons.test.mjs test/planets.test.mjs test/astrometry.test.mjs` from this directory for the bundled tests. They cover the coordinate frames, orbital direction, approximate periods, the Janus and Epimetheus exchanges, Pluto's displacement and source vectors at selected dates. The [guide tests](test/astrometry.test.mjs) check that the whole ellipse for Pan stays inside the Encke gap at dates sampled across the clock, that both members of the Pluto–Charon pair meet their guides and that leap seconds do not stretch the orbits.

The optional [reconstruction script](tools/rebuild-moons.py) reads byte ranges from the public files. A complete cache includes roughly 52 MB of extracted records plus their downloaded byte ranges. The recorded environment used Python 3.14.2, NumPy 2.4.2, SciPy 1.17.1 and Requests 2.34.2. To check the bundled fits against all the independent reference dates in PowerShell, run

```powershell
$cache = Join-Path $env:TEMP 'solar-moon-records'
$env:MOON_VECTORS = Join-Path $cache 'reference.json'
python tools/rebuild-moons.py --cache $cache --download --references $env:MOON_VECTORS --references-only
node --test test/moons.test.mjs
```

To regenerate the coefficients in a separate file, run

```powershell
python tools/rebuild-moons.py --cache $cache --download --output (Join-Path $cache 'moon-data.js')
```

Omit `--download` when the source cache is complete. The script searches for the strongest remaining frequency in the position errors, refines the frequencies and refits the amplitudes. It reserves 250 samples per target to decide when to stop. Triton's orbit uses a narrow frequency band to account for its slowly changing orbital plane. The reference check uses a separate set of dates and evaluates the original polynomials by direct cosine summation. Small numerical differences across platforms can affect which terms the search selects.
