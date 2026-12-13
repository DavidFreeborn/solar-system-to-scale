import * as T from 'three'
import {readFacets} from './missionFacets.js'
import {craftModel} from './craft.js'
import {vector,frame,blockers,sun,byId} from './space.js'
import {minorModel} from './minor/index.js'
import vert from './body.vert'
import frag from './body.frag'
import ring from './ring.frag'
import {surfaceShadows} from './surfaceShadows.js'
import {ranges} from './rings.js'

const asSet=s=>new Set(s.split(' '))
export const scanned=asSet('bennu phobos deimos mimas pan atlas prometheus pandora epimetheus janus hyperion phoebe thebe amalthea larissa proteus nix hydra itokawa arrokoth comet')
const images=asSet('hyperion nix hydra amalthea thebe comet arrokoth itokawa')
export const partial=asSet('triton ariel oberon titania miranda umbriel pluto charon')
// Approximate median in linear light across the best mapped third.
const midtone={ariel:.509,miranda:.515,titania:.352,oberon:.266,umbriel:.231}
const smooth=asSet('eris makemake haumea')
const globalMap=asSet('io europa ganymede callisto triton mercury')
const exposed=asSet('sun venus jupiter saturn bennu phobos deimos ariel oberon titania miranda umbriel janus epimetheus prometheus')
const radial=asSet('janus epimetheus prometheus phoebe')
const heights=asSet('moon mars mercury')
// These cylindrical maps place 0° at the left edge. SphereGeometry places
// it halfway across. The Titan cloud layer has its own registration.
export const offsetMaps=asSet('pluto iapetus dione enceladus tethys rhea titan')
const maps={
  phoebe:'../detail/phoebe.webp',charon:'charon.webp',pluto:'pluto.webp',
  earth:'4k_earth_daymap.webp',moon:'4k_moon.webp',mars:'4k_mars.webp',
  neptune:'2k_neptune.jpg',
  uranus:'2k_uranus.jpg',mimas:'nasa_mimas2017.jpg'
}
export function mapFor(id){
  if(globalMap.has(id))return '../detail/'+id+'-base.webp'
  if(exposed.has(id))return '../detail/'+id+'.jpg'
  if(maps[id])return maps[id]
  if(images.has(id))return 'nasa_surface_'+id+'.jpg'
  if(smooth.has(id)||id==='vesta'||(scanned.has(id)&&!['phobos','deimos'].includes(id)))return null
  return 'nasa_'+id+'.jpg'
}
const air={earth:[0x6bbaff,.88],venus:[0xffd693,.36],titan:[0xffad42,.47],mars:[0xff7843,.22],jupiter:[0xffd7af,.14],saturn:[0xffe2ae,.17],uranus:[0x86faff,.2],neptune:[0x80caff,.21]}
const tint={charon:0xffecd8,pan:0xdecdb0,atlas:0xd2b899,prometheus:0xd7b591,pandora:0xede1c9,epimetheus:0xd9c9b5,janus:0xcebfaa,phoebe:0x958d86,proteus:0xa69e95,larissa:0x877970,arrokoth:0xf6d9c5,comet:0xebe1d3,phobos:0xe2c7ad,deimos:0xe3cdb8,itokawa:0xf2e4d2,vesta:0xa29d99,titan:0xffb655,haumea:0xabaaab,eris:0xe6e2d7,makemake:0xd8d1c2}
const power={phobos:12,deimos:8,phoebe:3.7,io:1.38,europa:1.4,ganymede:1.48,callisto:3.1,mercury:1.45,jupiter:.84,venus:.92,charon:1.45,pluto:1.38,earth:1.14,moon:1.18,saturn:1.00,enceladus:1.65,rhea:1.25,tethys:1.3,dione:1.4,triton:1.42,comet:3.4,arrokoth:3.7,itokawa:5,hyperion:.78,bennu:4.5,titan:1.05,oberon:1.05,umbriel:1.3}
const dir='./assets/maps/'
const loader=new T.TextureLoader()
async function load(name,flip=true,color=true){
  if(!name)return null
  const t=await loader.loadAsync(dir+name)
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace
  t.flipY=flip
  t.wrapS=T.RepeatWrapping
  t.anisotropy=4
  return t
}
async function bytes(name){
  const res=await fetch(dir+name)
  if(!res.ok)throw Error(name+' missing')
  return res.arrayBuffer()
}
const sphere=new T.SphereGeometry(1,256,160)
const terrainSphere=new T.SphereGeometry(1,640,320)
async function geometry(id){
  if(!scanned.has(id))return sphere
  return readFacets(await bytes(id==='bennu'?'../detail/bennu.bin':'nasa_shape_'+id+'.bin'))
}
const uniforms=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]))
function material(fragmentShader,u,extra={}){
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader,...extra})
  m.defaultAttributeValues={uv:[0,0],shadowing:[0]}
  return m
}
const ringShader=ring.replace('RING_PROFILE',frag.slice(frag.indexOf('float saturnU'),frag.indexOf('float terrainSun')))
const limbShader=`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 n,eye;
  uniform vec3 air, light;
  uniform float airDensity, falloff;
  uniform float eclipseRim;
  void main(){
    #include <logdepthbuf_fragment>
    float z=abs(dot(normalize(n),normalize(eye)));
    float d=smoothstep(-.19,.32,dot(normalize(n),light));
    gl_FragColor=vec4(air,airDensity*d*exp(-max(0.,falloff-z*z)*12./falloff));
    gl_FragColor=mix(gl_FragColor,vec4(1.,.18,.02,exp(-max(0.,falloff-z*z)*1.45/falloff)),eclipseRim);
    #include <colorspace_fragment>
  }`
