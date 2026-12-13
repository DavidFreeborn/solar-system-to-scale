# Scientific and historical audit

[Explore the Grand Orrery](https://davidfreeborn.github.io/solar-system-to-scale/) · 13 December 2026

The modern map uses one kilometre scale for the dimensions of bodies and the distances between them. Select [Earth and the Moon](https://davidfreeborn.github.io/solar-system-to-scale/#earth-moons) and zoom out until the Moon disappears into its marker. The globe keeps shrinking with distance. The marker stays large enough to find.

The historical views answer a different question. How did each theory produce the motion seen in the sky? The diagrams enlarge bodies and separate orbits so the construction is visible. Their starting alignments are illustrative.

## Positions, light and surfaces

| Check | Result |
| --- | --- |
| [Five positions against JPL Horizons](test/astrometry.test.mjs) at 00:00 TDB on 13 December 2026 | The differences were 67 m for Earth relative to the Sun, 55 m for the Moon relative to Earth, 590 m for Pan relative to Saturn, 21 m for Ceres relative to the Sun and 5 m for Pluto relative to its system’s centre of mass. |
| [Orbit guides](MOONS.md) | The calculation now accounts for leap seconds between position samples. It includes Saturn’s flattening for six nearby moons. At all sampled dates the whole of Pan’s guide lies inside the Encke gap. Pluto and Charon share a centre of mass, offset slightly from that of the wider system. |
| [Comet Wild 2](MINOR.md) | The camera fits the much wider orbit before the 1974 Jupiter encounter. During 1974 the guide follows the 1970–1981 trajectory, including the brief interval when a solar ellipse cannot represent the comet’s motion. |
| [Earth and Moon orientation](test/geometry-audit.test.mjs) | Greenwich and the observing sites follow the same rotation. The Moon now rocks slightly as seen from Earth. The longitude and latitude facing Earth each agree within 0.003° with [NASA’s hourly tables](https://svs.gsfc.nasa.gov/5415/) at four sampled times in 2025. |
| [Eclipses](ECLIPSES.md) | Apparent views account for light travel from the shaded body to the observer and from the intervening body to the shaded surface. The alignment diagrams show simultaneous positions. Five fixed sites were checked against the shadow path. Circular limbs give about four to five seconds more totality than the comparison tables. |
| [Voyager flybys](MISSIONS.md#the-voyager-encounters) | All six giant planet encounters now use [JPL’s encounter reconstructions](https://naif.jpl.nasa.gov/pub/naif/VOYAGER/kernels/spk/). At six separate times between input samples the heliocentric positions agree with the source calculation within 20 m. The Saturn pass agrees with the [mission archive](https://search-pdsppi.igpp.ucla.edu/mission/VOYAGER) at 03:24 UTC on 26 August 1981. |
| [Maps and rings](SURFACES.md#orientation-and-map-registration) | Corrected the longitude origin of six Cassini maps, Triton’s polar orientation and Phoebe’s spin. Revised the terrain calculations for Mercury and Mars, several ring boundaries and Haumea’s shadow on its ring. |
| [The sky](SKY.md) | Updated the brightness estimates for Uranus and Neptune, including the observed change in Neptune’s brightness between 1980 and 2000. The catalogue and faint background map have different limits on detail. |

These comparisons measure agreement with source data at particular times. Errors in the original trajectories, uncertain rotation phases and missing map coverage remain. The model flags extrapolations for six Saturnian moons outside about 1950–2050. The [Earth satellites](CRAFT.md) cover short intervals. The [Apollo 11 route](LUNAR-FLIGHT.md) is a reconstruction and the final fifteen minutes are illustrative. Use published predictions for local eclipse contacts or satellite passes.

## Historical constructions

The [historical notes](HISTORY.md) give the sources, geometry and assumptions for all eleven models. The [epicycle checks](test/epicycle-display.test.mjs) follow all 57 selectable arms through the diagrams. The count includes correction circles and rolling pairs. The main orbit layer also shows circles that carry the centres of larger orbits.

| Model | Findings and limits |
| --- | --- |
| Eudoxus | The reconstruction retains known problems. Venus fails to reverse and Mars reverses too often. The display preserves the theory’s predictions. |
| [Antikythera mechanism](HISTORY-antikythera.md) | The lost planetary rings are a proposal. The Saros spiral follows the 2008 reconstruction. [Freeth’s 2014 analysis](https://doi.org/10.1371/journal.pone.0103275) adds a possible solar eclipse in month 149. The surviving fragments leave room for disagreement. |
| Ptolemy | Corrected the mean solar rate. Six epicycles locate the Moon and five planets. Separate cranks move the centres of the large circles for the Moon and Mercury. The planetary shells illustrate a distinct physical hypothesis. |
| Martianus Capella and Tycho Brahe | Both keep Earth fixed. Mercury and Venus circle the Sun in Capella’s scheme. In Brahe’s all five do. These diagrams use modern sidereal periods to illustrate the arrangements. |
| Ibn al-Shāṭir | Corrected the lunar rate, Venus’s last epicycle and the planetary rates and apogees using [Penchèvre’s edition](https://www.penchevre.fr/ibnalshatir.pdf#page=456). The 21 arms include Mercury’s rolling pair. Its second epicycle uses the editor’s proposed radius of 55/60 in place of 50/60 in the manuscripts. |
| Nīlakaṇṭha | The five planetary circles follow the uniformly moving mean Sun. The seven correction circles have variable radii. The true Sun appears separately. |
| Copernicus | The earlier construction has 14 selectable arms and the 1543 version has nine. The earlier tally of 34 circles includes other motions, such as changes in tilt. The later construction includes the Earth and Moon’s epicycles, Mercury’s rolling pair and moving centres for Mercury and Venus. |
| Kepler | The five Platonic solids illustrate a proposed explanation for planetary spacing. In the ellipse model the two highlighted sectors sweep equal areas in equal times for each of the six planets. The demonstration uses modern orbital parameters. |

The planetary diagrams concentrate on selected motions in longitude, the position along the zodiac. They omit most latitude theories, historical epoch tables and observational corrections. They cannot reproduce the full sky for an ancient date. The Antikythera display explains selected gears and dials without claiming a unique reconstruction of the missing parts.

## Reproducing the checks

Follow the [build and browser instructions](README.md#running-and-testing). The numerical suite includes comparisons with source vectors, orbit geometry, surface alignment, historical motions and eclipse sightlines. Run `node test/events-browser.mjs` for the 160 event views. The source notes above give the units, coordinate frames, sampling intervals and limits of each comparison.
