# The view from space

The camera looks into a sky in the same fixed J2000 ecliptic frame as the planets. Turning it changes the line of sight. Moving it also changes nearby stars’ apparent directions. The view has no local horizon or atmosphere.

## Stars

The individual points come from [David Nash’s HYG 4.1 catalogue](https://github.com/astronexus/HYG-Database/tree/main/hyg). We keep 41,409 entries down to visual magnitude 8. These include the Hipparcos entries and 15 of the missing Yale stars identified in [NASA’s catalogue comparison](https://svs.gsfc.nasa.gov/4851/). Selecting by catalogue avoids drawing an extra companion when the main entry already gives a combined magnitude.

The initial right ascension and declination give a unit direction. Proper motion supplies the velocity across the sky. Radial velocity contributes along the line of sight. Both are scaled by the initial distance. The shader advances that vector from J2000 in Julian years and subtracts the observer’s displacement in the same units. An unknown distance gives zero parallax. The axes stay fixed, so precessing the stars into an equator of date would introduce a spurious rotation.

The background is the corrected Galactic version of [NASA’s Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/). Its faint Gaia sources and UCAC3 gap fills exclude the bright Hipparcos and Tycho foreground. The [ESA rotation](https://gea.esac.esa.int/archive/documentation/GDR4/Data_processing/chap_cu3ast/sec_cu3ast_intro/ssec_cu3ast_intro_tansforms.html) places the Galactic plane and the Magellanic Clouds. The map is static. The intermediate Tycho population between magnitudes 8 and 11.5 is omitted.

## Light

Visual magnitude sets the relative flux. For each magnitude fainter the flux falls by a factor of about 2.512. We apply inverse-square dilution before compressing brightness for display. Colour comes from B−V via [Ballesteros’s temperature relation](https://arxiv.org/abs/1201.1809) and a [black-body colour approximation](https://colour.readthedocs.io/en/latest/generated/colour.temperature.CCT_to_xy_Kang2002.html). Missing colours default to white.

At unit exposure the view with guides hidden fades stars around magnitude 6.5. The atlas can show the whole catalogue. Pixel spread represents light from an unresolved source. It does not measure the star’s angular diameter. Glare follows the Sun’s angular radius and the largest foreground occultation. The natural view reduces exposure when sunlight enters the field.

With guides hidden, the renderer draws the eight major planets as points when their projected radius falls to 0.38 screen pixels or less. The visual magnitudes use [Mallama and Hilton (2018)](https://arxiv.org/pdf/1808.01973), with distance, phase and viewing latitude where relevant. The phase angle is the angle between the Sun and the observer as seen from the planet. A planet crossing the Sun receives no luminous marker. Smaller objects have no separate photometric model.

Mars uses mean surface brightness. The contribution of Saturn’s rings fades between phase angles of 6.5° and 9°. Uranus and Neptune use the small-angle equations up to 3.1° and 1.9° respectively. Neptune brightens by about 0.11 magnitude between 1980 and 2000. The model holds its baseline constant on either side of this interval. For earlier views of Neptune at large phase angles, it applies the modern phase curve to that earlier baseline. This extrapolation is uncertain.

At extreme crescents, the model switches to a diffusely reflecting sphere matched to the brightness at the transition. The cutoffs for Mercury through Neptune, in order, are 170°, 179°, 135°, 120°, 130°, 150°, 154° and 133°. These are display choices. Resolved globes use individual [surface maps and lighting](SURFACES.md#interpreting-the-views), so brightness can change when the view switches from a point to a disc.

The simulation omits intrinsic stellar variability, binary orbits, aberration and gravitational deflection. The exposure response, planetary tints, reduced colour in dim light and glare are display choices. Exact visibility depends on the observer’s eyesight, adaptation, nearby light sources and the screen.

## Rebuilding the assets

Download [hygdata_v41.csv](https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv) and [milkyway-2020.png](https://raw.githubusercontent.com/voltura/voltura-worlds/main/assets/orbit/milkyway-2020.png) into one directory. From this repository run `node src/sky/prepare.mjs PATH_TO_DIRECTORY`. The script verifies both source hashes. It packs one 24-byte record per star and filters the 4096 × 2048 background before WebP compression. The [PNG conversion record](https://github.com/voltura/voltura-worlds/blob/main/assets/orbit/ATTRIBUTION.md) identifies the original NASA EXR. See [credits and licences](assets/sky/CREDITS.txt).

Run `node --test test/sky.test.mjs` to check the catalogue, [Sirius](https://simbad.cds.unistra.fr/simbad/sim-id?Ident=Sirius), both Magellanic Clouds, occultation geometry and [Venus’s J2000 magnitude](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27299%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%40399%27&TLIST=%272451545.0%27&QUANTITIES=%279%27&CSV_FORMAT=%27YES%27).

Run `node --test test/optics.test.mjs` for the small-angle equations and Neptune’s change in brightness.
