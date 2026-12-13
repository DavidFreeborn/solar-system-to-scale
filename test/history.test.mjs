import test from 'node:test'
import assert from 'node:assert/strict'
import {
  antikythera, deg, ellipse, ibn, layers, planetaryDial, tau, tusi
} from '../src/history/geometry.js'
import { models } from '../src/history/models.js'
import { almagest, classicalPlanet, lunar, indian, sceneFor, annual, limits, planets, mercuryPhase } from '../src/history/systems.js'
import { eudoxusPlanet, hippopede } from '../src/history/eudoxus.js'
import { draw } from '../src/history/draw.js'

const close=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps, a+' differs from '+b)
const distance=(a,b=[0,0])=>Math.hypot(a[0]-b[0],a[1]-b[1])
const azimuth=(a,b=[0,0])=>Math.atan2(a[1]-b[1],a[0]-b[0])
const view=(key,t=0,label='Whole system',areas=false)=>{
  const m=models.find(m=>m.key===key)
  const mode=m.options.indexOf(label)
  assert.ok(mode>=0)
  return sceneFor({key,mode,value:t,areas},m)
}
const body=(s,name)=>s.bodies.find(b=>b.name===name).position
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
    const {centre,equant,carrier,body:mars,u:longitude,v:solar}=classicalPlanet('ptolemy',2,d)
    close(distance(centre),6)
    close(distance(equant),12)
    close(distance(centre,carrier),60)
    close(distance(mars,carrier),39.5)
    equalDirection(azimuth(carrier,equant),longitude)
    equalDirection(azimuth(mars,carrier),solar)
  }
  const pos=t=>classicalPlanet('ptolemy',2,t)
  const speed=t=>Math.sin(azimuth(pos(t+1).body)-azimuth(pos(t).body))
  assert.ok(speed(-100)>0 && speed(0)<0 && speed(100)>0)
  close((pos(1).u-pos(0).u)/deg,31/60+26/60**2+36/60**3+53/60**4+51/60**5+33/60**6)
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

test('The solar motions agree with Ptolemy’s year and Roberts’s independent solar and apsidal rates',()=>{
  close(almagest.sun,360/(365.25-1/300),.5/60**6)
  // Roberts, pp. 429–431. The mean Sun moves relative to a line of
  // apsides advancing one degree per 60 Egyptian years.
  const relative=59/60+8/60**2+9/60**3+51/60**4+46/60**5+57/60**6
  close(ibn(1).sun/deg,relative+1/(60*365),.25/60**3)
})

test('Ibn al-Shāṭir’s two lunar radii subtract at syzygy and add at quadrature',()=>{
  const quarter=180/(24+22/60+53/3600+23/216000)
  for(let n=0;n<18;n++){
    const {carrier,second,moon}=ibn(quarter*n)
    close(distance(carrier),60)
    close(distance(second,carrier),6+35/60)
    close(distance(second,moon),1+25/60)
    close(distance(moon,carrier),n%2?8:5+10/60)
  }
})

test('The centres of planetary motion differ in Capella and Brahe',()=>{
  for(const key of ['capella','tycho'])for(const t of [-5,0,413,1000]){
    const s=view(key,t)
    for(const [i,name] of planets.entries()){
      const r=s.rings.find(r=>r.owner===name)
      close(distance(r.centre,body(s,key==='capella'&&i>=2?'Earth':'Sun')),0)
      close(distance(body(s,name),r.centre),r.radius)
    }
  }
})

test('Both marked intersections lie on both circles at every scale, even when following Mars or the Sun',()=>{
  for(const mode of ['Whole system','Orbit ratios','Sun','Mars'])for(const t of [-365,0,7,345.6,730]){
    const s=view('tycho',t,mode)
    const points=s.joints.filter(p=>p.crossing)
    assert.equal(points.length,2)
    assert.ok(distance(...points.map(p=>p.position))>1)
    for(const {position} of points)for(const name of ['Sun','Mars']){
      const r=s.rings.find(r=>r.owner===name)
      close(distance(position,r.centre),r.radius)
    }
  }
})

