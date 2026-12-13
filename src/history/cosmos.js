import * as T from 'three'
import {byId,frame,sun} from '../space.js'
import {construction,hue,ringPoints,vec} from './cosmos-geometry.js'
import {captions} from './cosmos-labels.js'
import {epicycleWindow,solarWindow} from './cosmos-detail.js'
import {cycleColour} from './epicycles.js'

const aliases={'Mean Sun':'sun','Mean Moon':'moon'}
const bodyId=body=>aliases[body.name]||(body.id||body.name||'').toLowerCase()
const sizes={sun:15,earth:10,venus:8,mercury:6.6,mars:8.6,jupiter:12,saturn:8.6,moon:5.8}
const zero=new T.Vector3()

// Historical globes are symbols. Their positions always come directly from
// the model. Constrain both projected radii of every close pair, including
// Saturn's outer ring. Exact conjunctions share an anchor and keep two labels.
export function symbolLayout(data,project,unit,w,h,state={}){
  const scale=unit*Math.min(1,Math.max(.62,Math.min(w,h)/460))
  const entries=(data.bodies||[]).map(b=>{
    const r=scale*(b.size||sizes[bodyId(b)]||7)
    const {x,y,depth,r:pixels}=project(b.position,r)
    const outer=pixels*(bodyId(b)==='saturn'?2.42:1)
    return {b,x,y,depth,outer,r,limit:1}
  })
  if(state.epicycles!==false){
    // Keep the terminal spoke clear of the symbolic globe. Below a few
    // pixels the live index and the individual view resolve the detail.
    for(const entry of entries){
      const ring=data.rings?.findLast(c=>c.epicycle&&c.owner===entry.b.name&&!c.guide)
      if(!ring||entry.depth<=0)continue
      const p=project(ring.centre)
      const d=Math.hypot(p.x-entry.x,p.y-entry.y)
      const limit=Math.max(entry.b.name==='Saturn'?6:3.5,Math.min(.66*d,d-4))
      entry.limit=Math.min(entry.limit,limit/entry.outer)
    }
  }
  if(data.solarComparison&&state.orbits!==false){
    const star=entries.find(p=>p.b.name==='Sun')
    const m=project(data.solarComparison.marker.position)
    if(star&&m.depth>0){
      const d=Math.hypot(star.x-m.x,star.y-m.y)
      star.limit=Math.min(star.limit,.52*d/star.outer)
    }
  }
  for(let i=0;i<entries.length;i++){
    const p=entries[i]
    for(let j=0;j<i;j++){
      const q=entries[j]
      if(p.depth<=0||q.depth<=0)continue
      const d=Math.hypot(q.x-p.x,q.y-p.y)
      // Allow for the Sun's halo, off-axis projection and a strip of
      // background between adjacent symbols even on narrow screens.
      const room=Math.max(.55*d,.84*d-4)
      const limit=room/(p.outer+q.outer)
      p.limit=Math.min(p.limit,limit)
      q.limit=Math.min(q.limit,limit)
    }
  }
  return new Map(entries.map(p=>[p.b,p.r*p.limit]))
}

// The main body shaders expect a camera at the origin. Express positions
// relative to the eye while keeping orbital planes in their original frame.
export function viewpoint(camera,w,h,data,state){
  const {zoom=1,dx=0,dy=0,tilt=0,azimuth=0}=state
  const base=data.baseExtent||data.extent
  const span=Math.max(32,Math.min(w*.5-24,h*.5-18))*.99
  const distance=(data.cameraExtent||base)*4.8
  const focal=distance*span*zoom/data.extent
  const sa=Math.sin(azimuth),ca=Math.cos(azimuth),st=Math.sin(tilt),ct=Math.cos(tilt)
  const back=new T.Vector3(-sa*st,-ca*st,ct)
  camera.position.set(0,0,0)
  camera.up.set(sa*ct,ca*ct,st)
  camera.lookAt(back.clone().negate())
  camera.near=base*.001
  camera.far=distance*42
  camera.fov=Math.atan(.5*h/focal)*360/Math.PI
  camera.setViewOffset(w,h,-dx,-dy,w,h)
  camera.updateMatrixWorld()
  const eye=vec(data.centre).addScaledVector(back,distance)
  function project(position,radius=0){
    const p=vec(position).sub(eye).applyMatrix4(camera.matrixWorldInverse)
    const depth=-p.z
    p.applyMatrix4(camera.projectionMatrix)
    return {x:w*(1+p.x)*.5,y:h*(1-p.y)*.5,r:focal*radius/depth,depth}
  }
  return {eye,project,distance,unit:base/span,pixel:distance/focal}
}

