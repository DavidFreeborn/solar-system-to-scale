# Historical models

The ten [historical diagrams](https://davidfreeborn.github.io/solar-system-to-scale/#history/antikythera) show how astronomers used geometry to describe the sky. Choose a name, then a view of the model. The time control runs in days per second. For al-Ṭūsī and the nested solids it runs in degrees per second. Dragging a solid changes the viewing angle. The information button opens the sources and assumptions for the selected model.

These are modern drawings. Each isolates a particular calculation, hypothesis or part of an instrument. An orbit diagram represents a geometric relationship. The diameters of the markers, the Moon’s ring in the planetary diagrams and the spacing between the rings of the Antikythera dial are illustrative. The day counter measures elapsed time from an example alignment. It has no historical date. Return to the modern view for physical sizes, positions and distances.

## Antikythera mechanism

The [2006 analysis of the surviving gears](https://doi.org/10.1038/nature05357) and its [supplement, pp. 23–25](https://www.nature.com/nature/journal/v444/n7119/extref/nature05357-s1.pdf#page=23) describe a way to reproduce the Moon’s variable speed. We show a pair of 50-tooth wheels in the rotating frame of their support. A pin on one wheel engages a slot on the other. The wheels turn about different axes.

Let *y* count turns of the mean Sun. We use 365.25 days for the playback year. The mean Moon makes 254*y*/19 turns. The pin makes (235/19)(239/223)*y* turns relative to its carrier. If *a* is that angle in radians, the pin is at (9.6 cos *a*, 9.6 sin *a*) mm relative to its axis. The other axis is 1.1 mm to the right, following the estimates in the paper. The angle of the line from that axis to the pin, minus *a*, gives the correction to the mean Moon. Both hands run clockwise. The illuminated fraction is (1 − cos *D*)/2, where *D* is the Moon’s angular separation from the Sun on the dial.

The planetary rings illustrate an uncertain reconstruction. [Freeth and colleagues, figure 2e](https://www.nature.com/articles/s41598-021-84310-w) give the following numbers of synodic cycles, each measured relative to the Sun.

| Body | Cycles | Years |
| --- | ---: | ---: |
| Mercury | 1,513 | 480 |
| Venus | 289 | 462 |
| Mars | 133 | 284 |
| Jupiter | 315 | 344 |
| Saturn | 427 | 442 |

The inscriptions constrain Venus and Saturn. The other three ratios come from the authors’ proposal. For a planet with *n* cycles in *m* years, we combine a unit vector turning once a year with a vector turning 1 + *n* / *m* times a year for the inner planets or 1 − *n* / *m* for the outer planets. The sum points to the planet’s marker on its ring. We use rounded [JPL semimajor axes](https://ssd.jpl.nasa.gov/planets/approx_pos.html) in astronomical units for the lengths of the second vectors. These are modern choices for the size of each apparent swing. The display omits the solar correction, the lunar nodes, the calendars and most of the gear trains. The glyphs, dial design and phase icon are modern drawing conventions.

## Ptolemy

The [Mars construction](https://davidfreeborn.github.io/solar-system-to-scale/#history/ptolemy) uses the two mean motions in the *Almagest* IX.4 and the radii discussed by [Dennis Duke, pp. 7–8](https://people.sc.fsu.edu/~dduke/outer3.pdf#page=8). The [Michigan diagram](https://www.early-astronomy-um.org/ancient_almagest1.php) explains the equant. In this plane Earth is at (0, 0), the centre of the large circle is at (6, 0), and the equant is at (12, 0). A uniformly turning ray from the equant intersects the large circle of radius 60. That intersection carries the epicycle of radius 39.5. Its arm turns with the mean Sun in the fixed frame.

The code stores the original base-60 digits. The first digit is in degrees and each successive digit has one sixtieth the weight of the previous digit. The daily rates for mean longitude and anomaly are [0, 31, 26, 36, 53, 51, 33] and [0, 27, 41, 40, 19, 20, 58]. Their sum gives the angular speed of the arm. The red trace is a path in the orbital plane. An observer at Earth sees a reversal of direction along the zodiac. The model omits planetary latitude and slow changes in the direction of apogee.

## Martianus Capella and Tycho Brahe

In [Capella’s text, book VIII §857](https://lacabalesta.it/biblioteca/MarzianoCapella/Eng/MC_Eng_08_Astronomy.html), Mercury and Venus travel around the Sun. Our drawing uses two nested circles. In [Brahe’s published arrangement of 1588](https://astronomy.edwardworthlibrary.ie/astronomy-and-astronomers/the-brahe-system/), the other three planets also circle the Sun. Both keep Earth still. The radii in these two diagrams are spaced for clarity. Rounded modern orbital periods set the pace. See [JPL’s physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html) and table F.1 in the Indian astronomy source below. We omit daily rotation of the sky. Compare [Capella](https://davidfreeborn.github.io/solar-system-to-scale/#history/capella) with [Brahe](https://davidfreeborn.github.io/solar-system-to-scale/#history/tycho).

## Naṣīr al-Dīn al-Ṭūsī

In the [Ṭūsī couple](https://davidfreeborn.github.io/solar-system-to-scale/#history/tusi) the small circle has half the radius of the large one. At angle *a* its centre is (cos *a*, sin *a*)/2. The vector from this centre to the marked point is (cos *a*, −sin *a*)/2. Their sum is (cos *a*, 0). The point travels in a straight line. See [Encyclopaedia Iranica](https://www.iranicaonline.org/articles/tusi-nasir-al-din-mathematician-astronomer/) and the [University of Virginia demonstration](https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/Tusi%20Couple/tusi_couple.html).

## Ibn al-Shāṭir

The [lunar model](https://davidfreeborn.github.io/solar-system-to-scale/#history/ibn) follows [Victor Roberts, pp. 431–432](https://www2.kenyon.edu/Depts/Math/Aydin/Teach/Fall21/128/PreCopernican.pdf#page=5). In the plane, the mean Moon moves on a circle of radius 60 at [13, 10, 35, 1, 13] degrees per day in the base-60 notation defined above. Relative to the radius of this circle the first arm turns backwards at [13, 3, 53, 46, 18] degrees per day. The second arm starts opposite the first and turns forward relative to it at [24, 22, 53, 52, 3] degrees per day. We use that printed rate for twice the elongation and derive the mean solar direction from it.

The two radii are 6 + 35/60 and 1 + 25/60. Their difference is 5 + 10/60 at mean conjunction or opposition. Their sum is 8 at quadrature. The orbital tilt and motion of the nodes are omitted.

## Nīlakaṇṭha Somayājī

The [system diagrams](https://davidfreeborn.github.io/solar-system-to-scale/#history/nilakantha) use mean motions and the interpretation in [Ramasubramanian, Srinivas and Sriram, appendix F](https://iks.iitgn.ac.in/wp-content/uploads/2016/02/The-Traditional-Indian-Planetary-Model-and-its-Revision-by-Nilakantha-Somayaji-K-Ramasubramanian-MD-Srinivas-MS-Sriram-2011.pdf). Tables F.1 and F.7 give revolution counts and a 365.25868-day year. Table F.3 gives the average ratios used here. With the Earth–mean Sun distance set to one, the radii in planetary order are 0.368, 0.725, 1/0.656, 1/0.194 and 1/0.106. These ratios express the interpretation in section F.6. They differ from simply dividing the tabulated orbit sizes in traditional units.

The separate Mercury diagram shows the first correction in section F.4.2. In the frame of the mean Sun let the radius of the mean circle be one and measure the angle *a* from an illustrative direction of apogee. Write *q* = 1/6. The corrected point is (cos *a* + *qK*, sin *a*), where *K* is its distance from the origin. Solving the distance equation gives *K* = (*q* cos *a* + √(1 − *q*² sin² *a*)) / (1 − *q*²). The drawing omits the subsequent shift to an observer on Earth, the full set of corrections for other bodies and the inclined orbits.

## Nicolaus Copernicus

The [planet order](https://davidfreeborn.github.io/solar-system-to-scale/#history/copernicus) follows the opening summary of [On the Revolutions, I.10](https://www.reed.edu/math/wieting/mathematics537/DeRevolutionibus.pdf#page=31). Copernicus gives periods of 80 days, nine months, one year, two years, twelve years and thirty years. We use 365.25 days per year, equal twelfths for months and a rounded modern lunar period. These deliberately reproduce the introductory approximations. Distances are schematic.

The second drawing isolates the small epicycle of [book V.4](https://www.reed.edu/math/wieting/mathematics537/DeRevolutionibus.pdf#page=278). The epicycle’s radius is a third of the offset between the centre of Earth’s orbit and that of the planet’s main circle. The arm starts pointing inward at apogee and makes two turns in the fixed frame per turn of the carrier. The example offset of 0.24 large radii, the dashed Earth ring of radius 0.61 and the two-year period are drawing choices.

## Johannes Kepler

The [1596 construction](https://davidfreeborn.github.io/solar-system-to-scale/#history/kepler) uses the order documented by the [University of Michigan](https://www.early-astronomy-um.org/western_polyhedral.php). The [Oxford reproduction](https://www.cabinet.ox.ac.uk/node/242) shows the historical illustration. From Saturn inward the solids are the cube, tetrahedron, dodecahedron, icosahedron and octahedron. The program builds the regular vertices in three dimensions and finds the supporting planes. One sphere touches every vertex and the next touches every face. Their inner-to-outer radius ratios, in order, are 1/√3, 1/3, √((5 + 2√5)/15), √((5 + 2√5)/15) and 1/√3. The solids have illustrative orientations. These spheres have zero thickness. Kepler allowed for variation in planetary distances with shells of finite thickness.

The [1609 laws](https://davidfreeborn.github.io/solar-system-to-scale/#history/ellipse) are a separate demonstration. The application solves *E* − *e* sin *E* = 2π*t* / *P*, where *E* is the eccentric anomaly, *e* the eccentricity, *t* the time in days and *P* the period. The semimajor axis is one. For Mars, *e* = 0.0934 and *P* = 686.98 days are rounded modern values. A comparison ellipse has *e* = 0.6. Each coloured sector spans 60 days. See [NASA’s explanation](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/) and [JPL’s approximate elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html).

## Checks

Run `node --test test/history.test.mjs` from the solar project. The tests check periods, the three centres in Ptolemy’s Mars model, reversal of apparent motion, lunar extrema, Mercury’s longitude correction, centres of motion, the geometry of the five solids and equality of the swept areas. A drawing check exercises all views at several dates. These checks concern the implementation of the stated geometry. Surviving texts and artefacts can support more than one reconstruction.
