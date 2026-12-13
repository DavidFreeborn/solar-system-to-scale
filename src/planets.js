// Positions are geometric kilometres in the right-handed J2000 ecliptic.
// The interface accepts UTC Julian dates. Source tables use dynamical time.
import { DeltaT_EspenakMeeus, GeoMoon, HelioVector } from './planet-data/astronomy.js'
import { start, stop, scale, tables } from './planet-data/de440.js'
import { limit, trajectories } from './planet-data/small.js'

const AU = 149597870.7, D = Math.PI / 180, J2000 = 2451545
const cos = Math.cos, sin = Math.sin
const obliquity = 84381.448 / 3600 * D
const leapDates = [
  1972,1972.5,1973,1974,1975,1976,1977,1978,1979,1980,1981.5,1982.5,1983.5,
  1985.5,1988,1990,1991,1992.5,1993.5,1994.5,1996,1997.5,1999,2006,2009,
  2012.5,2015.5,2017
].map(y => 2440587.5 + Date.UTC(Math.floor(y), Number.isInteger(y) ? 0 : 6, 1) / 86400000)

// NAIF naif0012.tls. Hold the last atomic-time offset fixed into the future.
export function dynamicalDays(jd) {
  if (!Number.isFinite(jd)) throw new RangeError('Invalid Julian date')
  const ut = jd - J2000
  let k = leapDates.length - 1
  while (k >= 0 && jd < leapDates[k]) --k
  const tt = k < 0 ? DeltaT_EspenakMeeus(ut) : 42.184 + k
  const m = 6.239996 + 1.99096871e-7 * (ut * 86400 + tt)
  return ut + (tt + .001657 * sin(m + .01671 * sin(m))) / 86400
}

// Decode the base-128 integers once per family of polynomials. Some coefficients
// exceed the 32-bit range, so bitwise operators are confined to individual bytes.
function unpack(text, length) {
  const bytes = atob(text)
  const coeff = new Float64Array(length)
  let index = 0, place = 1, value = 0
  for (let i = 0; i < bytes.length; ++i) {
    const b = bytes.charCodeAt(i)
    value += place * (b & 127)
    if (b & 128) place *= 128
    else {
      coeff[index++] = (value % 2 ? -(value + 1) : value) / (2 * scale)
      value = 0
      place = 1
    }
  }
  if (index !== length || place !== 1) throw new Error('Incomplete DE440s table')
  return coeff
}

// Evaluate Chebyshev polynomials with Clenshaw's recurrence.
function interpolate(row, t) {
  const [days, order, count,, epoch, fine] = row
  const u = (t - epoch) / days
  const interval = Math.max(0, Math.min(count-1, Math.floor(u)))
  if (fine?.[interval]) return interpolate(fine[interval],t)
  if (typeof row[3] === 'string') row[3] = unpack(row[3], 3 * order * count)
  const x = 2 * (u - interval) - 1
  const out = [0, 0, 0], coeff = row[3]
  for (let i = 0; i < 3; ++i) {
    const first = (interval * 3 + i) * order
    let a = 0, b = 0
    for (let j = first + order - 1; j > first; --j) {
      const next = 2 * x * a + coeff[j] - b
      b = a
      a = next
    }
    out[i] = x * a + coeff[first] - b
  }
  return out
}

// Long-period paths in the overview can extend beyond the interactive dates.
function fallback({x, y, z}) {
  return [x * AU, (y*cos(obliquity) + z*sin(obliquity)) * AU,
    (z*cos(obliquity) - y*sin(obliquity)) * AU]
}

export function earthMoonPosition(jd) {
  const t = dynamicalDays(jd)
  return t >= start && t < stop ? interpolate(tables[301], t) : fallback(GeoMoon(jd - J2000))
}

