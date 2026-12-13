import {byId,positionAt,vector,north,toJD,toDate,km} from './space.js'
import {apolloTimes,apolloPosition} from './lunarJourney.js'
import {tracks} from './tracks.js'
import {dynamicalDays} from './planets.js'

const stamp=iso=>toJD(Date.parse(iso+'Z'))
const hour=1/24
const pass=(key,id,instant,hours,speed,note,label=byId[id].name)=>{
  const t=stamp(instant)
  return {key,id,label,speed,note,range:[t-hours*hour,t+hours*hour],closest:t}
}
const moonFlight={
  id:'apollo11',title:'Apollo 11 to the Moon and back',speed:18000,
  note:'The gold line follows Columbia. Eagle separates for the landing while Columbia circles the Moon.',
  bodies:['earth','moon'],range:[apolloTimes[0],apolloTimes.at(-1)],
  stages:[
    {key:'launch',label:'Launch',id:'earth',range:[apolloTimes[0],stamp('1969-07-16T18:12')],speed:600,
      note:'After one and a half orbits, the Saturn V’s third stage fires again to send Apollo 11 towards the Moon.'},
    {key:'arrival',label:'Lunar arrival',id:'moon',range:[stamp('1969-07-19T16:10'),stamp('1969-07-19T22:00')],speed:600,
      note:'On the far side, the engine slows the spacecraft so that the Moon’s gravity can hold it in orbit.'},
    {key:'orbit',label:'Lunar orbit',id:'moon',range:[stamp('1969-07-20T19:25'),stamp('1969-07-20T21:28')],speed:60,
      note:'Michael Collins circles the Moon in Columbia as Armstrong and Aldrin land in Eagle at 20:17 UTC.'},
    {key:'return',label:'Leaving the Moon',id:'moon',range:[stamp('1969-07-22T03:00'),stamp('1969-07-22T07:30')],speed:600,
      note:'With the crew reunited, a burn on the far side sends Columbia back to Earth.'},
    {key:'home',label:'Splashdown',id:'earth',range:[stamp('1969-07-24T15:24'),apolloTimes.at(-1)],speed:60,
      note:'The command module re-enters the atmosphere and splashes down in the Pacific.'}
  ]
}
const voyages=[
  {id:'voyager2',title:'Voyager 2 and the four giant planets',speed:8640000,end:'1989-08-28T00:00',
    note:'Jupiter, Saturn and Uranus each bend the path towards the next planet. Neptune turns Voyager south.',
    bodies:['sun','earth','jupiter','saturn','uranus','neptune'],
    stages:[
      pass('jupiter','jupiter','1979-07-09T22:29',22,3600,'Jupiter accelerates Voyager 2 towards Saturn.'),
      pass('saturn','saturn','1981-08-26T03:23',6,600,'Saturn turns Voyager 2 towards Uranus. This early trajectory is approximate.'),
      pass('uranus','uranus','1986-01-24T17:57',4,600,'The turn at Uranus sets the course for Neptune, more than three years away.'),
      pass('neptune','neptune','1989-08-25T04:02',1.7,600,'The probe passes over Neptune’s north pole. Gravity bends its path south towards Triton.')
    ]},
  {id:'cassini',title:'Cassini’s four gravity assists',speed:8640000,end:'2004-07-02T00:00',
    note:'Two passes by Venus, one by Earth and one by Jupiter give Cassini enough speed to reach Saturn.',
    bodies:['sun','venus','earth','jupiter','saturn'],
    stages:[
      pass('venus1','venus','1998-04-26T13:44:41',.55,60,'Cassini passes about 280 km above Venus. A later engine burn sets up the second encounter.','First Venus pass'),
      pass('venus2','venus','1999-06-24T20:29:55',.55,60,'The second pass sends Cassini towards Earth. The trip takes just 55 days.','Second Venus pass'),
      pass('earth','earth','1999-08-18T03:28:26',.55,60,'Returning to Earth gives Cassini the speed to reach Jupiter.','Earth flyby'),
      pass('jupiter','jupiter','2000-12-30T10:04',360,36000,'Even at nearly ten million kilometres, Jupiter bends Cassini’s path towards Saturn.'),
      pass('saturn','saturn','2004-07-01T02:38',2,600,'Cassini brakes to enter orbit around Saturn.','Saturn arrival')
    ]},
  {id:'ulysses',title:'Ulysses over the Sun’s poles',speed:2592000,end:'1996-01-01T00:00',
    note:'Jupiter’s gravity tips the orbit out of the plane of the planets. Ulysses passes first below the Sun, then above it.',
    bodies:['sun','earth','jupiter'],
    stages:[pass('jupiter','jupiter','1992-02-08T12:01',14,1800,'Jupiter sends Ulysses steeply south of the plane of Earth’s orbit.')]},
  {id:'horizons',title:'New Horizons races to Pluto',speed:8640000,end:'2015-08-01T00:00',
    note:'A boost from Jupiter cuts about three years off the journey to Pluto.',
    bodies:['sun','earth','jupiter','pluto'],
    stages:[
      pass('jupiter','jupiter','2007-02-28T05:44',100,18000,'New Horizons gains about 4 km/s relative to the Sun during this encounter.'),
      pass('pluto','pluto','2015-07-14T11:49',.85,60,'After more than nine years in flight, New Horizons sweeps past Pluto in minutes.')
    ]},
  {id:'parker',title:'Parker Solar Probe’s journey inwards',speed:2592000,end:'2024-12-26T00:00',
    note:'Seven Venus flybys reduce the probe’s orbital energy. Each new orbit brings it closer to the Sun.',
    bodies:['sun','venus','earth'],
    stages:[...['2018-10-03T08:44','2019-12-26T18:15','2020-07-11T03:24','2021-02-20T20:06','2021-10-16T09:31','2023-08-21T12:03','2024-11-06T18:44']
      .map((date,i)=>pass('venus'+(i+1),'venus',date,.62,60,'Venus bends the path. The spacecraft leaves with less energy in its orbit around the Sun.','Venus pass '+(i+1))),
      pass('sun','sun','2024-12-24T11:41',21,3600,'At its closest approach, Parker reaches about 192 km/s relative to the Sun.','Closest to the Sun')
    ]}
]
const flights=[moonFlight,...voyages]
for(const f of voyages){
  const t=byId[f.id].start
  f.range=[t,stamp(f.end)]
  f.stages.unshift({key:'departure',label:'Departure',id:'earth',range:[t,t+hour*(f.id==='ulysses'?12:3)],speed:f.id==='ulysses'?1800:600,
    note:'The track starts on launch day, after the rocket has put the spacecraft on its escape trajectory.'})
}

