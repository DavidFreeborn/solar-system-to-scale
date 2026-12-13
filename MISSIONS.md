# Spacecraft in flight

The orrery follows 17 spacecraft on selected parts of their journeys. Select a mission to see a date on its track. Outside the available dates the spacecraft disappears. The first and last points mark the limits of the data in this edition. They can fall well inside a mission’s lifetime. Long arcs into the future include predictions, even when the spacecraft has stopped transmitting.

## Positions

[NASA JPL Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html) supplies geometric positions and velocities relative to the Sun. Each row uses the J2000 ecliptic, kilometres, kilometres per second and seconds of barycentric dynamical time (TDB) from J2000. The interface converts UTC to the time scale of the tables. TDB midnight falls a little before UTC midnight.

These are the inclusive endpoints of the stored samples. The number after each mission is its Horizons target ID.

| Mission | First date (TDB) | Last date (TDB) | Main sampling interval |
| --- | --- | --- | --- |
| Pioneer 10 (−23) | 1972-03-05 | 2049-12-30 | 2 days |
| Pioneer 11 (−24) | 1973-04-08 | 2049-12-29 | 2 days |
| Voyager 2 (−32) | 1977-08-20 | 2099-12-30 | 2 days |
| Voyager 1 (−31) | 1977-09-07 | 2099-12-30 | 2 days |
| Galileo (−77) | 1989-10-20 | 1995-12-11 | 1 day |
| Ulysses (−55) | 1990-10-06 | 2009-06-30 | 1 day |
| Cassini (−82) | 1997-10-15 | 2004-07-08 | 1 day |
| Rosetta (−226) | 2004-03-04 | 2014-08-22 | 1 day |
| Deep Impact flyby spacecraft (−140) | 2005-01-14 | 2010-11-10 | 1 day |
| New Horizons (−98) | 2006-01-19 | 2030-01-01 | 1 day |
| STEREO A (−234) | 2007-01-02 | 2026-12-30 | 2 days |
| Dawn (−203) | 2007-09-29 | 2011-08-08 | 1 day |
| Kepler (−227) | 2009-03-09 | 2018-10-30 | 2 days |
| Juno (−61) | 2011-08-07 | 2016-07-10 | 1 day |
| OSIRIS-REx (−64) | 2016-09-10 | 2023-09-29 | 1 day |
| Parker Solar Probe (−96) | 2018-08-12 | 2027-06-01 | 4 hours |
| James Webb Space Telescope (−170) | 2021-12-26 | 2027-06-01 | 1 day |

## Playable journeys

Select **Events** then **Missions**. The interplanetary tracks begin after injection, when the rocket has sent the probe on its way. The dated squares stay in place, while the planets and the probe move. For the flyby replays we subtract the planet’s position at every sample. This keeps the planet fixed and lets you see the change of direction. In a close pass the speed is relative to that planet. In the whole flight it is relative to the Sun. The readout uses a finite difference over at most 20 seconds. A broken marker ring indicates that the central globe hides the spacecraft.

