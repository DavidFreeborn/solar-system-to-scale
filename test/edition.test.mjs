import assert from 'node:assert/strict'
import test from 'node:test'
import {all,byId,sun,locate,lightTime,toJD,frame,blockers,vector} from '../src/space.js'
import {barycentricOffset} from '../src/moons.js'
import {missions,probePosition,available} from '../src/missions.js'
import {tracks} from '../src/missions.js'
import {moments} from '../src/events.js'
const at=iso=>toJD(Date.parse(iso+'Z'))

test('Both Pluto and Charon orbit outside the common centre of mass',()=>{
  for(let d=0;d<7;d+=.125){
    const jd=at('2015-07-14T11:32')+d
    locate(jd)
    const p=vector(...barycentricOffset('pluto',jd)),c=p.clone().add(byId.charon.rel)
    assert(p.length()>byId.pluto.r&&p.length()<2200)
    assert(c.length()>17000&&c.length()<18000)
    assert(p.angleTo(c)>3.14)
  }
})
test('New Horizons sees Pluto near longitude 180° and Charon near 0°',()=>{
  const t=at('2015-07-14T11:32')
  locate(t);lightTime(byId.horizons,t)
  for(const [b,dir] of [[byId.pluto,-1],[byId.charon,1]]){
    const sub=byId.horizons.pos.clone().sub(b.pos).normalize().applyQuaternion(frame(b,b.emission).invert())
    assert(sub.x*dir>.98&&Math.abs(sub.z)<.03)
  }
})
test('Historic transits, conjunction and eclipses fit the selected lines of sight',()=>{
  assert.equal(moments.length,35)
  for(const [key,,date,id,from,angle] of moments){
    const t=at(date)
    locate(t)
    const body=byId[id]
    if(from){
      const source=byId[from]
      assert(!source.missing)
      lightTime(source,t)
      const dir=b=>b.pos.clone().sub(source.pos)
      const half=Math.asin(body.r/dir(body).length())*180/Math.PI
      assert(half*2<angle&&half*2/angle>.02,key)
      if(body===sun&&source===byId.earth){
        const inner=key.startsWith('venus')?byId.venus:byId.mercury
        assert(dir(inner).length()<dir(sun).length())
        assert(dir(inner).angleTo(dir(sun))*180/Math.PI<half)
        assert(inner.emission<t)
      }
      if(key==='conjunction'){
        const arcmin=dir(body).angleTo(dir(byId.saturn))*10800/Math.PI
        assert(arcmin>5.5&&arcmin<6.8)
      }
    }else if(id==='moon')assert.equal(blockers(body)[0].shadow,1)
    else if(id==='earth')assert(blockers(body).some(c=>c.r===byId.moon.r))
  }
})
test('Spacecraft tracks have finite windows and preserve their endpoints',()=>{
  assert.equal(missions.length,17)
  for(const b of missions){
    assert(!available(b,b.start-.1)&&!available(b,b.end+.1))
    assert(available(b,b.epochJD))
    const rows=tracks[b.id]
    for(const [jd,row] of [[b.start,rows[0]],[b.end,rows.at(-1)]]){
      const d=vector(...probePosition(b.id,jd)).distanceTo(vector(...row.slice(1,4)))
      assert(d<.01,b.id)
    }
  }
  locate(at('1919-05-29T13:08'))
  assert(all.filter(b=>b.kind==='craft').every(b=>b.missing))
})
