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
  ['tempel', 'Tempel 1', 7.54663, 255,64.5,(69.2-212.807*(2455607.69466-2451545))%360,212.807,
    'The shape combines images from two visits. In 2005 Deep Impact sent a probe into the comet. Stardust photographed the impact site in 2011.'],
  ['wild', 'Wild 2', 5.36842, 105,-13,0,0,
    'Stardust saw steep pits in the sunlit face. The smooth areas on the far side lie beyond the camera’s coverage. The spin period is uncertain.'],
  ['hartley', 'Hartley 2', 2.34500, 237.10,-50.10,(98.46719-3960.08394676*8640/18.1)%360,8640/18.1,
    'The EPOXI images reveal two unequal lobes joined by a smooth waist. The model follows the measured shape and simplifies the comet’s tumbling motion.']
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
const mapped = {eros:3.4,gaspra:2.8,ida:4.2,lutetia:1.8,mathilde:16,vesta:2.25,ceres:.87}
const tints = {eros:0xf5e3d0,gaspra:0xffead7,ida:0xf4e4d4,lutetia:0xf4ede3,mathilde:0xeee6df,
  hygiea:0x898681,pallas:0xa39f9a,psyche:0xa79f96,halley:0x84776a,
  ceres:0xfffefc,vesta:0xfffaf4,tempel:0x887e75,wild:0x918981,hartley:0x91877d}

export async function minorModel(id) {
  const dawn=id==='ceres'||id==='vesta'
  if (!dawn&&!tracks[id]) throw RangeError('Unknown minor body')
  const [raw,texture] = await Promise.all([
    fetch(dir+id+'.bin').then(r=>{
      if(!r.ok)throw Error('Missing shape for '+id)
      return r.arrayBuffer()
    }),
    mapped[id] ? new T.TextureLoader().loadAsync(dir+id+(dawn?'.webp':'.jpg')) : null
  ])
  const geometry=readFacets(raw).scale(2,2,2)
  if(texture) {
    texture.colorSpace=T.SRGBColorSpace
    texture.flipY=false
    texture.wrapS=T.RepeatWrapping
    texture.anisotropy=4
  }
  return {geometry,texture,tint:tints[id],exposure:mapped[id]||1,rocky:true}
}