// Mean, equatorial, polar radii (km), nominal a (au), sidereal period (Julian
// years), J2000 pole (degrees), meridian angle at 2000-01-01 12 UTC and rate
// (degrees per day). These are catalogue values. The rendered orientation
// uses the date-dependent rotation model in space.js.
const primary = [
  ['Mercury', 2439.4, 2440.53, 2438.26, .38709927, .2408467, 281.0103, 61.4155, 329.6045, 6.1385108],
  ['Venus', 6051.8, 6051.8, 6051.8, .72333566, .61519726, 272.76, 67.16, 160.1989, -1.4813688],
  ['Earth', 6371.0084, 6378.1366, 6356.7519, 1.00000261, 1.0000174, 0, 90, 190.46062, 360.9856122881],
  ['Mars', 3389.50, 3396.19, 3376.20, 1.52371034, 1.8808476, 317.68085, 52.88644, 176.8924, 350.891982443297],
  ['Jupiter', 69911, 71492, 66854, 5.202887, 11.862615, 268.0572, 64.49581, 285.5967, 870.536],
  ['Saturn', 58232, 60268, 54364, 9.53667594, 29.447498, 40.589, 83.537, 39.5023, 810.7939024],
  ['Uranus', 25362, 25559, 24973, 19.18916464, 84.016846, 257.311, -15.175, 203.4377, -501.1600928],
  ['Neptune', 24622, 24764, 24341, 30.06992276, 164.79132, 299.33374, 42.95036, 250.3980, 541.1397757],
  ['Pluto', 1188.3, 1188.3, 1188.3, 39.48211675, 247.92065, 132.993, -6.163, 302.7369, 56.3625225]
]

// JPL Small-Body Database snapshot. Designation and solution number at right.
// Epoch (JD TDB), a (au), eccentricity, inclination, node, argument of perihelion,
// mean anomaly (all four angles in degrees), osculating period (days).
const elements = {
  ceres: [2461200.5, 2.765552595034094, .07969229514816586, 10.58802780183462, 80.24862682043221, 73.29421453021587, 274.4193463761342, 1679.853119758983], // 1 · 48
  vesta: [2461200.5, 2.361365965127599, .09020374382834395, 7.143925545058711, 103.701293265032, 151.4686478221564, 81.19015607686903, 1325.389042911101], // 4 · 36
  bennu: [2455562.5, 1.126391025894812, .2037450762416414, 6.03494377024794, 2.06086619569642, 66.22306084084298, 101.703952002457, 436.6487281120201], // 101955 · 118
  itokawa: [2461200.5, 1.324052284342771, .2801776414987972, 1.620940810523569, 69.07449749929083, 162.8409022415483, 170.653905937934, 556.4884171058932], // 25143 · 237
  arrokoth: [2461200.5, 44.05257835991367, .03555717645015258, 2.450613924655929, 159.0377267890618, 188.8507463365642, 310.9839309924138, 106796.1078945169], // 486958 · 3
  comet: [2457305.5, 3.462249490129549, .6409081308996354, 7.040294937543767, 50.13557377155012, 12.79824970228189, 8.859927425218402, 2353.076067903661], // 67P · K284/1
  eris: [2461200.5, 67.93394687853566, .4382385347971672, 43.9258279471791, 36.00477044417249, 150.7949235840312, 211.774434275007, 204516.6629430732], // 136199 · 103
  makemake: [2461200.5, 45.57093317300052, .1588889953992523, 29.02785603743067, 79.2948338209406, 297.0922733397207, 169.9379962048232, 112364.8068762869], // 136472 · 130
  haumea: [2461200.5, 43.06029023650952, .1944430148898797, 28.20847393040364, 121.7860561329425, 240.6905472508661, 223.2104118812299, 103208.1173403618] // 136108 · 132
}

const small = [
  // id, name, kind, reference radius, pole RA/Dec, W0, rate, optional fields
  ['ceres', 'Ceres', 'dwarf', 469.7, 291.418, 66.764, 171.357, 952.1532, {eq:482.2, mid:482.1, polar:445.9}],
  ['vesta', 'Vesta', 'asteroid', 262.5, 309.031, 42.235, 286.591, 1617.3329428],
  // OSIRIS-REx bennu_v17.tpc. W uses TDB days and includes spin acceleration.
  ['bennu', 'Bennu', 'asteroid', Math.cbrt(6*.061354/Math.PI)/2, 85.45864, -60.36468, 150.48977, 2011.143058731885, {wQuadratic:2e-6}],
  ['itokawa', 'Itokawa', 'asteroid', .2675, 90.53, -66.30, 0, 712.143, {metric:'Length'}],
  ['comet', 'Comet 67P', 'comet', 2.17, 69.3, 64.1, 0, 8640/12.055, {metric:'Nucleus length', alias:'Churyumov Gerasimenko'}],
  ['arrokoth', 'Arrokoth', 'kuiper', 17.5, 317.5, -24.9, 0, 8640/15.918, {metric:'Length', alias:'2014 MU69 Ultima Thule'}],
  ['haumea', 'Haumea', 'dwarf', Math.cbrt(1161*852*513), 285.1, -10.6, 0, 8640/3.9154, {eq:1161, mid:852, polar:513}],
  ['makemake', 'Makemake', 'dwarf', 714, 270, 66.56071, 0, 8640/22.8266],
  ['eris', 'Eris', 'dwarf', 1163, 36.17, 44.51, 0, 360/15.785899]
]

