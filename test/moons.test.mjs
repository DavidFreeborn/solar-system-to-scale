import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { barycentricOffset, moons, moonPosition } from '../src/moons.js'
import { dynamicalDays, earthMoonPosition } from '../src/planets.js'

const distance = (x, y) => Math.hypot(...x.map((v, i) => v - y[i]))
const dot = (x, y) => x.reduce((sum, v, i) => sum + v*y[i], 0)
const cross = ([a,b,c], [d,e,f]) => [b*f-c*e, c*d-a*f, a*e-b*d]
const centres = {599:'jupiter',699:'saturn',799:'uranus',899:'neptune',999:'pluto'}
const satellites = new Map(moons.map(m => [m.target,m]))

// Days in the JPL files are barycentric dynamical days past J2000.
// Convert back to the UTC Julian date used by the public interface.
function utc(t) {
  let jd = 2451545 + t
  for (let i = 0; i < 2; i++) jd += t - dynamicalDays(jd)
  return jd
}

// JPL reference vectors relative to system barycentres in ECLIPJ2000,
// in kilometres at J2000 + 9844.51 dynamical days. The cosine sums in
// rebuild-moons.py read the source directly, independently of the fit.
const records = [
  [401, 7858.0728, -3021.2577, -3919.0935],
  [402, 10341.5995, -20221.2186, -5889.7421],
  [501, -288858.6897, -307380.5239, -15291.7798],
  [502, 94261.1477, -668236.777, -18101.227],
  [503, -909339.7407, -566359.413, -34973.2251],
  [504, 1509432.7264, 1103056.2645, 54850.6919],
  [505, 122715.6162, 132831.8694, 5581.2784],
  [514, 217842.6018, 24764.1187, 1377.8088],
  [599, -3.3594, 13.0481, 0.7983],
  [601, -101908.7825, -134401.718, 84985.6262],
  [602, -238142.8768, 10782.642, 17391.4827],
  [603, -106564.4663, -238394.7843, 135884.6172],
  [604, 94889.3423, -327778.4463, 162432.5745],
  [605, -159700.0687, -437207.7484, 246611.2679],
  [606, 92894.2844, -1077093.9999, 546120.818],
  [607, 941844.5997, -1005622.1585, 417991.2028],
  [608, -1228843.394, -3250596.3009, 993806.2807],
  [609, -4315461.0674, -9868702.629, 573805.4134],
  [610, -92905.159, 110470.3438, -48868.4959],
  [611, -132423.7546, -59625.9351, 43366.98],
  [615, 53879.9493, -114167.3464, 54614.5743],
  [616, -136184.5025, 30372.762, -2694.1069],
  [617, -64921.5187, -109094.2288, 63333.2509],
  [618, 80019.9818, 91620.4528, -55754.7833],
  [699, -17.3964, 268.0971, -133.9047],
  [701, 185268.9581, -42790.3367, -16433.8587],
  [702, -90786.3171, 53455.2432, 243091.731],
  [703, 393195.5364, -107579.786, -153700.6718],
  [704, -229740.1953, 124298.1523, 522364.461],
  [705, 79224.6078, -37552.0157, -96015.5834],
  [799, -8.0118, -0.6035, -16.6783],
  [801, 39786.7865, 277791.7912, 216840.5468],
  [807, 68456.4476, 11950.5344, -24198.5283],
  [808, -99649.8855, 32360.2619, 53420.5806],
  [899, -8.2793, -58.0674, -45.3372],
  [901, -9861.2587, -1802.7144, 14301.673],
  [902, 15518.3461, 35321.1304, 29617.6838],
  [903, 21796.6021, 47474.0389, 38360.5689],
  [999, 1203.4888, 219.8542, -1745.6521],
]

function check(target, t, ref) {
  const jd = utc(t)
  if (centres[target]) {
    const error = distance(barycentricOffset(centres[target],jd),ref)
    assert.ok(error < 1, 'centre ' + target + ' error ' + error)
    return { centre: error }
  }
  const b = satellites.get(target)
  const offset = barycentricOffset(b.parent, jd)
  const position = moonPosition(b.id,jd).map((v, i) => v + offset[i])
  const error = distance(position,ref), fraction = error / b.a
  assert.ok(fraction < .001, b.name + ' relative error ' + fraction)
  return { km: error, fraction }
}

