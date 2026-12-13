import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cycleGroups,frameCycle} from '../src/history/epicycles.js'
import {models} from '../src/history/models.js'
import {sceneFor} from '../src/history/systems.js'
import {createCosmos,symbolLayout,viewpoint} from '../src/history/cosmos.js'

const cycleModels=models.filter(m=>m.cycles)
const modes=model=>model.options.entries()

test('The live index shows every epicycle arm and its current orientation',()=>{
  for(const model of cycleModels)for(const [mode] of modes(model)){
    if(model.flatModes?.includes(mode))continue
    for(const value of [model.start,0,94.5,1917]){
      const data=sceneFor({key:model.key,value,mode},model)
      const wheels=cycleGroups(data).flat()
      assert.equal(wheels.length,data.rings.filter(r=>r.epicycle&&!r.guide).length)
      for(const {owner,arm,ring,angle} of wheels){
        assert.ok(model.options.includes(owner))
        assert.equal(arm.title,ring.title)
        const [[x,y],[u,v]]=arm.points
        assert.ok(Math.abs(x+ring.radius*Math.cos(angle)-u)<1e-9)
        assert.ok(Math.abs(y-ring.radius*Math.sin(angle)-v)<1e-9)
      }
    }
  }
})

test('Every selectable wheel is centred and legible on its own, including the rolling pairs',t=>{
  const old=globalThis.window
  globalThis.window={devicePixelRatio:1}
  t.after(()=>{if(old)globalThis.window=old;else delete globalThis.window})
  const width=390,height=382
  const canvas={width,height,clientWidth:width,clientHeight:height}
  const ctx=new Proxy({canvas,measureText:s=>({width:7*s.length})},{get:(o,k)=>o[k]||(()=>{})})
  const renderer={getPixelRatio:()=>1,domElement:{width,height,parentNode:{insertBefore(){}}},render(){}}
  const host={renderer,scene:new T.Scene(),universe:{request(){}},background(){}}
  const viewer=createCosmos({appendChild(){}},{getContext:()=>ctx},()=>{},host)
  let count=0
  try{
    for(const model of cycleModels){
      const state={key:model.key,value:model.start,mode:0,tilt:.27}
      const groups=cycleGroups(sceneFor(state,model))
      for(const group of groups)for(const {owner,order} of group){
        state.mode=model.options.indexOf(owner)
        state.cycle=order
        const data=sceneFor(state,model)
        const before=structuredClone([data.rings,data.bodies,data.paths])
        frameCycle(data,order)
        const ring=data.selectedCycle
        assert.equal(ring.owner,owner)
        assert.deepEqual([data.rings,data.bodies,data.paths],before)
        const {project}=viewpoint(new T.PerspectiveCamera(),width,height,data,state)
        const p=project(ring.centre,ring.radius)
        assert.ok(Math.abs(p.x-width/2)<1e-5&&Math.abs(p.y-height/2)<1e-5)
        assert.ok(p.r>65&&p.r<100)
        const hits=viewer.render(data,state)
        assert.ok(!hits.detail)
        count++
      }
    }
    assert.equal(count,57)
  }finally{viewer.dispose()}
})

test('Close conjunctions leave clear space between globes at their original positions',()=>{
  for(const d of [0,.5,3,10,24,120]){
    const sun={name:'Sun',position:[120,230]}
    const saturn={name:'Saturn',position:[120+d,230]}
    const sizes=symbolLayout({bodies:[sun,saturn]},([x,y],r)=>({x,y,r,depth:1}),1,590,530)
    assert.ok(sizes.get(sun)+2.42*sizes.get(saturn)<=.84*d+1e-8)
    assert.deepEqual(sun.position,[120,230])
    assert.deepEqual(saturn.position,[120+d,230])
  }
})
