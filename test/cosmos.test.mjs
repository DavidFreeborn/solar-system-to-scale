import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCosmos,viewpoint,symbolLayout} from '../src/history/cosmos.js'
import {epicycleWindow} from '../src/history/cosmos-detail.js'
import {elapsedTime,closestRate} from '../src/history/index.js'
import {rates} from '../src/rates.js'
import {models} from '../src/history/models.js'
import {sceneFor} from '../src/history/systems.js'
import {construction,ringPoints,vec} from '../src/history/cosmos-geometry.js'
import {captions} from '../src/history/cosmos-labels.js'

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} differs from ${y}`)

test('Historical circles have a closed orbit and a fixed plane through the specified centre',()=>{
  const centre=[4,5,1],radius=7,tilt=.7,node=1.9
  const points=ringPoints({centre,radius,tilt,node})
  assert.deepEqual(points.at(-1),points[0])
  const axis=new T.Vector3(Math.cos(node),Math.sin(node),0)
  const normal=new T.Vector3(0,0,1).applyAxisAngle(axis,tilt)
  for(const p of points){
    const r=vec(p).sub(vec(centre))
    close(r.length(),radius)
    close(r.dot(normal),0)
  }
})

test('Perspective, tilt, zoom and framing keep labels aligned with the Three camera',()=>{
  const camera=new T.PerspectiveCamera()
  const w=1040,h=610,centre=[4,-3,.6],dx=-18,dy=16
  const {project,eye}=viewpoint(camera,w,h,{extent:4,centre},{azimuth:.84,tilt:.38,dx,dy,zoom:3})
  const c=project(centre)
  close(c.x,w/2+dx)
  close(c.y,h/2+dy)
  for(const p of [[2,-2,1],[3,-5],[1,0,-1]]){
    const world=vec(p).sub(eye).project(camera)
    close(project(p).x,(1+world.x)*w/2)
    close(project(p).y,(1-world.y)*h/2)
  }
})

test('Moving epicycles reuse geometry and hide unused paths on model changes',()=>{
  const root=new T.Group(),art=construction(root)
  for(let i=0;i<50;i++){
    art.begin(.01)
    art.line(ringPoints({radius:.4,centre:[Math.cos(i),Math.sin(i)]}),{color:'#be9367',dashed:true})
    if(!i)art.line([[0,0],[1,1]],{color:'#be9367'})
    art.end()
    assert.equal(root.children.length,2)
    assert.equal(root.children[1].visible,!i)
  }
  const stroke=root.children[0]
  assert.equal(stroke.geometry.instanceCount,256)
  const a=stroke.geometry.attributes.instanceStart
  assert.ok(Math.abs(a.getY(0)-Math.sin(49))<1e-6)
  assert.equal(createCosmos(null,null,null,null),null)
})

test('Closely spaced labels on a phone have distinct hit areas',()=>{
  const canvas={width:660,height:600}
  const ctx=new Proxy({canvas,measureText:s=>({width:7*s.length})},{get:(target,key)=>target[key]||(()=>{})})
  const bodies=['Moon','Earth','Sun','Mars','Mercury','Venus','Saturn','Jupiter'].map((name,i)=>({
    name,x:165+36*Math.cos(.8*i),y:150+36*Math.sin(.8*i),r:8,depth:1,color:'#efd1a2'
  }))
  captions(ctx,330,300,{labels:true},bodies,[],[])
  for(let i=0;i<bodies.length;i++){
    const [left,top,right,bottom]=bodies[i].label
    assert.ok(left>=0&&right<=330&&top>=0&&bottom<=300)
    for(const {label:[x,y,u,v]} of bodies.slice(i+1))
      assert.ok(left>=u||top>=v||right<=x||bottom<=y)
  }
})

test('Projected symbols fit between the actual centres across all historical systems',()=>{
  const camera=new T.PerspectiveCamera()
  let count=0
  for(const m of models){
    if(['antikythera','tusi'].includes(m.key))continue
    for(const [mode] of m.options.entries()){
      if(m.flatModes?.includes(mode))continue
      for(const [w,h] of [[360,445],[1120,550]])for(const v of [m.start,82.5,431.1,2391]){
        const state={key:m.key,value:v,mode,azimuth:.75,tilt:.64}
        const data=sceneFor(state,m)
        const original=data.bodies.map(b=>b.position.slice())
        const {project,unit}=viewpoint(camera,w,h,data,state)
        const radii=symbolLayout(data,project,unit,w,h)
        const markers=data.bodies.map((b,i)=>{
          assert.deepEqual(b.position,original[i])
          const p=project(b.position,radii.get(b))
          if(b.name==='Saturn')p.r*=2.42
          return p
        }).filter(p=>p.depth>0)
        for(const [i,a] of markers.entries())for(const b of markers.slice(i+1)){
          const gap=Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r
          assert.ok(gap>=-1e-6,`${m.key} mode ${mode} day ${v} gap ${gap}`)
          count++
        }
      }
    }
  }
  assert.ok(count>500)
})

test('A tiny epicycle has a magnified view that respects the display toggle',()=>{
  const data={extent:5,rings:[{epicycle:true,centre:[1,0],radius:.03,owner:'Mercury'}]}
  const {project}=viewpoint(new T.PerspectiveCamera(),820,520,data,{})
  const state={key:'copernicus',epicycles:true}
  const lens=epicycleWindow(data,state,820,520,project,[])
  assert.equal(lens.owner,'Mercury')
  assert.ok(lens.factor>5)
  assert.equal(epicycleWindow(data,{...state,epicycles:false},820,520,project,[]),undefined)
})

test('The moving centre of Venus is magnified as part of its orbit',()=>{
  const model=models.find(m=>m.key==='copernicus')
  const state={key:model.key,value:model.start,mode:model.options.indexOf('Venus'),epicycles:false}
  const data=sceneFor(state,model)
  const {project}=viewpoint(new T.PerspectiveCamera(),390,550,data,state)
  const lens=epicycleWindow(data,state,390,550,project,[])
  assert.equal(lens.owner,'Venus')
  assert.ok(lens.factor>5)
  assert.equal(epicycleWindow(data,{...state,orbits:false},390,550,project,[]),undefined)
})

test('Each planet has a separate name in the starting historical views',()=>{
  for(const m of models){
    if(m.key==='antikythera')continue
    const state={key:m.key,value:m.start,mode:0,tilt:['kepler','eudoxus'].includes(m.key) ? .38 : .27,azimuth:m.angle?m.start*Math.PI/180:0}
    const data=sceneFor(state,m)
    for(const [w,h] of [[320,245],[390,540],[1100,520]]){
      const canvas={width:w,height:h}
      const ctx=new Proxy({canvas,measureText:s=>({width:7*s.length})},{get:(target,key)=>target[key]||(()=>{})})
      const {project,unit}=viewpoint(new T.PerspectiveCamera(),w,h,data,state)
      const radii=symbolLayout(data,project,unit,w,h)
      const bodies=data.bodies.map(b=>{
        const p=project(b.position,radii.get(b))
        if(b.name==='Saturn')p.r*=2.42
        return {...b,...p}
      }).sort((a,b)=>a.depth-b.depth)
      const joints=data.joints.map(j=>({...j,...project(j.position),r:j.crossing?6:4}))
      const lens=epicycleWindow(data,state,w,h,project,bodies)
      captions(ctx,w,h,state,bodies,joints,[],lens)
      for(const p of bodies)assert.ok(p.label,[m.key,p.name,w,h].join(' '))
    }
  }
})

test('The historical clock uses the shared speeds and tracks fractions of days',()=>{
  for(const [value] of rates)assert.equal(closestRate(value),value)
  assert.equal(closestRate(8*86400),10*86400)
  assert.deepEqual(elapsedTime(15+1/86400),['Day 15','00:00:01'])
  assert.deepEqual(elapsedTime(-.75),['Day −1','06:00:00'])
})

import {solarWindow} from '../src/history/cosmos-detail.js'

test('The magnifier for the two Suns follows the projected separation and respects Orbits',()=>{
  const model=models.find(m=>m.key==='nilakantha')
  for(const [w,h] of [[390,550],[1120,535]])for(const v of [-837,0,220,545]){
    const state={key:model.key,value:v,mode:0,azimuth:.4,tilt:.27}
    const data=sceneFor(state,model)
    const {project,unit}=viewpoint(new T.PerspectiveCamera(),w,h,data,state)
    const sizes=symbolLayout(data,project,unit,w,h)
    const hits=data.bodies.map(b=>({...b,...project(b.position,sizes.get(b))}))
    const lens=solarWindow(data,state,w,h,project,hits)
    assert.equal(lens.owner,'Sun')
    const sun=hits.find(h=>h.name==='Sun'),mean=project(data.solarComparison.marker.position)
    const [x,y,u,b]=lens.box
    assert.ok(x>=0&&y>=0&&u<=w&&b<=h)
    close(lens.factor*Math.hypot(sun.x-mean.x,sun.y-mean.y),.39*(b-y))
    assert.equal(solarWindow(data,{...state,orbits:false},w,h,project,hits),undefined)
  }
})

test('Names, paths and mean positions render through the shared historical scene adapter',t=>{
  const old=globalThis.window
  globalThis.window={devicePixelRatio:1}
  t.after(()=>{if(old)globalThis.window=old;else delete globalThis.window})
  const width=1010,height=505
  const seen=[]
  const canvas={width,height,clientWidth:width,clientHeight:height}
  const ctx=new Proxy({canvas,measureText:s=>({width:7*s.length}),fillText:s=>seen.push(s)},{get:(o,k)=>o[k]||(()=>{})})
  const renderer={getPixelRatio:()=>1,domElement:{width,height,parentNode:{insertBefore(){}}},render(){}}
  const host={renderer,scene:new T.Scene(),universe:{request(){}},background(){}}
  const viewer=createCosmos({appendChild(){}},{getContext:()=>ctx},()=>{},host)
  try{
    for(const [w,h] of [[1010,505],[390,530],[320,245]])for(const key of ['tycho','eudoxus','ptolemy','nilakantha','ibn','capella']){
      Object.assign(canvas,{width:w,height:h,clientWidth:w,clientHeight:h})
      Object.assign(renderer.domElement,{width:w,height:h})
      const model=models.find(m=>m.key===key)
      for(const [mode,label] of model.options.entries()){
        if(model.flatModes?.includes(mode)||/shells|steps/.test(label))continue
        const state={key,value:model.start,mode,tilt:key==='eudoxus'?.38:.27}
        seen.length=0
        viewer.render(sceneFor(state,model),state)
        assert.ok(seen.some(s=>s.includes('Sun’s orbit')),[w,key,label].join(' '))
      }
      const state={key,value:model.start,mode:0,tilt:.27}
      const data=sceneFor(state,model)
      seen.length=0
      const hits=viewer.render(data,state)
      if(data.solarComparison){
        assert.ok(hits.meanSun?.label)
        assert.ok(seen.includes('True Sun'))
        assert.ok(seen.includes('True Sun’s orbit'),key)
      }else assert.ok(seen.includes('Sun’s orbit'),key)
      seen.length=0
      viewer.render(data,{...state,orbits:false})
      assert.ok(!seen.some(s=>s.includes('Sun’s orbit')))
      seen.length=0
      viewer.render(data,{...state,labels:false})
      assert.ok(!seen.some(s=>s.includes('Sun')))
    }
  }finally{viewer.dispose()}
})
