import test from 'node:test'
import assert from 'node:assert/strict'
import {
  antikythera, deg, ellipse, epicyclet, ibn, layers, mercury, planetaryDial, ptolemy, system, tau, tusi
} from '../src/history/geometry.js'
import { models } from '../src/history/models.js'
import { draw } from '../src/history/draw.js'

const close=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps, a+' differs from '+b)
const distance=(a,b=[0,0])=>Math.hypot(a[0]-b[0],a[1]-b[1])
const azimuth=(a,b=[0,0])=>Math.atan2(a[1]-b[1],a[0]-b[0])
const equalDirection=(a,b)=>close(Math.cos(a-b),1)

test('The Antikythera pair models 235 synodic months in 19 years and 239 anomalies per 223 months',()=>{
  const year=365.25
  const a=antikythera(19*year)
  close((a.moon-a.correction-a.sun)/tau,235)
  close(antikythera(223/235*19*year).anomaly/tau,239)
  close(antikythera(0).illumination,0)
  let maximum=0
  for(let t=0;t<30;t+=.1) {
    const {pin,axis,slot,correction,illumination}=antikythera(t)
    close(distance(pin),9.6)
    close(distance(axis),1.1)
    equalDirection(azimuth(pin,axis),slot)
    assert.ok(illumination>=0&&illumination<=1)
    maximum=Math.max(maximum,Math.abs(correction))
  }
  close(maximum,Math.asin(1.1/9.6),.00001)
})

test('The proposed planetary dial repeats each angular reading at its reconstructed interval',()=>{
  const initial=planetaryDial(12)
  assert.deepEqual(initial.map(p=>p.name),['Moon','Mercury','Venus','Sun','Mars','Jupiter','Saturn'])
  for(const [i,years] of [0,480,462,1,284,344,442].entries()){
    if(i)equalDirection(initial[i].longitude,planetaryDial(12+years*365.25)[i].longitude)
  }
})

test('The Martian epicycle turns uniformly as seen from the equant, and Mars reverses as seen from Earth',()=>{
  for(let d=-780;d<=780;d+=10){
    const {centre,equant,carrier,mars,longitude,anomaly}=ptolemy(d)
    close(distance(centre),6)
    close(distance(equant),12)
    close(distance(centre,carrier),60)
    close(distance(mars,carrier),39.5)
    equalDirection(azimuth(carrier,equant),longitude)
    equalDirection(azimuth(mars,carrier),longitude+anomaly)
  }
  const lon=t=>azimuth(ptolemy(t).mars)
  assert.ok(lon(-70)<lon(-40) && lon(-40)>lon(40) && lon(40)<lon(70))
  close((ptolemy(1).longitude-ptolemy(0).longitude)/deg,31/60+26/60**2+36/60**3+53/60**4+51/60**5+33/60**6)
})

test('Al-Ṭūsī’s two rotations generate exact rectilinear motion',()=>{
  for(let a=0;a<tau;a+=.021){
    const {centre,point}=tusi(a)
    close(distance(centre),.5)
    close(distance(centre,point),.5)
    close(point[0],Math.cos(a))
    close(point[1],0)
  }
})

test('Ibn al-Shāṭir’s two lunar radii subtract at syzygy and add at quadrature',()=>{
  const quarter=180/(24+22/60+53/3600+52/216000+3/12960000)
  for(let n=0;n<18;n++){
    const {carrier,second,moon}=ibn(quarter*n)
    close(distance(carrier),60)
    close(distance(second,carrier),6+35/60)
    close(distance(second,moon),1+25/60)
    close(distance(moon,carrier),n%2?8:5+10/60)
  }
})

test('The systems differ in which bodies follow the Sun and which follow Earth',()=>{
  for (const key of ['capella','tycho','copernicus','nilakantha']){
    const {earth,sun,moon,list}=system(key,413)
    close(distance(key==='copernicus'?sun:earth),0)
    assert.ok(distance(moon,earth)<distance(sun,earth))
    for(const [i,p] of list.entries()){
      close(distance(p.centre,key==='capella' && i>1?earth:sun),0)
      close(distance(p.position,p.centre),p.radius)
    }
    if(key==='nilakantha'){
      close(list[0].period,87.96974,.00001)
      close(list[2].period,686.98778,.00002)
      close(list[1].radius,.725)
      close(list[4].radius,1/.106)
    }
    if(key==='copernicus')assert.deepEqual(list.map(p=>p.period),[80,365.25*9/12,730.5,4383,10957.5])
  }
})

test('Nīlakaṇṭha’s correction applies to the direction of Mercury',()=>{
  for(let d=0;d<90;d++){
    const {mean,radius,planet}=mercury(d)
    close(distance(mean),1)
    close(radius,distance(planet)/6)
    close(distance(planet,mean),radius)
    close(Math.sin(azimuth(planet)-azimuth(mean)),-Math.sin(azimuth(mean))/6)
  }
})

test('Copernicus’s small epicycle has one third of the displacement and turns twice in the fixed frame',()=>{
  for(let d=0;d<731;d+=5){
    const {centre,carrier,planet}=epicyclet(d)
    close(distance(carrier,centre),1)
    close(distance(centre)/3,distance(planet,carrier))
    equalDirection(azimuth(planet,carrier),2*azimuth(carrier,centre)+Math.PI)
  }
})

