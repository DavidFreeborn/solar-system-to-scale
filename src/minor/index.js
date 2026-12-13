import * as T from 'three'
import {readFacets} from '../missionFacets.js'
import {dynamicalDays, heliocentric} from '../planets.js'
import {reference, tracks} from './tracks.js'
export {population} from './population.js'

const AU = 149597870.7
// Longest span (km), pole RA and dec, prime meridian and angular speed (°/day).
// Uncertain rotation phases and spin assumptions are detailed in MINOR.md.
const data = [
  ['pallas', 'Pallas', 568.536, 33,-3,38,1105.8036,
    'Pallas travels far above and below the main belt. Its orbit tilts by about 35° to Earth’s orbital plane.'],
  ['hygiea', 'Hygiea', 452.098, 319,-46,0,8640/13.82559,
    'This nearly round asteroid heads a family of smaller bodies with similar orbits. A giant impact may have formed the family.'],
  ['psyche', 'Psyche', 281.4517, 36.3,6.1,270.4,8640/4.195948,
    'Radar echoes reveal a metal-rich surface. The shape combines radar measurements with telescope images.'],
  ['lutetia', 'Lutetia', 126.5102, 52,12,94,1057.7515,
    'Rosetta photographed the cratered northern hemisphere of Lutetia on its way to Comet 67P.'],
  ['ida', 'Ida', 58.0887, 168.76,-87.12,274.05,1864.628007,
    'Galileo found a tiny moon, Dactyl, beside Ida. The model shows Ida alone.'],
  ['mathilde', 'Mathilde', 65.4113, 270,66.56071,0,8640/417.7,
    'Mathilde takes more than 17 days to turn once. NEAR Shoemaker photographed deep craters during its 1997 flyby.'],
  ['eros', 'Eros', 32.802, 11.35,17.22,326.07,1639.38864745,
    'NEAR Shoemaker orbited Eros for a year and landed on its surface in February 2001.'],
  ['gaspra', 'Gaspra', 18.3291, 9.47,26.70,83.67,1226.911485,
    'In 1991 Galileo gave us our first close look at an asteroid as it passed Gaspra on the way to Jupiter.'],
  ['halley', 'Halley’s Comet', 15.2151, 270,66.56071,0,360/7.4,
    'Halley travels around the Sun in the opposite direction to the planets. The model shows the nucleus and simplifies its tumbling motion.'],
  ['tempel', 'Tempel 1', 7.6, 255,64.5,(69.2-212.807*(2455607.69466-2451545))%360,212.807,
    'In 2005 Deep Impact sent a probe into this comet. Stardust photographed the impact site in 2011. The model approximates the shape of the nucleus.'],
  ['wild', 'Wild 2', 5.5, 105,-13,0,0,
    'In 1974 Jupiter deflected Wild 2 onto a path much closer to the Sun. The model fits an ellipsoid to Stardust’s measurements. The spin period is uncertain.'],
  ['hartley', 'Hartley 2', 2.33, 270,66.56071,0,8640/18.1,
    'EPOXI photographed two uneven lobes joined by a smooth waist. The model approximates this outline and the comet’s complex rotation.']
]

export const minors = data.map(([id,name,length,ra,dec,w0,wRate,description])=>{
  const [designation,,epochJD,a,e,period] = reference[id]
  const comet = designation.endsWith('P'), r = length/2
  return {id,name,parent:'sun',kind:comet?'comet':'asteroid',minor:true,r,eq:r,polar:r,
    metric:comet?'Nucleus length':'Length',
    alias:comet?designation+'/'+name+' '+designation+' '+name+' comet '+name.replace('’',"'"):designation+' '+name,
    a:a*AU,e,epochJD,period,ra,dec,w0,wRate,description}
})

export function minorPosition(id,jd) {
  const t = dynamicalDays(jd), row = tracks[id]
  if (!row || t < row[4] || t >= row[4]+row[0]*row[2]) throw RangeError('Outside minor-body ephemeris')
  return heliocentric(row,t)
}

const dir='./assets/minor/'
const mapped = {eros:3.4,gaspra:2.8,ida:4.2,lutetia:1.8,mathilde:16}
const tints = {eros:0xf5e3d0,gaspra:0xffead7,ida:0xf4e4d4,lutetia:0xf4ede3,mathilde:0xeee6df,
  hygiea:0x898681,pallas:0xa39f9a,psyche:0xa79f96,halley:0x84776a}

// For these three comet nuclei use measured dimensions and explicitly
// simplified profiles. Hartley 2 has a narrower neck and unequal lobes.
function profile(id) {
  const g = new T.SphereGeometry(1,128,80)
  if(id==='wild')return g.scale(1,1.65/2.75,2/2.75)
  if(id==='tempel')return g.scale(1,4.9/7.6,6/7.6)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)
    const s=(.297 + .25*x*x - .06*x - .116*Math.exp(-((x-.09)**2)/.06))
    p.setXYZ(i,x,p.getY(i)*s,p.getZ(i)*s*1.08)
  }
  g.computeVertexNormals()
  return g
}

export async function minorModel(id) {
  if (!tracks[id]) throw RangeError('Unknown minor body')
  let geometry,texture=null
  if (['tempel','wild','hartley'].includes(id)) geometry=profile(id)
  else {
    const [raw,map] = await Promise.all([
      fetch(dir+id+'.bin').then(r=>{
        if(!r.ok)throw Error('Missing shape for '+id)
        return r.arrayBuffer()
      }),
      mapped[id] ? new T.TextureLoader().loadAsync(dir+id+'.jpg') : null
    ])
    geometry=readFacets(raw).scale(2,2,2)
    if(map) {
      map.colorSpace=T.SRGBColorSpace
      map.flipY=false
      map.wrapS=T.RepeatWrapping
      map.anisotropy=4
      texture=map
    }
  }
  return {geometry,texture,tint:tints[id]??0x8f8276,exposure:mapped[id]||1,rocky:true}
}
