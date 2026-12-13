import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {all,byId,locate,vector,first,last,AU} from '../src/space.js'
import {barycentricOffset} from '../src/moons.js'
import {dynamicalDays,planetPosition} from '../src/planets.js'
import {probePath} from '../src/missions.js'
import {elements,ellipse} from '../src/paths.js'
import {trojanTable} from '../src/minor/population.js'
import {Camera} from '../src/views.js'

const date=2461388
test('Orbit guides meet each body and have an exact join, including at the ends of the clock',()=>{
  for(const jd of [first,2451545,date,last]){
    locate(jd)
    for(const b of all.slice(1)){
      if(b.mission||b.missing)continue
      const el=elements(b,jd)
      assert(el,b.id)
      const pts=ellipse(el,new Float32Array(3*769),b.a)
      assert.deepEqual(pts.slice(0,3),pts.slice(-3))
      const origin=b.rel.clone()
      if(['nix','hydra'].includes(b.id)){
        origin.add(vector(...barycentricOffset('pluto',jd)))
        assert(el.e<.05)
      }
      assert(vector(...pts.slice(0,3)).multiplyScalar(b.a).distanceTo(origin)<1e-6*b.a,b.id)
      const bound=2*Math.PI/768*el.x.length()/b.a+1e-6
      for(let k=3;k<pts.length;k+=3){
        const length=Math.hypot(pts[k]-pts[k-3],pts[k+1]-pts[k-2],pts[k+2]-pts[k-1])
        assert(length<=bound,b.id)
      }
    }
  }
})
test('Mission tracks have distinct endpoints',()=>{
  for(const b of all.filter(b=>b.mission)){
    const pts=probePath(b)
    assert.notDeepEqual(pts[0],pts.at(-1),b.id)
  }
})
test('Escape during Venus orbit retains the camera position, then zoom travels along the new line of sight',()=>{
  globalThis.matchMedia=()=>({matches:true})
  locate(date)
  const cam=new Camera()
  cam.resize(1200,650)
  cam.go('venus-orbit',date,true)
  cam.move(0,16,date)
  const start=cam.origin.clone(),distance=cam.dist
  cam.detach()
  cam.turn(300,30)
  cam.move(16,16,date)
  assert.deepEqual(cam.origin,start)
  const expected=start.clone().addScaledVector(cam.forward,-9*distance)
  cam.zoom(10)
  locate(date+10)
  cam.move(32,16,date+10)
  assert(cam.free)
  assert(cam.origin.distanceTo(expected)<.001)
  cam.zoom(.1)
  cam.move(48,16,date+10)
  assert(cam.origin.distanceTo(start)<.001)
  delete globalThis.matchMedia
})
const file=readFileSync(new URL('../assets/minor/trojans.bin',import.meta.url))
const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.length)
const position=trojanTable(bytes,1600)
test('Hektor, Patroclus, Achilles and Agamemnon against independent JPL Horizons vectors',()=>{
  const sample=new Float64Array(4800)
  for(const [i,jd,x,y,z] of [
    [0,2415020.5,330837348.8932596,-712962051.7507095,-192663124.2876971],
    [5,2431607.5,-545685232.2524688,583013625.257493,323747685.1470949],
    [3,2459446.5,650298133.3250202,283185870.6064947,118882238.6807907],
    [1,2488061.5,-295137898.5230759,-699371199.62495,-305421093.7690177]
  ]){
    position(jd-2451545,sample)
    assert(Math.hypot(sample[3*i]-x/AU,sample[3*i+1]-y/AU,sample[3*i+2]-z/AU)<.0004)
  }
  assert.throws(()=>trojanTable(bytes.slice(0,-1),1600),/Invalid/)
})
test('Both Trojan groups stay separated from Jupiter over the full 200 years',()=>{
  const sample=new Float64Array(4800)
  for(let jd=first;jd<=last;jd+=97){
    const [x,y,z]=planetPosition('jupiter',jd).map(v=>v/AU)
    position(dynamicalDays(jd),sample)
    let leading=0
    for(let i=0;i<4800;i+=3){
      const a=sample[i],b=sample[i+1],c=sample[i+2]
      assert(Math.hypot(a-x,b-y,c-z)>2)
      if(x*b-y*a>0)leading++
    }
    assert(leading>200&&leading<1400)
  }
})
