import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Vector3} from 'three'
import {dynamicalDays,planetPosition} from '../src/planets.js'
import {readFacets} from '../src/missionFacets.js'
import {minors,minorPosition,minorModel,population} from '../src/minor/index.js'
import {unpackBelts} from '../src/minor/population.js'

// Max residual sample for each body on the independent 37-day grid,
// followed by maxima on the odd (withheld) samples of each dense arc.
// Geometric heliocentric J2000 ecliptic coordinates from JPL Horizons.
// Columns are body, JD TDB, x, y, z in km.
const cases=[
  ["pallas",2485209.5,-57966261.87831421,266445856.373886,-179084998.134999],
  ["hygiea",2472185.5,-17878540.17488057,-421126327.3199599,-6731057.430925339],
  ["psyche",2439699.5,-493643730.9946181,-25903358.54574876,14193014.82428339],
  ["lutetia",2435074.5,282620137.0940346,-115154522.578014,-15951582.83247221],
  ["ida",2446655.5,300479459.5280651,282182067.7640452,8046547.640603647],
  ["mathilde",2453796.5,295787464.6027858,57859498.51256332,-7054251.464884244],
  ["eros",2421162.5,33274131.39779188,173875119.1227739,24248562.00906117],
  ["gaspra",2452205.5,146918010.1807117,-279106608.8651884,15843445.34458056],
  ["halley",2418424.5,30935033.43708188,714488258.5666349,-111059445.6255195],
  ["tempel",2485801.5,371013023.5520128,612717769.3713362,-14218611.99692503],
  ["wild",2452575.5,219360432.6881932,421849784.8664837,-25822626.35155144],
  ["hartley",2463046.5,-612759752.2439016,-69299417.66259989,-81873575.26100369],
  ["halley",2418792.25,7375307.664699978,-92518973.19526243,17493754.49431153],
  ["halley",2418938.25,-385086647.4804181,-15087270.6228527,-102844188.1836125],
  ["halley",2446246.75,92719548.38092624,506929701.1052538,-58539255.96499354],
  ["halley",2446643.25,-412763870.8823521,-1203889.405555494,-112938989.6318491],
  ["halley",2473762.25,69156406.1330183,586229198.2995942,-77773862.36805737],
  ["halley",2474120.375,-236558223.7949801,-83573636.29059632,-52439402.97467034],
  ["halley",2474288.25,-538528997.6103015,69767954.92253211,-162485109.0972555],
  ["wild",2442214.84375,671731792.695567,-325038775.8506215,30369845.52302189],
  ["wild",2442366.37890625,744400017.7485561,-171537396.7936635,-21256969.09974593],
  ["wild",2443766.03125,-163219210.9408875,-205564373.9615735,14943317.949641],
  ["wild",2472963.90625,721854998.4186778,173394144.4062281,-33054420.49596199],
  ["hartley",2441055.390625,-403126337.1450366,-697895385.3088138,17632837.76748827]
]
const utc = tdb=>{
  let jd=tdb
  for(let i=0;i<3;i++)jd=tdb-(dynamicalDays(jd)-(jd-2451545))
  return jd
}
const data = id=>new Uint8Array(readFileSync(new URL('../assets/minor/'+id+'.bin',import.meta.url))).buffer

test('Selectable minor bodies follow Horizons across the clock and its closest encounters',()=>{
  assert.equal(minors.length,12)
  for(const [k,[id,tdb,...xyz]] of cases.entries()){
    const pos=minorPosition(id,utc(tdb))
    const distance=Math.hypot(...pos.map((x,i)=>x-xyz[i]))
    assert.ok(distance<(k<12?.4:.12),id+' at '+tdb+' differs by '+distance+' km')
  }
  for(const b of minors){
    for(const jd of [2415020.5,2488069.5]){
      for(const t of [jd-b.period/2,jd,jd+b.period/2]){
        assert.ok(minorPosition(b.id,t).every(Number.isFinite))
      }
    }
  }
  assert.throws(()=>minorPosition('eros',NaN),RangeError)
  assert.throws(()=>minorPosition('missing',2451545),RangeError)
})

