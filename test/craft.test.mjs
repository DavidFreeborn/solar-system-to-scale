import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { craft, craftPosition } from '../src/craft.js'

const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]))
const read = name => readFileSync(new URL('../assets/craft/' + name, import.meta.url))

test('Earth-centred J2000 ecliptic positions agree with an independent SGP4 calculation', () => {
  // Skyfield 1.55 and sgp4 2.27, using the same OMM inputs. Each row gives
  // the epoch, 13 Dec 2026 00 UTC and 14 Dec 2026 00 UTC. See CRAFT.md.
  const reference = {
    iss: [
      [-4814.556106, 4409.089986, -1897.869803],
      [-4578.088409, 4464.351872, -2311.198848],
      [4331.485143, -4793.789625, 2098.270210]
    ],
    hubble: [
      [2901.268944, -5689.218015, 2458.407021],
      [3713.078995, -5096.971048, 2656.508333],
      [2288.887785, 6439.873449, -333.096856]
    ],
    chandra: [
      [2097.239275, 8906.587539, -17373.957908],
      [-41725.980398, 7611.338552, 84495.248887],
      [-15490.907058, -63488.555144, 125119.696673]
    ]
  }
  for (const b of craft) {
    for (const [i, jd] of [b.epochJD, 2461387.5, 2461388.5].entries()) {
      const error = distance(craftPosition(b.id, jd), reference[b.id][i])
      assert.ok(error < (b.id === 'chandra' ? .075 : .005), b.id + ' error ' + error + ' km')
    }
  }
  assert.throws(() => craftPosition('unknown', 2461387.5), RangeError)
  assert.throws(() => craftPosition('iss', NaN), RangeError)
})

test('Orbit durations, heights and representative orbits remain physically plausible', () => {
  const limits = {
    iss: [92.912, 6783, 6806], hubble: [93.957, 6838, 6849], chandra: [3809.700, 19500, 142200]
  }
  for (const b of craft) {
    const [minutes, min, max] = limits[b.id]
    assert.ok(Math.abs(b.period * 1440 - minutes) < .001)
    assert.equal(b.parent, 'earth')
    for (const start of [2415020.5, 2451545, b.epochJD, 2488069.5]) {
      const radii = Array.from({length: 257}, (_, i) => Math.hypot(...craftPosition(b.id, start + b.period * i / 256)))
      assert.ok(Math.min(...radii) >= min && Math.max(...radii) <= max, b.id)
      assert.ok(Math.max(...radii) - Math.min(...radii) > .4 * (max - min))
    }
  }
})

test('The transition from SGP4 and each repeated orbit are continuous in both directions', () => {
  for (const b of craft) {
    for (const sign of [-1,1]) for (const n of [0,1,3,260]) {
      const jd = b.epochJD + sign * (3 + n * b.period)
      const before = craftPosition(b.id, jd - 1/86400)
      const at = craftPosition(b.id, jd)
      const after = craftPosition(b.id, jd + 1/86400)
      assert.ok(distance(before, after) < 16, b.id)
      assert.ok(distance(after, at.map((x,i) => 2*x - before[i])) < .011, b.id)
      assert.deepEqual(craftPosition(b.id, jd), at)
    }
  }
})

test('NASA meshes, full spans in metres and local decoder are present', () => {
  const meshes = {
    iss: [109, 517516, '3b1663617fa670955ba3cc9d69d88bf57003f7841bc6fcba55b11171bfebace7'],
    hubble: [13.2, 7672, 'e5ba4de15c7d359ac8fa1ab7e286aff42dec09c0fadae3db99252587f39fa384'],
    chandra: [19.5, 30132, '9383f44fc4c6eba73c40b0c2cfe33c08c90f1fb5230274bfdaa98e0c9f116a34']
  }
  assert.equal(craft.length, 3)
  for (const b of craft) {
    const [metres, faces, hash] = meshes[b.id]
    const bytes = read(b.id + '.glb')
    assert.equal(b.r * 2000, metres)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash)
    const model = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
    const triangles = model.meshes.flatMap(m => m.primitives).reduce((n,p) => n + model.accessors[p.indices].count/3, 0)
    assert.equal(triangles, faces)
    assert.ok(model.images.every(i => i.bufferView !== undefined && !i.uri))
  }
  assert.equal(read('draco_decoder.wasm').readUInt32BE(), 0x0061736d)
  for (const name of ['draco_wasm_wrapper.js','DRACO-LICENSE.txt','SATELLITE-LICENSE.txt']) {
    assert.ok(read(name).length > 1000)
  }
})
