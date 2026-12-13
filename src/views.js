import * as T from 'three'
import {sun,byId,all,major,relative,frame,north,vector,clamp,bar,AU,DEG} from './space.js'
import {barycentricOffset} from './moons.js'
import {linesIn,wildExtentAU} from './paths.js'
import {ranges} from './rings.js'
import {eclipseLabels} from './eclipseLabels.js'
import {flightMarker,flybyDates} from './flightMarker.js'

const local={
  earth:['Earth & Moon',420000,36000],mars:['Mars & moons',24500,1800],
  jupiter:['Jupiter & moons',1990000,10800],saturn:['Saturn & moons',3900000,10800],
  uranus:['Uranus & moons',610000,10800],neptune:['Neptune & moons',375000,7200],
  pluto:['Pluto & moons',70500,18000]
}
export const views={
  comets:{name:'Comets',body:sun,extent:8.7*AU,speed:864000},
  belt:{name:'Asteroid belt',body:sun,extent:6.4*AU,speed:864000},
  'pluto-charon':{name:'Pluto & Charon',body:byId.pluto,extent:20700,speed:1800},
  probes:{name:'Deep space probes',body:sun,extent:192*AU,speed:8640000},
  system:{name:'Solar System',body:sun,extent:32*AU,speed:864000},
  inner:{name:'Inner planets',body:sun,extent:1.81*AU,speed:86400},
  outer:{name:'Beyond Neptune',body:sun,extent:104*AU,speed:8640000},
  satellites:{name:'Earth satellites',body:byId.earth,extent:10100,speed:60}
}
for(const [id,[name,extent,speed]] of Object.entries(local))views[id+'-moons']={body:byId[id],name,extent,speed}
for(const b of all)views[b.id]={name:b.name,body:b,speed:b.kind==='craft'?1:b.kind==='moon'?600:b===sun?3600:60}
export const short=b=>({iss:'ISS',hubble:'Hubble',chandra:'Chandra',webb:'Webb',parker:'Parker',comet:'Comet 67P'})[b.id]||b.name
for(const b of all){
  if(b===sun)continue
  const name=short(b)
  views[b.id+'-orbit']={name:b.mission?name+' flight':b.id==='halley'?'Orbit of Halley’s Comet':name+' orbit',body:byId[b.parent],target:b,extent:b.mission?b.a*1.1:b.a*(1+(b.e||.08))*1.08,
    speed:b.mission?86400:b.kind==='craft'?(b.id==='chandra'?3600:60):b.period<3?1800:b.period<60?10800:b.period<900?86400:8640000}
}
const ringRatio=b=>['saturn','haumea'].includes(b.id)?ranges[b.id].at(-1)[1]/b.r:1
const fit=b=>b.mission?1.28:b.minor?1.12:ringRatio(b)>1?ringRatio(b)*.89:({iss:1.14,hubble:1.24,chandra:1.16,pan:1.55,atlas:1.7,prometheus:1.8,pandora:1.54,epimetheus:1.37,janus:1.3,amalthea:1.58,thebe:1.23,hyperion:1.32,nix:1.47,hydra:1.48,phobos:1.28,deimos:1.35,proteus:1.16,larissa:1.16,mimas:1.05,vesta:1.14,bennu:1.13,phoebe:1.14,comet:1.09,itokawa:1.07,arrokoth:1.04})[b.id]||1
// Target-to-camera directions in body axes, chosen from mapped coverage.
export const detailedSides={
  ...Object.fromEntries(['miranda','ariel','umbriel','titania','oberon'].map(id=>[id,[.22,1,.08]])),
  triton:[.32,-.5,1],pluto:[-1,.36,.1],charon:[1,.34,.08],
  wild:[-.48,.877,0],tempel:[.625,.66,-.415],hartley:[-.2,.71,.675],halley:[.8,.12,-.59],
  arrokoth:[.08,-.985,-.15],ida:[-.31,.38,-.87],mathilde:[.3,.32,-.9],gaspra:[.1,.82,-.56],
  lutetia:[.42,.9,-.11],comet:[-.22,.16,-.96],itokawa:[.12,.38,.92]
}
function pose(view,jd){
  const {body:b,extent}=view
  const d=vector()
  if(extent){
    if(view.target?.id==='halley')d.copy(view.target.rel).cross(relative(view.target,jd+.2))
    else if(view===views['pluto-charon'])d.copy(byId.charon.rel).cross(relative(byId.charon,jd+.02))
    else if(b===sun)d.set(.25,-.79,.8)
    else if(view===views.satellites){
      const a=byId.iss.rel.clone().normalize(),c=byId.hubble.rel.clone().normalize()
      d.copy(a).add(c).addScaledVector(a.clone().cross(c).normalize(),.8)
    }
    else if(view.target){
      const t=view.target
      d.copy(t.rel).cross(relative(t,jd+t.period*.003)).normalize()
      if(d.z<0)d.negate()
      d.addScaledVector(t.rel.clone().normalize(),.085)
    }
    else{
      const pole=vector(0,1).applyQuaternion(frame(b,jd))
      if(pole.z<0)pole.negate()
      d.copy(pole).multiplyScalar(1.65).add(vector(.4,-.77,.12))
    }
  }else if(b===sun)d.set(.36,-1,.16)
  else{
    const l=b.pos.clone().negate().normalize()
    d.copy(l).applyAxisAngle(north,b.id==='earth'?1.04:.7)
    d.z+=.18
    if(['haumea','saturn','uranus'].includes(b.id)){
      const pole=vector(0,1).applyQuaternion(frame(b,jd))
      d.addScaledVector(pole,(pole.dot(l)<0?-.41:.41)-d.dot(pole))
    }
    // Bias the opening angle towards coverage while retaining at least
    // 70% of the apparent illuminated disc. Never change the Sun or date.
    if(detailedSides[b.id]){
      const face=vector(...detailedSides[b.id]).normalize().applyQuaternion(frame(b,jd))
      const cos=clamp(l.dot(face),-1,1)
      const angle=Math.min(1.13,.82*Math.acos(cos))
      const side=face.addScaledVector(l,-cos)
      if(side.lengthSq()>.0001)d.copy(l).multiplyScalar(Math.cos(angle)).addScaledVector(side.normalize(),Math.sin(angle))
    }
    if(b.mission){
      // Avoid foreshortening long arrays in the initial instrument view.
      d.copy(vector(.42,.51,.75).applyQuaternion(frame(b,jd)))
    }
    if(!b.mission&&(b.kind==='craft'||b.kind==='moon')){
      // Avoid passing through the parent on approach.
      const out=b.rel.clone().normalize()
      const component=out.dot(d)
      if(component<.15 && (b.kind==='craft'||(component<0&&d.clone().normalize().cross(out).length()*b.rel.length()<byId[b.parent].r*1.5))){
        d.addScaledVector(out,.15-component)
      }
    }
  }
  d.normalize()
  return {az:Math.atan2(d.y,d.x),el:Math.asin(d.z)}
}
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t*t*(3-2*t)
const logmix=(a,b,t)=>Math.exp(mix(Math.log(a),Math.log(b),t))
const wildExtent=jd=>wildExtentAU(jd)*AU||views['wild-orbit'].extent
export class Camera{
  constructor(){
    this.camera=new T.PerspectiveCamera(36,1,.00001,1e13)
    this.camera.up.copy(north)
    this.pan=vector()
    this.w=this.h=1
    this.motion=matchMedia('(prefers-reduced-motion: reduce)')
  }
  resize(w,h){
    this.w=w;this.h=h
    this.focal=(this.lens||1.68)*Math.min(w,h)
    this.camera.aspect=w/h
    this.camera.fov=2*Math.atan(.5*h/this.focal)/DEG
    this.camera.updateProjectionMatrix()
  }
  go(id,jd,instant=false){
    this.chart=this.sitePos=this.midpoint=null
    if(this.free||this.observer)instant=true
    this.free=false;this.observer=null;this.hiddenHost=null;this.lens=0;this.resize(this.w,this.h)
    const view=views[id], {body:b,extent}=view
    const {az,el}=pose(view,jd)
    const aspect=this.w/this.h
    const fitOrbit=b===sun?clamp(4.44/aspect,3.38,4.44):4.42
    this.orbitExtent=id==='wild-orbit'?wildExtent(jd):extent
    const dist=extent?this.orbitExtent*fitOrbit:b.r*Math.hypot(1,fit(b)*4.97)
    if(this.b&&!instant&&!this.motion.matches){
      const delta=this.b.pos.clone().add(this.pan).sub(b.pos)
      const peak=Math.max(this.dist,dist,delta.length()*2.35)
      const a=Math.log(peak/this.dist), c=Math.log(peak/dist)
      const duration=clamp(410+43*(a+c),420,1850)
      this.flight={start:performance.now(),duration,delta,old:this.b,pan:this.pan.clone(),peak,split:(a+.1)/(a+c+.2),from:this.dist,
        az:this.az,el:this.el,endAz:this.az+Math.atan2(Math.sin(az-this.az),Math.cos(az-this.az)),endEl:el}
    }else{
      this.flight=null
      this.az=az;this.el=el;this.dist=dist
    }
    this.pan.set(0,0,0)
    this.id=id;this.b=b;this.goal=dist
  }
  stop(){
    if(this.flight){
      this.az=this.flight.endAz;this.el=this.flight.endEl
      this.flight=null;this.dist=this.goal;this.pan.set(0,0,0)
    }
  }
  detach(){
    if(this.free)return
    this.chart=this.sitePos=this.midpoint=null
    this.flight=null
    this.free=true
    this.anchor=this.origin.clone()
    this.hiddenHost=this.observer
    this.observer=null
    this.goal=this.dist
    this.hover=null
    this.pan.set(0,0,0)
  }
  observe(from,to,angle){
    this.chart=this.sitePos=this.midpoint=null
    this.free=false;this.flight=null;this.observer=from
    this.b=to;this.id=to.id;this.pan.set(0,0,0)
    this.azOffset=this.elOffset=0
    this.lens=.5/Math.tan(angle*DEG*.5)
    this.resize(this.w,this.h)
  }
  slide(x,y,z){
    if(!this.free)this.detach()
    this.anchor.add(vector(x,y,z).applyQuaternion(this.camera.quaternion).multiplyScalar(this.dist))
    if(z>0)this.dist=this.goal=Math.min(this.dist*(1+z),1.3e11)
  }
  turn(x,y){
    this.stop()
    if(this.observer||this.free){
      const dx=x/this.focal,dy=-y/this.focal
      if(this.observer){this.azOffset+=dx;this.elOffset+=dy}
      else {this.az+=dx;this.el=clamp(this.el+dy,-1.569,1.569)}
      return
    }
    this.az-=x*4.1/Math.min(this.h,this.w)
    this.el=clamp(this.el+y*4.1/Math.min(this.h,this.w),-1.569,1.569)
  }
  shift(x,y){
    this.stop()
    if(this.free||this.observer)return this.slide(-x/this.focal,y/this.focal,0)
    this.pan.add(vector(-x,y,0).applyQuaternion(this.camera.quaternion).multiplyScalar(this.dist/this.focal))
  }
  zoom(factor){
    this.stop()
    if(this.observer){
      // A fixed observing site has an optical field of view.
      this.lens=clamp(this.lens/factor,.45,1e6)
      this.resize(this.w,this.h);return
    }
    if(this.free){
      // Unwind a telescope's zoom before backing away in real kilometres.
      if(this.lens>1.68&&factor>1){
        const used=Math.min(factor,this.lens/1.68)
        this.lens/=used;factor/=used
        this.resize(this.w,this.h)
      }
      this.goal=clamp(this.goal*factor,1e-5,1.3e11)
      return
    }
    this.goal=clamp(this.goal*factor,this.b.r*Math.max(1.055,fit(this.b)*1.1/(ringRatio(this.b)>1?1.9:1),1.04*(this.b.eq||0)/this.b.r),1.3e11)
    if(this.motion.matches)this.dist=this.goal
  }
  move(now,elapsed,jd){
    const oldDistance=this.dist
    if(this.id==='wild-orbit'&&!this.free&&!this.observer){
      // Preserve the user's zoom factor when scrubbing across the flyby.
      const extent=wildExtent(jd)
      if(this.orbitExtent!==extent){
        this.goal=clamp(this.goal*extent/this.orbitExtent,1.055*sun.r,1.3e11)
        this.orbitExtent=extent
      }
    }
    const f=this.flight
    if(f){
      const x=clamp((now-f.start)/f.duration,0,1)
      const t=smooth(x)
      this.az=mix(f.az,f.endAz,t);this.el=mix(f.el,f.endEl,t)
      this.dist=t<f.split?logmix(f.from,f.peak,t/f.split):logmix(f.peak,this.goal,(t-f.split)/(1-f.split))
      const depart=t<f.split?this.dist/f.peak:1
      const arrive=t>f.split?this.dist/f.peak:1
      const drift=f.old.pos.clone().add(f.pan).sub(this.b.pos)
      this.pan.copy(drift).multiplyScalar((1-t)*arrive+t*(1-depart))
      if(x>=1){this.flight=null;this.pan.set(0,0,0);this.dist=this.goal}
    }else{
      this.dist=this.motion.matches?this.goal:logmix(this.dist,this.goal,1-Math.exp(-elapsed/72))
      if(Math.abs(Math.log(this.dist/this.goal))<.0001)this.dist=this.goal
    }
    if(this.observer){
      const eye=this.sitePos||this.observer.pos
      const d=eye.clone().sub(this.b.pos)
      if(this.midpoint){
        const range=d.length()
        d.normalize().add(eye.clone().sub(this.midpoint.pos).normalize()).normalize().multiplyScalar(range)
      }
      this.dist=this.goal=Math.max(.000001,d.length())
      this.az=Math.atan2(d.y,d.x)+this.azOffset
      this.el=clamp(Math.asin(d.z/this.dist)+this.elOffset,-1.570796,1.570796)
    }
    const ct=Math.cos(this.el)
    const dir=vector(ct*Math.cos(this.az),ct*Math.sin(this.az),Math.sin(this.el))
    if(this.free)this.anchor.addScaledVector(dir,this.dist-oldDistance)
    this.origin=this.free?this.anchor.clone():this.observer?(this.sitePos||this.observer.pos).clone():this.b.pos.clone().add(this.pan).addScaledVector(dir,this.dist)
    if(this.chart)this.origin.add(this.chart.origin)
    if((this.id==='pluto-charon'||this.id==='pluto-moons')&&!this.free){
      this.centre=this.b.pos.clone().sub(vector(...barycentricOffset('pluto',jd)))
      this.origin.add(this.centre).sub(this.b.pos)
    }
    this.camera.lookAt(dir.negate())
    this.camera.updateMatrixWorld()
    this.forward=dir
    this.scale=bar(this.dist/this.focal,this.w<570?88:137)
    if(this.observer){
      const degrees=2*Math.atan(this.scale.px/(2*this.focal))/DEG
      const [mag,suffix]=degrees>=1?[1,'°']:degrees>=1/60?[60,'′']:[3600,'″']
      this.scale.text=Number((degrees*mag).toPrecision(3))+suffix
    }
    // A detached camera has no selected object, highlight or inherited orbit.
    this.ppu=this.focal/this.dist
    this.moving=!!this.flight||this.goal!==this.dist
    for(const b of all)b.screen=this.project(b)
  }
  project(b){
    const delta=b.pos.clone().sub(this.origin)
    const z=this.forward.dot(delta)
    const p=delta.clone().divideScalar(this.dist).project(this.camera)
    const x=(p.x+1)*this.w*.5,y=(1-p.y)*this.h*.5
    const r=this.focal*b.r/Math.max(z,b.r)
    const bound=r*3+5
    const visible=!b.missing&&b!==this.observer&&!(this.free&&this.hiddenHost===b&&delta.length()<b.r)&&z>0&&x>-bound&&y>-bound&&x<this.w+bound&&y<this.h+bound
    return {x,y,r,z,visible,distance:delta.length()}
  }
}
const majorMoon=new Set('moon phobos deimos io europa ganymede callisto mimas enceladus tethys dione rhea titan iapetus triton proteus miranda ariel umbriel titania oberon charon'.split(' '))
const pairIds=['pluto','charon']
export const groupOf=b=>b.id==='ceres'?'asteroid':b.kind==='craft'?b.mission?'probe':'satellite':
  ['moon','comet','asteroid'].includes(b.kind)?b.kind:'planet'
