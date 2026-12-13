import {test} from 'node:test'
import assert from 'node:assert/strict'
import {register} from 'node:module'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {byId,frame,locate,toJD,vector} from '../src/space.js'
import {ranges} from '../src/rings.js'
import {phaseMagnitude,planetMagnitude} from '../src/sky/photometry.js'

// Match the build's text imports without writing a browser bundle.
register('data:text/javascript,'+encodeURIComponent(`
  import {readFile} from 'node:fs/promises'
  export async function load(url,context,next){
    if(!/\\.(frag|vert)$/.test(url))return next(url,context)
    const source='export default '+JSON.stringify(await readFile(new URL(url),'utf8'))
    return {format:'module',source,shortCircuit:true}
  }`))
const {offsetMaps,mapFor}=await import('../src/models.js')

async function mosaic(id,detail=false){
  const file=detail?'../detail/'+id+'.webp':mapFor(id)
  const map=new URL('../assets/maps/'+file,import.meta.url)
  const data=await sharp(fileURLToPath(map)).resize(360,180).greyscale().raw().toBuffer()
  return (latitude,west)=>{
    const x=(180-west+(offsetMaps.has(id)?180:0)+360)%360
    let sum=0
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
      sum+=data[(90-latitude+j)*360+(x+i+360)%360]
    }
    return sum/441
  }
}

test('Cassini maps put dark Iapetus terrain and bright Dione terrain on the leading side',async()=>{
  // The synchronous frame points +X at Saturn. Orbital motion is toward
  // local +Z, at 90° west. Sample both versions of each actual map.
  const jd=toJD(Date.UTC(2026,11,13,12))
  locate(jd)
  for(const id of ['iapetus','dione','rhea','tethys']){
    const b=byId[id],ahead=vector(0,0,1).applyQuaternion(frame(b,jd)),now=b.rel.clone()
    locate(jd+.0001)
    assert.ok(b.rel.clone().sub(now).normalize().dot(ahead)>.99)
    locate(jd)
    for(const detail of [false,true]){
      const sample=await mosaic(id,detail),ratio=sample(0,90)/sample(0,270)
      assert.ok(id==='iapetus'?ratio<.3:ratio>1.15,id+' '+ratio)
    }
  }
})
test('Titan surface map places dark Kraken Mare near 68° N, 310° W',async()=>{
  const sample=await mosaic('titan')
  assert.ok(sample(68,310)<.65*sample(68,130))
})
test('Voyager 2 sees the season of sunlight at Triton’s south pole',()=>{
  const jd=toJD(Date.UTC(1989,7,25,5))
  locate(jd)
  const {triton}=byId
  const south=vector(0,-1,0).applyQuaternion(frame(triton,jd))
  assert.ok(south.dot(triton.pos.clone().normalize().negate())>.68)
})
test('Ring system dimensions match the PDS tables and Haumea occultation',()=>{
  assert.deepEqual(ranges.saturn[0].slice(0,2),[74491,136770])
  assert.deepEqual(ranges.jupiter.slice(-2).map(r=>r.slice(0,2)),[[122400,181350],[122400,221900]])
  for(const [id,centre,width] of [['uranus',51149,58.1],['neptune',62933,15],['haumea',2287,70]]){
    const [inner,outer]=ranges[id].at(-1)
    assert.equal((inner+outer)/2,centre)
    assert.ok(Math.abs(outer-inner-width)<1e-8)
  }
})
test('Uranus and Neptune use the small-phase fits and Neptune’s secular brightening',()=>{
  assert.equal(phaseMagnitude('uranus',3),-7.110)
  for(const [year,m] of [[1975,-6.89],[1990,-6.944],[2026,-7]]){
    const b={id:'neptune',emission:2451545+(year-2000)*365.25,r:24622,pos:vector(149597870.7)}
    assert.ok(Math.abs(planetMagnitude(b,vector())-m)<1e-10)
  }
})
