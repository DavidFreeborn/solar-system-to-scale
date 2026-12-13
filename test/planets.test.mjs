import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planets, planetPosition, earthMoonPosition, dynamicalDays, nominalPosition } from '../src/planets.js'

const au = 149597870.7
const separation = (a,b) => Math.hypot(...a.map((value, i) => value - b[i]))

// Read independently from the original DE440s file by direct summation of
// cos(k acos(x)) at the specified epochs. These comparisons include the frame
// rotation, time conversion and Earth displacement from the system barycentre.
const reference = {
  mercury: [-19459351.856, -66913991.786, -3680130.821],
  venus: [-107456405.333, -4887270.417, 6135598.353],
  earth: [-26500945.988, 144696945.739, -611.138],
  mars: [208048215.26, -2005364.843, -5156255.436],
  jupiter: [598567075.913, 439605444.536, -15226852.254],
  saturn: [958384647.203, 982856889.549, -55213036.051],
  uranus: [2158975317.382, -2054624950.216, -35625492.173],
  neptune: [2515046715.168, -3738714315.806, 19032261.282],
  pluto: [-1477331329.419, -4182576613.509, 875214172.604]
}

test('JPL positions in kilometres at 1 January 2000, 12 UTC', () => {
  for (const [id, xyz] of Object.entries(reference)) {
    assert.ok(separation(planetPosition(id,2451545),xyz) < .5, id)
  }
  assert.ok(separation(earthMoonPosition(2451545),[-291567.077,-275026.655,36270.458]) < .25)
})

test('UTC leap offsets, dynamical days and independent DE440s epochs', () => {
  assert.ok(Math.abs(dynamicalDays(2451545)*86400 - 64.18392728473106) < 1e-6)
  assert.ok(Math.abs(dynamicalDays(2461387.5)*86400 - 850392069.1833777) < 1e-6)
  assert.ok(Math.abs((dynamicalDays(2457754.5) - dynamicalDays(2457753.5))*86400 - 86401) < .0001)
  assert.ok(separation(planetPosition('earth',2461387.5),[24048641.682,145312566.46,-9082.644]) < .5)
  assert.ok(separation(planetPosition('pluto',2488069.5),[5935341166.854,3725700470.556,-2115792360.732]) < .5)
  assert.ok(separation(earthMoonPosition(2488069.5),[-339548.433,151081.342,7055.224]) < .25)
})

test('The Moon’s shadow axis intersects Earth on 8 April 2024', () => {
  const jd = 2460409.2625
  const earth = planetPosition('earth',jd), lunar = earthMoonPosition(jd)
  assert.ok(separation(lunar,[340126.476,117336.404,2168.337]) < .25)
  assert.ok(separation(earth,[-141603934.397,-48942402.552,3540.433]) < .5)
  const along = -earth.reduce((sum,c,i) => sum+c*lunar[i],0) / Math.hypot(...earth)
  const impact = Math.sqrt(Math.hypot(...lunar)**2 - along**2)
  assert.ok(along>0 && impact<6371)
  assert.ok(Math.asin(1737.4/Math.hypot(...lunar)) > Math.asin(695700/Math.hypot(...earth)))
})

test('All bodies stay finite across the timeline and at extended orbit sampling dates', () => {
  assert.equal(new Set(planets.map(p => p.id)).size,18)
  assert.equal(planets.filter(p => p.kind==='planet').length,8)
  assert.equal(planets.filter(p => p.kind==='dwarf').length,5)
  for (const p of planets) {
    assert.ok(p.r>0 && p.a>0 && p.period>0 && p.eq>0 && p.polar>0)
    assert.ok([p.ra,p.dec,p.w0,p.wRate].every(Number.isFinite))
    for (const jd of [2415020.5,2451545,2461387.5,2488069.5,2451545-p.period,2451545+p.period]) {
      const distance = Math.hypot(...planetPosition(p.id,jd))
      assert.ok(distance>.2*p.a && distance<1.8*p.a, p.id)
    }
  }
  assert.throws(() => planetPosition('earth', NaN), RangeError)
  assert.throws(() => planetPosition('unknown',2451545), RangeError)
})

test('JPL osculating perihelion distances and inclinations of the reference ellipses', () => {
  // Perihelion epoch (TDB), distance in au and ecliptic inclination from SBDB.
  for (const [id,tp,q,tilt] of [
    ['ceres',2461599.841466614,2.545159361382861,10.58802780183462],
    ['bennu',2455439.1419408727,.8968944004459729,6.03494377024794],
    ['comet',2457247.588657812,1.243265640702404,7.040294937543767],
    ['eris',2545407.716847013,38.16267353549761,43.9258279471791]
  ]) {
    const jd = tp - (dynamicalDays(tp) - (tp - 2451545))
    const p = planets.find(p => p.id===id)
    const [x,y,z] = nominalPosition(id,jd)
    assert.ok(Math.abs(Math.hypot(x,y,z)/au - q)<1e-11,id)
    const [u,v,w] = nominalPosition(id,jd+p.period/4)
    const inc = Math.atan2(Math.hypot(y*w-z*v,z*u-x*w),x*v-y*u)*180/Math.PI
    assert.ok(Math.abs(inc-tilt)<1e-9,id)
  }
})

test('Independent geometric Horizons vectors, including close approaches', () => {
  // JD TDB and J2000 ecliptic heliocentric kilometres. The first nine are
  // the largest residuals on the separate 37-day grid used for validation.
  const checks = [
    ['ceres',2419573.1234,-345651581.208,148686292.998,68066623.685],
    ['vesta',2456684.1234,-339960417.689,-1649367.501,41399355.465],
    ['bennu',2421497.1234,150435999.923,-314697.676,-937027.069],
    ['itokawa',2441440.1234,-107181531.212,-94823202.443,2158729.293],
    ['comet',2457202.1234,185511484.011,83289684.779,-10992155.821],
    ['arrokoth',2471003.1234,5562249424.828,-3108235345.054,39066626.061],
    ['haumea',2485803.1234,2265806794.923,-5334305817.731,482765506.477],
    ['makemake',2481511.1234,-3617421592.175,-6455426033.823,1316112701.203],
    ['eris',2485803.1234,9647940004.753,8295615302.834,1009361726.311],
    ['bennu',2473761.0625,104532913.623,87509048.393,9255034.993],
    ['itokawa',2453176.4375,-5107560.675,-148758623.935,-1322122.276],
    ['comet',2436619.609375,-516450777.363,-629846866.660,4316762.036]
  ]
  for (const [id,tdb,...expected] of checks) {
    const utc = tdb - (dynamicalDays(tdb) - (tdb-2451545))
    assert.ok(separation(planetPosition(id,utc),expected) < .8,id)
  }
})
