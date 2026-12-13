import {DEG,vector} from './space.js'
import {planetPosition} from './planets.js'
import {KM_PER_AU, Observer, ObserverVector, RotateVector, Rotation_EQJ_ECL,
  Rotation_ECL_HOR} from './planet-data/astronomy.js'

// Fixed points on the reference ellipsoid, east-positive. The solver in
// test/eclipse.test.mjs places each on the apparent shadow axis once, at
// the opening time of the event. Never move the site to follow totality.
const sites = new Map([
  ['relativity',   4.363748, -16.876985, 'Atlantic Ocean'],
  ['cornwall',    45.088710,  24.262234, 'Romania'],
  ['usa',         36.886258, -87.483235, 'Kentucky, USA'],
  ['solarEclipse',25.193544,-104.240032, 'Durango, Mexico'],
  ['spain',       40.905426,  -1.146012, 'Aragón, Spain']
].map(([key,latitude,longitude,region])=>[key,Object.freeze({latitude,longitude,region})]))

export function eclipseSite(key){
  return sites.get(key)
}

const ecliptic = Rotation_EQJ_ECL()
export function groundPosition({latitude,longitude},jd){
  // Astronomy Engine accepts days since J2000 and returns AU. Request
  // the J2000 equator so the rotation matches the orrery's fixed ecliptic.
  const site = new Observer(latitude,longitude,0)
  const equatorial = ObserverVector(jd-2451545,site,false)
  const {x,y,z} = RotateVector(ecliptic,equatorial)
  // Take the Earth centre at reception even if lightTime has already
  // updated the cached positions for another view.
  return vector(...planetPosition('earth',jd)).addScaledVector(vector(x,y,z),KM_PER_AU)
}

// Degrees above the local geometric horizon. The Sun is at the map's
// origin, so the direction from the site to the Sun is the negative of pos.
export function solarAltitude(site,jd,pos=groundPosition(site,jd)){
  const observer=new Observer(site.latitude,site.longitude,0)
  const {x,y,z}=RotateVector(Rotation_ECL_HOR(jd-2451545,observer),pos)
  return Math.atan2(-z,Math.hypot(x,y))/DEG
}
