import * as T from 'three'
import {byId,relative} from './space.js'
import {barycentricOffset,isSat415} from './moons.js'
import {dynamicalDays} from './planets.js'
import {probePath} from './missions.js'

// Instantaneous two-body orbit. Guides follow the current state and close
// continuously even though perturbations change the next revolution.
// Gravitational parameters in km³/s² (DE440 unless noted in MOONS.md).
const gm={sun:132712440041.27942,mercury:22031.868551,venus:324858.592,earth:398600.435507,
  mars:42828.375816,jupiter:126712764.1,saturn:37940584.8418,uranus:5794556.4,neptune:6836527.1,pluto:975.5}
const charonGM=106.1011388236118, pairGM=charonGM+869.3261226311508 // PLU060
function guideGravity(b,radius){
  if(b.id==='charon')return pairGM
  if(isSat415(b)){
    // The six SAT415 moons orbit near the equator. Match Saturn's local
    // radial field through J6, using the planet's GM alone. See MOONS.md.
    const q=(60330/radius)**2, J2=.01629056484119, J4=-.00093512066890, J6=.00008704944670
    return 37931201.49970*(1+q*(1.5*J2+q*(-1.875*J4+q*2.1875*J6)))
  }
  return gm[b.parent]+(b.id==='moon'?4902.800118:(gm[b.id]||0))
}
const circumbinary=b=>b.parent==='pluto'&&b.id!=='charon'
export function elements(b,jd,pair=false){
  const target=pair?byId.charon:b
  const r=target.rel.clone()
  const binary=circumbinary(target)
  if(binary)r.add(new T.Vector3(...barycentricOffset('pluto',jd)))
  const radius=r.length()
  const dt=Math.min(.015,target.period*.00012)
  const position=t=>{
    const p=relative(target,t)
    return binary?p.add(new T.Vector3(...barycentricOffset('pluto',t))):p
  }
  // The two UTC samples can straddle a leap second. Divide by elapsed
  // time on the same clock as the trajectory, including rounding of jd.
  const before=jd-dt, after=jd+dt
  const clock=target.kind==='craft'?t=>t:dynamicalDays
  const now=clock(jd), left=now-clock(before), right=clock(after)-now
  const p=position(before), q=position(after)
  // Weight the two secant slopes by the opposite interval when the
  // midpoint is displaced. This keeps the tangent at the displayed time.
  let v
  if(Math.abs(left-right)>1e-8){
    const centre=position(jd)
    v=q.sub(centre).multiplyScalar(left/right).addScaledVector(p.sub(centre),-right/left)
  }else v=q.sub(p)
  v.divideScalar((left+right)*86400)
  const mu=guideGravity(target,radius)
  const h=r.clone().cross(v)
  const evec=v.clone().cross(h).divideScalar(mu).sub(r.clone().divideScalar(radius))
  const e=evec.length()
  if(!(e<1)||!h.lengthSq())return null
  const a=h.lengthSq()/(mu*(1-e*e))
  const x=e>1e-10?evec.divideScalar(e):r.clone().normalize()
  const y=h.normalize().cross(x)
  const len=a*Math.sqrt(1-e*e)
  const offset=Math.atan2(r.dot(y)/len,r.dot(x)/a+e)
  // The Pluto–Charon barycentre is slightly displaced from that of the
  // whole system. Both curves share this displacement and meet their bodies.
  let shift
  if(pair){
    const ratio=charonGM/pairGM
    shift=new T.Vector3(...barycentricOffset('pluto',jd)).addScaledVector(r,ratio)
    const f=b.id==='pluto'?-ratio:1-ratio
    x.multiplyScalar(f);y.multiplyScalar(f)
  }
  return {x:x.multiplyScalar(a),y:y.multiplyScalar(len),e,offset,shift}
}

