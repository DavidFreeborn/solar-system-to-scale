// Orbital elements and model dimensions are documented in CRAFT.md.
import { json2satrec, sgp4, constants } from '../assets/craft/satellite.es.js'
import { AstroTime, e_tilt, Rotation_EQD_ECL, RotateVector, Vector } from './planet-data/astronomy.js'
import { Box3, Group, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'

/*! Orbital elements: USSPACECOM, www.space-track.org, via CelesTrak GP, 2026-12-13. */
const elements = {
  iss: {
    NORAD_CAT_ID: 25544, EPOCH: '2026-12-12T22:28:08.389344',
    MEAN_MOTION: 15.49854418, ECCENTRICITY: 0.00071582, INCLINATION: 51.631,
    RA_OF_ASC_NODE: 135.431, ARG_OF_PERICENTER: 123.0412, MEAN_ANOMALY: 237.1265,
    BSTAR: 0.00010196555, MEAN_MOTION_DOT: 5.34e-5, MEAN_MOTION_DDOT: 0
  },
  hubble: {
    NORAD_CAT_ID: 20580, EPOCH: '2026-12-13T04:39:22.729248',
    MEAN_MOTION: 15.32612111, ECCENTRICITY: 0.0001969, INCLINATION: 28.4741,
    RA_OF_ASC_NODE: 295.4308, ARG_OF_PERICENTER: 342.9977, MEAN_ANOMALY: 17.0553,
    BSTAR: 0.00014850072, MEAN_MOTION_DOT: 5.051e-5, MEAN_MOTION_DDOT: 0
  },
  chandra: {
    NORAD_CAT_ID: 25867, EPOCH: '2026-12-15T04:50:08.303136',
    MEAN_MOTION: 0.37798256, ECCENTRICITY: 0.75610632, INCLINATION: 58.6103,
    RA_OF_ASC_NODE: 112.0775, ARG_OF_PERICENTER: 308.2989, MEAN_ANOMALY: 0.4635,
    BSTAR: 0, MEAN_MOTION_DOT: 7.64e-6, MEAN_MOTION_DDOT: 0
  }
}

const records = new Map()
function satellite(id, name, spanMetres, metric, alias) {
  const data = elements[id]
  const record = json2satrec(data)
  // json2satrec uses Date internally. Restore the sub-millisecond phase.
  const epochJD = record.jdsatepoch + Number(data.EPOCH.slice(-3)) / 86400000000
  const period = 1 / data.MEAN_MOTION
  records.set(id, { record, epochJD, period })
  return {
    id, name, alias, parent: 'earth', r: spanMetres / 2000, metric,
    a: record.a * constants.earthRadius, period, epochJD,
    epoch: data.EPOCH + 'Z', inclination: data.INCLINATION, e: data.ECCENTRICITY
  }
}

export const craft = [
  satellite('iss', 'International Space Station', 109, 'Array span', 'ISS Zarya'),
  satellite('hubble', 'Hubble Space Telescope', 13.2, 'Length', 'HST'),
  satellite('chandra', 'Chandra X-ray Observatory', 19.5, 'Array span', 'CXO')
]

const minutes = 1440
const sample = (record, days) => sgp4(record, days * minutes).position

// SGP4 drag and deep-space terms cannot be extrapolated across a century.
// Outside the three days either side of the epoch, continue a representative
// orbit. Cross-fade two adjacent revolutions *at the same phase*. The blend
// matches the position and tangent at both ends, including in reverse.
function representative({ record, period }, days) {
  const sign = Math.sign(days)
  const phase = ((Math.abs(days) - 3) % period) / period
  function turn(fraction) {
    const offset = sign * (3 + fraction * period)
    const { x, y, z } = sample(record, offset)
    const angle = (days - offset) * minutes * record.nodedot
    const c = Math.cos(angle), s = Math.sin(angle)
    return { x: x*c - y*s, y: x*s + y*c, z }
  }
  const a = turn(phase), b = turn(phase - 1)
  const weight = phase * phase * (3 - 2 * phase)
  return { x: a.x + weight*(b.x-a.x), y: a.y + weight*(b.y-a.y), z: a.z + weight*(b.z-a.z) }
}

// TEME (true equator, mean equinox of date) to true equator and equinox,
// then to the ecliptic of J2000. Reuse the frame for simultaneous queries.
let frame
export function craftPosition(id, jd) {
  const orbit = records.get(id)
  if (!orbit || !Number.isFinite(jd)) throw new RangeError('Invalid spacecraft or Julian date')
  const days = jd - orbit.epochJD
  const { x, y, z } = Math.abs(days) <= 3 ? sample(orbit.record, days) : representative(orbit, days)
  if (frame?.jd !== jd) {
    const t = new AstroTime(jd - 2451545)
    const angle = e_tilt(t).ee * Math.PI / 43200
    frame = { jd, t, c: Math.cos(angle), s: Math.sin(angle), rotation: Rotation_EQD_ECL(t) }
  }
  const { t, c, s, rotation } = frame
  const v = RotateVector(rotation, new Vector(x*c - y*s, x*s + y*c, z, t))
  return [v.x, v.y, v.z]
}

const directory = './assets/craft/'
let loader
export async function craftModel(id) {
  if (!/^[a-z0-9]+$/.test(id)) throw new RangeError('Unknown spacecraft')
  if (!loader) {
    const decoder = new DRACOLoader().setDecoderPath(directory).setWorkerLimit(2)
    loader = new GLTFLoader().setDRACOLoader(decoder)
  }
  const { scene } = await loader.loadAsync(directory + id + '.glb')
  // frame() maps local +X to nadir, +Y to orbit normal and +Z along track.
  // In NASA's IGOAL file, -Y points down from the Cupola and -X is forward.
  if (id === 'iss') {
    // The GLB's root has negative scale on all three axes. Correct its
    // handedness so the S6 truss sits on the starboard side, opposite +Y.
    scene.scale.z = -1
    scene.setRotationFromMatrix(new Matrix4().makeBasis(
      new Vector3(0,0,-1), new Vector3(-1,0,0), new Vector3(0,1,0)
    ))
  }
  const bounds = new Box3().setFromObject(scene, true)
  const scale = 2 / Math.max(...bounds.getSize(new Vector3()).toArray())
  scene.position.sub(bounds.getCenter(new Vector3())).multiplyScalar(scale)
  scene.scale.multiplyScalar(scale)
  const group = new Group()
  group.add(scene)
  group.name = id
  return group
}
