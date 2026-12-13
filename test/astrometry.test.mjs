import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {byId, first, last, locate, relative, vector} from '../src/space.js'
import {barycentricOffset, extrapolatedMoon, moons} from '../src/moons.js'
import {dynamicalDays} from '../src/planets.js'
import {elements, ellipse} from '../src/paths.js'
import {Camera, paths} from '../src/views.js'

test('Five independent Horizons vectors agree at 13 December 2026 00:00 TDB',()=>{
  // Horizons API, geometric ECLIPTIC J2000, KM-S, TLIST=2461387.5.
  // Target / centre IDs and solutions appear alongside the coordinates.
  const tdb=2461387.5
  let utc=tdb
  for(let i=0;i<3;i++)utc+=tdb-2451545-dynamicalDays(utc)
  locate(utc)
  for(const [id,tolerance,x,y,z] of [
    ['earth',.2,24050709.08176056,145312238.1693522,-9082.564726859331], // 399 / 10 DE441
    ['moon',.2,223553.7068916811,-337759.2989026622,-11343.44884441566], // 301 / 399 DE441
    ['pan',1,-76893.18119593909,-93517.08733720794,56450.52790338803], // 618 / 699 SAT415
    ['ceres',.1,-72851678.75322337,384388553.5014488,25588303.97720090], // 1; / 10 JPL #48
    ['pluto',.05,446.2958301111927,1430.551505807453,1515.881154762420] // 999 / 9 PLU060
  ]){
    const p=id==='pluto'?vector(...barycentricOffset(id,utc)):byId[id].rel
    const error=p.distanceTo(vector(x,y,z))
    assert.ok(error<tolerance,id+' differs by '+error+' km')
  }
})

test('Leap seconds do not stretch the instantaneous orbit guides',()=>{
  for(const jd of [2441499.5,2457204.5,2457754.5]){
    for(const b of [byId.phobos,byId.io,byId.charon,byId.earth]){
      const snapshot=t=>{
        b.rel=relative(b,t)
        const el=elements(b,t)
        assert.ok(el,b.id)
        return el.x.clone().normalize().multiplyScalar(el.e)
      }
      const centre=snapshot(jd)
      // Both comparison estimates use samples on one side of the leap.
      const dt=1.1*Math.min(.015,b.period*.00012)
      const average=snapshot(jd-dt).lerp(snapshot(jd+dt),.5)
      assert.ok(centre.distanceTo(average)<1e-5,b.id+' at '+jd)
    }
  }
})

test('Pan and its entire guide remain inside the Encke gap',()=>{
  const pan=byId.pan
  for(let jd=first;jd<last;jd+=37.193){
    pan.rel=relative(pan,jd)
    const guide=elements(pan,jd),a=guide.x.length()
    // NASA Cassini PIA07533 gives a centre of 133,590 km and width of 325 km.
    assert.ok(a*(1-guide.e)>133590-325/2 && a*(1+guide.e)<133590+325/2,'Pan at '+jd)
  }
})

test('Only the six inner Saturnian moons carry the shorter validity interval',()=>{
  for(const jd of [first,2451545,last]){
    const ids=moons.filter(b=>extrapolatedMoon(b,jd)).map(b=>b.id)
    assert.deepEqual(ids,jd===2451545?[]:['pan','atlas','prometheus','pandora','epimetheus','janus'])
  }
})

test('Both Pluto and Charon meet their guides relative to the full system barycentre',()=>{
  for(const jd of [first,2451545,2457754.5,2461387.5,last]){
    locate(jd)
    for(const b of [byId.pluto,byId.charon]){
      const points=ellipse(elements(b,jd,true),new Float64Array(3*321))
      const expected=vector(...barycentricOffset('pluto',jd))
      if(b===byId.charon)expected.add(b.rel)
      assert.ok(vector(...points.slice(0,3)).distanceTo(expected)<1e-6)
      assert.deepEqual(points.slice(0,3),points.slice(-3))
    }
  }
})

test('Wild 2 stays framed before, during and after the 1974 encounter with Jupiter',t=>{
  const previous=globalThis.matchMedia
  globalThis.matchMedia=()=>({matches:true})
  t.after(()=>{if(previous)globalThis.matchMedia=previous;else delete globalThis.matchMedia})
  const b=byId.wild, encounter=2442296
  for(const [w,h] of [[1280,750],[375,812]]){
    const cam=new Camera(),scene=new Scene(),draw=paths(scene)
    cam.resize(w,h)
    const show=jd=>{
      locate(jd)
      if(!cam.id)cam.go('wild-orbit',jd,true)
      cam.move(0,16,jd)
      draw(cam,jd,true,{comet:true,highlight:true,explicit:()=>true})
      const obj=scene.getObjectByName('orbit-wild')
      assert.ok(b.screen.visible&&obj.visible)
      const a=obj.geometry.attributes.position.array
      const at=i=>vector().fromArray(a,3*i).multiplyScalar(b.a)
      const n=a.length/3-1
      for(let i=0;i<=n;i++)assert.ok(cam.project({pos:at(i),r:0}).visible)
      if(jd===encounter){
        assert.equal(elements(b,jd),null)
        assert.ok(at(0).distanceTo(relative(b,2440587.5))<100)
        assert.ok(at(n).distanceTo(relative(b,2444605.5))<100)
        assert.ok(at(n/2).distanceTo(b.rel)<100)
      }else assert.deepEqual(at(0),at(n))
      return cam.dist
    }
    const early=show(first), flyby=show(encounter), late=show(2461387.5)
    assert.ok(early>flyby&&flyby>late)
    cam.zoom(1.2)
    assert.ok(Math.abs(show(encounter)/flyby-1.2)<1e-12)
    assert.ok(Math.abs(show(first)/early-1.2)<1e-12)
    assert.ok(Math.abs(show(2461387.5)/late-1.2)<1e-12)
  }
})
