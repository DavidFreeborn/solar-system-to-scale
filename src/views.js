import * as T from 'three'
import {sun,byId,all,major,relative,frame,north,vector,clamp,bar,AU,DEG} from './space.js'
import {ranges} from './models.js'

const local={
  earth:['Earth & Moon',420000,36000],mars:['Mars & moons',24500,1800],
  jupiter:['Jupiter & moons',1990000,10800],saturn:['Saturn & moons',3900000,10800],
  uranus:['Uranus & moons',610000,10800],neptune:['Neptune & moons',375000,7200],
  pluto:['Pluto & moons',70500,18000]
}
export const views={
  system:{name:'Solar System',body:sun,extent:32*AU,speed:864000},
  inner:{name:'Inner planets',body:sun,extent:1.81*AU,speed:86400},
  outer:{name:'Beyond Neptune',body:sun,extent:104*AU,speed:8640000},
  satellites:{name:'Earth satellites',body:byId.earth,extent:10100,speed:60}
}
for(const [id,[name,extent,speed]] of Object.entries(local))views[id+'-moons']={body:byId[id],name,extent,speed}
for(const b of all)views[b.id]={name:b.name,body:b,speed:b.kind==='craft'?1:b.kind==='moon'?600:b===sun?3600:60}
export const short=b=>({iss:'ISS',hubble:'Hubble',chandra:'Chandra',comet:'Comet 67P'})[b.id]||b.name
for(const b of all){
  if(b===sun)continue
  const name=short(b)
  views[b.id+'-orbit']={name:name+' orbit',body:byId[b.parent],target:b,extent:b.a*(1+(b.e||.08))*1.08,
    speed:b.kind==='craft'?(b.id==='chandra'?3600:60):b.period<3?1800:b.period<60?10800:b.period<900?86400:8640000}
}
const ringRatio=b=>['saturn','haumea'].includes(b.id)?ranges[b.id].at(-1)[1]/b.r:1
const fit=b=>ringRatio(b)>1?ringRatio(b)*.89:({iss:1.14,hubble:1.24,chandra:1.16,pan:1.55,atlas:1.7,prometheus:1.8,pandora:1.54,epimetheus:1.37,janus:1.3,amalthea:1.58,thebe:1.23,hyperion:1.32,nix:1.47,hydra:1.48,phobos:1.28,deimos:1.35,proteus:1.16,larissa:1.16,mimas:1.05,vesta:1.14,bennu:1.13,phoebe:1.14,comet:1.09,itokawa:1.07,arrokoth:1.04})[b.id]||1
function pose(view,jd){
  const {body:b,extent}=view
  const d=vector()
  if(extent){
    if(b===sun)d.set(.25,-.79,.8)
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
    if(b.kind==='craft'||b.kind==='moon'){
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
    this.focal=1.68*Math.min(w,h)
    this.camera.aspect=w/h
    this.camera.fov=2*Math.atan(.5*h/this.focal)/DEG
    this.camera.updateProjectionMatrix()
  }
  go(id,jd,instant=false){
    const view=views[id], {body:b,extent}=view
    const {az,el}=pose(view,jd)
    const aspect=this.w/this.h
    const fitOrbit=b===sun?clamp(4.44/aspect,3.38,4.44):4.42
    const dist=extent?extent*fitOrbit:b.r*Math.hypot(1,fit(b)*4.97)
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
  turn(x,y){
    this.stop()
    this.az-=x*4.1/Math.min(this.h,this.w)
    this.el=clamp(this.el+y*4.1/Math.min(this.h,this.w),-1.569,1.569)
  }
  shift(x,y){
    this.stop()
    this.pan.add(vector(-x,y,0).applyQuaternion(this.camera.quaternion).multiplyScalar(this.dist/this.focal))
  }
  zoom(factor){
    this.stop()
    this.goal=clamp(this.goal*factor,this.b.r*Math.max(1.055,fit(this.b)*1.1/(ringRatio(this.b)>1?1.9:1),1.04*(this.b.eq||0)/this.b.r),1.3e11)
    if(this.motion.matches)this.dist=this.goal
  }
  move(now,elapsed){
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
      this.dist=logmix(this.dist,this.goal,1-Math.exp(-elapsed/72))
      if(Math.abs(Math.log(this.dist/this.goal))<.0001)this.dist=this.goal
    }
    const ct=Math.cos(this.el)
    const dir=vector(ct*Math.cos(this.az),ct*Math.sin(this.az),Math.sin(this.el))
    this.origin=this.b.pos.clone().add(this.pan).addScaledVector(dir,this.dist)
    this.camera.lookAt(dir.negate())
    this.camera.updateMatrixWorld()
    this.forward=dir
    this.scale=bar(this.dist/this.focal,this.w<570?88:137)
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
    const visible=z>0&&x>-bound&&y>-bound&&x<this.w+bound&&y<this.h+bound
    return {x,y,r,z,visible,distance:delta.length()}
  }
}
const majorMoon=new Set('moon phobos deimos io europa ganymede callisto mimas enceladus tethys dione rhea titan iapetus triton proteus miranda ariel umbriel titania oberon charon'.split(' '))
const priority=b=>b===sun?0:major.includes(b.id)?1:majorMoon.has(b.id)?2:b.kind==='craft'?3:4
function eligible(b,cam){
  const view=views[cam.id]
  if(b===cam.b)return true
  if(cam.dist<cam.b.r*14&&!view.extent&&!cam.pan.lengthSq())return false
  if(view.target===b)return true
  if(b===sun)return cam.dist>1e7
  const primary=byId[b.parent], span=b.a*cam.focal/Math.max(primary.screen.z,b.a*.01)
  if(view.target&&b.parent===view.target.parent&&b!==view.target&&b.kind!=='planet')return false
  if(b.parent==='sun'){
    if(cam.dist<AU*.015)return cam.b.parent===b.id
    if(cam.id==='inner'&&b.a>3*AU&&cam.dist<12*AU)return false
    if(cam.id==='system'&&b.id==='pluto'&&cam.dist<200*AU)return false
    if(cam.id==='system'&&major.includes(b.id))return true
    if(!major.includes(b.id)&&b.id!=='pluto'&&cam.id!=='outer'&&cam.b!==b)return false
    return span>2
  }
  if(cam.dist>1.5e8||span<14||!(cam.b===primary||cam.b.parent===primary.id))return false
  if(b.kind==='craft')return cam.id==='satellites'||cam.b.kind==='craft'||(cam.dist>primary.r*6&&cam.dist<primary.r*35)
  return majorMoon.has(b.id)||b.screen.r>=1.5||b.parent==='pluto'||(primary.screen.r>30&&primary.screen.r<130)
}
function trail(b,jd){
  const inner=b.parent!=='sun'
  const steps=b.kind==='craft'?160:inner?120:300
  const verts=new Float32Array((steps+1)*3)
  for(let i=0;i<=steps;i++){
    relative(b,jd+b.period*(i/steps-.5)).divideScalar(b.a).toArray(verts,i*3)
  }
  return new T.BufferAttribute(verts,3)
}
export function paths(scene){
  const lines=new Map()
  return (cam,jd,on)=>{
    for(const b of all){
      let item=lines.get(b)
      const primary=byId[b.parent]
      const ratio=b.a*cam.focal/cam.dist
      const focused=primary===sun||cam.b===b||cam.b===primary||cam.b.parent===b.parent
      const active=b===views[cam.id].target||b===cam.b
      const visible=on&&primary&&focused&&(cam.dist>cam.b.r*14||views[cam.id].extent)&&ratio>1.5&&ratio<Math.min(cam.w,cam.h)*1.85&&eligible(b,cam)&&
        !(b.kind==='craft'&&cam.id==='earth-moons')&&
        (b.parent!=='sun'||major.includes(b.id)||active||cam.id==='outer'||b.id==='pluto')
      if(!visible){if(item)item.line.visible=false;continue}
      if(!item){
        const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({transparent:true,depthWrite:false}))
        line.frustumCulled=false
        scene.add(line)
        lines.set(b,item={line,jd:-Infinity})
      }
      const line=item.line
      if(Math.abs(jd-item.jd)>b.period*(b.kind==='craft'?.11:.2)){
        line.geometry.dispose()
        line.geometry=new T.BufferGeometry().setAttribute('position',trail(b,jd))
        item.jd=jd
      }
      line.visible=true
      line.scale.setScalar(b.a/cam.dist)
      line.position.copy(primary.pos).sub(cam.origin).divideScalar(cam.dist)
      line.material.color.set(active?0xffdc93:0x90b5d7)
      line.material.opacity=active?.84:(priority(b)<4?.55:.26)
    }
  }
}
export function labels(root,choose){
  const guide=document.createElement('canvas')
  guide.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  root.append(guide)
  const ctx=guide.getContext('2d')
  const items=new Map()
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
  return (cam,on,blocked)=>{
    const dpi=Math.min(devicePixelRatio,2)
    if(guide.width!==Math.round(cam.w*dpi)||guide.height!==Math.round(cam.h*dpi)){
      guide.width=Math.round(cam.w*dpi);guide.height=Math.round(cam.h*dpi)
      ctx.scale(dpi,dpi)
    }
    ctx.clearRect(0,0,cam.w,cam.h)
    const occupied=[...blocked],v=views[cam.id]
    const list=v.target?[v.target,...ordered.filter(b=>b!==v.target)]:ordered
    for(const b of list){
      const el=items.get(b)
      const {x,y,r,visible,z}=b.screen
      if(!on||!visible||!eligible(b,cam)||cam.flight||b===cam.b&&r>28||
         x<1||y<1||x>cam.w-1||y>cam.h-1||
         all.some(c=>c!==b&&c.screen.z>0&&c.screen.z<z&&c.screen.r>2&&Math.hypot(c.screen.x-x,c.screen.y-y)<c.screen.r*.96)){
        el.hidden=true;continue
      }
      if(!b.labelWidth){
        el.hidden=false
        b.labelWidth=el.offsetWidth
      }
      const w=b.labelWidth,h=34
      const dx=r<4?0:r+4
      const priorityTarget=v.target===b||b===cam.b||major.includes(b.id)||b.kind==='craft'||majorMoon.has(b.id)
      const crowded=b.parent==='sun'&&b.a<2*AU&&cam.dist>38*AU
      const candidates=crowded?[]:[[x+dx-11,y-h/2],[x-dx-w+11,y-h/2],[x-w/2,y+dx+6],[x-w/2,y-dx-h-6]]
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
        el.style.transform='translate('+left.toFixed(2)+'px,'+top.toFixed(2)+'px)'
        el.className='target pos'+i+(led?' leader':r>4?' resolved':'')+((b===cam.b||b===v.target)?' selected':'')
        el.style.setProperty('--color',({sun:'#ffe1a1',mars:'#f3a48d',earth:'#91dcff',jupiter:'#ecd1b1',neptune:'#9dbbff',uranus:'#9df1ff',saturn:'#ffdb91'})[b.id]||'#dedede')
        el.hidden=false
        occupied.push({left,right,top,bottom})
        placed=true;break
      }
      if(!placed)el.hidden=true
    }
  }
}

