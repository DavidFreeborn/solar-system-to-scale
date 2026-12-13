import {AU,DEG,byId,north,positionAt,toJD,vector} from './space.js'
import {eclipseSite} from './eclipse.js'
import {flightProgramme,frameFlight} from './flights.js'

const minute=60,hour=3600,day=86400
// Half-width of the time window, optional second target and suggested speed.
// Flight paths are expressed relative to the moving encounter body.
const encounters={
  pioneer:[6*hour,'io',600],
  saturn79:[4*hour,'dione',600],
  io79:[3*hour,'io',600],
  uranus86:[2*hour,'miranda',60],
  neptune89:[4*hour,'triton',600],
  gaspra91:[10*minute,null,10],
  ida93:[10*minute,null,10],
  cassini04:[3*hour,'titan',600],
  lutetia10:[12*minute,null,10],
  vesta11:[2*day,null,3600],
  pluto15:[45*minute,'charon',60],
  charon15:[45*minute,'pluto',60],
  juno16:[3*hour,'ganymede',600],
  parker24:[day,null,3600]
}
const sight=(key,label,from,id,angle,note,extra={})=>({key,label,from,id,angle,note,...extra})
const chart=(key,label,id,ids,note,extra={})=>({key,label,id,ids,note,...extra})
const coord=(x,a,b)=>Math.abs(x).toFixed(2)+'°'+(x<0?b:a)
export function programme(row){
  const [key,title,date,id,from,angle]=row
  if(id==='journey')return flightProgramme(row)
  const time=toJD(Date.parse(date+'Z'))
  const parts=(span,speed,...views)=>({key,title,row,time,span,speed,views})
  if(id==='earth'){
    const site=eclipseSite(key)
    const location=site.region+' · '+coord(site.latitude,'N','S')+' '+coord(site.longitude,'E','W')
    return parts((key==='spain'?25:100)*minute,60,
      {key:'shadow',label:'Shadow on Earth',id,note:'The dark centre of the Moon’s shadow marks the path of totality.'},
      sight('ground','From Earth','earth','sun',1.28,location,{site,speed:10}),
      sight('moon','From the Moon','moon','earth',2.95,'From the Moon, the shadow moves across the sunlit side of Earth.'),
      ...shadowAngles('moon','earth'))
  }
  if(id==='moon'){
    return parts(3.5*hour,600,
      sight('earth','From Earth','earth','moon',.91,'Sunlight filtered through Earth’s atmosphere reaches the eclipsed Moon.'),
      chart('shadow','Moon’s path','moon',['moon'],'Gold outlines Earth’s full shadow. Blue marks the outer edge of partial shade.',{crossing:true}),
      sight('moon','From the Moon','moon','earth',3.4,'Earth hides the Sun. The red rim represents sunlight passing through our atmosphere.',{rim:true}),
      ...shadowAngles('earth','moon'))
  }
  if(key==='conjunction'){
    return parts(20*hour,3600,
      sight('pair','From Earth',from,id,.22,'Jupiter and Saturn appear close together in Earth’s sky.',{midpoint:'saturn'}),
      sight('jupiter','Jupiter',from,'jupiter',.024,'A telescopic view of Jupiter from Earth.'),
      sight('saturn','Saturn',from,'saturn',.021,'A telescopic view of Saturn and its rings from Earth.'),
      chart('alignment','Orbits','sun',['sun','earth','jupiter','saturn'],'The two planets lie in nearly the same direction from Earth.',{extent:10.8*AU,rays:[['earth','jupiter'],['earth','saturn']]}))
  }
  if(from==='earth'){
    const planet=key.startsWith('venus')?'venus':'mercury',name=byId[planet].name
    return parts((key==='mercury19'?3:4)*hour,600,
      sight('transit','From Earth',from,id,angle,'Look for the small black disc of '+name+' crossing the Sun.'),
      sight('detail',name+' close-up',from,planet,planet==='venus'?.078:.019,'The telescope follows '+name+' across the face of the Sun.'),
      chart('alignment','Orbits','sun',['sun',planet,'earth'],name+' passes between Earth and the Sun.',{extent:1.12*AU,rays:[['earth','sun']]}))
  }
  if(id==='halley-orbit'){
    const core='Halley’s nucleus is only about 15 km long. The model omits its gas and dust.'
    return parts(95*day,86400,
      chart('orbit','Full orbit',id,['sun','earth','halley','jupiter','neptune'],'Halley spends most of each orbit far from the Sun.'),
      chart('inner','Near the Sun','sun',['sun','earth','venus','mercury','mars','halley'],'The comet speeds up as it approaches the Sun.',{extent:2.2*AU}),
      {key:'nucleus',label:'Nucleus',id:'halley',note:core,speed:600})
  }
  const [span,sibling,pace]=encounters[key]
  const craft=byId[from].name,body=byId[id].name
  const target=object=>object==='titan'&&key==='cassini04'?
    sight('titan','Titan',from,object,0,'From Cassini, watch Saturn’s rings pass in front of Titan.',{trackSize:true,speed:60}):
    sight(object,byId[object].name,from,object,object===id?angle:0,
    byId[object].name+' as seen from '+craft+'.',{trackSize:true})
  const path=chart('path','Flight path',id,[id,from],craft+'’s path relative to '+body+'. The marker shows its position now.',{probe:from})
  const probe={key:'spacecraft',label:'Spacecraft',id:from,note:craft+' · The orientation and instrument positions are illustrative.'}
  return parts(span,pace,target(id),...(sibling?[target(sibling)]:[]),path,probe)
}

