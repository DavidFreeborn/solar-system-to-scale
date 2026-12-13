import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {byId,frame,pole,vector,DEG} from '../src/space.js'
import {readFacets} from '../src/missionFacets.js'

test('The OLA v21 model retains Bennu’s plates, dimensions, winding and geographic UVs',()=>{
  const mesh=readFacets(readFileSync(new URL('../assets/detail/bennu.bin',import.meta.url)))
  const {position,uv}=mesh.attributes
  const p=i=>vector().fromBufferAttribute(position,i)
  const index=mesh.index.array
  const diameter=2*byId.bennu.r
  assert.equal(index.length,3*196608)
  mesh.computeBoundingBox()
  const [x,z,y]=mesh.boundingBox.getSize(vector()).multiplyScalar(diameter*1000).toArray()
  for(const [actual,expected] of [[x,567.46453],[y,545.77008],[z,498.593]])assert.ok(Math.abs(actual-expected)<.016)
  let volume=0
  for(let i=0;i<index.length;i+=3){
    const a=p(index[i]),b=p(index[i+1]),c=p(index[i+2])
    const det=a.dot(b.cross(c))
    assert.ok(det>0)
    volume+=det/6
  }
  assert.ok(Math.abs(volume*diameter**3-.06131080166)<1e-7)
  for(let i=0;i<position.count;i++){
    const u=(uv.getX(i)-.5)*Math.PI*2
    const v=(.5-uv.getY(i))*Math.PI
    const direction=vector(Math.cos(v)*Math.cos(u),Math.sin(v),-Math.cos(v)*Math.sin(u))
    assert.ok(direction.distanceTo(p(i).normalize())<.0002)
  }
  mesh.dispose()
})

test('Bennu’s pole and prime meridian follow OSIRIS-REx bennu_v17.tpc',()=>{
  const axis=pole(85.45864,-60.36468)
  const equator=pole(175.45864,0)
  // UTC 2000-01-01 12:00 and 2020-10-21 00:00, converted to TDB
  // before evaluating the PCK’s quadratic prime meridian formula.
  for(const [jd,degrees] of [[2451545,151.98378690],[2459143.5,298.10634012]]){
    const q=frame(byId.bennu,jd)
    const prime=vector(1).applyQuaternion(q)
    assert.ok(vector(0,1).applyQuaternion(q).distanceTo(axis)<1e-10)
    assert.ok(equator.clone().applyAxisAngle(axis,DEG*degrees).distanceTo(prime)<1e-7)
  }
})
