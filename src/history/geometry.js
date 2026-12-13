// Historical constructions in a right-handed plane. Day zero is illustrative throughout.
export const tau = Math.PI * 2
export const deg = tau / 360
const year = 365.25
const angle = (days, period) => tau * days / period
const sex = (...digits) => digits.reduceRight((acc,n) => n + acc / 60, 0)
export const origin = [0,0]
export const offset = ([x,y], r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)]

export function antikythera(days) {
  // Work in the frame of the gear carrier. Both gears have 50 teeth.
  const sun = angle(days, year)
  const mean = sun * 254 / 19
  const anomaly = sun * 235 / 19 * 239 / 223
  const pin = offset(origin, 9.6, anomaly)
  const axis = [1.1, 0]
  const slot = Math.atan2(pin[1], pin[0]-axis[0])
  // atan2 supplies a principal angle. Only the periodic difference is needed.
  const correction = Math.atan2(Math.sin(slot-anomaly), Math.cos(slot-anomaly))
  const moon = mean + correction
  return {pin,axis,slot,anomaly,correction,sun,moon,illumination:(1-Math.cos(moon-sun))/2}
}

export function tusi(a) {
  const centre = offset(origin,0.5,a)
  return {centre,point:offset(centre,0.5,-a)}
}

export function ibn(days) {
  const longitude = deg * sex(13,10,35,1,13) * days
  const anomaly = deg * sex(13,3,53,46,18) * days
  // Roberts, p. 431, gives twice the mean elongation to three places.
  const twice = deg * sex(24,22,53,23) * days
  const carrier = offset(origin,60,longitude)
  const second = offset(carrier,sex(6,35),longitude-anomaly)
  const moon = offset(second,sex(1,25),longitude-anomaly + Math.PI + twice)
  return {carrier,second,moon,sun:longitude-twice/2}
}

const angles = [123,245,75,218,326]
const planets = ['Mercury','Venus','Mars','Jupiter','Saturn']

export function planetaryDial(days) {
  // Freeth et al. (2021), figure 2e. Cycles relative to the Sun per year.
  // A circular approximation with JPL radius ratios determines the amplitudes.
  const synodic = [1513/480,289/462,-133/284,-315/344,-427/442]
  const radii = [.3871,.7233,1.5237,5.2029,9.5367]
  const {sun,moon}=antikythera(days)
  const meanSun=offset(origin,1,sun)
  const rings=planets.map((name,i)=>{
    const a=sun*(1+synodic[i])+deg*angles[i]
    const [x,y]=offset(meanSun,radii[i],a)
    return {name,longitude:Math.atan2(y,x)}
  })
  rings.splice(2,0,{name:'Sun',longitude:sun})
  return [{name:'Moon',longitude:moon},...rings]
}

export function ellipse(days,e=.0934,period=686.98) {
  const mean = angle(days,period)
  let E = mean
  for (let i=0; i<8; i++) E -= (E-e*Math.sin(E)-mean)/(1-e*Math.cos(E))
  return [Math.cos(E)-e,Math.sqrt(1-e*e)*Math.sin(E)]
}

// The five regular solids, generated from exact Cartesian vertex families.
// Group coplanar vertices on each supporting plane into one ordered face.
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0)
const sub = (a,b) => a.map((x,i)=>x-b[i])
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u]
const unit = a => a.map(x=>x/Math.hypot(...a))
function hull(vertices) {
  const v = vertices.map(unit), faces = []
  for (let i=0;i<v.length;i++) for(let j=0;j<i;j++) for(let k=0;k<j;k++) {
    let n = unit(cross(sub(v[j],v[i]),sub(v[k],v[i])))
    if(dot(n,v[i])<0) n=n.map(x=>-x)
    const r=dot(n,v[i])
    if(v.some(p=>dot(n,p)>r+1e-9)) continue
    const ids = v.map((_,idx)=>idx).filter(idx=>Math.abs(dot(n,v[idx])-r)<1e-9)
    if(ids[0]!==k || ids[1]!==j || ids[2]!==i) continue
    const u=unit(sub(v[i],v[j])), w=cross(n,u)
    const phase=id=>Math.atan2(dot(v[id],w),dot(v[id],u))
    faces.push({normal:n,ids:ids.sort((a,b)=>phase(a)-phase(b)),r})
  }
  return {vertices:v,faces,ratio:faces[0].r}
}
const cube=[], tetra=[], dodeca=[], icosa=[], octa=[]
const phi=(1+Math.sqrt(5))/2
function cycle(list,x,y,z) {list.push([x,y,z],[y,z,x],[z,x,y])}
for (const x of [1,-1]) {
  cycle(octa,x,0,0)
  for(const y of [1,-1]) {
    cycle(icosa,0,x,y*phi)
    cycle(dodeca,0,x/phi,y*phi)
    for(const z of [1,-1]) {
      cube.push([x,y,z])
      if(x*y*z===1) tetra.push([x,y,z])
    }
  }
}
export const layers = [cube,tetra,dodeca.concat(cube),icosa,octa].map(hull)
export const solids = ['Cube','Tetrahedron','Dodecahedron','Icosahedron','Octahedron']
export const shells = ['Saturn','Jupiter','Mars','Earth','Venus','Mercury']
