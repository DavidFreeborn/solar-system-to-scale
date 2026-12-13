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

The program converts the displayed UTC date to barycentric dynamical time, the time scale of the orbit files. The axes follow the J2000 ecliptic, the reference plane of Earth's orbit at the start of 2000. An obliquity of 84,381.448 arcseconds relates that plane to the equatorial reference frame. All the positions describe the same instant. A distant observer would see light emitted at different times.

## Accuracy and limits

The browser evaluates a short sum of sine and cosine terms for each coordinate. For ten moons, cubic interpolation also accounts for a slow change in orbital phase, the moon's position along its path. This captures, for example, the changing relative speeds of Janus and Epimetheus. The [coefficient file](src/moon-data.js) contains these fits. The original files use the [SPK format](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html), which stores the trajectories as polynomials over short intervals.

The model covers 1900 to 2100. **The six moons from SAT415 have a shorter source interval, approximately 1950 to 2050.** Outside that interval Pan's fitted frequencies continue, and for the other five moons the slower changes in phase repeat from within the available interval. Their positions outside this interval are illustrative.

The [numerical tests](test/moons.test.mjs) compared 3,607 vectors from the JavaScript model against separate samples of the JPL source files. These checks cover the 34 satellite fits and five planet offsets within their respective source intervals. The [lunar tests](test/planets.test.mjs) check Earth's Moon separately.

| Largest discrepancy in the sampled vectors | Result |
| --- | --- |
| Satellite position relative to the nominal semimajor axis | 0.0494% for Epimetheus, about 75 km |
| Satellite position in kilometres | 2,380 km for Phoebe, at a nominal semimajor axis of 12.9 million km |
| Planet displacement from the system barycentre | 0.324 km for Neptune |

These figures measure the compression error at the sampled dates. Errors at other times can be larger. Observational uncertainty in the underlying trajectories, uncertainty in the future relation between time scales, and the placement of surface features introduce further limits. Use [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) for precise predictions, especially for occultations or shadow crossings where a small position error matters.

## Reproducing the checks

Run `node --test test/moons.test.mjs test/planets.test.mjs` from this directory for the bundled tests. They cover the coordinate frames, orbital direction, approximate periods, the Janus and Epimetheus exchanges, Pluto's displacement and source vectors at selected dates.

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
