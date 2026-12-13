import {Vector3} from 'three'
import {overlap,AU,DEG,clamp,frame} from '../space.js'

// Circular, opaque silhouettes. Skip the observer's own globe, foreground
// spacecraft and bodies beyond the light source. Use the largest overlap,
// so coincident shadows cannot subtract the same flux twice.
export function visibleFraction(origin,target,bodies){
  const light=target.pos.clone().sub(origin),distance=light.length()
  if(distance<=target.r)return 0
  light.divideScalar(distance)
  const radius=Math.asin(target.r/distance)
  const offset=new Vector3()
  let hidden=0
  for(const b of bodies){
    if(!b.pos||b===target||b.missing||b.kind==='craft'||b.mission)continue
    offset.subVectors(b.pos,origin)
    const along=offset.dot(light)
    if(along<=0||along>=distance||offset.lengthSq()<=b.r*b.r)continue
    const d=offset.length(), separation=offset.addScaledVector(light,-along).length()
    const r=Math.asin(b.r/d)
    hidden=Math.max(hidden,overlap(radius,r,Math.atan2(separation,along)))
    if(hidden>=1)return 0
  }
  return clamp(1-hidden,0,1)
}

// Mallama & Hilton (2018), equations 2–17. Magnitudes at 1 au from the Sun
// and the observer. Phase angle a is in degrees. The models become unreliable
// at extreme crescents, so continue with a matched Lambert law above the fit.
const limits={mercury:170,venus:179,earth:135,mars:120,jupiter:130,saturn:150,uranus:154,neptune:133}
function lambert(a){
  const t=a*DEG
  return Math.max(1e-12,(Math.sin(t)+(Math.PI-t)*Math.cos(t))/Math.PI)
}
export function phaseMagnitude(id,a,latSun=0,latEye=0,year=2000){
  const max=limits[id]
  if(a>max)return phaseMagnitude(id,max,latSun,latEye,year)-2.5*Math.log10(lambert(a)/lambert(max))
  switch(id){
    case 'mercury':return -.613+a*(.06328+a*(-.0016336+a*(3.3644e-5+a*(-3.4265e-7+a*(1.6893e-9-3.0334e-12*a)))))
    case 'venus':return a<=163.7 ? -4.384+a*(-.001044+a*(.0003687+a*(-2.814e-6+8.938e-9*a))) :
                                    236.05828+a*(-2.81914+.00839034*a)
    case 'earth':return -3.99+a*(-.001060+.0002054*a)
    case 'mars':return a<=50 ? -1.601+a*(.02267-.0001302*a) : -.367+a*(-.02573+.0003445*a)
    case 'jupiter':{
      const u=a/180
      return a<=12 ? -9.395+a*(-.00037+.000616*a) :
        -9.428-2.5*Math.log10(1+u*(-1.507+u*(-.363+u*(-.062+u*(2.809-1.876*u)))))
    }
    case 'saturn':{
      // Eq. 10 for the globe and rings at small phase. Beyond Earth views,
      // fade the ring contribution into the globe-only estimate (Eq. 12).
      const sinB=Math.sin(Math.min(27*DEG,Math.sqrt(Math.max(0,latSun*latEye))))
      const rings=-8.914-1.825*sinB+.026*a-.378*sinB*Math.exp(-2.25*a)
      const globe=-8.94+a*(.0002446+a*(.0002672+a*(-1.505e-6+4.767e-9*a)))
      return globe+(rings-globe)*clamp((9-a)/2.5,0,1)
    }
    case 'uranus':{
      const planetographic=b=>Math.abs(Math.atan(Math.tan(b)/(24973/25559)**2))
      // Eq. 14 at Earth-viewable phase angles. The Voyager fit in Eq. 15
      // overestimates the change close to opposition.
      return -7.110-.00042*(planetographic(latSun)+planetographic(latEye))/DEG+(a>3.1?a*(.006587+.0001045*a):0)
    }
    case 'neptune':{
      // Eq. 16 tracks Neptune's brightening from 1980 to 2000. For large
      // phases the change with phase in Eq. 17 is extrapolated before 2000.
      const base=year>=2000?-7:-6.89-.0054*Math.max(0,year-1980)
      return base+(a>1.9?a*(.007944+.00009617*a):0)
    }
  }
}
export function planetMagnitude(body,observer){
  const delta=body.pos.clone().sub(observer)
  if(delta.lengthSq()<=body.r*body.r)return Infinity
  const a=body.pos.angleTo(delta)/DEG
  let latSun=0,latEye=0
  if(body.id==='saturn'||body.id==='uranus'){
    const axis=new Vector3(0,1,0).applyQuaternion(frame(body,body.emission??2451545))
    latSun=body.pos.angleTo(axis)-Math.PI/2
    latEye=delta.angleTo(axis)-Math.PI/2
  }
  const year=2000+((body.emission??2451545)-2451545)/365.25
  return 5*Math.log10(body.pos.length()*delta.length()/(AU*AU))+phaseMagnitude(body.id,a,latSun,latEye,year)
}
