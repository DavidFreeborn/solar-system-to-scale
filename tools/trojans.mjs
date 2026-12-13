// Rebuild the Jupiter Trojan layer from the JPL SBDB TJN.json input used in pack_minor.py.
// Barycentric point-mass integration in AU and days. DE440s supplies the
// Sun and planets throughout. See MINOR.md for the approximation and checks.
import {readFileSync,writeFileSync} from 'node:fs'
import {planetPosition,dynamicalDays,sunAt} from '../src/planets.js'
const {data}=JSON.parse(readFileSync(process.argv[2]))
const AU=149597870.7,rad=Math.PI/180,epoch=2461200.5
const marks=readFileSync(new URL('../assets/minor/belts.bin',import.meta.url))
const start=marks.readUInt32LE(4)
if(data.length!==marks.readUInt32LE(8)||epoch!==marks.readDoubleLE(16))throw Error('Unexpected sample')
// km³/s² from JPL DE440. Use the combined Earth and Moon mass at Earth.
const mu=[132712440041.27942,22031.868551,324858.592,398600.435507+4902.800118,42828.375816,126712764.1,37940584.8418,5794556.4,6836527.10058].map(g=>g*86400**2/AU**3)
const planets='mercury venus earth mars jupiter saturn uranus neptune'.split(' ')
function bodies(t){
  const utc=t-(dynamicalDays(t)-(t-2451545))
  const s=sunAt(t-2451545)
  return Float64Array.from([s,...planets.map(id=>planetPosition(id,utc).map((x,i)=>x+s[i]))].flat(),x=>x/AU)
}
const initial=new Float64Array(6*data.length)
const sun=bodies(epoch)
const v0=sunAt(epoch-2451545-.05),v1=sunAt(epoch-2451545+.05)
data.forEach((row,i)=>{
  let [id,,t,a,e,inc,node,w,M,n]=row.map(Number)
  if(t!==epoch||id!==marks.readUInt32LE((start+1+i)*24))throw Error('Epoch or order mismatch')
  inc*=rad;node*=rad;w*=rad;M*=rad;n*=rad
  let E=M
  for(let k=0;k<7;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E))
  const c=Math.cos(node),s=Math.sin(node),ci=Math.cos(inc),si=Math.sin(inc)
  const axis=q=>[c*Math.cos(q)-s*Math.sin(q)*ci,s*Math.cos(q)+c*Math.sin(q)*ci,Math.sin(q)*si]
  const u=axis(w),v=axis(w+Math.PI/2),b=a*Math.sqrt(1-e*e),d=n/(1-e*Math.cos(E))
  for(let k=0;k<3;k++){
    initial[6*i+k]=sun[k]+a*(Math.cos(E)-e)*u[k]+b*Math.sin(E)*v[k]
    initial[6*i+3+k]=(v1[k]-v0[k])/(.1*AU)+d*(-a*Math.sin(E)*u[k]+b*Math.cos(E)*v[k])
  }
})
function derivative(state,gravity,out){
  for(let i=0;i<state.length;i+=6){
    let ax=0,ay=0,az=0
    for(let j=0;j<9;j++){
      const x=gravity[j*3]-state[i],y=gravity[j*3+1]-state[i+1],z=gravity[j*3+2]-state[i+2]
      const r2=x*x+y*y+z*z,k=mu[j]/(r2*Math.sqrt(r2))
      ax+=k*x;ay+=k*y;az+=k*z
    }
    out[i]=state[i+3];out[i+1]=state[i+4];out[i+2]=state[i+5]
    out[i+3]=ax;out[i+4]=ay;out[i+5]=az
  }
}
const [a,b,c,d,tmp]=Array.from({length:5},()=>new Float64Array(initial.length))
function step(state,h,g0,mid,g1){
  derivative(state,g0,a)
  for(let i=0;i<state.length;i++)tmp[i]=state[i]+h/2*a[i]
  derivative(tmp,mid,b)
  for(let i=0;i<state.length;i++)tmp[i]=state[i]+h/2*b[i]
  derivative(tmp,mid,c)
  for(let i=0;i<state.length;i++)tmp[i]=state[i]+h*c[i]
  derivative(tmp,g1,d)
  for(let i=0;i<state.length;i++)state[i]+=h/6*(a[i]+2*b[i]+2*c[i]+d[i])
}
const cadence=192,before=245,after=146,total=before+after+1
const packed=Buffer.alloc(24+6*data.length*total)
packed.write('TJN1')
packed.writeUInt32LE(data.length,4);packed.writeUInt32LE(total,8)
packed.writeUInt32LE(cadence,12);packed.writeDoubleLE(epoch-before*cadence-2451545,16)
let min=Infinity,max=0,minSep=Infinity
for(const sign of [-1,1]){
  const state=initial.slice(),h=sign*16
  let t=epoch,g=bodies(t)
  for(let k=0;k<=(sign<0?before:after);k++){
    for(let i=0;i<data.length;i++){
      const j=6*i
      const delta=Math.abs(Math.atan2(state[j+1]-g[1],state[j]-g[0])-Math.atan2(g[16]-g[1],g[15]-g[0]))/rad
      const angle=Math.min(delta,360-delta)
      min=Math.min(angle,min);max=Math.max(angle,max)
      minSep=Math.min(minSep,Math.hypot(state[j]-g[15],state[j+1]-g[16],state[j+2]-g[17]))
      for(let q=0;q<3;q++)packed.writeInt16LE(Math.round((state[j+q]-g[q])*4096),24+((before+sign*k)*data.length+i)*6+2*q)
    }
    for(let sub=0;sub<cadence/Math.abs(h);sub++){
      const next=bodies(t+h)
      step(state,h,g,bodies(t+h/2),next)
      g=next;t+=h
    }
  }
}
console.log({min,max,minSep,bytes:packed.length})
writeFileSync(new URL('../assets/minor/trojans.bin',import.meta.url),packed)