test('Nīlakaṇṭha’s geometry and four-step algorithm follow the ratios in §§2.26–28',()=>{
  close(indian(0,0).period,87.96974,.00001)
  close(indian(0,2).period,686.98778,.00002)
  for(let d=0;d<1000;d+=5){
    const {mean,corrected,K,q}=indian(d,0)
    close(distance(mean),1)
    close(q,1/6)
    close(distance(corrected,mean),K/6)
    close(Math.sin(azimuth(corrected)-azimuth(mean)),-Math.sin(azimuth(mean)-220*deg)/6)
    close(indian(d,4).q,39/320)
    for(const [i,low,high] of [[0,29,31],[1,57,59],[2,51,53],[3,15,16],[4,8,9]]){
      const {ratio,steps,q,mean}=indian(d,i)
      assert.ok(low<=ratio*80&&ratio*80<=high)
      if(i<2)continue
      const [p0,p1,p2,p3,p4]=steps
      equalDirection(p0,azimuth(mean))
      close(Math.sin(2*(p1-p0)),-q*Math.sin(p0-[0,0,127,172,240][i]*deg))
      assert.ok([p2,p3,p4].every(Number.isFinite))
      if(i===2)equalDirection(azimuth(body(view('nilakantha',d,'Mars in four steps'),'Mars')),p4)
    }
  }
})

test('Copernicus gives Earth identical positions with two epicycles or a moving centre',()=>{
  for(let d=0;d<731;d+=19){
    const {earth,centre,point,pivot}=annual(d,1.28)
    const whole=view('copernicus',d)
    const detail=view('copernicus',d,'Earth')
    close(distance(earth,body(whole,'Earth')),0)
    close(distance(earth,body(detail,'Earth')),0)
    close(distance(earth,centre),1.28)
    close(distance(pivot,point),.0369*1.28)
    close(distance(earth,pivot),.0048*1.28)
    assert.equal(detail.rings.filter(r=>r.epicycle).length,2)
  }
  close(distance(annual(0).centre),.0323,.0001)
  // De revolutionibus III.22 gives the resulting true solar apogee.
  close((azimuth(annual(0).centre)+Math.PI)/deg,69+25/60,1/60)
})

