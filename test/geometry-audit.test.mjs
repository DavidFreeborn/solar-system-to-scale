import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,positionAt,locate,lightTime,frame,blockers,DEG,vector,toJD} from '../src/space.js'
import {planetPosition,dynamicalDays} from '../src/planets.js'
import {groundPosition} from '../src/eclipse.js'
import {arcs} from '../src/voyager-data.js'
import {tracks} from '../src/missions.js'

const at=stamp=>toJD(Date.parse(stamp+'Z'))
test('Voyager positions between samples match all six JPL encounter solutions',()=>{
  // SPK GEO, geometric ECLIPJ2000 positions in km relative to each system
  // barycentre, 30 s off the one-minute input grid. The absolute positions
  // below use DE440s for the barycentre separately. See MISSIONS.md.
  const absolute=[
    [-481994235.22836,627777726.25176,8199928.77990],
    [-1421435641.93463,-54557576.71251,57278638.64817],
    [-588469911.19869,538105632.17228,10895947.58428],
    [-1405203929.74095,-292069300.29168,60934528.60555],
    [-548837310.15920,-2807572856.86658,-3314852.40532],
    [897648738.79543,-4429299254.42301,70552099.79278]
  ]
  for(const [id,body,t,x,y,z] of [
    ['voyager1','jupiter',-657244470,183886.30518,295693.70749,-21334.88585],
    ['voyager1','saturn',-603807210,-107838.80491,40144.60714,-143761.42646],
    ['voyager2','jupiter',-646320630,439450.11653,565743.65636,-86338.43672],
    ['voyager2','saturn',-579083730,-138062.19575,82729.89145,10874.74402],
    ['voyager2','uranus',-439754430,-102258.57424,-24145.90544,-20900.15003],
    ['voyager2','neptune',-326707410,15586.04924,-5580.65880,24137.68835]
  ]){
    let jd=2451545+t/86400
    jd+=t/86400-dynamicalDays(jd)
    const p=positionAt(byId[id],jd)
    const err=p.distanceTo(vector(...absolute.shift()))
    assert(err<.02,id+' at '+body+' '+err+' km')
    // The independent, compressed system barycentre adds its own rounding.
    const rel=p.sub(vector(...planetPosition(body,jd))).distanceTo(vector(x,y,z))
    assert(rel<.15,id+' relative to '+body+' '+rel+' km')
  }
})
test('Flight and map use one ordered, continuous set of encounter samples',()=>{
  for(const [id,visits] of Object.entries(arcs)){
    const rows=tracks[id]
    assert(rows.every(([t],i)=>!i||t>rows[i-1][0]))
    for(const visit of visits){
      const start=rows.indexOf(visit[0])
      assert(start>0&&start+visit.length<rows.length)
      for(let i=0;i<visit.length;i++)assert.equal(rows[start+i],visit[i])
    }
  }
})
test('The Moon shows the sub-Earth coordinates in NASA SVS 5415',()=>{
  // https://svs.gsfc.nasa.gov/vis/a000000/a005400/a005415/mooninfo_2025.json
  for(const [date,lon,lat] of [
    ['2025-01-01T00:00',-4.627,6.051],['2025-03-14T07:00',2.845,-.399],
    ['2025-06-30T00:00',6.266,-1.657],['2025-12-31T23:00',-1.356,-6.550]
  ]){
    const t=at(date)
    locate(t)
    const moon=byId.moon
    const u=moon.rel.clone().negate().normalize().applyQuaternion(frame(moon,t).invert())
    assert(Math.abs(Math.atan2(-u.z,u.x)/DEG-lon)<.005,date+' longitude')
    assert(Math.abs(Math.asin(u.y)/DEG-lat)<.005,date+' latitude')
  }
})
test('Earth map places Greenwich and east longitudes under the fixed observing sites',()=>{
  for(const date of ['1919-05-29T13:08','2024-04-08T18:17','2099-11-11T00:00']){
    const t=at(date)
    locate(t)
    for(const [latitude,longitude] of [[0,0],[25.193544,-104.240032],[45.08871,24.262234]]){
      const e=byId.earth,phi=latitude*DEG,l=longitude*DEG
      const ground=groundPosition({latitude,longitude},t).sub(e.pos).normalize()
      const p=vector(Math.cos(phi)*Math.cos(l),Math.sin(phi)*(e.polar/e.eq)**2,-Math.cos(phi)*Math.sin(l))
      assert(ground.distanceTo(p.normalize().applyQuaternion(frame(e,t)))<1e-6)
    }
  }
})
test('Apparent lunar shadow uses Earth at interception, but diagrams use simultaneous geometry',()=>{
  const t=at('2025-03-14T06:58'),{earth,moon}=byId
  locate(t)
  const shadow=()=>blockers(moon).find(c=>c.r===earth.r).v
  assert(shadow().distanceTo(earth.pos.clone().sub(moon.pos))<1e-6)
  lightTime(earth,t)
  const v=shadow()
  const when=moon.emission-v.length()/(299792.458*86400)
  assert(v.distanceTo(positionAt(earth,when).sub(moon.pos))<.01)
  assert(v.distanceTo(earth.pos.clone().sub(moon.pos))>60)
})