export function ellipse(el,out,unit=1){
  const {x,y,e,offset}=el
  const dx=(el.shift?.x||0)/unit,dy=(el.shift?.y||0)/unit,dz=(el.shift?.z||0)/unit
  const n=out.length/3-1
  for(let k=0;k<n;k++){
    const angle=offset+k*2*Math.PI/n
    const c=(Math.cos(angle)-e)/unit,s=Math.sin(angle)/unit
    out[3*k]=dx+c*x.x+s*y.x;out[3*k+1]=dy+c*x.y+s*y.y;out[3*k+2]=dz+c*x.z+s*y.z
  }
  out.set(out.subarray(0,3),3*n)
  return out
}

// Around the 1974 Jupiter flyby the Sun-only ellipse of Wild 2 grows
// without bound. Show a finite segment of the actual Horizons trajectory.
const start1974=2442048.5, start1975=2442413.5
export const wildEncounter=jd=>jd>=start1974&&jd<start1975
export const wildExtentAU=jd=>jd<start1974?25:wildEncounter(jd)?11.3:0
function wildTrack(jd,out,unit){
  // The middle vertex is today's position. Give the flyby year a third
  // of the samples, with the 1970 and 1981 endpoints at midnight UTC.
  const knots=[2440587.5,start1974,jd,start1975,2444605.5]
  const n=out.length/3-1, indices=[0,n/3,n/2,2*n/3,n].map(Math.round)
  for(let i=0;i<4;i++){
    const a=indices[i], b=indices[i+1]
    for(let k=a;k<b;k++){
      const time=knots[i]+(knots[i+1]-knots[i])*(k-a)/(b-a)
      relative(byId.wild,time).divideScalar(unit).toArray(out,3*k)
    }
  }
  relative(byId.wild,knots[4]).divideScalar(unit).toArray(out,3*n)
}
export function linesIn(scene,eligible,groupOf){
  const colours={planet:0x9cbfe1,moon:0xabccd8,satellite:0x8ee1cf,probe:0x91d6cb,asteroid:0xcbaa83,comet:0x79d9ce}
  const rows=new Map()
  return (b,cam,jd,on,layer,active,pair)=>{
    const primary=byId[b.parent]
    let obj=rows.get(b)
    const length=pair?20000:b.a
    const ratio=length*cam.focal/Math.max(cam.dist*.075,primary?.screen.z||0)
    const visible=on&&primary&&!cam.observer&&eligible(b,cam,layer,true)&&ratio>1.35&&
      (ratio<Math.min(cam.w,cam.h)*(b.kind==='comet'?14:2.6)||b===byId.chandra&&cam.dist>20000&&cam.dist<2e6)
    if(!visible){if(obj)obj.visible=false;return}
    if(!obj){
      const pos=b.mission?new T.Float32BufferAttribute(probePath(b).flat().map(x=>x/length),3):
        new T.BufferAttribute(new Float32Array(3*(b.parent==='sun'?769:321)),3)
      const geo=new T.BufferGeometry().setAttribute('position',pos)
      obj=new T.Line(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}))
      obj.frustumCulled=false
      obj.name='orbit-'+b.id
      rows.set(b,obj);scene.add(obj)
    }
    if(!b.mission&&(jd!==obj.userData.jd||pair!==obj.userData.pair)){
      const attr=obj.geometry.attributes.position
      if(b.id==='wild'&&wildEncounter(jd))wildTrack(jd,attr.array,length)
      else{
        const el=elements(b,jd,pair)
        if(!el){obj.visible=false;return}
        ellipse(el,attr.array,length)
      }
      attr.needsUpdate=true
      obj.userData={jd,pair}
    }
    obj.visible=true
    obj.scale.setScalar(length/cam.dist)
    obj.position.copy(pair?cam.centre:primary.pos)
    if(circumbinary(b))obj.position.sub(new T.Vector3(...barycentricOffset('pluto',jd)))
    obj.position.sub(cam.origin).divideScalar(cam.dist)
    const bright=active&&layer.highlight
    obj.material.color.set(bright?0xffda90:colours[groupOf(b)])
    obj.material.opacity=bright?.93:b.kind==='asteroid'?.26:b.kind==='craft'?.48:.53
  }
}
