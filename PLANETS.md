# Planetary positions and scale

At 18:18 UTC on 8 April 2024, the Moon’s shadow crossed Earth. The test in [planets.test.mjs](test/planets.test.mjs) uses the positions of the Sun, Earth and Moon to check that the shadow axis intersects Earth and that the Moon appears large enough to cover the Sun. It also checks the coordinates against the original NASA data.

The visualiser uses one kilometre scale for body dimensions and separations. A map, a shape reconstruction and a prediction of an object’s position each have their own uncertainties. The numerical checks below measure how closely the browser reproduces the input trajectories. Astronomical errors can be larger, particularly for comets and for small bodies far outside the dates of their observations.

## Position and time

[planets.js](src/planets.js) returns geometric positions in kilometres relative to the centre of the Sun. The reference plane is the mean ecliptic at J2000, an approximation to Earth’s orbital plane at the beginning of 2000. The positive x-axis points to the mean equinox at J2000 and z points north of the ecliptic. The rotation from equatorial coordinates uses the [JPL reference frame](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/frames.html) with an obliquity of 84,381.448 arcseconds. One [astronomical unit](https://ssd.jpl.nasa.gov/astro_par.html) is 149,597,870.7 km. Every position refers to the same instant. Observers would see light emitted at different times.

The clock accepts a Julian date, a continuous day count, in Coordinated Universal Time (UTC). JPL’s trajectories use Barycentric Dynamical Time (TDB). The conversion uses [JPL’s leap-second kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls), including its periodic correction. The clock skips the inserted second itself. It assumes the last recorded offset continues into the future. Before 1972 the model approximates Universal Time using the Espenak–Meeus estimate for the difference between terrestrial time and Earth’s rotation time.

The orbit guides estimate velocity from positions just before and after the displayed instant. An inserted leap second can make one of the two intervals longer than the other. The calculation uses the actual intervals in dynamical time and weights the two velocity estimates accordingly. The three Earth satellites use their orbital model’s UTC clock.

## Planets, Pluto and the Moon

NASA/JPL’s [DE440s planetary and lunar ephemeris](https://ssd.jpl.nasa.gov/planets/eph_export.html) supplies the Sun, Mercury, Venus and the centres of mass of the other planetary systems, including Pluto’s. An ephemeris tabulates positions over time. The original file also gives separate offsets for Earth and the Moon. The visualiser recovers Earth’s displacement from the Earth–Moon centre of mass using the Earth-to-Moon mass ratio of 81.30056822149722 in this solution. For Mars through Pluto, [the moon module](MOONS.md) supplies the offsets from each system’s centre of mass to its planet. The closed guides use the planet’s current position and a velocity estimated from the ephemeris. For Mars through Pluto that velocity follows the system centre.

[pack.py](src/planet-data/pack.py) reads the original position polynomials and fits shorter tables for the interactive dates. Each interval stores three sequences of Chebyshev coefficients, one per coordinate. Rounding these coefficients to 10 m and constraining adjacent intervals to agree at their endpoints keeps the data small and motion continuous. The browser evaluates the polynomials in double precision and subtracts the Sun’s position. See [Park and colleagues (2021)](https://doi.org/10.3847/1538-3881/abd414) for the underlying dynamical model.

Across 621,920 comparisons, 65 per interval, the largest three-dimensional difference for any one packed vector was **0.172 km**. This figure precedes the subtraction of the Sun’s position and any correction for moons. The tests separately check the final Earth and Moon positions and planetary system coordinates at selected epochs.

For times outside the planetary tables, the fallback calculation uses [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy/tree/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef) by Don Cross, including its planetary series and Pluto integration. Its [vendored ES module](src/planet-data/astronomy.js) includes the MIT licence.

## Dwarf planets, asteroids and Comet 67P

For the nine bodies below, [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) supplies the trajectories. The columns give the target designation, solution and original time between samples. The [JPL Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) supplies the reference orbital elements. Their periods describe ellipses that match the motion at a single epoch. Real periods vary, especially after a close planetary encounter.

| Body | Target | Solution | Days per sample |
| --- | --- | --- | ---: |
| Ceres | 1 | 48 | 10 |
| Vesta | 4 | 36 | 10 |
| Bennu | 101955 | [118, OSIRIS-REx reconstruction](https://doi.org/10.1016/j.icarus.2021.114594) | 4 |
| Itokawa | 25143 | 237 | 4 |
| Comet 67P | 90000703 | K284/1 | 5 |
| Arrokoth | 486958 | 3 | 48 |
| Haumea | 136108 | 132 | 48 |
| Makemake | 136472 | 130 | 48 |
| Eris | 136199 | 103 | 48 |

The 1959 encounter between Jupiter and Comet 67P illustrates a problem with coarse sampling. A short encounter can change the direction of travel considerably. The model uses denser tables in 17 intervals for 67P, Bennu and Itokawa. In those intervals the source spacing is 90 or 112.5 minutes. The fit uses alternate samples and reserves the rest for testing. Within the clock range, all nine bodies use positions relative to the Solar System’s centre of mass during fitting. This separates the Sun’s rapid small movements from the long orbital arcs.

On an independent grid of **17,775 Horizons positions**, the median difference was 0.027 km and the largest was 0.734 km. On the 8,704 withheld close-encounter samples the largest difference was 0.103 km. Later solutions can change the trajectories. The software cannot predict encounters safely.

Bennu’s published trajectory begins on 2 January 1900 TDB. The first day of the clock uses a short polynomial extrapolation. The orbital guide uses the current position and estimated velocity, so it needs only a short interval around the displayed time.

## Size and rotation

The [JPL physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [planetary constants kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) and [planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html) supply radii, poles, rates of rotation and nominal orbital sizes and periods. Planet models use equatorial and polar radii. Gas and ice giants have conventional reference surfaces.

[The renderer](src/space.js) uses the [International Astronomical Union’s rotation models](https://doi.org/10.1007/s10569-017-9805-5) as implemented by Astronomy Engine for the Sun, Moon, Pluto and the seven planets other than Earth. It evaluates the pole and prime meridian for the displayed time or, in views with light travel time, the time of emission. Earth uses the same directions for its north pole and the Greenwich meridian as the [eclipse sites](ECLIPSES.md). This includes precession and nutation, the slow change in the direction of the pole and the smaller oscillations superimposed on it. The model treats UTC as an approximation to Earth’s rotation time. Local weather, polar motion and precise registration of surface maps remain outside its scope.

* Ceres uses axes from the Small-Body Database. Vesta uses a rounded 525 km mean diameter.
* Bennu’s catalogue diameter of 489.34 m comes from the [OSIRIS-REx volume](https://ntrs.nasa.gov/citations/20210011482) of 0.061354 cubic kilometres. The surface preserves the dimensions and body-fixed origin of the [OLA v21 laser altimeter model](https://naif.jpl.nasa.gov/pub/naif/ORX/kernels/dsk/bennu_g_03250mm_alt_obj_0000n00000_v021.bds) by Olivier Barnouin and the OSIRIS-REx Altimetry Working Group. Its 196,608 triangular facets enclose 0.061311 cubic kilometres at this resolution. The mesh spans 567.46 × 545.77 × 498.59 m along the mission’s X, Y and Z axes. The map uses east longitude, with zero at the centre and north at the top.
* The [OSIRIS-REx rotation kernel, version 1.7](https://naif.jpl.nasa.gov/pub/naif/ORX/kernels/pck/bennu_v17.tpc) gives Bennu’s pole at right ascension 85.45864° and declination −60.36468°. For `d` dynamical days since J2000, the prime meridian angle in degrees is `150.48977 + 2011.143058731885 d + 0.000002 d²`. This includes the measured change in spin rate. Extrapolating beyond the mission introduces uncertainty in the rotational phase.
* The measured long dimensions for [Itokawa](https://ntrs.nasa.gov/citations/20200009119), [Arrokoth](https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/facts/) and [67P](https://www.sciencedirect.com/science/article/pii/S0019103516301385) are about 535 m, 35 km and 4.34 km respectively. Arrokoth uses the [New Horizons pole estimate](https://pages.astro.umd.edu/~dphamil/research/reprints/Spencer20summary.pdf). Gas escaping from 67P changes its rotation. The displayed period of [12.055 hours](https://academic.oup.com/mnras/article/471/3/2974/3939749) represents the end of the Rosetta mission.
* Haumea uses [Ortiz and colleagues’ occultation model](https://doi.org/10.1038/nature24051) with semiaxes 1,161, 852 and 513 km. The ring pole approximates its spin pole. [Other fits](https://doi.org/10.3847/PSJ/ae77fa) give different dimensions.
* Eris uses a [1,163 km radius](https://doi.org/10.1038/nature10550) and assumes [synchronous rotation](https://doi.org/10.3847/PSJ/acdd5f) with [Dysnomia’s orbit](https://ntrs.nasa.gov/citations/20210012932). Makemake uses a 714 km sphere, the [possible double-peaked rotation period](https://arxiv.org/abs/1904.03679) of 22.8266 hours and an assumed pole normal to the ecliptic. Small-body rotation phases without a reliable prime meridian are illustrative. See [map and shape credits](SPACE-CREDITS.txt).

## Reproducing the checks

To rebuild Bennu’s mesh, download the linked OLA kernel and run `python tools/pack-bennu.py path/to/kernel.bds` with NumPy and SciPy. The converter checks the kernel digest, closed surface, dimensions, winding and volume. It retains all plates, welds coincident tile borders and splits the texture seam. Surface normals and a local shading estimate come from the mesh.

Run `node --test test/planets.test.mjs test/astrometry.test.mjs` from the visualiser folder. The shipped data need no runtime downloads. To regenerate them from the original inputs, use Python 3 with NumPy and the [DE440s file](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp). The converter checks the [published MD5 digest](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/aa_checksums.txt).

An [independent check](test/astrometry.test.mjs) compares five vectors from [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) at 00:00 TDB on 13 December 2026 (`TLIST=2461387.5`). The query settings follow the next paragraph, with the target and centre identifiers in the test. The differences at this one instant include any differences between the ephemerides themselves.

| Target | Centre | Horizons solution | Difference (km) |
| --- | --- | --- | ---: |
| Earth | Sun | DE441 | 0.067 |
| Moon | Earth | DE441 | 0.055 |
| Ceres | Sun | JPL 48 | 0.021 |
| Pan | Saturn | SAT415 | 0.590 |
| Pluto | Pluto system barycentre | PLU060 | 0.005 |

The [Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html) snapshot uses text format with `EPHEM_TYPE=VECTORS`, `CENTER='500@10'`, `OUT_UNITS=KM-S`, `REF_PLANE=ECLIPTIC`, `VEC_TABLE=1`, `VEC_CORR=NONE` and `CSV_FORMAT=YES`. The first four fields of each entry in [small.py](src/planet-data/small.py) give the command, first and last Julian dates in TDB and step in days. Save each response as `<id>.txt`. The additional Bennu series, `bennu-end-verify.txt`, spans JD 2488069.5 to 2488389.5 at four-day intervals.

For each date in the `FINE` list, use 1,024 equal steps over 64 days for the two asteroids or 80 days for 67P. Save as `<id>-<start>.txt`. The separate verification series for each body spans JD 2415022.1234 to 2488069.5 with a 37-day step. Save these tables as `<id>-verify.txt`. The reported checks use the solutions retrieved on 13 December 2026. If Horizons revises a solution, record the new identifier before comparing results.

```sh
python src/planet-data/pack.py /path/to/de440s.bsp
python src/planet-data/small.py /path/to/de440s.bsp /path/to/horizons-folder
node src/planet-data/verify.mjs /path/to/horizons-folder
```