test('Copernicus’s Venus uses his revised 246, 104 and 7193. Outer epicycles turn twice in the fixed frame',()=>{
  for(let d=0;d<731;d+=19){
    const scene=view('copernicus',d,'Orbit ratios')
    const {centre,L}=annual(d)
    const venus=scene.rings.filter(r=>r.owner==='Venus')
    const moving=venus.find(r=>r.movingCentre),main=venus.find(r=>!r.movingCentre)
    close(distance(moving.centre,centre),.0246)
    close(moving.radius,.0104)
    close(main.radius,.7193)
    equalDirection(azimuth(main.centre,moving.centre),2*L-(48+20/60)*deg+Math.PI)
    for(const [i,name] of planets.slice(2).entries()){
      const [main,small]=scene.rings.filter(r=>r.owner===name)
      close(distance(centre,main.centre)/main.radius,[.146,.0687,.0854][i])
      close(small.radius/main.radius,[.050,.0229,.0285][i])
      equalDirection(azimuth(body(scene,name),small.centre),2*azimuth(small.centre,main.centre)-azimuth(main.centre,centre)+Math.PI)
    }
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

test('Each displayed Kepler orbit closes after its sidereal period and the shaded sectors sweep equal areas',()=>{
  // JPL sidereal periods in years, with rounded J2000 semimajor axes and eccentricities.
  const data=[
    ['Mercury',.2408467,.3871,.2056],['Venus',.61519726,.7233,.00678],
    ['Earth',1.0000174,1,.0167],['Mars',1.8808476,1.5237,.0934],
    ['Jupiter',11.862615,5.2029,.0484],['Saturn',29.447498,9.5367,.0539]
  ]
  for(const [name,years,a,e] of data){
    const period=365.25*years
    const fraction=name==='Mars'?60/period:.1
    const now=view('ellipse',24,'Orbit ratios',true)
    close(distance(body(now,name),body(view('ellipse',24+period,'Orbit ratios'),name)),0)
    const sectors=view('ellipse',24,name,true).paths.filter(p=>p.fill)
    assert.equal(sectors.length,2)
    for(const {points} of sectors){
      let twiceArea=0
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1], [u,v]=points[i]
        twiceArea+=x*v-y*u
      }
      const compact=distance(body(view('ellipse',24,name),name))/distance(body(now,name))
      const orbitArea=Math.PI*(a*compact)**2*Math.sqrt(1-e*e)
      // The display joins 48 straight chords along the curved boundary.
      close(twiceArea/(2*orbitArea),fraction,1e-5)
    }
  }
})

test('Every historical diagram is sourced and draws finite coordinates in all its modes',()=>{
  const context=new Proxy({measureText:s=>({width:s.length*8}),createRadialGradient:()=>({addColorStop(){}})},{
    get(target,key){
      return target[key]??((...args)=>{for(const n of args) if(typeof n==='number')assert.ok(Number.isFinite(n),String(key))})
    }
  })
  assert.equal(new Set(models.map(m=>m.key)).size,11)
  for(const m of models){
    assert.ok(m.centre&&m.scale&&m.wiki)
    assert.match(m.classification,/centric/)
    assert.ok(m.refs.length && m.refs.every(([,url])=>new URL(url).protocol==='https:'))
    for(const mode of m.options.keys())for(const value of [m.start,0,m.span,-123.45]){
      draw(context,320,230,{key:m.key,mode,value,zoom:1,dx:0,dy:0,tilt:.34,labels:true})
    }
  }
})


test('All nine planetary systems show the Sun, Earth, Moon and five visible planets simultaneously',()=>{
  for(const key of ['eudoxus','ptolemy','ibn','tycho','capella','commentariolus','copernicus','nilakantha','ellipse']){
    const model=models.find(m=>m.key===key)
    const combined=sceneFor({key,value:model.start,mode:0},model)
    assert.deepEqual(combined.bodies.map(b=>b.name).sort(),['Earth','Jupiter','Mars','Mercury','Moon','Saturn','Sun','Venus'])
    for(const mode of model.options.keys())for(const t of [-850,0,23.4,1405]){
      if(model.flatModes?.includes(mode))continue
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

test('Ibn al-Shāṭir’s planets use the radii, apogees and annual rates in Penchèvre’s edition',()=>{
  const rates=[1133+57/60+1/3600,225+1/60+48/3600+41/216000,191+17/60+11/3600,30+20/60+33/3600,12+13/60+40/3600]
  for(let i=0;i<5;i++){
    const start=classicalPlanet('ibn',i,0),end=classicalPlanet('ibn',i,365)
    const longitude=m=>i<2?m.v-m.u:m.u
    close((longitude(end)-longitude(start))/deg,rates[i])
    for(const [year,m] of [start,end].entries()){
      const a=([212,77,137,180,254][i]+(52+year)/60)*deg
      equalDirection(azimuth(m.second,m.first),a)
      equalDirection(azimuth(m.carrier,m.second),2*m.u-a+(i===0?0:Math.PI))
      close(distance(m.base,m.carrier),[22+46/60,43+33/60,39.5,11.5,6.5][i])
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
test('The two inner spheres of Eudoxus generate a spherical figure eight on fixed-radius shells',()=>{
  for(let i=0;i<5;i++)for(let d=-500;d<1000;d+=9){
    const {position,third,fourth,tilt,at}=eudoxusPlanet(i,d)
    const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0)
    close(dot(position,position),1)
    close(dot(fourth,position),0)
    close(dot(fourth,third),Math.cos(tilt))
    close(dot(at(0),at(Math.PI)),1)
    close(hippopede(Math.PI/2,tilt)[1],-Math.sin(tilt))
    close(hippopede(3*Math.PI/2,tilt)[1],Math.sin(tilt))
  }
  for(let d=0;d<2;d+=.125){
    const stars=view('eudoxus',d,'Daily rotation')
    const still=view('eudoxus',d)
    assert.ok(stars.noSky)
    for(const b of stars.bodies)close(Math.hypot(...b.position),Math.hypot(...body(still,b.name)))
    if(Number.isInteger(d))for(const b of stars.bodies)close(distance(b.position,body(still,b.name)),0)
  }
})

test('Eudoxus’s selected reconstruction misses the reversal of Venus and repeats Mars’s reversal in 260 days',()=>{
  for(const [i,days] of [110,570,260,390,390].entries()){
    const longitude=t=>azimuth(eudoxusPlanet(i,t).position)
    const backwards=t=>Math.sin(longitude(t+1)-longitude(t))<0
    assert.equal(eudoxusPlanet(i,0).cycle,days)
    let starts=0
    for(let t=0;t<days;t++){
      if(backwards(t)&&!backwards(t-1))starts++
      assert.equal(backwards(t),backwards(t+days))
      if(i===1)assert.ok(!backwards(t))
    }
    assert.equal(starts,i===1?0:1)
  }
})

test('Almagest longitude circles and physical bounds are distinct representations',()=>{
  const scene=view('ptolemy')
  assert.equal(scene.rings.filter(r=>r.epicycle).length,6)
  assert.deepEqual(scene.rings.filter(r=>r.epicycle).map(r=>r.owner),['Moon',...planets])
  assert.equal(scene.rings.filter(r=>r.owner==='Sun').length,1)
  for(const [mode,max] of [['Inner shells',1260],['Planetary shells',19865]]){
    const s=view('ptolemy',0,mode)
    for(const [name,pair] of Object.entries(limits)){
      if(pair[1]>max)continue
      close(distance(body(s,name))*max/4.8,pair[1])
      for(const r of pair)assert.ok(s.rings.some(k=>Math.abs(k.radius*max/4.8-r)<1e-6))
    }
  }
})

test('The Ṭūsī detail follows the displacement computed for Mercury at the same instant',()=>{
  assert.equal(models.some(m=>m.key==='tusi'),false)
  for(let d=0;d<1000;d+=9){
    const {base,body,v}=classicalPlanet('ibn',0,d)
    close(((body[0]-base[0])*Math.cos(v)+(body[1]-base[1])*Math.sin(v))/1.1,tusi(mercuryPhase(d)).point[0])
  }
})

test('Swept sectors are optional and Kepler’s five solids always appear together',()=>{
  assert.equal(view('ellipse').paths.filter(p=>p.fill).length,0)
  const fill=view('ellipse',0,'Whole system',true).paths.filter(p=>p.fill)
  assert.equal(fill.length,2)
  assert.ok(fill.every(p=>p.owner==='Mars'))
  assert.equal(view('kepler',0,'All five solids').solids.length,5)
})

import {indianSun,ibnSun} from '../src/history/systems.js'

test('The annual solar path remains visible in Earth-centred systems and their detail views',()=>{
  for(const key of ['eudoxus','ptolemy','ibn','nilakantha','tycho','capella']){
    const model=models.find(m=>m.key===key)
    for(const [mode,label] of model.options.entries()){
      if(model.flatModes?.includes(mode)||['Planetary shells','Inner shells','Mars in four steps'].includes(label))continue
      for(const t of [-13,0,183,545,987]){
        const s=view(key,t,label)
        const [solar,...extra]=[...s.rings,...s.paths].filter(p=>p.solar&&!p.mean)
        assert.ok(solar?.name&&solar.owner==='Sun',[key,label,t])
        assert.equal(extra.length,0)
        const sun=body(s,'Sun')
        if(solar.centre){
          close(distance(sun,solar.centre),solar.radius)
          assert.ok(distance(solar.centre,s.centre)+solar.radius<s.extent)
        }else{
          for(const p of solar.points)assert.ok(distance(p,s.centre)<s.extent)
          if(key!=='eudoxus')assert.ok(solar.points.some(p=>distance(p,sun)<1e-9))
        }
      }
    }
  }
  for(const key of ['copernicus','ellipse']){
    const scene=view(key)
    assert.ok(![...scene.paths,...scene.rings].some(p=>p.solar))
    close(distance(body(scene,'Sun')),0)
  }
})

test('Nīlakaṇṭha’s mean Sun is the common moving centre, with the true Sun determined by the solar correction',()=>{
  const k=3/80,a=78*deg,T=365.25868
  for(let day=0;day<365;day+=4){
    const s=view('nilakantha',day,'Orbit ratios')
    const {circle,marker,path}=s.solarComparison
    const L=161*deg+tau*day/T
    const {mean,sun,K}=indianSun(L)
    equalDirection(azimuth(mean),L)
    close(distance(mean),1)
    close(distance(sun),K)
    close(distance(sun,mean),k*K)
    close(Math.sin(azimuth(sun)-L),-k*Math.sin(L-a))
    close(distance(mean,marker.position),0)
    close(distance(sun,body(s,'Sun')),0)
    close(distance(path.points[0],path.points.at(-1)),0)
    assert.ok(circle.dashed&&!path.dashed&&circle.color!==path.color)
    for(const name of planets){
      const orbit=s.rings.find(r=>r.owner===name&&!r.epicycle)
      close(distance(orbit.centre,mean),0)
    }
    close(distance(circle.centre,body(s,'Earth')),0)
    close(distance(view('nilakantha',day+T,'Orbit ratios').solarComparison.marker.position,mean),0)
  }
  close(indianSun(a).K,1/(1-k))
  close(indianSun(a+Math.PI).K,1/(1+k))
})

test('Ibn al-Shāṭir’s solar distance has the extrema in Roberts’s account',()=>{
  const a=79.2*deg
  close(distance(ibnSun(a,60,a).sun),67+7/60)
  close(distance(ibnSun(a+Math.PI,60,a).sun),52+53/60)
  const s=view('ibn',37,'Sun')
  assert.equal(s.rings.filter(r=>r.epicycle).length,2)
  assert.ok(s.solarComparison.path.points.includes(body(s,'Sun')))
})

test('Kepler identifies the five regular solids as Platonic solids',()=>{
  const m=models.find(m=>m.key==='kepler')
  assert.match(m.name,/Platonic solids/)
  for(const term of ['cube','tetrahedron','dodecahedron','icosahedron','octahedron'])assert.ok(m.text.join(' ').includes(term))
})

test('Every longitude chain has its complete set of rings and radial arms at both display scales',()=>{
  // Arms per body in order. A rolling pair has its own two arms and
  // enclosing guide, distinct from the usual planet-carrying circles.
  const inventory={
    ptolemy:{Moon:1,Mercury:1,Venus:1,Mars:1,Jupiter:1,Saturn:1},
    ibn:{Moon:2,Sun:2,Mercury:5,Venus:3,Mars:3,Jupiter:3,Saturn:3},
    nilakantha:{Moon:1,Sun:1,Mercury:1,Venus:1,Mars:1,Jupiter:1,Saturn:1},
    commentariolus:{Moon:2,Mercury:4,Venus:2,Mars:2,Jupiter:2,Saturn:2},
    copernicus:{Moon:2,Earth:2,Mercury:2,Mars:1,Jupiter:1,Saturn:1}
  }
  for(const model of models){
    const key=model.key
    assert.equal(model.cycles,Boolean(inventory[key]))
    if(!model.cycles)continue
    for(const t of [-7,0,545,1289.37]){
      const adapted=view(key,t)
      for(const label of model.options.filter(s=>s==='Whole system'||s==='Orbit ratios')){
        const scene=view(key,t,label)
        const arms=scene.paths.filter(p=>p.epicycle)
        assert.equal(arms.length,Object.values(inventory[key]).reduce((a,b)=>a+b))
        for(const [name,count] of Object.entries(inventory[key])){
          const list=arms.filter(p=>p.owner===name)
          const rings=scene.rings.filter(r=>r.owner===name&&r.epicycle&&!r.guide)
          assert.equal(list.length,count)
          assert.equal(rings.length,count)
          for(const [i,ring] of rings.entries()){
            const {points,title}=list[i]
            assert.ok(title&&title===ring.title)
            close(distance(points[0],ring.centre),0)
            close(distance(points[1],ring.centre),ring.radius)
            if(i>0)close(distance(list[i-1].points[1],points[0]),0)
          }
          close(distance(body(scene,name),list.at(-1).points[1]),0)
          if(label==='Whole system'){
            const focused=view(key,t,name)
            assert.deepEqual(focused.paths.filter(p=>p.epicycle&&p.owner===name).map(p=>p.points),list.map(p=>p.points))
            close(distance(body(adapted,name),body(focused,name)),0)
          }
        }
      }
    }
  }
})

test('Commentariolus gives the five planets two nested epicycles apiece and a separate rolling pair for Mercury',()=>{
  const year=365+6/24+10/1440
  for(const t of [0,29,137,year,4100]){
    const scene=view('commentariolus',t,'Orbit ratios')
    const circle=scene.rings.find(r=>r.owner==='Earth')
    close(distance(circle.centre),1/25)
    close(distance(body(scene,'Earth'),circle.centre),1)
    const L=azimuth(body(scene,'Earth'),circle.centre)
    for(const [i,name] of planets.entries()){
      const rings=scene.rings.filter(r=>r.owner===name)
      const main=rings.find(r=>!r.epicycle)
      const [first,second]=rings.filter(r=>r.epicycle&&!r.rolling&&!r.guide)
      close(distance(main.centre,circle.centre),0)
      close(main.radius*25,[9.4,18,38,130+5/12,230+5/6][i])
      close(first.radius*25,[1+41/60,.75,5+34/60,10+6/60,19+41/60][i])
      close(second.radius*25,[34/60,.25,1+51/60,3+22/60,6+34/60][i])
      const a=azimuth(second.centre,first.centre)
      if(i===1)equalDirection(a,azimuth([0,0],circle.centre))
      const l=azimuth(first.centre,circle.centre)
      equalDirection(azimuth(body(scene,name),second.centre),2*(i<2?L:l)-a+(i===0?0:Math.PI))
      if(i===0){
        for(const r of rings.filter(r=>r.rolling))close(r.radius*25,14.5/60)
        close(distance(first.centre,circle.centre)*25,9.4-29/60*Math.cos(2*(L-a)))
      }else close(distance(first.centre,circle.centre),main.radius)
    }
    const [main,a,b]=scene.rings.filter(r=>r.owner==='Moon')
    close(a.radius/main.radius,19/180)
    close(a.radius/b.radius,4.75)
  }
})

test('Mercury in On the Revolutions travels along a diameter of length 380 when Earth’s orbital radius is 10,000',()=>{
  for(let t=-120;t<120;t+=3){
    const scene=view('copernicus',t,'Orbit ratios')
    const [moving,main,guide,first,second]=scene.rings.filter(r=>r.owner==='Mercury')
    assert.ok(moving.movingCentre&&guide.guide&&first.rolling&&second.rolling)
    close(first.radius*10000,95)
    close(second.radius*10000,95)
    close(guide.radius*10000,190)
    close(main.radius*10000,3763)
    close(moving.radius*10000,212)
    const {centre,L}=annual(t)
    close(distance(centre,moving.centre)*10000,736)
    const a=(211.5+t/365/63)*deg
    equalDirection(azimuth(moving.centre,centre),a)
    equalDirection(azimuth(main.centre,moving.centre),2*L-a)
    const p=body(scene,'Mercury')
    equalDirection(azimuth(p,main.centre),azimuth(guide.centre,main.centre))
    close(distance(p,main.centre)*10000,3763-190*Math.cos(2*(L-a)))
  }
})

test('Every mean Sun marker comes with a caption explaining its place in that calculation',()=>{
  for(const model of models.filter(m=>['ibn','nilakantha'].includes(m.key))){
    for(const mode of model.options.keys()){
      if(model.flatModes?.includes(mode))continue
      const scene=sceneFor({key:model.key,mode,value:0},model)
      assert.ok(scene.joints.some(j=>j.meanSun))
      assert.match(model.lines[mode],/mean Sun/)
    }
  }
})
