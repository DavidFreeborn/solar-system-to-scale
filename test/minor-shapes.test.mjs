import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {byId,frame} from '../src/space.js'
import {readFacets} from '../src/missionFacets.js'

const shape=id=>readFacets(readFileSync(new URL('../assets/minor/'+id+'.bin',import.meta.url)))
const volume=g=>{
  const [p,q,r]=[new Vector3(),new Vector3(),new Vector3()]
  const v=g.attributes.position,idx=g.index.array
  let vol=0
  for(let i=0;i<idx.length;i+=3){
    p.fromBufferAttribute(v,idx[i])
    q.fromBufferAttribute(v,idx[i+1])
    r.fromBufferAttribute(v,idx[i+2])
    vol+=p.dot(q.cross(r))
  }
  return vol/6
}

test('Nucleus meshes retain measured dimensions and positive enclosed volumes',()=>{
  for(const [id,faces,vol] of [['wild',17518,28.80148],['tempel',32040,95.20166],['hartley',24000,.809618]]){
    const g=shape(id)
    assert.equal(g.index.count,faces*3)
    const measured=volume(g)*(2*byId[id].r)**3
    assert.ok(Math.abs(measured/vol-1)<.0001,id+' volume')
    assert.ok(g.getAttribute('shadowing').array.some(v=>v>16))
  }
})

test('Hartley’s long axis matches the EPOXI flyby solution at closest approach',()=>{
  const x=new Vector3(1,0,0).applyQuaternion(frame(byId.hartley,2451545+3960.08394676))
  const a=226.12*Math.PI/180,d=39.37*Math.PI/180
  const expected=new Vector3(Math.cos(a)*Math.cos(d),Math.sin(a)*Math.cos(d),Math.sin(d))
    .applyAxisAngle(new Vector3(1,0,0),-23.4392911*Math.PI/180)
  assert.ok(x.angleTo(expected)<.0003)
})

test('Dawn grids give the expected volume-equivalent diameters and polar flattening',()=>{
  for(const [id,faces,r] of [['ceres',290520,469.72426],['vesta',64000,262.5]]){
    const g=shape(id)
    assert.equal(g.index.count,faces*3)
    assert.ok(Math.abs(Math.cbrt(volume(g)*6/Math.PI)*byId[id].r-r)<.005,id+' radius')
    g.computeBoundingBox()
    const size=g.boundingBox.getSize(new Vector3())
    assert.ok(size.y<.95*Math.min(size.x,size.z))
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    assert.ok(g.attributes.uv.array.every(x=>x>=0&&x<2))
  }
})
