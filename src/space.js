import {Vector3, Matrix4, Quaternion} from 'three'
import {planets, planetPosition, dynamicalDays} from './planets.js'
import {ObserverVector,Observer,RotateVector,Rotation_EQJ_ECL,RotationAxis,AstroTime} from './planet-data/astronomy.js'
import {moons, moonPosition, barycentricOffset} from './moons.js'
import {craft, craftPosition} from './craft.js'

import {missions,available,probePosition} from './missions.js'
import {minors,minorPosition} from './minor/index.js'
const extra=new Set(minors.map(b=>b.id))
const lightDay=299792.458*86400
const ecliptic=Rotation_EQJ_ECL()
export const AU = 149597870.7
export const sun = {id:'sun', name:'Sun', r:695700, ra:286.13, dec:63.87, w0:84.176, wRate:14.1844, kind:'star'}
export const all = [sun, ...planets, ...minors, ...missions, ...moons.map(m=>({...m,kind:'moon'})), ...craft.map(c=>({...c,kind:'craft',start:c.epochJD-3,end:c.epochJD+3}))]
export const byId = Object.fromEntries(all.map(b=>[b.id,b]))
export const major = 'mercury venus earth mars jupiter saturn uranus neptune'.split(' ')
export const family = id=>all.filter(b=>b.parent===id).sort((a,b)=>a.a-b.a)
export const vector = (x=0,y=0,z=0)=>new Vector3(x,y,z)
export const north=vector(0,0,1)
export const DEG=Math.PI/180
export const toJD=ms=>ms/86400000+2440587.5
export const toDate=jd=>new Date(Math.round((jd-2440587.5)*86400000))
export const first=toJD(Date.UTC(1900,0,1)), last=toJD(Date.UTC(2100,0,1))
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