test('Kepler’s nested regular solids have the correct faces, unit circumradii, equal edges and tangent inner spheres',()=>{
  const golden=Math.sqrt((5+2*Math.sqrt(5))/15)
  const expected=[1/Math.sqrt(3),1/3,golden,golden,1/Math.sqrt(3)]
  assert.deepEqual(layers.map(l=>[l.vertices.length,l.faces.length]),[[8,6],[4,4],[20,12],[12,20],[6,8]])
  for(const [i,{vertices,faces,ratio}] of layers.entries()){
    close(ratio,expected[i])
    const edges=[]
    for(const p of vertices)close(Math.hypot(...p),1)
    for(const {ids,normal} of faces){
      assert.equal(ids.length,[4,3,5,3,3][i])
      for(const [j,id] of ids.entries()){
        const p=vertices[id],q=vertices[ids[(j+1)%ids.length]]
        close(p.reduce((s,x,k)=>s+x*normal[k],0),ratio)
        edges.push(Math.hypot(...p.map((x,k)=>x-q[k])))
      }
    }
    close(Math.max(...edges),Math.min(...edges))
    assert.equal(vertices.length-edges.length/2+faces.length,2)
  }
})

test('Kepler’s two 60-day sectors have equal areas for either eccentricity',()=>{
  for(const e of [.0934,.6]){
    close(distance(ellipse(0,e)),1-e)
    close(distance(ellipse(686.98/2,e)),1+e)
    for(const t of [0,17,221,686.98]){
      let area=0
      for(let i=0;i<1000;i++){
        const [x,y]=ellipse(t+.06*i,e), [u,v]=ellipse(t+.06*(i+1),e)
        area+=(x*v-y*u)/2
      }
      close(area,Math.PI*Math.sqrt(1-e*e)*60/686.98,.000001)
    }
  }
})

test('Every historical diagram is sourced and draws finite coordinates in all its modes',()=>{
  const context=new Proxy({measureText:s=>({width:s.length*8}),createRadialGradient:()=>({addColorStop(){}})},{
    get(target,key){
      return target[key]??((...args)=>{for(const n of args) if(typeof n==='number')assert.ok(Number.isFinite(n),String(key))})
    }
  })
  assert.equal(new Set(models.map(m=>m.key)).size,10)
  for(const m of models){
    assert.ok(m.refs.length && m.refs.every(([,url])=>new URL(url).protocol==='https:'))
    for(const mode of m.options.keys())for(const value of [m.start,0,m.span,-123.45]){
      draw(context,320,230,{key:m.key,mode,value,zoom:1,dx:0,dy:0,tilt:.34,labels:true})
    }
  }
})

import { classicalPlanet, lunar, indian, sceneFor } from '../src/history/systems.js'

test('All seven planetary systems show the Sun, Earth, Moon and five visible planets simultaneously',()=>{
  for(const key of ['ptolemy','ibn','tycho','capella','copernicus','nilakantha','ellipse']){
    const model=models.find(m=>m.key===key)
    const combined=sceneFor({key,value:model.start,mode:0},model)
    assert.deepEqual(combined.bodies.map(b=>b.name).sort(),['Earth','Jupiter','Mars','Mercury','Moon','Saturn','Sun','Venus'])
    for(const mode of model.options.keys())for(const t of [-850,0,23.4,1405]){
      const scene=sceneFor({key,mode,value:t},model)
      assert.ok(scene.bodies.length>=2)
      assert.ok(scene.extent>0)
      for(const b of scene.bodies)assert.ok(b.position.every(Number.isFinite))
      for(const r of scene.rings)assert.ok(r.radius>0&&r.centre.every(Number.isFinite))
      for(const p of scene.paths)assert.ok(p.points.flat().every(Number.isFinite))
    }
  }
})

test('Ptolemy uses a rotating centre for Mercury and a separate equant for every planet',()=>{
  for(let d=0;d<365;d+=17)for(let i=0;i<5;i++){
    const {carrier,body,centre,equant,r,e,u,v,crank}=classicalPlanet('ptolemy',i,d)
    close(distance(centre,carrier),60)
    equalDirection(azimuth(carrier,equant),u)
    close(distance(carrier,body),r)
    equalDirection(azimuth(body,carrier),v)
    close(distance(equant),i===0?e:2*e)
    if(i===0)close(distance(centre,crank),3)
    const m=lunar('ptolemy',d)
    close(distance(m.centre,m.carrier),49+41/60)
    close(distance(m.carrier,m.moon),5.25)
  }
})

test('Ibn al-Shāṭir combines three epicycles and adds a straight-line correction for Mercury',()=>{
  for(let i=0;i<5;i++){
    const {first,second,carrier,pair,base,e,v}=classicalPlanet('ibn',i,97)
    close(distance(first),60)
    close(distance(first,second),[4+5/60,1+41/60][i]??1.5*e)
    close(distance(second,carrier),[55/60,26/60][i]??.5*e)
    if(i===0){
      close(distance(base,pair.pivot),.55)
      close(distance(pair.pivot,pair.end),.55)
      close((pair.end[1]-base[1])*Math.cos(v)-(pair.end[0]-base[0])*Math.sin(v),0)
    }
  }
})

test('All five Indian correction radii track the changing planetary distance',()=>{
  for(let i=0;i<5;i++)for(let t=0;t<500;t+=13){
    const {mean,corrected,K,q}=indian(t,i)
    close(distance(corrected),K)
    close(distance(corrected,mean),K*q)
  }
})
