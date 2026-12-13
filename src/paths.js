import * as T from 'three'
import {byId,relative} from './space.js'
import {barycentricOffset} from './moons.js'
import {probePath} from './missions.js'

// Instantaneous two-body orbit. Guides follow the current state and close
// continuously even though perturbations change the next revolution.
// GM values are in km³/s², JPL DE440 system masses (see README).
const gm={sun:132712440041.27942,mercury:22031.868551,venus:324858.592,earth:398600.435507,
  mars:42828.375816,jupiter:126712764.1,saturn:37940584.8418,uranus:5794556.4,neptune:6836527.1,pluto:975.5}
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
  const v=position(jd+dt).sub(position(jd-dt)).divideScalar(2*dt*86400)
  const mu=gm[target.parent]+(target.id==='moon'?4902.800118:(gm[target.id]||0))
  const h=r.clone().cross(v)
  const evec=v.clone().cross(h).divideScalar(mu).sub(r.clone().divideScalar(radius))
  const e=evec.length()
  if(!(e<1)||!h.lengthSq())return null
  const a=h.lengthSq()/(mu*(1-e*e))
  const x=e>1e-10?evec.divideScalar(e):r.clone().normalize()
  const y=h.normalize().cross(x)
  const len=a*Math.sqrt(1-e*e)
  const offset=Math.atan2(r.dot(y)/len,r.dot(x)/a+e)
  // For the double system use the two-body relative curve with the actual
  // centre offset from the satellite ephemeris, including the outer moons.
  if(pair){
    const scale=b.id==='pluto'?-1:1
    const ratio=Math.hypot(...barycentricOffset('pluto',jd))/radius
    const f=scale<0?-ratio:1-ratio
    x.multiplyScalar(f);y.multiplyScalar(f)
  }
  return {x:x.multiplyScalar(a),y:y.multiplyScalar(len),e,offset}
}

export function ellipse(el,out,unit=1){
  const {x,y,e,offset}=el
  const n=out.length/3-1
  for(let k=0;k<n;k++){
    const angle=offset+k*2*Math.PI/n
    const c=(Math.cos(angle)-e)/unit,s=Math.sin(angle)/unit
    out[3*k]=c*x.x+s*y.x;out[3*k+1]=c*x.y+s*y.y;out[3*k+2]=c*x.z+s*y.z
  }
  out.set(out.subarray(0,3),3*n)
  return out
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
      const el=elements(b,jd,pair)
      if(!el){obj.visible=false;return}
      const attr=obj.geometry.attributes.position
      ellipse(el,attr.array,length)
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
