// Geometric positions at a shared UTC Julian date, in the J2000 ecliptic.
// The fits, sources and validation dates are described in MOONS.md.
import { dynamicalDays, earthMoonPosition } from './planets.js'
import { series, timing } from './moon-data.js'

// NAIF target, name, volume-equivalent radius and nominal semimajor axis
// in kilometres, and an optional mean orbital period in days. Otherwise
// the period comes from the dominant frequency of the orbital fit.
const catalogue = [
  [301, 'Moon', 1737.4, 384400, 27.3217],
  [401, 'Phobos', 11.08, 9375],
  [402, 'Deimos', 6.2, 23457],
  [505, 'Amalthea', 83.5, 181400],
  [514, 'Thebe', 49.3, 221900],
  [501, 'Io', 1821.49, 421800],
  [502, 'Europa', 1560.8, 671100],
  [503, 'Ganymede', 2631.2, 1070400],
  [504, 'Callisto', 2410.3, 1882700],
  [618, 'Pan', 14, 133600],
  [615, 'Atlas', 15.1, 137700],
  [616, 'Prometheus', 43.1, 139400],
  [617, 'Pandora', 40.6, 141700],
  [611, 'Epimetheus', 58.2, 151400],
  [610, 'Janus', 89.2, 151500],
  [601, 'Mimas', 198.2, 186000],
  [602, 'Enceladus', 252.1, 238400],
  [603, 'Tethys', 531.1, 295000],
  [604, 'Dione', 561.4, 377700],
  [605, 'Rhea', 763.5, 527200],
  [606, 'Titan', 2574.76, 1221900],
  [607, 'Hyperion', 135, 1481500],
  [608, 'Iapetus', 734.3, 3561700],
  [609, 'Phoebe', 106.5, 12929400],
  [705, 'Miranda', 235.8, 129846],
  [701, 'Ariel', 578.9, 190929],
  [702, 'Umbriel', 584.7, 265986],
  [703, 'Titania', 788.9, 436298],
  [704, 'Oberon', 761.4, 583511],
  [807, 'Larissa', 96, 73600],
  [808, 'Proteus', 208, 117700],
  [801, 'Triton', 1352.6, 354800, 5.87685],
  [901, 'Charon', 606.0, 19600],
  [902, 'Nix', 18, 49300],
  [903, 'Hydra', 18.5, 65200]
]

const systems = ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
export const moons = catalogue.map(([target, name, r, a, period]) => ({
  id: name.toLowerCase(), name, parent: systems[Math.floor(target / 100) - 3],
  kind: 'moon', target, r, a, period: period ?? 2 * Math.PI / series[target][0]
}))
const lookup = new Map(moons.map(body => [body.id, body]))

// The fitted interval is slightly shorter than the source kernel. Compare
// with the actual endpoint used below, even for dates close to the join.
const sat415Extent = 18265
const sat415 = new Set([610, 611, 615, 616, 617, 618])
export const isSat415 = b => b?.parent === 'saturn' && sat415.has(b.target)
export const extrapolatedMoon = (b,jd) => isSat415(b) && Math.abs(dynamicalDays(jd)) > sat415Extent

// A cubic spline represents the gradual changes in orbital phase of some
// satellites. Each stored unit is one billionth of a dynamical day.
function spline(values, t, extent) {
  const n = values.length - 3
  const x = n * Math.min(1, Math.max(0, (t + extent) / (2 * extent)))
  const i = Math.min(n - 1, Math.floor(x)), f = x - i
  return 1e-9 * (
    -.5*f*(1-f)**2*values[i] + (1-2.5*f*f+1.5*f**3)*values[i+1] +
    (.5*f+2*f*f-1.5*f**3)*values[i+2] - .5*f*f*(1-f)*values[i+3]
  )
}

function timingOffset(target, t) {
  const values = timing[target]
  if (!values) return 0
  if (!sat415.has(target)) return spline(values, t, 36980)
  // SAT415 only covers 1950–2050. Outside it, repeat the slow modulation
  // over about twelve Janus–Epimetheus cycles, matching phase at the join.
  const extent = sat415Extent
  if (Math.abs(t) <= extent) return spline(values, t, extent)
  const edge = Math.sign(t) * extent, shift = t < 0 ? -35105 : 35091.5
  return spline(values, edge, extent) + spline(values, t - shift, extent)
       - spline(values, edge - shift, extent)
}

function evaluate(target, t) {
  const row = series[target]
  t += timingOffset(target, t)
  let x = 0, y = 0, z = 0
  for (let i = 0; i < row.length; i += 7) {
    const a = row[i]*t, c = Math.cos(a), s = Math.sin(a)
    x += row[i+1]*c + row[i+4]*s
    y += row[i+2]*c + row[i+5]*s
    z += row[i+3]*c + row[i+6]*s
  }
  return [x, y, z]
}

// Add this to the barycentric result from planetPosition. That function
// already places Earth at its centre. Mars differs by less than a metre.
const centres = new Map([['jupiter',599], ['saturn',699], ['uranus',799], ['neptune',899], ['pluto',999]])
export function barycentricOffset(parent, jd) {
  const target = centres.get(parent)
  return target ? evaluate(target, dynamicalDays(jd)) : [0, 0, 0]
}

// All calls return the moon relative to the actual planet centre. Fits
// with timing corrections were already recentered before fitting.
export function moonPosition(id, jd) {
  if (id === 'moon') return earthMoonPosition(jd)
  const body = lookup.get(id)
  if (!body) throw new RangeError('Unknown natural satellite')
  const t = dynamicalDays(jd)
  const v = evaluate(body.target, t)
  const centre = centres.get(body.parent)
  if (centre && !timing[body.target]) {
    const offset = evaluate(centre, t)
    for (let i = 0; i < 3; i++) v[i] -= offset[i]
  }
  return v
}
