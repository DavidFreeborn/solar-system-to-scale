import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,locate,positionAt} from '../src/space.js'
import {Camera} from '../src/views.js'
import {moments} from '../src/events.js'
import {programme,frameChart} from '../src/eventViews.js'
import {advanceFlight,flightPosition} from '../src/flights.js'

const journeys=moments.filter(x=>x[3]==='journey').map(programme)
const camera=(w,h)=>{
  globalThis.matchMedia=()=>({matches:true})
  const c=new Camera()
  delete globalThis.matchMedia
  c.resize(w,h)
  return c
}
test('All six journeys have ordered close passes and their windows stay inside the full track',()=>{
  assert.equal(journeys.length,6)
  for(const f of journeys){
    const [a,b]=f.views[0].range
    const probe=byId[f.journey]
    if(probe)assert(a>=probe.start&&b<=probe.end)
    let last=a
    for(const v of f.views.filter(v=>v.local)){
      const [from,to]=v.range
      assert(from>=last&&from<to&&to<=b,f.key+'/'+v.key)
      last=to
      if(!v.closest)continue
      const d=flightPosition(v,v.closest).length()
      assert(d>byId[v.id].r,f.key+'/'+v.key)
      assert(d<flightPosition(v,from).length()&&d<flightPosition(v,to).length())
    }
  }
})
test('Dated paths agree with the moving marker in the chosen reference frame at both ends and between samples',()=>{
  const cam=camera(1240,620)
  for(const f of journeys)for(const shot of f.views){
    const [a,b]=shot.range
    locate(a);cam.go(shot.id,a,true);frameChart(cam,f,shot)
    const v=cam.chart
    assert.equal(v.times[0],a)
    assert.equal(v.times.at(-1),b)
    for(const fraction of [0,.013,.472,.5,.995,1]){
      const t=a+fraction*(b-a)
      const text=advanceFlight(v,t)
      assert(!/NaN|Infinity/.test(text))
      assert(v.times[v.index]<=t&&v.times[v.index+1]>=t)
      if(byId[f.journey]){
        const probe=positionAt(byId[f.journey],t)
        assert(v.marker.clone().add(positionAt(byId[v.id],t)).distanceTo(probe)<.0001)
      }
    }
    assert(v.track.at(-1).distanceTo(v.marker)<1e-5)
  }
})
test('Both oblique eclipse views keep the Sun and shadow source in frame on phone and desktop',()=>{
  for(const [w,h] of [[1160,515],[320,296],[390,490],[768,735],[844,206]]){
    const cam=camera(w,h)
    for(const f of moments.slice(0,7).map(programme))for(const shot of f.views.filter(v=>v.angleView)){
      locate(f.time);cam.go(shot.id,f.time,true);frameChart(cam,f,shot);cam.move(0,16,f.time)
      for(const id of ['sun',shot.eclipse,shot.id]){
        const s=byId[id].screen
        assert(s.visible&&s.x>0&&s.x<w&&s.y>0&&s.y<h,JSON.stringify([w,h,f.key,shot.key,id,s]))
      }
      if(shot.angleView==='behind'){
        const p=['sun',shot.eclipse,shot.id].map(id=>byId[id].screen)
        for(let j=0;j<2;j++){
          const a=p[j],b=p[j+1]
          assert(a.x<b.x&&Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r,JSON.stringify([f.key,w,h,p]))
        }
      }
    }
  }
})
