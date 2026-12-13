import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {AU,DEG,byId,locate,major,pole,vector} from '../src/space.js'
import {decode,galactic,pcKm} from '../src/sky/astrometry.js'
import {phaseMagnitude,planetMagnitude,visibleFraction} from '../src/sky/photometry.js'

const assets=new URL('../assets/sky/',import.meta.url)
const binary=readFileSync(new URL('hyg.bin',assets))
const {data,count,rgb}=decode(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength))
const arcsec=3600/DEG

test('HYG magnitude selection, unit directions and blue Sirius at J2000',()=>{
  assert.equal(count,41409)
  assert.equal(data.every(Number.isFinite),true)
  let nakedEye=0
  for(let i=0;i<count;i++){
    const k=8*i
    assert.ok(Math.abs(vector().fromArray(data,k).length()-1)<1e-6)
    assert.ok(data[k+6]>=0&&data[k+7]<=8)
    if(data[k+7]<=6.5)nakedEye++
  }
  assert.equal(nakedEye,8883)
  // SIMBAD for Sirius A. HYG stores an older astrometric solution.
  const sirius=pole(15*(6+45/60+8.91728/3600),-(16+42/60+58.0171/3600))
  assert.ok(sirius.angleTo(vector().fromArray(data))*arcsec<.5)
  assert.ok(Math.abs(data[7]+1.44)<.001&&rgb[0]<rgb[2])
})
test('Sirius shifts with epoch and observer position',()=>{
  const dir=vector().fromArray(data).normalize(),v=vector().fromArray(data,3)
  const east=pole(101.287215+90,0),north=dir.clone().cross(east)
  assert.ok(Math.abs(v.dot(east)*arcsec+.54601)<.0002)
  assert.ok(Math.abs(v.dot(north)*arcsec+1.22308)<.0002)
  const seen=dir.clone().addScaledVector(east,-AU*data[6]/pcKm)
  assert.ok(Math.abs(dir.angleTo(seen)*arcsec-.3792)<.0002)
})
test('Galactic centre, pole and both Magellanic Clouds have the expected orientation',async()=>{
  assert.ok(pole(266.405,-28.936).applyMatrix3(galactic).angleTo(vector(1,0,0))*arcsec<1)
  assert.ok(pole(192.85948,27.12825).applyMatrix3(galactic).z>.999999)
  const map=sharp(readFileSync(new URL('milky-way.webp',assets)))
  const mean=async(x,y)=>{
    const values=await map.clone().extract({left:x-12,top:y-12,width:24,height:24}).raw().toBuffer()
    return values.reduce((sum,p)=>sum+p,0)/values.length
  }
  for(const [a,d] of [[80.894,-69.756],[13.2,-72.8]]){
    const g=pole(a,d).applyMatrix3(galactic)
    const x=Math.round(4096*(.5-Math.atan2(g.y,g.x)/(2*Math.PI)))
    const y=Math.round(2048*(.5-Math.asin(g.z)/Math.PI))
    const brightness=await mean(x,y)
    assert.ok(brightness>2*await mean(4096-x,y)&&brightness>2*await mean(x,2048-y))
  }
})
test('Foreground bodies block the Sun, the host globe and more distant bodies do not',()=>{
  const source={pos:vector(100),r:10},body={pos:vector(50),r:5}
  const light=()=>visibleFraction(vector(),source,[source,body])
  assert.equal(light(),0)
  body.pos.y=5
  assert.ok(light()>.5&&light()<.75)
  body.pos.set(0,0,0)
  assert.equal(light(),1)
  body.pos.x=120
  assert.equal(light(),1)
})
test('Planet phase curves remain finite, and Venus agrees with JPL at J2000',()=>{
  locate(2451545)
  for(const id of major)for(let a=0;a<=180;a+=.5)assert.ok(Number.isFinite(phaseMagnitude(id,a)))
  // Horizons geocentric observer, 2000-01-01 12:00 UTC, quantity 9.
  assert.ok(Math.abs(planetMagnitude(byId.venus,byId.earth.pos)+4.066)<.002)
  assert.equal(planetMagnitude(byId.earth,byId.earth.pos),Infinity)
})