function orient(obj,b,position,earth,jd){
  if(b.id==='moon'){
    // The illustrated Moon presents its near side towards the illustrated Earth.
    const axis=earth?vec(earth.position).sub(position).normalize():new T.Vector3(1,0,0)
    const y=new T.Vector3(0,0,1),z=axis.clone().cross(y)
    if(z.lengthSq()<1e-10)return obj.quaternion.identity()
    z.normalize()
    obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,z.clone().cross(axis),z))
  }else obj.quaternion.copy(frame(b,jd))
}

function placeModel(b,body,eye,earth,star,radius,jd){
  const obj=b.model,u=obj.userData.u,p=vec(body.position)
  obj.visible=true
  obj.position.copy(p).sub(eye)
  obj.scale.setScalar(radius)
  orient(obj,b,p,earth,jd)
  const light=star&&b!==sun?vec(star.position).sub(p):new T.Vector3(-.5,.35,.9)
  const dist=Math.max(light.length()/radius,10)
  u.radius.value=radius
  u.light.value.copy(light).normalize()
  u.sunDistance.value=dist
  u.solarRadius.value=.012
  u.pole.value.set(0,1,0).applyQuaternion(obj.quaternion)
  // Exaggerated body sizes cannot reliably predict eclipses. Keep a soft
  // inspection light on the shaded side and never use modern occultations.
  u.fill.value=.58
  u.natural.value=false
  u.count.value=0
}

