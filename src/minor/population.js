import * as T from 'three'
import {dynamicalDays} from '../planets.js'

const AU=149597870.7, D=Math.PI/180
const locator='./assets/minor/belts.bin'

// Project each orbit's two unit axes into the fixed J2000 ecliptic once.
// Positions use astronomical units until the final camera transform.
export function unpackBelts(buffer) {
  const v=new DataView(buffer)
  const main=v.getUint32(4,true),trojans=v.getUint32(8,true),outer=v.getUint32(12,true)
  const count=main+trojans+outer
  if(v.getUint32(0)!==0x4d423031||buffer.byteLength!==24*(count+1))throw Error('Invalid small-body data')
  const epoch=v.getFloat64(16,true)-2451545
  const A=new Float32Array(count*3), B=new Float32Array(count*3), params=new Float32Array(count*4)
  for(let k=0;k<count;k++){
    const p=24*(k+1), a=v.getFloat32(p+4,true), n=v.getFloat32(p+8,true)*D
    const angle=offset=>v.getUint16(p+offset,true)*(2*Math.PI/65536)
    const e=v.getUint16(p+12,true)/65535, i=v.getUint16(p+14,true)*Math.PI/65535
    const node=angle(16),w=angle(18), m=angle(20)
    const c=Math.cos(node),s=Math.sin(node),ci=Math.cos(i),si=Math.sin(i)
    const cw=Math.cos(w),sw=Math.sin(w),b=a*Math.sqrt(1-e*e)
    A[3*k]=a*(c*cw-s*sw*ci)
    A[3*k+1]=a*(s*cw+c*sw*ci)
    A[3*k+2]=a*sw*si
    B[3*k]=b*(-c*sw-s*cw*ci)
    B[3*k+1]=b*(-s*sw+c*cw*ci)
    B[3*k+2]=b*cw*si
    params[4*k]=m
    params[4*k+1]=n
    params[4*k+2]=e
    params[4*k+3]=k<main?0:k<main+trojans?1:2
  }
  return {A,B,params,epoch}
}

const vertexShader=`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 minorAxis;
  attribute vec4 orbit;
  uniform vec3 eye, strength;
  uniform float elapsed, scaleAU, dpi;
  varying vec4 ink;
  void main(){
    float M=mod(orbit.x+elapsed*orbit.y+PI,2.*PI)-PI;
    float e=orbit.z;
    float E=M+.85*e*sign(M);
    for(int i=0;i<6;++i) E-=(E-e*sin(E)-M)/(1.-e*cos(E));
    vec3 heliocentric=position*(cos(E)-e)+minorAxis*sin(E);
    gl_Position=projectionMatrix*modelViewMatrix*vec4((heliocentric-eye)*scaleAU,1.);
    #include <logdepthbuf_vertex>
    ink=orbit.w<.5?vec4(.86,.74,.57,strength.x):
        orbit.w<1.5?vec4(1.,.79,.54,strength.y):vec4(.63,.82,.95,strength.z);
    gl_PointSize=max(1.0,dpi*(orbit.w<.5?1.65:2.15));
  }
`
const fragmentShader=`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec4 ink;
  void main(){
    #include <logdepthbuf_fragment>
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.08,.56,d)));
  }
`

function makeLayer(data){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(data.A,3))
  geometry.setAttribute('minorAxis',new T.BufferAttribute(data.B,3))
  geometry.setAttribute('orbit',new T.BufferAttribute(data.params,4))
  const uniforms={eye:{value:new T.Vector3()},strength:{value:new T.Vector3()},
    elapsed:{value:0},scaleAU:{value:1},dpi:{value:1}}
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    transparent:true,depthWrite:false})
  const points=new T.Points(geometry,material)
  points.frustumCulled=false
  points.userData.epoch=data.epoch
  return points
}

export function population(scene,invalidate) {
  let layer=null, requested=false
  return (cam,jd,on)=>{
    const d=cam.dist/AU
    if(layer)layer.visible=false
    if(!on || d<.35 || d>930)return
    if(!layer) {
      if(!requested){
        requested=true
        fetch(locator).then(r=>{
          if(!r.ok)throw Error('Small-body data unavailable')
          return r.arrayBuffer()
        }).then(buffer=>{
          layer=makeLayer(unpackBelts(buffer))
          layer.visible=false
          scene.add(layer)
          invalidate()
        }).catch(error=>console.warn('Belts and Trojans',error))
      }
      return
    }
    layer.visible=true
    const u=layer.material.uniforms
    u.eye.value.copy(cam.origin).multiplyScalar(1/AU)
    u.dpi.value=Math.min(globalThis.devicePixelRatio||1,2)
    u.scaleAU.value=1/d
    u.elapsed.value=dynamicalDays(jd)-layer.userData.epoch
    const smooth=(start,end)=>T.MathUtils.smoothstep(d,start,end)
    // Suppress overplotting as the inner system shrinks to a single patch.
    const mobile=Math.min(1,cam.focal/1120)
    u.strength.value.set(
      .52*smooth(.35,1.7)*Math.min(1,24*mobile/d)*(1-smooth(85,170)),
      .69*smooth(.6,2)*Math.min(1,66*mobile/d)*(1-smooth(120,230)),
      .72*smooth(6,30)*Math.min(1,330*mobile/d)*(1-smooth(640,930)))
  }
}