test('Halley is retrograde and Wild 2 changes orbit in its 1974 Jupiter encounter',()=>{
  const jd=2446471
  const [x,y]=minorPosition('halley',jd)
  const [u,v]=minorPosition('halley',jd+1)
  assert.ok(x*v-y*u<0)
  const at=2442300.56
  const j=planetPosition('jupiter',at)
  const gap=Math.hypot(...minorPosition('wild',at).map((x,i)=>x-j[i]))
  assert.ok(gap>980000 && gap<1000000)
  const nearest=(from,to)=>{
    let d=Infinity
    for(let t=from;t<to;t+=10)d=Math.min(d,Math.hypot(...minorPosition('wild',t)))
    return d/149597870.7
  }
  assert.ok(nearest(at-6200,at)>4)
  assert.ok(nearest(at,at+2600)<2)
})

test('All minor-body meshes are scaled to one unit per half-length',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(data(url.split('/').at(-1).split('.')[0])))
  for(const b of minors){
    assert.ok(b.r===b.eq && b.r===b.polar && b.a>b.r && b.period>0)
    const model=['wild','hartley','tempel'].includes(b.id)
    const g=model?(await minorModel(b.id)).geometry:readFacets(data(b.id)).scale(2,2,2)
    g.computeBoundingBox()
    const size=g.boundingBox.getSize(new Vector3())
    assert.ok(Math.max(...size.toArray())>1.78 && Math.max(...size.toArray())<2.001,b.id)
    assert.ok(g.index.count>=9000,b.id)
    assert.equal(g.attributes.normal.count,g.attributes.position.count)
    assert.equal(g.attributes.uv.count,g.attributes.position.count)
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  }
})

test('Catalogue markers use distinct JPL identities and mutually perpendicular Kepler axes',()=>{
  const file=data('belts')
  const {A,B,params,epoch}=unpackBelts(file)
  assert.equal(epoch,2461200.5-2451545)
  const ids=new Set(),view=new DataView(file),groups=[0,0,0]
  for(let j=0;j<A.length/3;j++){
    const spk=view.getUint32(24*(j+1),true)
    ids.add(spk)
    const p=new Vector3().fromArray(A,j*3),q=new Vector3().fromArray(B,j*3)
    const [M,motion,e,group]=params.subarray(j*4,j*4+4)
    groups[group]++
    assert.ok(M>=0 && M<2*Math.PI && motion>0 && e>=0 && e<1)
    assert.ok(Math.abs(p.dot(q))<p.length()*q.length()*1e-6)
    assert.ok(Math.abs(q.length()/p.length()-Math.sqrt(1-e*e))<1e-6)
    assert.ok(p.length()>[2,5,30][group] && p.length()<[3.3,5.4,3000][group])
  }
  assert.equal(ids.size,17787)
  assert.deepEqual(groups,[13991,1600,2196])
  for(const design of [1,2,4,10,16,21,243,253,433,951,136108,136199,136472,486958])
    assert.ok(!ids.has(20000000+design))
  assert.throws(()=>unpackBelts(file.slice(0,-1)),/Invalid/)
})

test('Population is lazy, switches off independently and fades away on approach',async t=>{
  const scene=new Scene()
  const cam={dist:26*149597870.7,origin:new Vector3(0,0,26*149597870.7),focal:1190}
  let wake
  const ready=new Promise(resolve=>wake=resolve)
  const load=t.mock.method(globalThis,'fetch',async url=>new Response(data(url.includes('trojans')?'trojans':'belts')))
  const draw=population(scene,wake)
  draw(cam,2451545,false)
  assert.equal(load.mock.callCount(),0)
  draw(cam,2451545,true)
  await ready
  draw(cam,2451545,true)
  const [layer]=scene.children
  assert.ok(layer.visible)
  assert.ok(layer.material.uniforms.strength.value.x>0)
  draw(cam,2451545,false)
  assert.equal(layer.visible,false)
  draw({...cam,dist:40000},2451545,true)
  assert.equal(layer.visible,false)
  assert.equal(load.mock.callCount(),2)
  assert.match(load.mock.calls[1].arguments[0],/trojans\.bin$/)
})
