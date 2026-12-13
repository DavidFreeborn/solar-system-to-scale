import * as T from 'three'
import {all,AU,byId,clamp,major,sun} from '../space.js'
import {decode,galactic,pcKm} from './astrometry.js'
import {visibleFraction,planetMagnitude} from './photometry.js'
import {pointVertex,pointFragment,skyVertex,skyFragment} from './shaders.js'

const common={depthWrite:false,depthTest:false,toneMapped:false}
const planetTint={
  mercury:[239,226,211],venus:[255,251,232],earth:[193,219,255],mars:[255,171,120],
  jupiter:[255,237,208],saturn:[255,229,178],uranus:[192,244,245],neptune:[172,209,255]
}
function points(scene,material,{data,rgb}){
  const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(data,8)
  for(const [name,n,offset] of [['position',3,0],['velocity',3,3],['inversePc',1,6],['magnitude',1,7]]){
    g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,offset))
  }
  g.setAttribute('tint',new T.BufferAttribute(rgb,3,true))
  const obj=new T.Points(g,material)
  obj.frustumCulled=false
  obj.renderOrder=-1900
  obj.visible=false
  scene.add(obj)
  return obj
}
function planetLayer(scene,material){
  const data=new Float32Array(major.length*8)
  const rgb=new Uint8Array(major.flatMap(id=>planetTint[id]))
  const obj=points(scene,material,{data,rgb})
  obj.name='Unresolved planets'
  const buffer=obj.geometry.attributes.position.data
  buffer.setUsage(T.DynamicDrawUsage)
  const direction=new T.Vector3()
  return (observer,natural,u)=>{
    obj.visible=natural
    if(!natural)return
    for(let i=0;i<major.length;i++){
      const b=byId[major[i]],k=i*8
      data[k+7]=100
      data[k]=1 // Keep the direction finite for a disabled source.
      if(!b.pos||b.missing||!b.screen?.visible||b.screen.r>.38)continue
      const dist=direction.subVectors(b.pos,observer).length()
      if(dist<=b.r)continue
      direction.divideScalar(dist)
      // A transit is a dark silhouette. Never paint a luminous spot on the Sun.
      const separation=direction.distanceTo(u.light.value)
      if(separation<=u.solarChord.value+b.r/dist)continue
      const fraction=visibleFraction(observer,b,all)
      if(fraction<=0)continue
      direction.toArray(data,k)
      data[k+7]=planetMagnitude(b,observer)-2.5*Math.log10(fraction)
    }
    buffer.needsUpdate=true
  }
}

// An approximate exposure response to a visible Sun. Fade at the field
// boundary so panning across its limb doesn't abruptly switch off the stars.
function adaptation(camera,direction,radius,visible){
  if(!camera||!visible)return 1
  const ray=direction.clone().applyQuaternion(camera.quaternion.clone().invert())
  const p=camera.projectionMatrix.elements
  const edge=Math.max(Math.abs(ray.x)+ray.z/p[0],Math.abs(ray.y)+ray.z/p[5])
  const inView=clamp(1-(edge-radius)/.065,0,1)
  const irradiance=(AU*Math.sin(radius)/sun.r)**2
  return 1/(1+6000*irradiance*visible*inView**4)
}

export function sky(scene,invalidate=()=>{}){
  const u={
    observerPc:{value:new T.Vector3()},years:{value:0},galactic:{value:galactic},
    light:{value:new T.Vector3()},solarChord:{value:0},visibleSun:{value:0},corona:{value:false},
    dpr:{value:1},pixel:{value:.001},exposure:{value:1},atlas:{value:1},
    backgroundMap:{value:null},showMap:{value:false}
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const backdrop=new T.Mesh(geometry,new T.ShaderMaterial({
    ...common,uniforms:u,vertexShader:skyVertex,fragmentShader:skyFragment
  }))
  backdrop.name='Galactic sky'
  backdrop.frustumCulled=false
  backdrop.renderOrder=-2000
  scene.add(backdrop)
  // Keep points in the opaque queue ahead of all globes, including the Moon
  // and the dark side of the Earth. Blend each source additively into the sky.
  const material=new T.ShaderMaterial({
    ...common,uniforms:u,vertexShader:pointVertex,fragmentShader:pointFragment,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
  })
  const planets=planetLayer(scene,material)
  let stars
  fetch('./assets/sky/hyg.bin').then(res=>{
    if(!res.ok)throw Error('Catalogue unavailable')
    return res.arrayBuffer()
  }).then(decode).then(catalogue=>{
    stars=points(scene,material,catalogue)
    stars.name='HYG stars'
    invalidate()
  }).catch(e=>console.warn('Stellar catalogue unavailable',e))
  new T.TextureLoader().loadAsync('./assets/sky/milky-way.webp').then(map=>{
    // Keep the display-encoded texture values for the custom sky shader.
    map.colorSpace=T.NoColorSpace
    map.wrapS=T.RepeatWrapping
    u.backgroundMap.value=map
    invalidate()
  }).catch(e=>console.warn('Milky Way unavailable',e))
  return (observer,enabled,{jd=2451545,mode='atlas',exposure=1,corona=false,camera,height=800,dpr=1}={})=>{
    const natural=mode==='natural'
    const distance=observer.length()
    const radius=distance>sun.r?Math.asin(sun.r/distance):0
    const visible=radius?(sun.pos?visibleFraction(observer,sun,all):1):0
    u.light.value.copy(observer).normalize().negate()
    u.solarChord.value=2*Math.sin(.5*radius)
    u.visibleSun.value=visible
    u.corona.value=corona
    u.pixel.value=2/(Math.max(1,height)*(camera?.projectionMatrix.elements[5]||3.08))
    u.dpr.value=dpr
    u.atlas.value=natural?0:1
    u.exposure.value=Math.max(0,exposure)*(natural?adaptation(camera,u.light.value,radius,visible):1)
    u.showMap.value=!!enabled&&!!u.backgroundMap.value
    u.observerPc.value.copy(observer).multiplyScalar(1/pcKm)
    u.years.value=(jd-2451545)/365.25
    if(stars)stars.visible=!!enabled
    planets(observer,natural,u)
  }
}