const parent = 'sun'
export const planets = [
  ...primary.map(([name,r,eq,polar,a,years,ra,dec,w0,wRate],i) => ({
    id:name.toLowerCase(), name, parent, kind:i===8?'dwarf':'planet', r, eq, polar,
    a:a*AU, period:years*365.25, ra, dec, w0, wRate, target:i+1
  })),
  ...small.map(([id,name,kind,r,ra,dec,w0,wRate,extra]) => {
    const [epochJD,a,e,,,,,period] = elements[id]
    return {id, name, parent, kind, r, eq:r, polar:r, a:a*AU, period, ra, dec, w0, wRate, e, epochJD, ...extra}
  })
]
const lookup = new Map(planets.map(p => [p.id,p]))

export function nominalPosition(id, jd) {
  const p = lookup.get(id), t = dynamicalDays(jd)
  if (!p || p.target) throw new RangeError('Expected a small-body identifier')
  return twoBody(p,t)
}

function twoBody(p, t) {
  const [epoch,,e,i,node,w,m0,period] = elements[p.id]
  const M = D * ((m0 + 360 * ((t - (epoch-J2000)) / period)) % 360)
  let E = M
  for (let j = 0; j < 12; ++j) {
    const step = (E - e * sin(E) - M) / (1 - e * cos(E))
    E -= step
    if (Math.abs(step) < 1e-14) break
  }
  const u = p.a * (cos(E) - e), v = p.a * Math.sqrt(1 - e*e) * sin(E)
  const x = u * cos(w*D) - v * sin(w*D), y = u * sin(w*D) + v * cos(w*D)
  return [x*cos(node*D) - y*cos(i*D)*sin(node*D),
    x*sin(node*D) + y*cos(i*D)*cos(node*D), y*sin(i*D)]
}

export function heliocentric(row, t) {
  const [days,,,,epoch] = row
  const mid = epoch + (Math.floor((t-epoch)/days) + .5)*days
  const xyz = interpolate(row, t)
  if (Math.abs(mid) < limit) {
    const s = sunAt(t)
    for (let i = 0; i < 3; ++i) xyz[i] -= s[i]
  }
  return xyz
}

function smallPosition(p, t) {
  const row = trajectories[p.id]
  const lo = row[4], hi = lo + row[0]*row[2]
  // Horizons' published Bennu series begins on 2 January 1900 TDB.
  // The first simulation day uses a single day of polynomial extrapolation.
  if (t >= lo-1.01 && t < hi) return heliocentric(row,t)
  // Only the extreme ends of plotted paths can get here. Keep their nominal
  // ellipse continuous with the closest end of the tabulated trajectory.
  const edge = t < lo ? lo-1.01 : hi-1e-6
  const from = twoBody(p,edge)
  const to = twoBody(p,t)
  return heliocentric(row,edge).map((c,i) => c + (to[i]-from[i]))
}

let lastT, sun
export function sunAt(t) {
  if (lastT !== t) {
    sun = interpolate(tables[10], t)
    lastT = t
  }
  return sun
}

// Return the Earth centre. For Mars through Pluto the result is the planetary
// system barycentre. The moon model supplies the offsets to the body centres.
export function planetPosition(id, jd) {
  const p = lookup.get(id)
  if (!p) throw new RangeError('Unknown heliocentric body')
  const t = dynamicalDays(jd)
  if (!p.target) return smallPosition(p,t)
  if (t < start || t >= stop) return fallback(HelioVector(p.name, jd - J2000))
  const s = sunAt(t)
  const xyz = interpolate(tables[p.target], t)
  const moon = id === 'earth' ? interpolate(tables[301], t) : null
  for (let i = 0; i < 3; ++i) {
    xyz[i] -= s[i]
    if (moon) xyz[i] -= moon[i] / (1 + 81.30056822149722)
  }
  return xyz
}
