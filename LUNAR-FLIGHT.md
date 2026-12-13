# Apollo 11 from launch to splashdown

The moving point follows the command module *Columbia* from 16 July 1969 at 13:32 UTC to 24 July at 16:50:35 UTC. During the landing Michael Collins stayed in lunar orbit. Neil Armstrong and Buzz Aldrin flew *Eagle* down to the Sea of Tranquillity and later returned to *Columbia*. The point stays with Collins throughout that interval. [NASA's mission account](https://www.nasa.gov/history/apollo-11-mission-overview/) describes the two separate flights.

The whole-flight view keeps Earth's centre fixed and the direction of the stars unchanged. The Moon travels a considerable distance while *Columbia* circles it. This is why the little loops near the Moon spread out across the map. The lunar views subtract the Moon's position at each instant so that the same loops can be seen around their common centre.

## Reconstruction

The flight is a numerical estimate constrained by published positions and times. The original series of tracked positions is unavailable here. In particular, the separate upper stage continued past the Moon long after the crew left it. Extending that stage's orbit would give the wrong route for the astronauts.

- The [Apollo 11 Mission Report](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf#page=116), tables 7-I to 7-VII, gives positions at major engine firings, changes of orbit and atmospheric entry. Heights use nautical miles, as confirmed by [NASA SP-4029](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11g_Lunar_Orbit_Phase.htm). Lunar heights refer to Landing Site 2. The estimated site radius of 937.14 nautical miles comes from [table 5-IV](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf#page=64).
- The SP-4029 [ascent](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11d_Ascent_Phase.htm), [Earth orbit](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11e_Earth_Orbit_Phase.htm), [outbound](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11f_Translunar_Phase.htm) and [return](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11h_Transearth_Phase.htm) tables supply additional constraints. Times use the [mission timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm). For the brief gap between launch reference time and liftoff, the model starts at the pad.
- For each stretch of free flight, the solver varies the starting velocity until the spacecraft reaches the next reported position at the stated time. It includes Earth's gravity and its leading correction for flattening, together with the changing pulls of the Moon and Sun. Positions of the Moon and Sun come from the orrery's [DE440s tables](PLANETS.md). The conversion from surface coordinates uses an Earth ellipsoid, mean sidereal rotation and precession for Earth and the [IAU lunar rotation model](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) for the Moon.
- Curves through measured positions and velocities approximate ascent. The longer burns join adjacent coasts by cubic interpolation. Small manoeuvres and the accumulated discrepancies between separate orbital fits can appear as abrupt changes of velocity. Local variations in lunar gravity and individual thruster firings are omitted.
- The last 15 minutes follow an illustrative descent over the Pacific. The entry point, parachute timing and splashdown constrain this section. The intervening ground track, deceleration and heights are approximate. The [flight journal](https://apollojournals.org/afj/ap11fj/26day9-approach-earth.html) gives the expected heights during entry. The displays of speed and distance should be read as estimates throughout the flight.

## Checks and limits

The fit uses no upper-stage data. As an independent check, JPL's [reconstruction of the S-IVB stage](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27-399110%27&CENTER=%27500%40399%27&EPHEM_TYPE=%27VECTORS%27&START_TIME=%271969-07-16%2016:41%27&STOP_TIME=%271969-07-16%2017:49%27&STEP_SIZE=%271m%27&VEC_TABLE=%272%27&CSV_FORMAT=%27YES%27&REF_PLANE=%27ECLIPTIC%27&OUT_UNITS=%27KM-S%27) gives 61 one-minute samples during two intervals when *Columbia* was attached to the stage. The two calculations differ by 1.1 to 4.3 km over those samples. The reference times in that table use barycentric dynamical time. The orrery converts them to UTC before comparison.

Four further positions in the mission report were set aside when fitting the model. The discrepancies below compare positions in three dimensions. They give an indication of uncertainty at those points. Errors can be larger elsewhere.

| Event | Elapsed time | Position difference |
| --- | --- | ---: |
| Docking with *Eagle* after launch | 03:24:04 | 78 km |
| Separation manoeuvre in lunar orbit | 100:39:53 | 23 km |
| Jettison of the ascent stage | 130:09:31 | 6 km |
| Separation of the command and service modules | 194:49:13 | 30 km |

In the initial lunar ellipse the calculated heights above the reference site range from 58 to 174 nautical miles. The mission report gives 60 to 170. Between the end of the first capture burn and the start of the return burn the track covers about 29.9 revolutions.

## Reproducing the calculation

With Node.js, Python, NumPy and SciPy installed, run these commands from the project directory.

```sh
python tools/lunar-flight.py
node --test test/lunar-flight.test.mjs
```

The script writes the fitted positions and velocities to [apollo-data.js](src/apollo-data.js). It checks 17 instants per interpolation interval after rounding the stored values. The largest sampled difference from the numerical fit was 80 metres when rounded up. Historical uncertainties are much larger. The regular build uses the checked-in table and needs no access to the data services.
