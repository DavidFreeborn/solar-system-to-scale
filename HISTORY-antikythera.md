# The Antikythera mechanism

Turn the front dial through one revolution. The Sun completes a year and the Moon goes round the zodiac a little more than thirteen times. To see a slower change, turn the upper spiral on the back. One full turn advances the calendar by 47 lunar months. Every pointer, including the phase of the Moon, follows the same input.

The [interactive drawing](https://davidfreeborn.github.io/solar-system-to-scale/#history/antikythera) places the front, the lunar mechanism and the back next to one another. **Moon gearing** shows how the wheels transmit motion. **Back dials** enlarges the calendar and eclipse scales. Dragging a circular dial changes the time, while dragging the surrounding space moves the drawing. The time slider also works with the keyboard.

## Evidence and reconstruction

The [2006 analysis of the fragments](https://doi.org/10.1038/nature05357) describes the lunar gearing, including the pin and slot. X-ray imaging also revealed calendar and eclipse inscriptions on the back plate. The bronze colours, transparent wheels, highlighted teeth, English labels and spacing between components are modern drawing choices. Each part has its own scale. The same axle can appear more than once so that all the gears are visible.

The largest uncertainty concerns the planets. The seven concentric rings follow [Freeth and colleagues’ proposed reconstruction](https://doi.org/10.1038/s41598-021-84310-w). Inscriptions give year counts for Venus and Saturn, but most of the front gearing is lost. The order of the rings runs from the Moon at the centre through Mercury, Venus, the Sun, Mars and Jupiter to Saturn at the outside. A marker gives an apparent direction as seen from Earth. The radius of its ring has no relation to the planet’s distance.

## The Moon’s speed

The [three pairs of wheels](https://academic.oup.com/astrogeo/article/41/6/6.10/225422) give the Moon’s average motion. Each pair turns in opposite directions. A large wheel driving a smaller one makes it turn faster. Here are the turn counts for 19 years of input.

| Teeth on driver | Teeth on driven wheel | Turns in | Turns out |
| ---: | ---: | ---: | ---: |
| 64 | 38 | 19 | 32 |
| 48 | 24 | 32 | 64 |
| 127 | 32 | 64 | 254 |

The mean Moon completes 254 circuits while the Sun completes 19. The difference is 235 cycles of lunar phases, also called synodic months. The blue hand shows this mean lunar motion. The white hand shows the correction made by the two 50-tooth wheels. The phase ball shows the illuminated fraction of the Moon’s disc. At conjunction the hands point in the same direction and the ball is dark. When the hands are opposite, it is full.

The gear close-up follows the wheels’ rotating support. A pin sits about 9.6 mm from its axis. On the wheel above, a radial slot pivots about an axis roughly 1.1 mm away. As the pin gets closer to the slot’s pivot, the slot turns faster. The pin travels between 8.5 and 10.7 mm from that pivot. The difference between the two wheels’ angles reaches about 6.6°. These dimensions come from the [2006 supplementary notes, pp. 23–25](https://www.nature.com/nature/journal/v444/n7119/extref/nature05357-s1.pdf#page=23).

To reproduce the calculation, let *m* be elapsed time in mean lunar months. The pin makes 239 turns in 223 months relative to its support. Its angle *a* in radians is 2π × 239*m*/223. In millimetres, the pin’s coordinates relative to the lower axis are (9.6 cos *a*, 9.6 sin *a*). The angle from the upper axis at (1.1, 0) to the pin, less *a*, gives the correction to add to the mean Moon. The illuminated fraction is (1 − cos *D*)/2, where *D* is the angle between the corrected Moon and the Sun.

## The back dials

The [calendar and eclipse scales](https://doi.org/10.1038/nature07130) wind clockwise from the inside out. The upper spiral starts at the bottom and the lower one at the top, following [Jones’s analysis](https://archive.nyu.edu/bitstream/2451/61000/2/Jones%202020%20Epoch%20dates%20of%20the%20Antikythera%20Mechanism%20ISAW%20Papers%2017.pdf#page=6). The drawing uses a smooth spiral as an approximation to the arcs on the plate. At the end of a spiral the follower automatically returns to its inner end.

* The **Metonic calendar** has 235 month cells over five turns. The small dial runs anticlockwise through four years of athletic festivals. For playback the year is 365.25 days and a mean month is 19 × 365.25 / 235 days. The original calendar used months of 29 and 30 days.
* The **Saros dial** has 223 month cells over four turns. White strokes mark possible lunar eclipses and golden strokes mark possible solar eclipses. The drawing uses the proposed sequence in [Freeth and colleagues’ 2008 supplement, figure 20](https://archive.nyu.edu/bitstream/2451/60882/2/Freeth_Jones_Steele_Bitsakis_2008_supplementary.pdf#page=39). The sequence includes 38 lunar and 27 solar warnings across 51 cells. Green dots mark 18 cells where that study reported surviving evidence, including partial or uncertain traces. The [fragment readings](https://archive.nyu.edu/bitstream/2451/60882/2/Freeth_Jones_Steele_Bitsakis_2008_supplementary.pdf#page=28) and the proposed completions have different levels of certainty. [Freeth’s 2014 study](https://doi.org/10.1371/journal.pone.0103275) adds a possible solar eclipse in cell 149, raising the solar count to 28. The display retains the earlier scheme.
* The three sectors of the small **Exeligmos dial** indicate how many hours to add to an inscribed eclipse time after successive Saros cycles. A Saros lasts roughly a third of a day longer than a whole number of days. The sectors therefore give zero, eight and sixteen hours. One turn spans 669 months.

## Planetary periods

The ratios follow figure 2e of the [2021 proposal](https://doi.org/10.1038/s41598-021-84310-w). One cycle means one complete change of relative phase between the planet and the Sun.

| Planet | Cycles | Years |
| --- | ---: | ---: |
| Mercury | 1,513 | 480 |
| Venus | 289 | 462 |
| Mars | 133 | 284 |
| Jupiter | 315 | 344 |
| Saturn | 427 | 442 |

For *n* cycles in *y* years we combine two rotating arms. The first has unit length and turns once a year with the Sun. The second turns 1 + *n*/*y* times per year for Mercury and Venus, or 1 − *n*/*y* for the outer planets. Its length is the planet’s [modern mean orbital distance](https://ssd.jpl.nasa.gov/planets/approx_pos.html) in Earth-orbit units. The direction from the centre to the tip gives the displayed longitude.

The example uses a uniform Sun and illustrative initial angles. It omits the outer calendar ring, lunar nodes, correction for the Sun’s varying speed and much of the gearing. It makes no claim about the original setting date or the actual visibility of an eclipse.

[Calculation and drawing](src/history/antikythera.js) · [Shared geometry](src/history/geometry.js) · [Numerical and interaction checks](test/antikythera.test.mjs)
