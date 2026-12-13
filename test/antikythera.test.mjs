import assert from 'node:assert/strict'
import {test} from 'node:test'
import {instrument,antikytheraModel,antikytheraDrag,drawAntikythera} from '../src/history/antikythera.js'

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
