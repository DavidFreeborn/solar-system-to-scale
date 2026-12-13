// A Schiaparelli-style interpretation of the testimony in Simplicius.
// The inclinations of the paired spheres are Dreyer's trial values.
// All lengths are chosen for drawing. Both rotating axes pass through Earth.
import { deg, tau } from './geometry.js'

const {sin,cos}=Math
const year=365.25
const month=30
const zodiac=[1,1,2,12,30]
const cycle=[110,19*month,8*month+20,13*month,13*month]
const tilt=[23,46,34,13,6].map(x=>x*deg)
const phase=[0,0,150,253,315]
const offset=[245,52,105,255,195]
const xAxis=[1,0,0], yAxis=[0,1,0], zAxis=[0,0,1]
const scale=(v,r)=>v.map(x=>x*r)
const rx=([x,y,z],a)=>[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)]
const ry=([x,y,z],a)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)]
const rz=([x,y,z],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
const ecliptic=q=>[cos(q),sin(q),0]
const curve=(fn,N=132)=>Array.from({length:N+1},(_,j)=>fn(tau*j/N))

// In the frame turning with the second sphere the third and fourth
// cancel at zero inclination and otherwise trace a spherical figure eight.
export function hippopede(q,b){
  return ry(rx(ry(xAxis,-q),b),q)
}

export function eudoxusPlanet(i,t){
  const a=phase[i]*deg+tau*t/(zodiac[i]*year), q=offset[i]*deg+tau*t/cycle[i]
  const local=v=>rz(v,a)
  const third=local(yAxis),fourth=local(ry(rx(yAxis,tilt[i]),q))
  const at=p=>local(hippopede(p,tilt[i]))
  return {third,fourth,at,q,position:at(q),cycle:cycle[i],tilt:tilt[i],zodiac:zodiac[i]*year}
}

export function eudoxus(scene,days,daily){
  const O=[0,0,0]
  const polar=24*deg
  const rotate=v=>daily?rx(rz(rx(v,polar),-tau*days),-polar):v
  const display=(v,r)=>rotate(scale(v,r))
  scene.group('Earth').body(O)
  const names=['Mercury','Venus','Mars','Jupiter','Saturn']
  const radii=[1.42,2.15,3.71,4.55,5.4]
  const axis=(v,r,color,name)=>{
    const end=display(v,r)
    scene.paths.push({points:[scale(end,-1),end],color,dashed:true})
    scene.joints.push({position:end,color,name})
  }
  if(daily){
    scene.noSky=true
    axis(rx(zAxis,-polar),6.12,'#b9c7ec','Daily axis')
    // The outermost sphere is represented by a rotating graticule.
    for(let j=0;j<6;j++){
      const a=j*tau/12
      const points=curve(u=>display(rx(rz(rx(ecliptic(u),Math.PI/2),a),-polar),6.03))
      scene.paths.push({points,color:'#788aa644'})
    }
    for(const b of [-.7,0,.7]){
      const points=curve(q=>display(rx([cos(q)*cos(b),sin(q)*cos(b),sin(b)],-polar),6.03))
      scene.paths.push({points,color:'#92a6cb6b'})
    }
    const position=display(rx(xAxis,-polar),6.03)
    scene.joints.push({position,color:'#cedafb',name:'Sphere of stars'})
  }
  for(const name of ['Sun','Moon']){
    const moon=name==='Moon',g=scene.group(name)
    if(moon&&scene.detail&&!g.selected)continue
    // Dreyer reconstructs a slow motion of the node and a faster
    // revolution in an inclined plane. The solar tilt and slow rate
    // below are illustrative because neither is securely preserved.
    const node=moon?1.4-tau*days/(223*29.53):tau*days/(100*year)
    const b=(moon?5:.5)*deg
    const u=moon?1.2+tau*days/27.21222:tau*days/year-node
    const r=moon?.76:2.94
    const at=a=>display(rz(rx(ecliptic(a),b),node),r)
    g.line(curve(at))
    g.body(at(u))
    if(g.selected){
      g.line(curve(a=>display(ecliptic(a),r)),true,'#adc5e57a')
      axis(rz(xAxis,node),r,'#9fc5f0','Line of nodes')
      axis(rz(rx(zAxis,b),node),r,'#ffd083','Inner axis')
      scene.shells=[{centre:O,radius:r,color:moon?'#bee1ff':'#f7cf92'}]
    }
    g.frame(O,r*1.22)
  }
  names.forEach((name,i)=>{
    const g=scene.group(name)
    if(scene.detail&&!g.selected)return
    const m=eudoxusPlanet(i,days),r=radii[i]
    g.line(curve(q=>display(ecliptic(q),r)),true,'#b0c8dd86')
    g.line(curve(q=>display(m.at(q),r)))
    g.body(display(m.position,r))
    if(g.selected){
      scene.shells=[{centre:O,radius:r,color:'#a1ccff'}]
      axis(m.third,r,'#7bd9c9','Third axis')
      axis(m.fourth,r,'#f4c782','Fourth axis')
      const tangent=m.position
      const [x,y,z]=m.fourth
      const [a,b,c]=tangent
      const perpendicular=[y*c-z*b,z*a-x*c,x*b-y*a]
      g.line(curve(q=>display(tangent.map((k,j)=>k*cos(q)+perpendicular[j]*sin(q)),r)),true,'#f4c78294')
      g.line([O,display(m.position,r)],false,'#d3dceb')
    }
    g.frame(O,r*1.22)
  })
}