export function relative(b,jd) {
  if(b===sun) return vector()
  const fn=b.mission?probePosition:extra.has(b.id)?minorPosition:b.kind==='craft'?craftPosition:b.kind==='moon'?moonPosition:planetPosition
  return vector(...fn(b.id,jd))
}
export function locate(jd) {
  for(const b of all){
    b.emission=jd
    b.apparent=false
    b.missing=!available(b,jd)
    b.rel=relative(b,jd)
    if(b.parent==='sun') b.rel.add(vector(...barycentricOffset(b.id,jd)))
    b.pos=b.rel.clone()
    if(b.parent && b.parent!=='sun') b.pos.add(byId[b.parent].pos)
  }
}
// Positive east longitude runs from local +X to -Z. A sphere's central meridian is u=.5.
export function pole(ra,dec) {
  const a=ra*DEG,d=dec*DEG
  return vector(Math.cos(a)*Math.cos(d),Math.sin(a)*Math.cos(d),Math.sin(d)).applyAxisAngle(vector(1),-23.439291111*DEG)
}
const spin={hyperion:13,nix:1.829,hydra:0.4295}
// Apparent directions for an observer. Hold the observer at reception time.
// Iterate the flight time from the emission position in the heliocentric frame.
export function positionAt(b,jd){
  const p=relative(b,jd)
  if(b.parent==='sun')return p.add(vector(...barycentricOffset(b.id,jd)))
  return b.parent?p.add(positionAt(byId[b.parent],jd)):p
}
export function lightTime(from,jd){
  for(const b of all){
    if(from===b||from.host===b||b.missing||b===sun)continue
    let t=jd
    for(let i=0;i<2;i++){
      t=jd-b.pos.distanceTo(from.pos)/lightDay
      b.pos=positionAt(b,t)
    }
    b.missing=!available(b,t)
    b.emission=t
    b.apparent=true
    if(b.parent!=='sun')b.rel=relative(b,t)
  }
}
export function frame(b,jd) {
  let axis,prime
  if(b.mission){
    // Keep the display orientation stable across gaps and end points.
    prime=b.rel.clone().normalize().negate()
    axis=prime.clone().cross(north).normalize()
  }else if(b.id==='earth'){
    // Use the same equator of date and Greenwich direction as the eclipse sites.
    const direction=lat=>{
      const p=RotateVector(ecliptic,ObserverVector(jd-2451545,new Observer(lat,0,0),false))
      return vector(p.x,p.y,p.z).normalize()
    }
    axis=direction(90)
    prime=direction(0)
  }else if(b.id==='moon'||b.kind==='planet'||b.id==='pluto'||b===sun){
    // The IAU pole and meridian are independent of the Earth–Moon sightline.
    // Evaluate the rotation series in dynamical days. Pole RA is in hours.
    const {ra,dec,spin}=RotationAxis(b.name,AstroTime.FromTerrestrialTime(dynamicalDays(jd)))
    axis=pole(15*ra,dec)
    prime=pole(15*ra+90,0).applyAxisAngle(axis,DEG*(spin%360))
  }else if(b.id==='phoebe'){
    // PCK00011, BODY609. Use the measured spin pole, independent of orbital motion.
    axis=pole(356.90,77.80)
    prime=pole(446.90,0).applyAxisAngle(axis,DEG*((178.58+931.639*dynamicalDays(jd))%360))
  }else if(b.kind==='moon'||b.kind==='craft'){
    prime=b.rel.clone().normalize().negate()
    axis=b.rel.clone().cross(relative(b,jd+b.period*.001)).normalize()
    // Triton orbits retrograde. The Voyager map uses geographic north.
    if(b.id==='triton')axis.negate()
    if(spin[b.id])prime.applyAxisAngle(axis,2*Math.PI*((jd-2451545)*(1/spin[b.id]-1/b.period)%1))
  }else{
    axis=pole(b.ra??0,b.dec??90)
    prime=pole((b.ra??0)+90,0)
    const d=b.wQuadratic?dynamicalDays(jd):jd-2451545
    prime.applyAxisAngle(axis,DEG*(((b.w0??0)+(b.wRate??0)*d+(b.wQuadratic??0)*d*d)%360))
  }
  const z=prime.clone().cross(axis).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(prime,axis,z))
}
// Light intercepted by one opaque disk, in angular coordinates. The partial overlap
// uses the two circular segments cut out by the common chord.
export function overlap(s,r,d) {
  if(d>=s+r) return 0
  if(d<=Math.abs(r-s)) return Math.min(1,(r/s)**2)
  const x=(d*d+s*s-r*r)/(2*d)
  const segment=(a,h)=>a*a*Math.acos(clamp(h/a,-1,1))-h*Math.sqrt(Math.max(0,a*a-h*h))
  return (segment(s,x)+segment(r,d-x))/(Math.PI*s*s)
}
export function blockers(b) {
  if(b===sun)return []
  const light=b.pos.clone().negate().normalize(), distance=b.pos.length()
  const list=[]
  for(const c of all){
    if(c===b||c===sun||c.kind==='craft')continue
    const v=c.pos.clone().sub(b.pos)
    let t=v.dot(light)
    if(b.apparent){
      // A blocker is seen from the illuminated body at an earlier time
      // than the light leaves its surface. Re-solve only near the ray.
      const allowance=v.length()*.001
      if(t < -allowance||t>distance+allowance)continue
      if(v.clone().addScaledVector(light,-t).length()>c.r+Math.max(0,t)*sun.r/distance+(b.eq||b.r)*1.3+allowance)continue
      for(let i=0;i<2;i++)v.copy(positionAt(c,b.emission-v.length()/lightDay)).sub(b.pos)
      t=v.dot(light)
    }
    if(t<=0||t>=distance)continue
    const gap=v.clone().addScaledVector(light,-t).length()
    const penumbra=c.r+t*sun.r/distance
    if(gap>penumbra+(b.eq||b.r)*1.3)continue
    const angle=Math.atan2(gap,t)
    list.push({v, r:c.r, rank:c.r/t, shadow:overlap(Math.asin(sun.r/distance),Math.asin(Math.min(1,c.r/v.length())),angle)})
  }
  return list.sort((a,b)=>b.rank-a.rank).slice(0,6)
}
export function km(value,precision=4){
  const metres=value<1
  return Number(((metres?1000:1)*value).toPrecision(precision)).toLocaleString('en-GB',{maximumFractionDigits:4})+(metres?' m':' km')
}
export function timeSpan(days){
  const [factor,units]=days>730?[1/365.25,'years']:days>=1?[1,'days']:days*24>=2?[24,'hours']:[1440,'minutes']
  return Number((days*factor).toPrecision(4)).toLocaleString('en-GB')+' '+units
}
export function bar(kmPerPx,width){
  const target=kmPerPx*width
  const order=10**Math.floor(Math.log10(target))
  const value=order*(target/order>=5?5:target/order>=2?2:1)
  const text=value>=1e9?value/1e9+' billion km':value>=1000000?value/1000000+' million km':km(value)
  return {px:value/kmPerPx,text,value}
}