test('All fitted moon positions and five moving planet centres match JPL reference vectors', () => {
  assert.equal(records.length, moons.length - 1 + 5)
  for (const [target, ...ref] of records) check(target, 9844.51, ref)
  const jd = 2461387.5
  assert.deepEqual(moonPosition('moon',jd), earthMoonPosition(jd))
  assert.deepEqual(barycentricOffset('earth',jd), [0,0,0])
  assert.deepEqual(barycentricOffset('mars',jd), [0,0,0])
  assert.throws(() => moonPosition('missing',jd), RangeError)
})

if (process.env.MOON_VECTORS) {
  test('Additional JPL records sampled at independent dates', () => {
    const data = JSON.parse(readFileSync(process.env.MOON_VECTORS,'utf8'))
    let maxFraction = 0, maxCentre = 0, maxKm = 0, count = 0
    for (const [target, group] of Object.entries(data)) {
      for (const [t, ...ref] of group) {
        const { km, fraction, centre } = check(Number(target),t,ref)
        count++
        maxFraction = Math.max(maxFraction, fraction ?? 0)
        maxCentre = Math.max(maxCentre, centre ?? 0)
        maxKm = Math.max(maxKm, km ?? 0)
      }
    }
    assert.ok(count > 3500)
    console.log({ count, maxFraction, maxCentre, maxKm })
  })
}

test('The 35 moons stay near their respective orbits from 1900 to 2100', () => {
  assert.equal(new Set(moons.map(b => b.id)).size,35)
  for (const b of moons) {
    assert.ok(b.r > 0 && b.period > 0 && b.a > b.r)
    for (let jd = 2415020.5; jd < 2488434.5; jd += 49.37) {
      const r = Math.hypot(...moonPosition(b.id,jd))
      assert.ok(r > .75*b.a && r < 1.25*b.a, b.name + ' at ' + jd)
    }
    // Perturbations and precession prevent exact closure after a mean period.
    const now = 2461387.5
    const drift = distance(moonPosition(b.id,now),moonPosition(b.id,now+b.period))
    assert.ok(drift < .23*b.a, b.name + ' drift ' + drift/b.a)
  }
})

test('Triton and Phoebe orbit against the other major moons of their planets', () => {
  const pole = id => {
    const now = 2461387.5, period = moons.find(b => b.id === id).period
    return cross(moonPosition(id,now),moonPosition(id,now+period/100))
  }
  assert.ok(dot(pole('triton'),pole('proteus')) < 0)
  assert.ok(dot(pole('phoebe'),pole('titan')) < 0)
  assert.ok(dot(pole('io'),pole('ganymede')) > 0)
})

test('Janus and Epimetheus turn back relative to each other during their orbit exchanges', () => {
  function alignment(year) {
    const jd = 2451545 + (year-2000)*365.25
    const a = moonPosition('janus',jd), b = moonPosition('epimetheus',jd)
    return dot(a,b) / (Math.hypot(...a)*Math.hypot(...b))
  }
  for (let year = 2002; year <= 2026; year += 4) {
    assert.ok(alignment(year) > .97 && alignment(year-2) < -.97)
  }
  for (const t of [-18265,18265]) {
    const jd = utc(t)
    for (const m of moons.filter(m => m.target >= 610 && m.target <= 618)) {
      const step = distance(moonPosition(m.id,jd-1e-7),moonPosition(m.id,jd+1e-7))
      assert.ok(step < 1, m.name + ' discontinuity at ' + t)
    }
  }
})

test('Pluto moves around a point outside its surface as Charon travels around it', () => {
  // Ratio of the PLU060 gravitational parameters. Smaller moons cause an
  // additional displacement of a few hundred metres in this two-body check.
  const fraction = 106.1011388236118 / (106.1011388236118 + 869.3261226311508)
  for (const jd of [2415020.5,2451545,2461387.5,2488433.5]) {
    const centre = barycentricOffset('pluto',jd), charon = moonPosition('charon',jd)
    assert.ok(Math.hypot(...centre) > 2100 && Math.hypot(...centre) < 2150)
    assert.ok(distance(centre,charon.map(v => -fraction*v)) < .5)
  }
})