export const flightRows=flights.map(f=>[f===moonFlight?f.id:f.id+'Flight',f.title,toDate(f.range[0]).toISOString().slice(0,-1),'journey'])
export function flightProgramme(row){
  const f=flights[flightRows.findIndex(r=>r[0]===row[0])]
  const [key,title]=row,[start,end]=f.range
  const common={range:f.range,journey:f.id,id:f.bodies[0],ids:f.bodies,note:f.note,
    stops:f.stages.slice(1).map(s=>[s.label,s.closest||s.range[0]])}
  const views=[{...common,key:'flight',label:'Whole flight'},
    {...common,key:'angle',label:f.id==='ulysses'?'From above':'At an angle'},
    ...f.stages.map(s=>({...s,journey:f.id,ids:[s.id],local:true}))]
  return {key,title,row,journey:f.id,time:start,span:(end-start)*43200,speed:f.speed,views}
}
export function flightPosition(v,t){
  if(v.journey==='apollo11'){
    const p=vector(...apolloPosition(t))
    if(v.id==='moon')p.sub(positionAt(byId.moon,t).sub(positionAt(byId.earth,t)))
    return p
  }
  const pos=positionAt(byId[v.journey],t)
  if(v.id!=='sun')pos.sub(positionAt(byId[v.id],t))
  return pos
}
function sampleTimes(v){
  const [a,b]=v.range
  const times=[a,b]
  if(v.journey==='apollo11'){
    for(const t of apolloTimes)if(t>a&&t<b)times.push(t)
  }else if(!v.local){
    // Include each knot, particularly the tight turns at encounters.
    for(const [sec] of tracks[v.journey]){
      const t=2451545+sec/86400
      const jd=t+(sec/86400-dynamicalDays(t))
      if(jd>a&&jd<b)times.push(jd)
    }
  }
  const n=v.local?640:1600
  for(let i=1;i<n;i++)times.push(a+i*(b-a)/n)
  return times.sort((x,y)=>x-y)
}
function fitFlight(cam,v,back){
  back.normalize()
  cam.az=Math.atan2(back.y,back.x)
  cam.el=Math.asin(back.z)
  const right=north.clone().cross(back).normalize(),up=back.clone().cross(right)
  const r=byId[v.id].r*(v.id==='saturn'?2.32:1)
  let l=-r,b=-r,a=r,t=r
  const points=v.journey==='apollo11'&&!v.local?v.track.concat(Array.from({length:25},(_,i)=>{
    const t=v.range[0]+(v.range[1]-v.range[0])*i/24
    return positionAt(byId.moon,t).sub(positionAt(byId.earth,t))
  })):v.track
  for(const point of points){
    const x=point.dot(right),y=point.dot(up)
    l=Math.min(l,x);a=Math.max(a,x);b=Math.min(b,y);t=Math.max(t,y)
  }
  v.origin.copy(right).multiplyScalar((l+a)/2).addScaledVector(up,(b+t)/2)
  const sx=cam.focal/(cam.w*.367),sy=cam.focal/(cam.h*.337)
  let dist=Math.max((a-l)/2*sx,(t-b)/2*sy)+r
  for(const p of points){
    const q=p.clone().sub(v.origin)
    dist=Math.max(dist,q.dot(back)+Math.max(Math.abs(q.dot(right))*sx,Math.abs(q.dot(up))*sy))
  }
  cam.goal=cam.dist=dist
}
export function frameFlight(cam){
  const v=cam.chart,times=v.times=sampleTimes(v)
  const path=v.track=times.map(t=>flightPosition(v,t))
  const middle=path[Math.floor(path.length/2)]
  v.passes=(v.stops||[]).map(([name,jd])=>({
    text:name+' · '+toDate(jd).getUTCFullYear(),position:flightPosition(v,jd),jd
  }))
  if(!v.local&&v.journey==='apollo11'){
    v.passes=v.passes.slice(0,3).filter((_,i)=>i!==1)
    v.passes[0].text='Lunar arrival · 19 July'
    v.passes[1].text='Departure · 22 July'
  }
  let back=vector(.002,-.05,1)
  if(v.local){
    // View the encounter face-on. The radius and a short chord fix the
    // plane even when the velocity changes rapidly near a planet.
    const [a,b]=v.range
    const t=v.closest||a+(b-a)*(v.key==='launch'?.07:.45)
    const dt=(b-a)*.002
    back=flightPosition(v,t).cross(flightPosition(v,t+dt).sub(flightPosition(v,t-dt)))
    if(back.dot(byId[v.id].pos)>0)back.negate()
    if(back.lengthSq()<1e-10)back.copy(north)
    back.normalize().add(vector(.001,0,0))
  }else if(v.journey==='ulysses'&&v.key==='flight'){
    back=path.slice(-1)[0].clone().cross(path[Math.floor(path.length*.4)]).normalize()
    if(back.z<0)back.negate()
  }else if(v.key==='angle'&&v.journey!=='ulysses'){
    back=middle.clone().normalize().cross(north).normalize()
    back.z=.45
  }else{
    // Keep the long axis of the journey along the long screen dimension.
    const axis=path.at(-1).clone().sub(path[0])
    if(v.journey==='apollo11'){
      const moon=t=>positionAt(byId.moon,t).sub(positionAt(byId.earth,t))
      axis.copy(moon(v.range[1])).sub(moon(v.range[0]))
    }
    axis.z=0
    if(cam.w>cam.h)axis.cross(north)
    axis.normalize().multiplyScalar(.065)
    back.set(axis.x,axis.y,1)
  }
  fitFlight(cam,v,back)
}
export function advanceFlight(v,t){
  v.now=t
  let lo=0,hi=v.times.length-1
  while(hi-lo>1){
    const i=(lo+hi)>>1
    if(t<v.times[i])hi=i
    else lo=i
  }
  v.index=lo
  v.marker=flightPosition(v,t)
  const [a,b]=v.range,u=Math.max(a,t-10/86400),w=Math.min(b,t+10/86400)
  const speed=flightPosition(v,w).distanceTo(flightPosition(v,u))/((w-u)*86400)
  const from=byId[v.id].name
  if(v.journey==='apollo11')return 'Reconstruction · '+km(v.marker.length(),3)+' from '+(v.id==='moon'?'the ':'')+from+'’s centre'
  const speedText=Number(speed.toPrecision(3))+' km/s'
  const next=v.stops?.find(([,time])=>time>t)
  if(next)return 'Next · '+next[0]+' · '+speedText+' relative to the Sun'
  return km(v.marker.length(),3)+' from '+(v.id==='sun'?'the ':'')+from+'’s centre · '+speedText
}
