# Asteroids, comets and the belts

In September 1974 Comet Wild 2 passed about a million kilometres from Jupiter. Before the encounter it stayed beyond Mars. Afterwards its orbit brought it into the inner Solar System. The [JPL Horizons trajectory](https://ssd.jpl.nasa.gov/horizons/) reproduces this change. A single ellipse would miss it. [NASA’s account of the encounter](https://science.nasa.gov/solar-system/comets/81p-wild/) explains how the new orbit made the Stardust visit possible.

## The faint points on the map

The [JPL Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) supplies the orbits of **17,787** additional objects. Each point represents a distinct catalogue entry. Amber marks the main belt. Green marks two groups of asteroids called Trojans that move around the Sun ahead of and behind Jupiter. Blue marks bodies with orbits beyond Neptune. The points are map symbols. Their sizes and colours encode neither size nor observed brightness.

| JPL orbit class | Records sampled | Points drawn |
| --- | ---: | ---: |
| Main belt (MBA) | 14,000 | 13,991 |
| Jupiter Trojans (TJN) | 1,600 | 1,600 |
| Trans-Neptunian objects (TNO) | 2,200 | 2,196 |

The sample favours intrinsically bright objects. In each group we take the lowest absolute magnitudes among bodies with observations spanning more than a year. Absolute magnitude estimates brightness under a standard observing geometry. The resulting counts depend on survey coverage, reflectivity and the limits per group. They cannot establish the relative sizes of the three populations. We exclude objects shown as separate selectable bodies.

The main belt and the objects beyond Neptune follow the ellipses that best describe their orbits at the catalogue’s reference date. The graphics processor solves Kepler’s equation. These ellipses omit perturbations from planets. Use this sample to explore broad patterns.

### Jupiter’s Trojans

The [two swarms](https://science.nasa.gov/mission/lucy/frequently-asked-questions/) travel roughly 60° ahead of and behind Jupiter. Each asteroid oscillates around one of these directions. Independent fixed ellipses would let them drift through Jupiter’s position over the two centuries shown here.

Starting with JPL orbital elements at JD 2461200.5 TDB, [the integrator](tools/trojans.mjs) treats the 1,600 asteroids as test particles. It uses the Sun and eight planets as point masses with [DE440 gravitational parameters](https://ssd.jpl.nasa.gov/astro_par.html) and positions from the compressed ephemeris. It puts the combined mass of Earth and the Moon at Earth. It omits collisions, mutual attraction, relativistic terms and other bodies. The fourth-order Runge–Kutta step is 16 days. The file stores heliocentric positions every 192 days in units of 1/4096 au. The viewer interpolates six successive samples.

For four asteroids (Achilles, Patroclus, Hektor and Agamemnon) the largest position difference from 3,016 [Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html) vectors was 0.00036 au, about 54,000 km. The checks covered 1900–2100 at 97-day intervals. They test the accuracy needed to place a dot on a wide map. They give no bound on the error for the other asteroids.

## The twelve additional selectable bodies

The same [coordinate system, time conversion and interpolation](PLANETS.md) apply to these bodies and the planets. The length column gives the maximum distance between two vertices in the source model, rounded for display. For the last three comets it gives a nominal long dimension. All comet views show the solid nucleus alone. The surrounding dust, gas and tails change with activity and illumination.

| Body | Length (km) | Horizons record | JPL orbit solution | Days between source samples |
| --- | ---: | --- | --- | ---: |
| Pallas | 569 | 2 | 74 | 5 |
| Hygiea | 452 | 10 | 129 | 5 |
| Psyche | 281 | 16 | 92 | 5 |
| Lutetia | 127 | 21 | 146 | 5 |
| Ida | 58 | 243 | 191 | 5 |
| Mathilde | 65 | 253 | 250 | 5 |
| Eros | 33 | 433 | 659 | 2 |
| Gaspra | 18 | 951 | 162 | 5 |
| Halley | 15 | 90000030 | 75 | 2 |
| Tempel 1 | 7.6 | 90000192 | K284/3 | 3 |
| Wild 2 | 5.5 | 90000863 | K222/38 | 3 |
| Hartley 2 | 2.33 | 90000960 | K233/5 | 1 |

Over 1900–2100 the browser reproduces 23,700 independent Horizons positions with a median difference of **0.029 km** and a maximum of **0.383 km**. The check samples every body at intervals of 37 days beginning at Julian date 2415020.5 in Barycentric Dynamical Time. It compares all three coordinates after conversion through the browser’s clock.

Motion can change rapidly during encounters with planets and as a comet passes closest to the Sun. Twelve intervals on the tracks of Halley, Wild 2 and Hartley 2 use more frequent samples. The maximum difference over another 9,984 withheld samples in those intervals was **0.111 km**. The [regression tests](test/minor.test.mjs) retain the largest residual from each series and each dense interval. These results measure the accuracy of the compressed tables relative to JPL’s solution. Orbital uncertainty can be much larger, especially for comets whose outgassing changes their motion. The closed guide at each time is a two-body ellipse through the current position. It changes as the velocity changes. The periods in the information panel are nominal values from the [Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb.html).

## Shapes and imagery

Nine shapes and five maps come via [Celestia’s data collection at revision 01ef3c4](https://github.com/CelestiaProject/CelestiaContent/tree/01ef3c4eff14e89ba23bf1cb7bdbc45693ef9ee5). The filenames are the lower-case body names under `models/` and `textures/`. The [shape converter](src/minor/shapes.py) retains the original facets, recentres each bounding box and normalises the longest chord. Vertex positions, normals and map coordinates use compressed arrays. Where the map view adds surface grain and local shading, they illustrate relief. Map registration, exposure and colour are approximate. Spacecraft photographs can cover only part of a body.

| Body | Shape source and licence |
| --- | --- |
| Pallas and Hygiea | [Vernazza et al. (2021)](https://doi.org/10.1051/0004-6361/202141781), Very Large Telescope images, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Psyche | [Shepard et al. (2021)](https://doi.org/10.3847/PSJ/abfdba), radar and telescope images, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Lutetia | Jorda, Gaskell, Kaasalainen and Carry (2013), NASA Planetary Data System, RO-A-OSINAC/OSIWAC-5-LUTETIA-SHAPE-V1.0, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Ida | [Thomas et al. (2021)](https://doi.org/10.26033/g5e0-kh52), Small Body Optical Shape Models Bundle V1.0, NASA Planetary Data System, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Eros | [Gaskell (2008)](https://sbn.psi.edu/pds/resource/erosshape.html), NEAR-A-MSI-5-EROSSHAPE-V1.0, NASA Planetary Data System, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Gaspra, Mathilde and Halley | [Phil Stooke’s small-body shape models](https://sbn.psi.edu/pds/resource/stkshape.html), NASA Planetary Data System, and *Cartography of Non-Spherical Worlds*. Halley’s shape is particularly uncertain. |

All five JPEGs are unaltered. ItzImcool created the Gaspra (2024) and Ida (2025) maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Lutetia map is by ItzImcool (2024) and ESA (2010), MPS for OSIRIS Team MPS/UPD/LAM/IAA/RSSD/INTA/UPM/DASP/IDA, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Askaniy Anpilogov’s Eros and Mathilde maps (2020) use Phil Stooke’s Small Bodies Maps V3.0 (2015), NASA Planetary Data System. Eros also uses the [NEAR orbital mosaic](https://sbnarchive.psi.edu/pds3/near/NEAR_A_MSI_5_DIM_EROS_ORBIT_V1_0/). Both maps carry [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

The remaining three shapes are simplified. [Tempel 1](https://www.jpl.nasa.gov/news/press_kits/Stardust-NExT-PressKit.pdf) uses axes of 7.6 and 4.9 km with an assumed 6 km intermediate width. [Wild 2](https://doi.org/10.1029/2004JE002316) uses the Stardust team’s three semiaxes of 2.75, 2 and 1.65 km. [Hartley 2](https://academic.oup.com/mnras/article/471/3/2974/3939749) has an illustrative pair of lobes with a narrow waist shaped after [EPOXI imagery](https://science.nasa.gov/photojournal/introducing-comet-hartley-2/).

## Rotation

The [JPL planetary constants kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) supplies the pole and rotation of Pallas, Lutetia, Ida, Eros, Gaspra and Tempel 1. Tempel 1 uses the 2011 Stardust encounter rate throughout. The models use the published pole and period of [Hygiea](https://www.eso.org/public/archives/releases/sciencepapers/eso1918/eso1918a.pdf) and [Psyche](https://doi.org/10.3847/PSJ/abfdba). Mathilde and Hartley 2 use the Small-Body Database periods. We assume a pole perpendicular to Earth’s orbital plane for Mathilde, Hartley 2 and Halley. Halley uses the 7.4-day long-axis component of [one rotation model](https://www.nature.com/articles/325326a0). Halley and Hartley 2 have more complex motions than the fixed axes shown here. [Wild 2’s period is uncertain](https://academic.oup.com/mnras/article/538/4/2869/8092654), so the model holds its orientation fixed.

For the encounter histories see NASA’s pages on [asteroid exploration](https://science.nasa.gov/solar-system/asteroids/exploration/), [Ida and Dactyl](https://science.nasa.gov/solar-system/asteroids/243-ida/), [NEAR Shoemaker](https://science.nasa.gov/mission/near-shoemaker/), [Halley](https://science.nasa.gov/solar-system/comets/1p-halley/) and [Deep Impact](https://science.nasa.gov/mission/deep-impact-epoxi/), and ESA’s [Rosetta flyby of Lutetia](https://www.esa.int/Science_Exploration/Space_Science/A_fleeting_flyby_of_a_battered_world).

## Reproduction

The public data were retrieved on 13 December 2026. From the project directory, run `node --test test/minor.test.mjs` for the offline checks. [pack_minor.py](src/minor/pack_minor.py) requires NumPy, the same DE440s kernel used by the planets, and local copies of the responses below. [shapes.py](src/minor/shapes.py) uses NumPy and SciPy. The browser makes no requests to JPL.

* Use the [SBDB Query API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) with `fields=spkid,pdes,epoch,a,e,i,om,w,ma,n,H`, `full-prec=true`, `sort=H,spkid` and `sb-cdata={"AND":["H|LT|30","data_arc|GT|365"]}`. Set `sb-class` and `limit` from the sample table. Save each result as its class code followed by `.json`. The packed file keeps the JPL identifier of each body and shifts the mean anomalies to Julian date 2461200.5.
* After packing the catalogue, run `node tools/trojans.mjs path/to/TJN.json` with the original response. The script checks the reference date and object order against `assets/minor/belts.bin` before writing `assets/minor/trojans.bin`.
* Query [SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) for each target designation in `TARGETS` with `phys-par=1` and `full-prec=1`. Save as `<designation>.json`.
* Request [Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) text output, `COMMAND` equal to the record number followed by a semicolon, `CENTER=500@10`, `EPHEM_TYPE=VECTORS`, `REF_PLANE=ECLIPTIC`, `VEC_CORR=NONE`, `OUT_UNITS=KM-S`, `VEC_TABLE=1`, `CSV_FORMAT=YES`. Save each response under the target key with extension `.txt`. Use Julian dates 2413000–2490000 with the table cadence except for Halley (2399900–2502900) and Hartley 2 (two 38,400-day spans starting at 2413000 and 2451400, named `hartley-dense-<start>.txt`).
* The dates in `REFINE` start the dense intervals. Query 256 days for Halley, 96 for Wild 2 and 40 for Hartley 2. Request 1,024 equal intervals or the count specified by `DENSE`. Name the files `<key>-<start>.txt`, inserting an `x` before the extension for counts over 1,024. Each fit withholds alternate samples. Later orbit solutions may produce different tables.
