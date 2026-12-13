import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCosmos,viewpoint} from '../src/history/cosmos.js'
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