function shadowAngles(source,receiver){
  const bodies=['earth','moon','sun']
  const name=receiver==='earth'?'Earth':'the Moon'
  const shadow=source==='moon'?'The Moon’s shadow falls on Earth.':'The Moon passes through Earth’s shadow.'
  return [
    chart('behind','Behind '+name,receiver,bodies,shadow+' Gold outlines full shadow and blue outlines partial shade.',{eclipse:source,angleView:'behind'}),
    chart('limb','Horizon',receiver,bodies,'Look past the night side of '+name+' towards the Sun.',{eclipse:source,angleView:'limb'}),
    chart('alignment','Side view','earth',bodies,'Gold marks full shadow. Blue marks the outer edge of partial shade.',{eclipse:source})
  ]
}

export function eventHash(p,v){
  return '#event/'+p.key+(v===p.views[0]?'':'/'+v.key)
}

// The path and markers refer to the same instant in the target frame.
// Use dense sampling near a flyby, independent of the orbital guide cache.
export function encounterTrack(p,v){
  const craft=byId[v.probe],target=byId[v.id]
  const samples=[]
  for(let i=-240;i<=240;i++){
    const t=p.time+i*p.span/(day*240)
    samples.push(positionAt(craft,t).sub(positionAt(target,t)))
  }
  return samples
}
function orient(cam,back){
  back.normalize()
  cam.az=Math.atan2(back.y,back.x)
  cam.el=Math.asin(back.z)
}
// Compose the two perspective views by choosing rays in the camera frame.
// The offset is a displacement of the orbit pivot. All three bodies and
// both shadow cones remain at their simultaneous, physical positions.
export function shadowCamera(cam){
  const {w,h,focal,chart:v}=cam
  const near=v.angleView==='limb',body=byId[v.id]
  const tall=h>w
  const sx=Math.min(.52,(tall?.24:.32)*w/focal)
  const sy=Math.min(.44,(tall?.26:.15)*h/focal)
  const latitude=Math.atan(sy)
  const longitude=Math.atan(sx*Math.cos(latitude))
  const axis=body.pos.clone().normalize().applyAxisAngle(north,-longitude)
  const right=north.clone().cross(axis).normalize()
  const back=axis.applyAxisAngle(right,-latitude)
  const up=back.clone().cross(right)
  orient(cam,back)
  const depth=near?body.r*2.05:body.id==='moon'?155000:72000
  const x=near?Math.min(tall?.19:.32,.37*w/focal):Math.min(.44,.256*w/focal)
  const y=near?Math.min(tall?.32:.21,.37*h/focal):Math.min(.38,(tall?.21:.14)*h/focal)
  v.origin.copy(right).multiplyScalar(-x*depth).addScaledVector(up,y*depth)
  cam.dist=cam.goal=depth
}
export function frameChart(cam,p,v){
  const chart=cam.chart={...v,ids:new Set(v.ids),origin:vector()}
  const target=byId[v.id]
  if(v.journey)return frameFlight(cam)
  let extent=v.extent
  if(v.eclipse){
    if(v.angleView)return shadowCamera(cam)
    const axis=byId.earth.pos.clone().normalize()
    // The observer looks perpendicular to the Sun–Earth line. Keep
    // sunlight travelling to the right and the ecliptic pole above.
    orient(cam,axis.cross(north))
    chart.origin.copy(byId.moon.pos).sub(byId.earth.pos).multiplyScalar(.5)
    extent=chart.origin.length()*1.34
    // Fill the horizontal span on wide displays. At very wide ratios
    // keep enough distance for the orbit camera and its near side.
    extent/=Math.min(2.65,Math.max(1,cam.w/cam.h))
  }else if(v.crossing){
    chart.crossingPath=[]
    for(let i=-120;i<=120;i++){
      const t=p.time+i*p.span/(day*120)
      const e=positionAt(byId.earth,t)
      const r=positionAt(byId.moon,t).sub(e)
      const axis=e.normalize()
      const horizontal=north.clone().cross(axis).normalize()
      chart.crossingPath.push([r.dot(horizontal),r.dot(axis.cross(horizontal))])
    }
    orient(cam,byId.earth.pos.clone().negate())
    updateShadowCentre(chart)
    extent=10100
  }else if(v.probe){
    const track=chart.track=encounterTrack(p,v)
    const a=track[0],b=track.at(-1)
    const normal=track[240].clone().cross(b.clone().sub(a))
    if(normal.lengthSq()<1e-9)normal.copy(north)
    if(normal.dot(target.pos)>0)normal.negate()
    orient(cam,normal)
    const lo=vector(),hi=vector()
    for(const pt of track){lo.min(pt);hi.max(pt)}
    chart.origin.addVectors(lo,hi).multiplyScalar(.5)
    extent=Math.max(...[...track,vector()].map(pt=>pt.distanceTo(chart.origin)))+target.r*1.3
  }else if(v.extent){
    orient(cam,vector(0,-.25,1))
  }
  if(extent){
    cam.dist=cam.goal=extent*4.4
  }
}

// Centre the view on the shadow in the plane through the Moon. The
// Earth–Moon vector is simultaneous here, unlike the telescope view.
export function updateShadowCentre(v){
  const axis=byId.earth.pos.clone().normalize()
  const moon=byId.moon.rel
  v.depth=moon.dot(axis)
  v.origin.copy(axis).multiplyScalar(v.depth).sub(moon)
}

export function apparentField(observer,target,margin=1.68){
  return Math.min(148,2*margin*Math.asin(Math.min(1,target.r/observer.pos.distanceTo(target.pos)))/DEG)
}
