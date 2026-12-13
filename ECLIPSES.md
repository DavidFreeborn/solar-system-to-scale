# The view from inside the Moon’s shadow

In a total solar eclipse the Moon blocks the Sun for observers in a narrow strip on Earth. The shadow travels while each observer stays in one place. The Earth view shows the moving shadow. The view from the surface shows the Moon crossing the Sun at one point along its path.

The five locations below lie on the centre line **in this model** at the opening times. Coordinates use the reference ellipsoid at zero height. The 1919 view looks up from the Atlantic, between the [expeditions in Brazil and on Príncipe](https://academic.oup.com/astrogeo/article-abstract/50/4/4.12/281042). The 1999 view opens over Romania, where the eclipse reached its [greatest extent](https://eclipse.gsfc.nasa.gov/SEmono/TSE1999/T99PathDesc.html).

| Event | Clock at opening | Location | Latitude | Longitude | Modelled totality |
| --- | --- | --- | ---: | ---: | ---: |
| [29 May 1919](https://davidfreeborn.github.io/solar-system-to-scale/#event/relativity) | 13:08 | Atlantic Ocean | 4.36° N | 16.88° W | 6 min 56 s |
| [11 August 1999](https://davidfreeborn.github.io/solar-system-to-scale/#event/cornwall) | 11:03 | Romania | 45.09° N | 24.26° E | 2 min 27 s |
| [21 August 2017](https://davidfreeborn.github.io/solar-system-to-scale/#event/usa) | 18:26 | Kentucky, USA | 36.89° N | 87.48° W | 2 min 45 s |
| [8 April 2024](https://davidfreeborn.github.io/solar-system-to-scale/#event/solarEclipse) | 18:17 | Durango, Mexico | 25.19° N | 104.24° W | 4 min 32 s |
| [12 August 2026](https://davidfreeborn.github.io/solar-system-to-scale/#event/spain) | 18:31 | Aragón, Spain | 40.91° N | 1.15° W | 1 min 44 s |

The clock uses UTC and approximates Universal Time before 1972. The coordinates give calculated viewpoints. They need not coincide with a particular expedition or town.

In Aragón the Sun is only 5.7° above the geometric horizon at the opening time. The 2026 event shows the 25 minutes on either side. Within another ten minutes the whole solar disc would be below the horizon. The other four solar eclipses allow 100 minutes on each side. These intervals describe playback, while the last column gives the much shorter time the Moon covers the entire Sun.

## Finding the observer

The apparent direction of the nearby Moon changes substantially between the centre of Earth and the observer. This shift is called parallax. The [calculation](test/eclipse.test.mjs) finds a point on the daylight side of Earth where the apparent centres of the Sun and Moon coincide. It intersects the line through the Sun and Moon with Earth’s oblate surface, then repeats the calculation with the Moon at the time its light left for that observer.

The [camera](src/eclipse.js) keeps the resulting latitude and longitude fixed as the planet turns. It uses [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef/source/js/README.md#ObserverVector) for Earth’s rotation, precession, nutation and ellipsoidal shape. This accounts for changes in the direction of Earth’s pole. The observer’s offset from Earth’s centre is rotated to the map’s J2000 ecliptic frame and added to Earth’s [position at reception](PLANETS.md).

## Independent checks

The tests compare the calculated centre line with seven entries in Fred Espenak’s eclipse tables at NASA Goddard. The comparison uses the published times where available, including nearby entries when the table skips the opening minute. Distances below are straight-line separations between points on the ellipsoid.

| Source | Tabulated Universal Time | Difference using the map clock | Difference using the table’s time offset |
| --- | --- | ---: | ---: |
| [1919](https://eclipse.gsfc.nasa.gov/SEpath/SEpath1901/SE1919May29Tpath.html) | 13:08 | 0.14 km | 0.14 km |
| [1999](https://eclipse.gsfc.nasa.gov/SEpubs/19990811/tables/table_3.html) | 11:00 and 11:05 | 0.29 km at both times | 0.16 and 0.12 km |
| [2017](https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2017Aug21Tpath.html) | 18:26 | 0.79 km | 0.02 km |
| [2024](https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2024Apr08Tpath.html) | 18:16 and 18:18 | 1.96 and 1.99 km | 0.65 and 0.62 km |
| [2026](https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2026Aug12Tpath.html) | 18:30 | 9.39 km | 2.08 km |

The time offset, ΔT, is the difference between Terrestrial Time and Universal Time. Some older eclipse predictions used estimates that differ by a few seconds from the map’s clock. Near sunset in Spain the shadow crossed a long stretch of the surface in just a few seconds. The last column repeats the calculation at the original table’s approximate dynamical time without changing Earth’s rotation angle. This adjustment applies only to the comparison. The map keeps its own time scale.

Totality lasts while the separation between the apparent centres is smaller than the difference between the apparent radii of the Moon and Sun. Using circular discs with radii of 1,737.4 km and 695,700 km gives durations about four to five seconds longer than the tabulated estimates or their interpolation. The calculation omits local terrain, atmospheric refraction, polar motion and the changing [profile of mountains and valleys around the Moon’s edge](https://eclipse.gsfc.nasa.gov/SEhelp/limb.html). The model illustrates the geometry and cannot give precise local contact times.

Run `node --test test/eclipse.test.mjs` from the solar project to reproduce the centre lines, check the ground locations after an hour of rotation and solve for the start and end of totality. The tests also sample the altitude of the Sun’s lower edge at 25 times across each event.