- [Voyager 2](https://science.nasa.gov/mission/voyager/voyager-2/) used Jupiter, Saturn and Uranus to reach Neptune. Around each giant planet the replay uses a separate JPL reconstruction. The early cruise trajectory is approximate.
- [Cassini](https://descanso.jpl.nasa.gov/DPSummary/DESCANSO17_Cassini_RevA.pdf#page=26) passed Venus twice, Earth once and Jupiter once before entering orbit around Saturn. For its first Venus pass the model gives a height of about 284 km.
- [Ulysses](https://science.nasa.gov/mission/ulysses/) used Jupiter to tilt its orbit so steeply that it could study the Sun’s poles. The replay covers the first pair of polar passes.
- [New Horizons](https://science.nasa.gov/mission/new-horizons/) gained speed at Jupiter on the way to Pluto. The replay ends just after the Pluto encounter.
- [Parker Solar Probe](https://science.nasa.gov/venus/exploration/) used seven passes by Venus to lose orbital energy and approach the Sun. The last replay centres on its close solar pass in December 2024.
- [Apollo 11](LUNAR-FLIGHT.md) uses an independent reconstruction of the command module’s route from launch to splashdown.

The close passes use rounded times near the local minimum of distance in the model. The flight path uses the stored knots and additional intermediate samples. The marker follows the interpolated trajectory. Its position divides the completed and remaining parts of the line.

## The Voyager encounters

The [JPL archive](https://naif.jpl.nasa.gov/pub/naif/VOYAGER/kernels/spk/) contains detailed trajectories for the two Jupiter passes (JUP230), both Saturn passes (SAT337), Uranus (URA182) and Neptune (NEP097). The table gives the nearest minute and approximate distance **from the planet’s centre** in the orrery. A height above the clouds would be smaller by a planetary radius, which varies with latitude.

| Spacecraft | Planet | Closest approach in UTC | Centre distance in km |
| --- | --- | --- | ---: |
| Voyager 1 | Jupiter | 5 March 1979, 12:05 | 348,900 |
| Voyager 1 | Saturn | 12 November 1980, 23:46 | 184,100 |
| Voyager 2 | Jupiter | 9 July 1979, 22:29 | 721,700 |
| Voyager 2 | Saturn | 26 August 1981, 03:24 | 161,100 |
| Voyager 2 | Uranus | 24 January 1986, 17:59 | 107,200 |
| Voyager 2 | Neptune | 25 August 1989, 03:56 | 29,240 |

For Voyager 2 at Saturn the [NASA overview](https://science.nasa.gov/mission/voyager/voyager-2/) gives 01:21 UT. The [Planetary Data System mission record](https://search-pdsppi.igpp.ucla.edu/mission/VOYAGER) gives 03:24 UTC. The replay follows [JPL’s SAT337 analysis](https://naif.jpl.nasa.gov/pub/naif/VOYAGER/kernels/spk/readme.vgr2.sat337.txt), which agrees with the mission record to the minute.

The [encounter packer](tools/pack-voyager.py) evaluates each spacecraft’s position and velocity relative to the planet system’s centre of mass, then adds the position and velocity of that centre relative to the Sun from DE440s. It uses the reconstructed states within two days of each reference minute. Over the next three days on either side a smooth interpolation joins them to the longer Horizons track. The interpolation matches position and velocity at both ends. The joins are a display choice, so they cannot establish a manoeuvre or its timing.

## Track sampling

The five interplanetary departures and eleven further passes have two-minute samples. Twenty encounters have extra 15-minute samples covering six days on each side of the chosen date. Further tables cover selected arrivals at intervals as short as five minutes. The [query list](tools/fetch-missions.py) records every window.

Before the Voyager corrections the [Horizons packer](tools/pack-missions.py) retains 33,009 samples. It tests cubic Hermite interpolation against omitted samples, subdividing intervals when a position error exceeds 1 km or the interval exceeds 96 days. Against the 187,138 distinct input samples before rounding, the largest difference was just over 1 km on the Voyager 2 track (1.000236 km). This check cannot bound error between samples, across manoeuvres or in the trajectory supplied by Horizons. The plotted line joins retained positions with straight segments. The spacecraft itself follows the interpolated position.

## Sizes and models

Each mesh is scaled uniformly by its longest axis-aligned extent. A scale derived from a component is an estimate of the whole model. Attitude is schematic. The shapes do not change as equipment deploys, probes separate or spacecraft turn.

| Model | Approximate span | Basis |
| --- | ---: | --- |
| Pioneer 10 and 11 | 8.3 m | Shared Pioneer 10 model with boom. The dish matches the [2.74 m antenna](https://ntrs.nasa.gov/api/citations/19830007055/downloads/19830007055.pdf#page=101). |
| Voyager 1 and 2 | 17 m | Shared Voyager Probe B model. [NASA](https://science.nasa.gov/mission/voyager/frequently-asked-questions/) gives 13 m for the magnetometer boom and 3.7 m for the dish. |
| Galileo | 13.7 m | Scaled from the nominal [4.8 m dish](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4231.pdf#page=193). The model shows it open. The actual antenna never opened fully. |
| Ulysses | 72.5 m | The [two wire antennas](https://www.esa.int/esapub/br/br250/br250.pdf#page=73) span 72.5 m. The radial instrument boom alone measures 5.55 m. |
| Cassini | 13.5 m | Cassini-Huygens B. Estimated from the [4 m antenna](https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/2/20080624_CHARM_4YearAnniversary.pdf#page=6), including the [magnetometer boom](https://science.nasa.gov/mission/cassini/spacecraft/cassini-orbiter/magnetometer/). |
| Rosetta | 32 m | [Solar arrays](https://www.esa.int/et/articles/about-us/directorates/science/rosetta/rosetta-s-frequently-asked-questions) |
| Deep Impact | 3.9 m | EPOXI flyby spacecraft without the impactor. Includes antenna, checked against the [2.8 m array](https://www.jpl.nasa.gov/news/press_kits/deep-impact-launch.pdf#page=8). |
| New Horizons | 3 m | Model including generator, checked against the [2.1 m dish](https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn%3Anasa%3Apds%3Acontext%3Ainstrument_host%3Aspacecraft.nh&version=1.0). |
| STEREO A | 6.47 m | [Solar arrays](https://stereo-ssc.nascom.nasa.gov/classroom/faq.shtml) |
| Dawn | 19.7 m | [Solar arrays](https://science.nasa.gov/mission/dawn/technology/spacecraft/) |
| Kepler | 4.7 m | Kepler A, [height](https://www.jpl.nasa.gov/news/press_kits/Kepler-presskit-2-19-smfile.pdf#page=7) |
| Juno | 20 m | Juno B, rounded [solar array span](https://www.jpl.nasa.gov/news/press_kits/juno/spacecraft/) |
| OSIRIS-REx | 6.2 m | [Solar arrays](https://science.nasa.gov/wp-content/uploads/2023/09/osirisrexpresskit-2023.pdf#page=13) |
| Parker Solar Probe | 6.6 m | Includes protruding instruments. The [heat shield](https://www.nasa.gov/wp-content/uploads/2018/02/parkersolarprobe_presskit_august2018_final.pdf#page=10) measures about 2.3 m across and the main spacecraft is about 3 m tall. |
| Webb | 21.2 m | James Webb Space Telescope B, [sunshield length](https://science.nasa.gov/mission/webb/science-overview/science-explainers/telescope-overview/) |

The GLB files come from [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources/tree/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models), except for [New Horizons](https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/n/New_Horizons.glb) from NASA Science. They retain the original mesh data under shorter filenames. The local Draco decoder unpacks compressed geometry. See [NASA’s media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and [decoder licence](assets/craft/DRACO-LICENSE.txt). The three Earth satellites have [separate orbit and model notes](CRAFT.md).

## Rebuilding the tracks

The standard build uses the checked-in data and makes no Horizons requests. For a deliberate refresh, use a dedicated directory and run `python tools/fetch-missions.py DIRECTORY` then `python tools/pack-missions.py DIRECTORY`. This retrieves 60 tables sequentially through the [JPL read API](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and regenerates `src/tracks.js`. Horizons can revise both historical trajectories and predictions. Review any differences and check that all 17 tracks still cover their selected dates.

Run `python tools/fetch-missions.py --check DIRECTORY` to compare the base curves with the downloaded Horizons samples offline.

For the Voyager passes, put [de440s.bsp](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp) and the six [encounter files](https://naif.jpl.nasa.gov/pub/naif/VOYAGER/kernels/spk/) named in the packer in the same directory. With NumPy, SciPy and SpiceyPy installed, run `python tools/pack-voyager.py DIRECTORY` after packing Horizons. The script prints the input hashes and writes `src/voyager-data.js`. It samples at one-minute intervals, includes the original Horizons knots and retains 2,091 samples across the six ten-day windows. It subdivides whenever the position error at an input sample exceeds 15 metres or an interval exceeds one hour.

The [regression checks](test/geometry-audit.test.mjs) use a separate instant half a minute off that grid at each encounter. The six heliocentric positions agree with SPICE to within 20 metres. After subtracting the separately compressed planetary system position, the largest difference at those instants is about 103 metres. These checks measure numerical fidelity at selected times. They do not establish the accuracy of the underlying navigation solutions.
