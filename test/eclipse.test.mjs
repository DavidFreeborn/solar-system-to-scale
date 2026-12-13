import assert from 'node:assert/strict'
import test from 'node:test'
import {DEG,byId,lightTime,locate,sun,toJD,vector} from '../src/space.js'
import {KM_PER_AU,MakeTime,Observer,ObserverVector,RotateVector,Rotation_ECL_EQJ,
  Rotation_EQJ_ECL,Vector,VectorObserver} from '../src/planet-data/astronomy.js'
import {eclipseSite,groundPosition,solarAltitude} from '../src/eclipse.js'
import {dynamicalDays} from '../src/planets.js'
import {moments} from '../src/events.js'
import {programme} from '../src/eventViews.js'

const {earth,moon}=byId
const utc=stamp=>toJD(Date.parse(stamp+'Z'))
const seconds=86400
const eclipses=moments.filter(([key])=>eclipseSite(key))

// Recover the centre line from the planetary data, independently of the
// fixed camera locations. Project the apparent Sun-Moon line onto an
// oblate reference ellipsoid. In the stretched metric it becomes a sphere.
function centreLine(jd,epoch=jd){
  locate(epoch)
  const centre=earth.pos.clone(),time=MakeTime(jd-2451545)
  const pole=RotateVector(Rotation_EQJ_ECL(),ObserverVector(time,new Observer(90,0,0),false))
  const axis=vector(pole.x,pole.y,pole.z).normalize()
  const k=(earth.eq/(pole.Length()*KM_PER_AU))**2-1
  const metric=(p,q)=>p.dot(q)+k*p.dot(axis)*q.dot(axis)
  let pos=centre,offset
  for(let iteration=0;iteration<4;iteration++){
    // Recompute lunar light time from the latest observer estimate.
    locate(epoch)
    lightTime({pos,host:earth},epoch)
    const d=moon.pos.clone().sub(sun.pos).normalize()
    const p=moon.pos.clone().sub(centre)
    const a=metric(d,d),b=metric(p,d),c=metric(p,p)-earth.eq**2
    assert.ok(b*b>=a*c,'Shadow axis misses Earth')
    offset=p.addScaledVector(d,(-b-Math.sqrt(b*b-a*c))/a)
    pos=offset.clone().add(centre)
  }
  const {x,y,z}=offset.divideScalar(KM_PER_AU)
  const site=VectorObserver(RotateVector(Rotation_ECL_EQJ(),new Vector(x,y,z,time)),false)
  assert.ok(Math.abs(site.height)<.01)
  return site
}

function view(site,jd){
  locate(jd)
  const pos=groundPosition(site,jd)
  const radial=pos.clone().sub(earth.pos)
  lightTime({pos,host:earth},jd)
  const s=sun.pos.clone().sub(pos),m=moon.pos.clone().sub(pos)
  const gap=Math.atan2(s.clone().cross(m).length(),s.dot(m))
  const margin=Math.asin(moon.r/m.length())-Math.asin(sun.r/s.length())-gap
  return {gap,margin,above:radial.dot(s)>0}
}

function contact(site,jd,sign){
  let a=0,b=480
  assert.ok(view(site,jd+sign*b/seconds).margin<0)
  for(let i=0;i<16;i++){
    const t=(a+b)/2
    if(view(site,jd+sign*t/seconds).margin>0)a=t
    else b=t
  }
  return (a+b)/2
}

test('Each of five fixed Earth sites lies on the apparent shadow axis at its event time',()=>{
  assert.equal(eclipses.length,5)
  for(const [key,,date] of eclipses){
    const jd=utc(date),site=eclipseSite(key),solved=centreLine(jd)
    assert.ok(Math.abs(solved.latitude-site.latitude)<.000001,key)
    assert.ok(Math.abs(solved.longitude-site.longitude)<.000001,key)
    const {gap,margin,above}=view(site,jd)
    assert.ok(gap<.001*DEG/3600&&margin>0&&above,key)
    const later=jd+1/24
    locate(later)
    const offset=groundPosition(site,later).sub(earth.pos)
    const {x,y,z}=offset.divideScalar(KM_PER_AU)
    const recovered=VectorObserver(RotateVector(Rotation_ECL_EQJ(),
      new Vector(x,y,z,MakeTime(later-2451545))),false)
    assert.ok(Math.abs(recovered.latitude-site.latitude)<1e-8,key)
    assert.ok(Math.abs(recovered.longitude-site.longitude)<1e-8,key)
    assert.ok(Math.abs(recovered.height)<.001,key)
  }
})

test('Centre lines agree with independent NASA path tables at their tabulated UTs',()=>{
  // Published degrees and decimal arcminutes, east positive, in ECLIPSES.md.
  // Spain has the Sun low over the horizon and a different assumed ΔT.
  for(const [stamp,latitude,longitude,deltaT,limitKm] of [
    ['1919-05-29T13:08',4+21.9/60,-16-52.6/60,21,1],
    ['1999-08-11T11:00',45+32.6/60,22+50.6/60,64.6,1],
    ['1999-08-11T11:05',44+46.5/60,25+12/60,64.6,1],
    ['2017-08-21T18:26',36+53.3/60,-87-29.5/60,68.4,2],
    ['2024-04-08T18:16',24+54.8/60,-104-29.7/60,70.6,3],
    ['2024-04-08T18:18',25+29.1/60,-103-56.8/60,70.6,3],
    ['2026-08-12T18:30',41+49/60,-3-11.1/60,71.4,11]
  ]){
    const jd=utc(stamp),site=centreLine(jd)
    const reference=groundPosition({latitude,longitude},jd)
    const error=groundPosition(site,jd).distanceTo(reference)
    assert.ok(error<limitKm,stamp+' — '+error.toFixed(2)+' km')
    // Repeat with the original table's approximate dynamical time while
    // keeping the same Earth rotation angle. This affects the test only.
    const shift=(jd-2451545)-dynamicalDays(jd)+deltaT/seconds
    const matched=centreLine(jd,jd+shift)
    const residual=groundPosition(matched,jd).distanceTo(reference)
    assert.ok(residual<2.5,stamp+' — '+residual.toFixed(2)+' km at matched ΔT')
  }
})

test('The two internal contacts bracket each event with approximately the predicted duration',()=>{
  // NASA path tables, interpolated to the minute where necessary.
  const predicted={relativity:410.7,cornwall:142.8,usa:160.1,solarEclipse:268.15,spain:100.2}
  for(const [key,,date] of eclipses){
    const jd=utc(date),site=eclipseSite(key)
    const duration=contact(site,jd,-1)+contact(site,jd,1)
    assert.ok(Math.abs(duration-predicted[key])<6,key+' — '+duration.toFixed(1)+' seconds')
  }
})

test('The full solar disc stays above the geometric horizon in every ground view',()=>{
  const expected={relativity:73,cornwall:59,usa:64,solarEclipse:70,spain:6}
  for(const row of eclipses){
    const {time,span,key,views}=programme(row)
    const {site}=views.find(v=>v.key==='ground')
    assert.ok(Math.abs(solarAltitude(site,time)-expected[key])<.5,key)
    for(let i=-12;i<=12;i++){
      const jd=time+i*span/(12*seconds)
      const pos=groundPosition(site,jd)
      const radius=Math.asin(sun.r/pos.length())/DEG
      assert.ok(solarAltitude(site,jd,pos)>radius,key+' — sample '+i)
    }
    // The longer window used elsewhere would pass sunset in Spain.
    if(key==='spain')assert.ok(solarAltitude(site,time+35/1440)<-.3)
  }
})
