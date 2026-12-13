import assert from 'node:assert/strict'
import {test} from 'node:test'
import {instrument,antikytheraModel,antikytheraDrag,drawAntikythera,dialNames} from '../src/history/antikythera.js'

const year=365.25, month=year*19/235
const near=(x,y,tolerance=1e-8)=>assert.ok(Math.abs(x-y)<tolerance,x+' differs from '+y)

test('The three pairs drive the mean lunar pointer before the pin and slot correction',()=>{
  const turn=instrument(19*year)
  near(turn.stages[0],19)
  near(turn.stages[1],-32)
  near(turn.stages[2],64)
  near(turn.stages[3],-254)
  for (const d of [0,1,9,129,-184,6432]){
    const m=instrument(d)
    near(-m.stages[3]*2*Math.PI+m.correction,m.rings[0].longitude)
    near(m.rings[3].longitude,m.sun)
    near(m.illumination,(1-Math.cos(m.phase))/2)
    near(Math.hypot(...m.pin),9.6)
    near(Math.sin(m.slot)* (m.pin[0]-1.1),Math.cos(m.slot)*m.pin[1])
  }
})

test('Calendar and eclipse spirals have distinct reset dates and signed motion',()=>{
  near(instrument(235*month).metonic,0)
  near(instrument(223*month).saros,0)
  near(instrument(669*month).exeligmos,0)
  near(instrument(4*year).games,0)
  near(instrument(-month*.5).metonic,234.5)
  near(instrument(-month*.5).saros,222.5)
  near(instrument(223*month).anomaly,2*Math.PI*239)
  near(instrument(223*month).metonic,223)
})

test('2008 supplementary figures 16 and 20 give 18 traced positions and 51 modelled glyphs',()=>{
  const marks=Array.from({length:223},(_,i)=>instrument((i+.5)*month).warning)
  assert.equal(marks.filter(m=>m.trace).length,18)
  assert.equal(marks.filter(m=>m.solar).length,27)
  assert.equal(marks.filter(m=>m.lunar).length,38)
  assert.equal(marks.filter(m=>m.lunar||m.solar).length,51)
  assert.equal(marks.filter(m=>m.trace&&!m.lunar&&!m.solar).length,0)
  assert.deepEqual(marks[136],{lunar:true,solar:true,trace:true})
  assert.deepEqual(marks[12],{lunar:false,solar:true,trace:true})
})

test('Turning the dials by hand respects their own periods, pan, zoom and reverse motion',()=>{
  const w=1000,h=500,state={mode:2,value:0,dx:30,dy:4,zoom:1.5}
  const cx=w/2+state.dx+(.26*w-w/2)*state.zoom
  const x=w/2+state.dx+(.74*w-w/2)*state.zoom
  const cy=h/2+state.dy
  near(antikytheraDrag(w,h,state,cx,cy-170,cx+170,cy),month*235/20)
  near(antikytheraDrag(w,h,state,x+170,cy,x,cy-170),-month*223/16)
  assert.equal(antikytheraDrag(w,h,state,cx,cy,cx+170,cy),null)
  const base={...state,mode:0,dx:0,dy:0,zoom:1}
  near(antikytheraDrag(w,h,base,232.5,150,332.5,250),year/4)
  near(antikytheraDrag(w,h,base,598.75,170,678.75,250),month*223/(239*4))
})

test('Reconstruction draws finite coordinates across desktop, mobile and short views',()=>{
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    measureText:t=>({width:t.length*7})
  },{get(target,k){return target[k]??((...args)=>{
    for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k))
  })}})
  for(const [width,height] of [[1120,540],[390,510],[320,225],[530,297]]){
    for(const mode of antikytheraModel.options.keys())for(const value of [0,9,-2,136.2*month]){
      drawAntikythera(ctx,width,height,{zoom:1,dx:0,dy:0,labels:true,mode,value})
    }
  }
})

const metrics={measureText(t){return {width:t.length*.57*parseFloat(this.font)}}}
const disjoint=(a,b)=>Math.abs(a.x-b.x)>=a.w+b.w||Math.abs(a.y-b.y)>=a.h+b.h

test('Dial names clear the zodiac, hub, beads and one another through conjunctions',()=>{
  for(const [r,zoom,count] of [[76,1,2],[76,1.35,7],[90,1,7],[126,1,7],[189,1,7]]){
    let old
    for(let i=-200;i<=200;i++){
      // Include the exact day-zero conjunction and run time backwards.
      const m=instrument(-i*.96)
      const names=dialNames(metrics,r,m,zoom,old)
      assert.equal(names.length,count)
      assert.equal(new Set(names.map(n=>n.name)).size,count)
      const blocked=[{x:0,y:0,w:.105*r,h:.105*r}]
      for(const [k,{longitude:a}] of m.rings.entries()){
        const path=r*[.187,.2785,.3695,.46,.5515,.6425,.7335][k]
        const bead=r*([.062,.033,.033,.046][k]||.033)
        blocked.push({x:path*Math.sin(a),y:-path*Math.cos(a),w:bead,h:bead})
      }
      for(const n of names){
        assert.ok(Math.hypot(Math.abs(n.x)+n.w,Math.abs(n.y)+n.h)<.8*r)
        assert.ok(blocked.every(b=>disjoint(n,b)),n.name+' overlapped at step '+i)
        blocked.push(n)
      }
      old=names
    }
  }
})

test('Sun and Moon stay attached during playback and fixed axes keep their captions',()=>{
  const names=new Map()
  const ctx=new Proxy({
    ...metrics,
    createRadialGradient:()=>({addColorStop(){}}),
    fillText:(s,x,y)=>names.set(s,{x,y})
  },{get:(a,k)=>a[k]??(()=>{})})
  for(const [w,h] of [[940,490],[390,548],[320,245]]){
    const state={mode:0,dx:0,dy:0,zoom:1,labels:true}
    let last
    const draw=value=>{
      state.value=value
      names.clear()
      drawAntikythera(ctx,w,h,state)
      return new Map(names)
    }
    // The original solver could switch sides every frame near day nine,
    // even at real time. At 60 fps the hands barely move in one frame.
    for(let i=0;i<100;i++){
      const frame=draw(9+i/60)
      for(const key of ['Sun','Moon']){
        const curr=frame.get(key)
        assert.ok(curr)
        if(last){
          const prev=last.get(key)
          assert.ok(Math.hypot(curr.x-prev.x,curr.y-prev.y)<1,key+' jumped on frame '+i)
        }
      }
      last=frame
    }
    assert.deepEqual(draw(state.value),last)
    if(w===940){
      const a=draw(-.001),b=draw(.001)
      for(const key of ['Pin axis','Slot axis']){
        assert.ok(a.has(key))
        assert.deepEqual(a.get(key),b.get(key))
      }
    }
    state.labels=false
    const hidden=draw(9)
    for(const key of ['Sun','Moon','Pin axis','Slot axis'])assert.ok(!hidden.has(key))
  }
})