const notable=new Set(['ceres','vesta','pallas','psyche','hygiea'])
const priority=b=>b===sun?0:major.includes(b.id)||b.id==='pluto'?1:majorMoon.has(b.id)?2:
  b.kind==='craft'||notable.has(b.id)||b.kind==='comet'?3:4
const projected=(b,cam)=>b.a*cam.focal/Math.max(byId[b.parent].screen.z,b.a*.01)
function eligible(b,cam,layer,orbit=false){
  const view=views[cam.id],kind=groupOf(b),primary=byId[b.parent]
  if(b.missing||!layer[kind])return false
  if(cam.chart)return cam.chart.ids.has(b.id)&&(!orbit||(!cam.chart.crossing&&!cam.chart.eclipse&&!cam.chart.probe&&!cam.chart.local))
  if(cam.id==='pluto-charon'&&!cam.free)return pairIds.includes(b.id)
  if(!cam.free&&(b===cam.b||view.target===b))return true
  if(cam.observer)return b!==cam.observer&&(b.screen.r>.45||major.includes(b.id)||b===sun)
  if(b===sun)return cam.dist>1e7||cam.free
  if(kind==='satellite'||kind==='moon'){
    const span=projected(b,cam)
    if(orbit)return span>1.5
    const gap=Math.hypot(primary.screen.x-b.screen.x,primary.screen.y-b.screen.y)
    if(span<5||gap<5&&b.screen.r<.5)return false
    if(kind==='satellite')return true
    return majorMoon.has(b.id)||b.screen.r>.6||span>75||layer.explicit('moon')
  }
  if(!cam.free&&!view.extent&&cam.dist<cam.b.r*14&&!cam.pan.lengthSq())return false
  if(cam.dist<.01*AU&&!cam.free)return cam.b.parent===b.id
  if(b.mission)return true
  if(kind==='asteroid')return cam.id!=='belt'||b.a<6*AU
  if(kind==='comet')return cam.dist>AU*.01&&(orbit||cam.id!=='system'||cam.free||b.id==='halley'||layer.explicit('comet')||cam.dist<38*AU)
  if(!cam.free&&cam.id==='probes'&&!major.includes(b.id))return false
  if(major.includes(b.id))return cam.dist<250*AU||projected(b,cam)>1
  return b.id==='pluto'||cam.id==='outer'||cam.id==='belt'||b.screen.r>=1||layer.explicit('planet')
}
export function paths(scene){
  const draw=linesIn(scene,eligible,groupOf)
  return (cam,jd,on,layer)=>{
    for(const b of all){
      const pair=!cam.free&&(cam.id==='pluto-charon'||cam.id==='pluto-moons')&&pairIds.includes(b.id)
      const active=(!cam.free&&(b===views[cam.id].target||b===cam.b))||pair||cam.hover===b
      draw(b,cam,jd,on,layer,active,pair)
    }
  }
}
const moonGroups=Object.fromEntries(Object.keys(local).map(id=>[id,all.filter(b=>b.parent===id&&majorMoon.has(b.id))]))
export function labels(root,choose,inspect){
  const guide=document.createElement('canvas')
  guide.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  root.append(guide)
  const ctx=guide.getContext('2d')
  const annotations=eclipseLabels(root)
  const items=new Map(),loupes=new Map()
  for(const id of Object.keys(moonGroups)){
    const btn=document.createElement('button')
    btn.className='loupe';btn.hidden=true;btn.dataset.moons=id
    btn.title='Magnify '+(id==='earth'?'Earth and the Moon':byId[id].name+' and its moons')
    btn.setAttribute('aria-label',btn.title)
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4a8 8 0 1 0 4 12A9 9 0 0 1 15 4Z"/><path d="M18 4v6m-3-3h6"/></svg>'
    btn.onclick=()=>inspect(id)
    root.append(btn);loupes.set(id,btn)
  }
  for(const b of all){
    const el=document.createElement('button')
    el.type='button';el.className='target';el.hidden=true
    el.textContent=short(b)
    el.setAttribute('aria-label','Go to '+b.name)
    el.dataset.key=b.id
    el.onclick=()=>choose(b.id)
    root.append(el)
    items.set(b,el)
  }
  const ordered=[...all].sort((a,b)=>priority(a)-priority(b)||b.r-a.r)
  return (cam,on,blocked,layer,eclipse=false,lines={})=>{
    const dpi=Math.min(devicePixelRatio,2)
    if(guide.width!==Math.round(cam.w*dpi)||guide.height!==Math.round(cam.h*dpi)){
      guide.width=Math.round(cam.w*dpi);guide.height=Math.round(cam.h*dpi)
      ctx.scale(dpi,dpi)
    }
    ctx.clearRect(0,0,cam.w,cam.h)
    if(on&&cam.id==='pluto-charon'&&!cam.free){
      const {x,y}=cam.project({pos:cam.centre,r:1})
      ctx.strokeStyle='#f4e2bd';ctx.beginPath()
      ctx.moveTo(x-4,y);ctx.lineTo(x+4,y);ctx.moveTo(x,y-4);ctx.lineTo(x,y+4);ctx.stroke()
    }
    const occupied=[...blocked],v=cam.free?{}:views[cam.id]
    if(cam.chart?.journey)flightMarker(ctx,cam,occupied,on&&layer.probe,lines.on&&lines.probe)
    annotations(ctx,cam,eclipse&&on,layer,occupied)
    if(eclipse)on=false
    for(const btn of loupes.values())btn.hidden=true
    const list=v.target?[v.target,...ordered.filter(b=>b!==v.target)]:ordered
    for(const b of list){
      const el=items.get(b)
      const {x,y,r,visible,z}=b.screen
      if(!on||!visible||!eligible(b,cam,layer)||cam.flight||!cam.free&&!cam.chart&&b===cam.b&&r>28||
         x<1||y<1||x>cam.w-1||y>cam.h-1||
         all.some(c=>c!==b&&c.screen.visible&&c.screen.z>0&&c.screen.z<z&&c.screen.r>2&&Math.hypot(c.screen.x-x,c.screen.y-y)<c.screen.r*.96)){
        el.hidden=true;continue
      }
      if(!b.labelWidth){
        el.hidden=false
        b.labelWidth=el.offsetWidth
      }
      const group=moonGroups[b.id]
      const inset=!cam.chart&&group&&layer.moon&&r<8&&!cam.observer&&group.every(m=>projected(m,cam)<9)
      const w=b.labelWidth+(inset?27:0),h=34
      const dx=r<4?0:r+4
      const priorityTarget=v.target===b||!cam.free&&b===cam.b||major.includes(b.id)||b.kind==='craft'||majorMoon.has(b.id)||b.id==='pluto'||notable.has(b.id)||b.kind==='comet'||cam.id==='belt'
      const crowded=!cam.free&&major.includes(b.id)&&b.parent==='sun'&&b.a<2*AU&&cam.dist>38*AU
      const candidates=crowded?[]:[[x+dx-11,y-h/2],[x-dx-w+11,y-h/2],[x-w/2,y+dx+6],[x-w/2,y-dx-h-6]]
      if(cam.id==='pluto-charon'&&x<cam.w/2)candidates.splice(0,2,candidates[1],candidates[0])
      // Keep the marker anchored on the body when the name moves off the cone.
      const sideView=cam.chart?.eclipse&&candidates.length===4
      if(sideView)candidates.splice(0,4,candidates[3],candidates[2],candidates[0],candidates[1])
      const free=candidates.length
      if(priorityTarget){
        const preferred=crowded?({venus:-1,mercury:1,earth:1,mars:-1})[b.id]:x<cam.w/2?-1:1
        const offsets=[-33,33,0,-66,66,-99,99,-132,132].sort((a,b)=>Math.abs(a-(y-cam.h/2)*3)-Math.abs(b-(y-cam.h/2)*3))
        if(crowded){
          const left=cam.w/2+preferred*Math.min(118,cam.w*.18)-(preferred>0?0:w)
          const top=cam.h/2+(['earth','mars'].includes(b.id)?-1:1)*Math.min(80,cam.h*.16)-h/2
          candidates.push([left,top])
        }
        for(const dy of offsets)for(const dir of [preferred,-preferred])
          candidates.push([x+dir*(dx+Math.min(54,cam.w*.094))-(dir===1?0:w),y+dy-h/2])
      }
      let placed=false
      for(const [i,[left,top]] of candidates.entries()){
        const right=left+w,bottom=top+h
        if(left<1||right>cam.w-1||top<2||bottom>cam.h-1)continue
        if(occupied.some(a=>a.left<right+3&&a.right>left-3&&a.top<bottom-1&&a.bottom>top+1))continue
        const led=i>=free
        const reverse=inset&&(i===1&&!led||led&&x>=left)
        if(led){
          const destX=x<left?left+5:right-5,destY=top+h/2
          ctx.strokeStyle='rgba(181,199,225,.64)'
          ctx.lineWidth=.85;ctx.beginPath()
          ctx.moveTo(x,y);ctx.lineTo(destX,destY);ctx.stroke()
          if(r<4){
            ctx.fillStyle='#e6eefe';ctx.beginPath()
            ctx.arc(x,y,1.8,0,Math.PI*2);ctx.fill()
          }
        }
        if(inset){
          const btn=loupes.get(b.id)
          btn.hidden=false
          btn.style.transform='translate('+(reverse?left:right-27)+'px,'+top+'px)'
        }
        el.style.transform='translate('+(left+(reverse?27:0)).toFixed(2)+'px,'+top.toFixed(2)+'px)'
        const anchor=sideView&&i<4?[3,2,0,1][i]:i
        el.className='target pos'+anchor+(led?' leader':r>4?' resolved':'')+((!cam.free&&b===cam.b||b===v.target)&&cam.id!=='pluto-charon'?' selected':'')
        el.style.setProperty('--color',({sun:'#ffe1a1',mars:'#f3a48d',earth:'#91dcff',jupiter:'#ecd1b1',neptune:'#9dbbff',uranus:'#9df1ff',saturn:'#ffdb91'})[b.id]||'#dedede')
        el.hidden=false
        occupied.push({left,right,top,bottom})
        el.dataset.group=groupOf(b)
        placed=true;break
      }
      if(!placed)el.hidden=true
    }
    if(cam.chart?.passes?.length&&on&&layer.probe&&lines.on&&lines.probe)flybyDates(ctx,cam,occupied)
  }
}