async function makeBody(b){
  const id=b.id
  if(b.kind==='craft')return craftModel(b.mesh||id)
  const minor=(b.minor||id==='ceres'||id==='vesta')?await minorModel(id):null
  const [g,map,clouds,cities,rings]=await Promise.all([
    minor?minor.geometry:geometry(id),minor?minor.texture:load(mapFor(id),!scanned.has(id)),
    id==='earth'?load('4k_earth_clouds.webp',true,false):id==='pluto'?load('nasa_pluto.jpg'):id==='titan'?load('../detail/titan-clouds.jpg'):null,
    id==='earth'?load('4k_earth_nightmap.webp'):null,
    id==='saturn'?load('2k_saturn_ring_alpha.png'):null
  ])
  const root=new T.Group()
  const axes=vector((b.eq||b.r)/b.r,(b.polar||b.r)/b.r,(b.mid||b.eq||b.r)/b.r)
  const u=uniforms({
    shadeMap:null,shadeMatrix:new T.Matrix4(),shadeEnabled:false,longitudeOffset:offsetMaps.has(id) ? .5 : 0,
    sphericalDatum:id!=='mars',
    projectMap:radial.has(id),displace:0,sampleOrigin:id==='mercury'||['europa','ganymede','callisto','phoebe'].includes(id),axes, surface:map,pluto:id==='pluto',terrain:null,relief:0,neptune:id==='neptune',natural:false, mapped:!!map, clouds, cities, rings, eclipseRim:0,air:new T.Color(air[id]?.[0]??0),
    airDensity:air[id]?.[1]??0, rocky:g!==sphere, partialMap:partial.has(id),mapMidtone:midtone[id]||0, titan:id==='titan', earth:id==='earth', lunar:id==='moon', solar:b===sun,
    tint:new T.Color(minor?.tint??tint[id]??0xffffff),exposure:minor?.exposure||power[id]||1,
    count:0, occluder:Array.from({length:6},()=>new T.Vector4()), ringed:id==='saturn',
    light:vector(),pole:vector(),solarRadius:0,sunDistance:1,radius:1,fill:0
  })
  root.userData.u=u
  const globe=new T.Mesh(g,material(frag,u,heights.has(id)?{defines:{ELEVATION:1}}:{}))
  if(g===sphere)globe.scale.copy(axes)
  else if(!minor)globe.scale.setScalar(2)
  root.add(globe)
  if(air[id]){
    const height={earth:80,mars:50,titan:220,venus:90}[id]||130
    const ratio=1+height/b.r
    const shell=new T.Mesh(sphere,material(limbShader,{...u,falloff:{value:1-1/ratio**2}},
      {side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    shell.scale.copy(axes).multiplyScalar(ratio)
    root.add(shell)
  }
  for(const [inner,outer,opacity] of ranges[id]||[]){
    const band=new T.RingGeometry(inner/b.r,outer/b.r,512)
    band.rotateX(-Math.PI/2)
    const params={...u,...uniforms({tint:new T.Color(id==='saturn'?0xe0cfb4:0xabb5c3),ringed:id==='saturn'&&inner===ranges.saturn[0][0],opacity})}
    const m=material(ringShader,params,{defines:{RING:1},side:T.DoubleSide,transparent:true,depthWrite:false})
    m.forceSinglePass=true
    root.add(new T.Mesh(band,m))
  }
  return root
}
// Keep the largest maps on the close-up target only. Ground slopes are
// usable on smaller devices even when the full surface is unavailable.
const detail=new Set([...globalMap,...asSet('earth mars moon dione enceladus iapetus rhea tethys pluto charon')])
function reduce(obj){
  const u=obj.userData.u,original=obj.userData.original
  if(!original)return
  for(const [key,t] of Object.entries(original)){
    u[key].value.dispose()
    u[key].value=t
  }
  obj.userData.original=null
}
function sharpen(b,invalidate,maxTexture){
  const obj=b.model,u=obj.userData.u,id=b.id
  if(!u||obj.userData.pending||obj.userData.failed)return
  const pixels=b.screen.r*Math.min(2,devicePixelRatio)
  const map=detail.has(id)&&maxTexture>=8192&&pixels>495&&!obj.userData.original
  const relief=(heights.has(id)||id==='ceres')&&!u.terrain.value
  const earthLight=id==='earth'&&pixels>950&&maxTexture>=16384&&(navigator.deviceMemory||4)>=8&&!obj.userData.original?.clouds
  if(!map&&!relief&&!earthLight)return
  obj.userData.pending=true
  const high=(key,isColour=true)=>load('../detail/'+key+'.webp',true,isColour)
  const files={}
  if(map)files.surface=high(id)
  // Allow a closer zoom to request these after the day map has arrived.
  // Each extra 8k RGBA map with mipmaps takes 171 MiB.
  if(earthLight){
    files.clouds=high('earth-clouds',false)
    files.cities=high('earth-night')
  }
  if(relief)files.terrain=id==='ceres'?load('../minor/ceres-terrain.webp',false,false):high(id+'-terrain',false)
  Promise.allSettled(Object.values(files)).then(results=>{
    obj.userData.pending=false
    for(const [i,k] of Object.keys(files).entries()){
      const {value:t,reason}=results[i]
      if(!t){obj.userData.failed=true;console.warn('Detail unavailable',id,reason);continue}
      if(b.model!==obj||!obj.visible||k!=='terrain'&&!obj.userData.close){t.dispose();continue}
      if(k==='terrain'){
        u.relief.value=1
        if(heights.has(id)){
          u.displace.value=.128/b.r
          obj.children[0].geometry=terrainSphere
        }
      }else{
        obj.userData.original||={}
        obj.userData.original[k]=u[k].value
      }
      u[k].value=t
    }
    invalidate()
  })
}
function release(b,scene){
  const obj=b.model
  scene.remove(obj)
  const u=obj.userData.u
  reduce(obj)
  if(u)for(const k of ['surface','cities','clouds','rings','terrain'])u[k].value?.dispose()
  obj.traverse(m=>{
    if(m.geometry&&m.geometry!==sphere&&m.geometry!==terrainSphere)m.geometry.dispose()
    if(!u&&m.material)for(const t of Object.values(m.material))if(t?.isTexture)t.dispose()
    m.material?.dispose()
  })
  b.model=null
  b.state=''
}
export function models(scene,invalidate,renderer){
  const cast=surfaceShadows(renderer)
  const directional=new T.DirectionalLight(0xffffff,Math.PI)
  const ambient=new T.AmbientLight(0xffffff,.1)
  scene.add(directional,ambient)
  const loaded=new Set()
  let now=0
  const request=b=>{
    if(b.state)return
    b.state='loading'
    makeBody(b).then(obj=>{
      b.state='ready'
      b.model=obj
      obj.visible=false
      scene.add(obj)
      loaded.add(b)
      invalidate()
    }).catch(err=>{b.state='error';console.error('Failed to load '+b.name,err);invalidate()})
  }
  return {request,render(all,origin,unit,jd,fill,natural,maxTexture){
    now++
    let caster=null
    for(const b of all){
      const wanted=b.screen.visible&&b.screen.r>.38
      if(wanted)request(b)
      const obj=b.model
      if(!obj)continue
      obj.userData.close=wanted&&b.screen.r*Math.min(devicePixelRatio,2)>440
      if(!obj.userData.close)reduce(obj)
      obj.visible=wanted
      if(!wanted)continue
      b.lastUsed=now
      obj.position.copy(b.pos).sub(origin).divideScalar(unit)
      obj.scale.setScalar(b.r/unit)
      obj.quaternion.copy(frame(b,b.emission||jd))
      if(b.screen.r>64)sharpen(b,invalidate,maxTexture)
      const shadows=blockers(b),u=obj.userData.u
      b.obscured=shadows.reduce((light,c)=>light*(1-c.shadow),1)
      if(!u){
        directional.position.copy(b.pos).normalize().negate()
        directional.intensity=Math.PI*b.obscured
        ambient.intensity=fill?1.58:.095
        continue
      }
      u.shadeEnabled.value=false
      if(u.rocky.value&&b.screen.r>70&&(!caster||b.screen.r>caster.screen.r))caster=b
      if(b.id==='titan'){
        const haze=natural||!b.surfaceView
        u.titan.value=haze
        u.tint.value.set(haze?tint.titan:0xffffff)
        u.airDensity.value=haze?air.titan[1]:0
        u.exposure.value=haze?power.titan:1.25
      }
      u.natural.value=natural
      u.eclipseRim.value=b.eclipseRim||0
      u.radius.value=b.r/unit
      u.light.value.copy(b.pos).normalize().negate()
      u.sunDistance.value=b===sun?1:b.pos.length()/b.r
      u.solarRadius.value=b===sun?0:Math.asin(sun.r/b.pos.length())
      u.pole.value.set(0,1,0).applyQuaternion(obj.quaternion)
      u.count.value=shadows.length
      // A transit of Mercury or Venus cannot give the Moon an atmospheric rim.
      u.lunar.value=b.id==='moon'&&shadows[0]?.r===byId.earth.r
      u.fill.value=fill?1:0
      shadows.forEach(({v,r},i)=>u.occluder.value[i].set(v.x/b.r,v.y/b.r,v.z/b.r,r/b.r))
    }
    if(caster)cast(caster.model)
    if(loaded.size>6)for(const b of [...loaded].sort((a,b)=>(a.lastUsed||0)-(b.lastUsed||0))){
      if(loaded.size<=6)break
      if(!b.model.visible){
        release(b,scene)
        loaded.delete(b)
      }
    }
  }}
}

