import test from 'node:test'
import assert from 'node:assert/strict'
import {all, byId, bar, vector, blockers, frame, locate, overlap, toJD} from '../src/space.js'
import {readFacets} from '../src/missionFacets.js'
import {readFileSync,readdirSync} from 'node:fs'

test('Each of the 86 entries has a distinct identifier, physical size and orthonormal frame',()=>{
  const jd=toJD(Date.UTC(2026,11,13))
  locate(jd)
  assert.equal(Object.keys(byId).length,86)
  for(const b of all){
    assert(b.r>0)
    assert(Math.abs(frame(b,jd).length()-1)<1e-9)
    if(b.parent)assert(b.pos.clone().sub(byId[b.parent].pos).distanceTo(b.rel)<.00001)
    if(b.kind==='craft')assert(b.r<.06)
  }
})

test('Twenty mission meshes retain volumes or long spans after scaling',()=>{
  const dir=new URL('../assets/maps/',import.meta.url)
  const files=readdirSync(dir).filter(name=>name.startsWith('nasa_shape_'))
  assert.equal(files.length,20)
  for(const file of files){
    const b=byId[file.slice(11,-4)]
    const g=readFacets(readFileSync(new URL(file,dir)))
    const index=g.index.array, pos=g.attributes.position
    if(b.kind==='moon'){
      const a=vector(),z=vector(),c=vector()
      let sum=0
      for(let i=0;i<index.length;i+=3){
        a.fromBufferAttribute(pos,index[i])
        z.fromBufferAttribute(pos,index[i+1])
        c.fromBufferAttribute(pos,index[i+2])
        sum+=a.dot(z.cross(c))
      }
      assert(Math.abs(Math.abs(sum)/Math.PI-1)<.001,b.name)
    }else{
      g.computeBoundingBox()
      assert(Math.abs(g.boundingBox.getSize(vector()).x-1)<.0001,b.name)
    }
  }
})

test('The scale bar measures the target plane in kilometres across 14 orders of magnitude',()=>{
  for(let i=-6;i<=8;i+=.125){
    const k=10**i, b=bar(k,120)
    assert(b.px>=46&&b.px<=120.001)
    assert(Math.abs((b.px*k)/b.value-1)<1e-10)
  }
})

test('Full light, penumbra, annular and total shadows agree with disk geometry',()=>{
  assert.equal(overlap(1,1,2),0)
  assert(Math.abs(overlap(1,1,1)-(2/3-Math.sqrt(3)/(2*Math.PI)))<1e-12)
  assert.equal(overlap(1,.5,0),.25)
  assert.equal(overlap(1,2,.5),1)
  locate(toJD(Date.parse('2024-04-08T18:17:00Z')))
  assert(blockers(byId.earth).some(x=>x.r===1737.4))
  locate(toJD(Date.parse('2025-03-14T06:58:00Z')))
  assert.equal(blockers(byId.moon)[0].shadow,1)
})
