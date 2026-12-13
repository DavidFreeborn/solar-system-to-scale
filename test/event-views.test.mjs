import assert from 'node:assert/strict'
import test from 'node:test'
import {byId,locate,positionAt,lightTime,sun,DEG,frame,vector} from '../src/space.js'
import {events,moments} from '../src/events.js'
import {programme,encounterTrack,eventHash,updateShadowCentre} from '../src/eventViews.js'
import {shadowRadius} from '../src/eventLines.js'
import {ranges} from '../src/rings.js'
import {rates} from '../src/rates.js'
import {visibleFraction} from '../src/sky/photometry.js'

const all=moments.map(programme)
const ship=p=>byId[p.row[4]]
const valid=new Set(rates.map(([r])=>r))
test('All 29 events keep their original links and offer distinct, shareable views',()=>{
  const addresses=new Set()
  assert.deepEqual(events.map(([,group])=>group.length),[7,5,14,3])
  for(const p of all){
    assert.equal(eventHash(p,p.views[0]),'#event/'+p.key)
    assert(p.views.length>=3)
    assert.equal(new Set(p.views.map(v=>v.label)).size,p.views.length)
    for(const v of p.views){
      const address=eventHash(p,v)
      assert(!addresses.has(address))
      addresses.add(address)
      assert(valid.has(v.speed||p.speed),address)
      if(v.from)assert(byId[v.from]&&byId[v.id]&&v.from!==v.id,address)
      for(const id of v.ids||[])assert(byId[id],id)
    }
  }
  assert.equal(addresses.size,104)
})
test('All 14 flight paths agree with simultaneous positions in the target frame',()=>{
  let count=0
  for(const p of all.filter(p=>ship(p)?.mission)){
    const v=p.views.find(v=>v.probe),b=byId[v.id],c=ship(p)
    const path=encounterTrack(p,v)
    assert.equal(path.length,481)
    assert(p.time-p.span/86400>=c.start&&p.time+p.span/86400<=c.end)
    for(let i=0;i<=480;i+=20){
      const t=p.time+(i-240)*p.span/(86400*240)
      locate(t)
      assert(path[i].distanceTo(c.pos.clone().sub(b.pos))<1e-4,p.key)
      assert(path[i].length()>(b.eq||b.r),p.key)
    }
    count++
  }
  assert.equal(count,14)
})
test('Both shadow sections start with the entire Moon inside the umbra and span both penumbral contacts',()=>{
  for(const p of all.filter(p=>p.views.some(v=>v.crossing))){
    for(const phase of [-1,0,1]){
      locate(p.time+phase*p.span/86400)
      const v={origin:byId.earth.pos.clone()}
      updateShadowCentre(v)
      const {earth,moon}=byId
      const umbra=shadowRadius(earth.r,earth.pos.length(),v.depth)
      const penumbra=shadowRadius(earth.r,earth.pos.length(),v.depth,true)
      assert(umbra>0&&umbra<earth.r&&penumbra>earth.r)
      assert(Math.abs(v.origin.dot(earth.pos.clone().normalize()))<1e-6)
      if(!phase){
        assert(v.origin.length()+moon.r<umbra)
        lightTime(moon,p.time)
        assert(visibleFraction(moon.pos,sun,[earth])<1e-5)
      }else assert(v.origin.length()-moon.r>penumbra)
    }
  }
})
test('Transit windows include the approaches and departures on either side of the solar disc',()=>{
  for(const p of all.filter(p=>p.views[0].key==='transit')){
    const {earth}=byId,planet=byId[p.views[1].id]
    for(const phase of [-1,0,1]){
      const t=p.time+phase*p.span/86400
      locate(t);lightTime(earth,t)
      const line=planet.pos.clone().sub(earth.pos)
      const distance=line.angleTo(sun.pos.clone().sub(earth.pos))
      const radii=Math.asin(sun.r/earth.pos.length())+Math.asin(planet.r/line.length())
      assert(phase?distance>radii:distance<radii,p.key)
    }
  }
})
test('Jupiter and Saturn fit together in the Earth view at conjunction',()=>{
  const p=all.find(p=>p.key==='conjunction'),dir=b=>positionAt(b,p.time).sub(positionAt(byId.earth,p.time))
  assert(dir(byId.jupiter).angleTo(dir(byId.saturn))/DEG<p.views[0].angle*.6)
})
test('The line of sight from Cassini to Titan starts clear of the rings and crosses them during playback',()=>{
  const p=all.find(p=>p.key==='cassini04')
  const {saturn,titan,cassini}=byId
  const [[inner,outer]]=ranges.saturn
  function crossing(t){
    locate(t)
    lightTime(cassini,t)
    const eye=cassini.pos.clone().sub(saturn.pos)
    const ray=titan.pos.clone().sub(cassini.pos)
    const normal=vector(0,1,0).applyQuaternion(frame(saturn,saturn.emission))
    const f=-eye.dot(normal)/ray.dot(normal)
    assert(f>0&&f<1)
    return eye.addScaledVector(ray,f).length()
  }
  assert(crossing(p.time)>outer)
  const during=crossing(p.time+10/1440)
  assert(during>inner&&during<outer)
})