// The adapter borrows the modern view's renderer, loaded models, star catalogue
// and Milky Way. A missing WebGL host selects the historic canvas fallback.
export function createCosmos(container,overlay,redraw,host){
  if(!host?.renderer||!host?.scene||!container)return null
  const {renderer,scene,universe,background}=host
  const canvas=renderer.domElement,home=canvas.parentNode,after=canvas.nextSibling
  const ctx=overlay.getContext?overlay.getContext('2d'):overlay
  const camera=new T.PerspectiveCamera(),root=new T.Group()
  const artwork=construction(root)
  const key=new T.DirectionalLight(0xffffff,2.6)
  key.position.set(-2,3,4)
  root.add(key,new T.AmbientLight(0xffffff,.86))
  const sphere=new T.SphereGeometry(1,48,32),proxies=[]
  scene.add(root)
  host.redraw=redraw
  container.appendChild(canvas)
  let closed=false
  function proxy(i,body,radius){
    if(!proxies[i]){
      proxies[i]=new T.Mesh(sphere,new T.MeshPhongMaterial({shininess:8}))
      root.add(proxies[i])
    }
    const p=proxies[i]
    p.visible=true
    p.position.copy(vec(body.position))
    p.scale.setScalar(radius)
    p.material.color.set(hue(body.color))
    p.material.emissive.set(bodyId(body)==='sun'?0xc96916:0x000000)
  }
  function render(data,state){
    const w=ctx.canvas.clientWidth,h=ctx.canvas.clientHeight
    if(closed||!w||!h)return []
    const dpr=Math.min(window.devicePixelRatio||1,2)
    if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr)
    if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))renderer.setSize(w,h,false)
    const {eye,project,unit,pixel}=viewpoint(camera,w,h,data,state)
    root.position.copy(eye).negate()
    const bodies=data.bodies||[],joints=[],rings=[],hits=[]
    const star=bodies.find(b=>bodyId(b)==='sun'),earth=bodies.find(b=>bodyId(b)==='earth')
    const radii=symbolLayout(data,project,unit,w,h,state)
    const jd=2451545+(state.key==='kepler'?0:state.value||0)
    const observer=star&&radii.get(star)>0?eye.clone().sub(vec(star.position)).multiplyScalar(sun.r/radii.get(star)):zero
    background(observer,!data.noSky,{jd,camera,height:h,width:w,dpr,mode:'atlas',exposure:.76})
    // Only the shared background and the requested historical objects may
    // enter this pass. Modern paths, markers and small-body clouds stay hidden.
    const hidden=[]
    for(const child of scene.children){
      if(!child.visible||child===root||child.name==='Galactic sky'||child.name==='HYG stars')continue
      hidden.push(child)
      child.visible=false
    }
    for(const p of proxies)if(p)p.visible=false
    const borrowed=new Set()
    try{
      for(const [i,b] of bodies.entries()){
        const r=radii.get(b),pos=project(b.position,r)
        if(pos.depth<=camera.near)continue
        const padding=pos.r*2.6
        if(pos.x< -padding||pos.x>w+padding||pos.y< -padding||pos.y>h+padding)continue
        const body=byId[bodyId(b)]
        hits.push({...pos,r:pos.r*(body?.id==='saturn'?2.42:1),name:b.name,caption:b.caption,color:b.color})
        if(pos.r<.08)continue
        if(body&&sizes[body.id]){
          if(!body.model)universe.request(body)
          if(body.model&&!borrowed.has(body)){
            borrowed.add(body)
            placeModel(body,b,eye,earth,star,r,jd)
          }else proxy(i,b,r)
        }else proxy(i,b,r)
      }
      artwork.begin(pixel)
      {
        const cycles=new Map(),spokes=new Map()
        for(const ring of data.rings||[]){
          if(ring.epicycle?state.epicycles===false:state.orbits===false)continue
          const steps=ring.radius/pixel>500?640:ring.radius/pixel<25?72:256
          const points=ringPoints(ring,steps)
          let style=ring
          if(ring.guide){
            style={...ring,color:'#b5d6f4',width:1.2,opacity:.8}
          }else if(ring.epicycle){
            const k=cycles.get(ring.owner)||0
            cycles.set(ring.owner,k+1)
            style={...ring,color:cycleColour(k),opacity:.96,width:ring===data.selectedCycle?2.8:1.6}
          }else if(state.key==='tycho'&&ring.owner==='Mars'){
            style={...ring,color:hue(ring.color),opacity:.96,width:2}
          }
          if(!ring.mean)artwork.line(points,style)
          if(ring.name){
            const anchors=[.1,.36,.65,.88,.24,.5,.72,.01].map(t=>project(points[Math.round(steps*t)]))
            rings.push({...style,anchors})
          }
        }
        for(const path of data.paths||[]){
          if(path.epicycle?state.epicycles===false:state.orbits===false&&!path.fill)continue
          if(path.epicycle){
            const k=spokes.get(path.owner)||0
            spokes.set(path.owner,k+1)
            artwork.path({...path,color:cycleColour(k),width:1.5})
          }else artwork.path(path)
          if(path.name){
            const anchors=[.1,.36,.65,.88,.24,.5,.72,.01].map(t=>project(path.points[Math.round((path.points.length-1)*t)]))
            rings.push({...path,anchors})
          }
        }
        // Draw the dashed mean path last. Where the projections nearly
        // coincide the gold line remains visible between the dashes.
        if(data.solarComparison&&state.orbits!==false){
          const {circle}=data.solarComparison
          artwork.line(ringPoints(circle,512),circle)
        }
        for(const j of data.joints||[]){
          const isCycle=j.epicycle??(!j.name&&!j.crossing&&!j.movingCentre)
          if(isCycle?state.epicycles===false:state.orbits===false)continue
          const p=project(j.position)
          if(p.depth>camera.near)joints.push({...p,name:j.name,color:j.color,r:j.crossing?6:4,crossing:j.crossing,meanSun:j.meanSun})
        }
      }
      for(const s of data.solids||[])artwork.solid(s)
      for(const s of data.shells||[]){
        artwork.shell(s)
        if(s.name){
          const angles=[.14,.38,.63,.84,.19,.03,.69,.42]
          const centre=vec(s.centre)
          const anchors=angles.map(t=>{
            const v=new T.Vector3(Math.cos(t*Math.PI*2),Math.sin(t*Math.PI*2),0)
            return project(v.applyQuaternion(camera.quaternion).multiplyScalar(s.radius).add(centre).toArray())
          })
          rings.push({...s,anchors})
        }
      }
      artwork.end()
      renderer.render(scene,camera)
    }finally{
      for(const b of borrowed)b.model.visible=false
      for(const obj of hidden)obj.visible=true
    }
    hits.sort((a,b)=>a.depth-b.depth)
    // The labelled solar comparison takes the place of a tiny circle
    // enlargement in Nīlakaṇṭha's overview. Individual planetary views
    // still give priority to the selected planet's own construction.
    const compare=state.key==='nilakantha'&&(!data.detail||data.detail==='Sun')
    const detail=data.selectedCycle?null:(
      (compare&&solarWindow(data,state,w,h,project,hits))||
      epicycleWindow(data,state,w,h,project,hits)||
      (state.key==='nilakantha'&&!compare?solarWindow(data,state,w,h,project,hits):null))
    if(detail)hits.detail=detail
    rings.sort((a,b)=>Number(!!b.solar)-Number(!!a.solar))
    captions(ctx,w,h,state,hits,joints,rings,detail)
    const mean=joints.find(j=>j.meanSun)
    if(mean)hits.meanSun=mean
    return hits
  }
  function dispose(){
    if(closed)return
    closed=true
    if(host.redraw===redraw)delete host.redraw
    scene.remove(root)
    root.traverse(obj=>{
      if(obj.geometry&&obj.geometry!==sphere)obj.geometry.dispose()
      obj.material?.dispose()
    })
    sphere.dispose()
    home.insertBefore(canvas,after?.parentNode===home?after:null)
    host.resize?.()
  }
  return {render,dispose}
}
