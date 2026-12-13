import * as T from 'three'
import {readFacets} from './missionFacets.js'
import {craftModel} from './craft.js'
import {vector,frame,blockers,sun} from './space.js'
import {minorModel} from './minor/index.js'
import vert from './body.vert'
import frag from './body.frag'
import ring from './ring.frag'

const asSet=s=>new Set(s.split(' '))
export const scanned=asSet('phobos deimos mimas pan atlas prometheus pandora epimetheus janus hyperion phoebe thebe amalthea larissa proteus nix hydra itokawa arrokoth comet')
const images=asSet('hyperion nix hydra amalthea thebe comet arrokoth itokawa')
export const partial=asSet('triton ariel oberon titania miranda umbriel pluto charon')
const smooth=asSet('eris makemake haumea')
const maps={
  charon:'charon.webp',pluto:'pluto.webp',
  sun:'2k_sun.jpg',mercury:'2k_mercury.jpg',venus:'2k_venus_atmosphere.jpg',
  earth:'4k_earth_daymap.webp',moon:'4k_moon.webp',mars:'4k_mars.webp',
  jupiter:'4k_jupiter.webp',saturn:'2k_saturn.jpg',neptune:'2k_neptune.jpg',
  uranus:'2k_uranus.jpg',bennu:'bennu-pan.jpg',mimas:'nasa_mimas2017.jpg'
}
export function mapFor(id){
  if(maps[id])return maps[id]
  if(images.has(id))return 'nasa_surface_'+id+'.jpg'
  if(smooth.has(id)||id==='vesta'||(scanned.has(id)&&!['phobos','deimos'].includes(id)))return null
  return 'nasa_'+id+'.jpg'
}
const air={earth:[0x6bbaff,.88],venus:[0xffd693,.36],titan:[0xffad42,.47],mars:[0xff7843,.22],jupiter:[0xffd7af,.14],saturn:[0xffe2ae,.17],uranus:[0x86faff,.2],neptune:[0x80caff,.21]}
const tint={charon:0xffecd8,pan:0xdecdb0,atlas:0xd2b899,prometheus:0xd7b591,pandora:0xede1c9,epimetheus:0xd9c9b5,janus:0xcebfaa,phoebe:0x958d86,proteus:0xa69e95,larissa:0x877970,arrokoth:0xf6d9c5,comet:0xebe1d3,phobos:0xe2c7ad,deimos:0xe3cdb8,itokawa:0xf2e4d2,vesta:0xa29d99,titan:0xffb655,haumea:0xcac5bc,eris:0xd8d6d2,makemake:0xb67855}
const power={charon:1.45,pluto:1.38,earth:1.14,moon:1.18,saturn:1.00,enceladus:1.65,rhea:1.25,tethys:1.3,dione:1.4,triton:1.42,comet:3.4,arrokoth:3.7,itokawa:5,hyperion:.78,bennu:1.8,titan:1.9,oberon:1.05,umbriel:1.3}
export const ranges={
  saturn:[[74658,136770,1],[140185,140255,.23]],
  haumea:[[2252,2322,.5]],
  jupiter:[[100000,122400,.008],[122400,129100,.035],[129100,181350,.004],[181350,221900,.002]],
  uranus:[[37850,41350,.018],[44714,44722,.52],[45656,45666,.5],[48298,48302,.5],[51114,51184,.62]],
  neptune:[[41000,43000,.016],[53160,53240,.22],[53200,57200,.014],[62925.5,62940.5,.35]]
}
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
const sphere=new T.SphereGeometry(1,192,128)
async function geometry(id){
  if(scanned.has(id))return readFacets(await bytes('nasa_shape_'+id+'.bin'))
  if(!['bennu','vesta'].includes(id))return sphere
  const n=id==='vesta'?384:192, data=new DataView(await bytes(id+'.bin'))
  const g=new T.SphereGeometry(1,n,n/2), pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const v=vector().fromBufferAttribute(pos,i).multiplyScalar(data.getUint16(i*2,true)/65535)
    pos.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  return g
}
const uniforms=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]))
function material(fragmentShader,u,extra={}){
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader,...extra})
  m.defaultAttributeValues={uv:[0,0],shadowing:[0]}
  return m
}
const ringShader=ring.replace('RING_PROFILE',frag.slice(frag.indexOf('float saturnU'),frag.indexOf('float hash')))
const limbShader=`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 n,eye;
  uniform vec3 air, light;
  uniform float airDensity, falloff;
  void main(){
    #include <logdepthbuf_fragment>
    float z=abs(dot(normalize(n),normalize(eye)));
    float d=smoothstep(-.19,.32,dot(normalize(n),light));
    gl_FragColor=vec4(air,airDensity*d*exp(-max(0.,falloff-z*z)*12./falloff));
    #include <colorspace_fragment>
  }`
async function makeBody(b){
  const id=b.id
  if(b.kind==='craft')return craftModel(b.mesh||id)
  const minor=b.minor?await minorModel(id):null
  const [g,map,clouds,cities,rings]=await Promise.all([
    minor?minor.geometry:geometry(id),minor?minor.texture:load(mapFor(id),!scanned.has(id)),
    id==='earth'?load('4k_earth_clouds.webp',true,false):id==='pluto'?load('nasa_pluto.jpg'):null,
    id==='earth'?load('4k_earth_nightmap.webp'):null,
    id==='saturn'?load('2k_saturn_ring_alpha.png'):null
  ])
  const root=new T.Group()
  const axes=vector((b.eq||b.r)/b.r,(b.polar||b.r)/b.r,(b.mid||b.eq||b.r)/b.r)
  const u=uniforms({
    axes, surface:map,pluto:id==='pluto',terrain:null,relief:0,neptune:id==='neptune',natural:false, mapped:!!map, clouds, cities, rings, air:new T.Color(air[id]?.[0]??0),
    airDensity:air[id]?.[1]??0, rocky:g!==sphere, partialMap:partial.has(id), titan:id==='titan', earth:id==='earth', lunar:id==='moon', solar:b===sun,
    tint:new T.Color(minor?.tint??tint[id]??0xffffff),exposure:minor?.exposure||power[id]||1,
    count:0, occluder:Array.from({length:6},()=>new T.Vector4()), ringed:id==='saturn',
    light:vector(),pole:vector(),solarRadius:0,sunDistance:1,radius:1,fill:0
  })
  root.userData.u=u
  const globe=new T.Mesh(g,material(frag,u))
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
    const params={...u,...uniforms({tint:new T.Color(id==='saturn'?0xe0cfb4:0xabb5c3),ringed:id==='saturn'&&inner===74658,opacity})}
    const m=material(ringShader,params,{side:T.DoubleSide,transparent:true,depthWrite:false})
    m.forceSinglePass=true
    root.add(new T.Mesh(band,m))
  }
  return root
}
// Fetch full resolution only on close approach. Keep a single detailed surface in memory.
const detail=asSet('earth mars moon dione enceladus iapetus rhea tethys')
function sharpen(b,invalidate,maxTexture){
  const obj=b.model,u=obj.userData.u
  if(!u||obj.userData.pending||!detail.has(b.id))return
  const map=maxTexture>=8192&&b.screen.r*devicePixelRatio>360&&!obj.userData.original
  const relief=(b.id==='moon'||b.id==='mars')&&!u.terrain.value
  if(!map&&!relief)return
  obj.userData.pending=true
  const high=(name,color)=>load('../detail/'+name+'.webp',true,color)
  Promise.all([map?high(b.id,true):null,relief?high(b.id+'-terrain',false):null]).then(([albedo,terrain])=>{
    if(b.model!==obj){albedo?.dispose();terrain?.dispose();return}
    if(albedo){
      obj.userData.original=u.surface.value
      u.surface.value=albedo
    }
    if(terrain){
      u.terrain.value=terrain
      u.relief.value=1
    }
    obj.userData.pending=false
    invalidate()
  }).catch(e=>console.warn('High detail unavailable',e))
}
function release(b,scene){
  const obj=b.model
  scene.remove(obj)
  const u=obj.userData.u
  obj.userData.original?.dispose()
  if(u)for(const k of ['surface','cities','clouds','rings','terrain'])u[k].value?.dispose()
  obj.traverse(m=>{
    if(m.geometry&&m.geometry!==sphere)m.geometry.dispose()
    if(!u&&m.material)for(const t of Object.values(m.material))if(t?.isTexture)t.dispose()
    m.material?.dispose()
  })
  b.model=null
  b.state=''
}
export function models(scene,invalidate){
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
    for(const b of all){
      const wanted=b.screen.visible&&b.screen.r>.38
      if(wanted)request(b)
      const obj=b.model
      if(!obj)continue
      if(!wanted&&obj.userData.original){
        obj.userData.u.surface.value.dispose()
        obj.userData.u.surface.value=obj.userData.original
        obj.userData.original=null
      }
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
      u.natural.value=natural
      u.radius.value=b.r/unit
      u.light.value.copy(b.pos).normalize().negate()
      u.sunDistance.value=b===sun?1:b.pos.length()/b.r
      u.solarRadius.value=b===sun?0:Math.asin(sun.r/b.pos.length())
      u.pole.value.set(0,1,0).applyQuaternion(obj.quaternion)
      u.count.value=shadows.length
      u.fill.value=fill?1:0
      shadows.forEach(({v,r},i)=>u.occluder.value[i].set(v.x/b.r,v.y/b.r,v.z/b.r,r/b.r))
    }
    if(loaded.size>6)for(const b of [...loaded].sort((a,b)=>(a.lastUsed||0)-(b.lastUsed||0))){
      if(loaded.size<=6)break
      if(!b.model.visible){
        release(b,scene)
        loaded.delete(b)
      }
    }
  }}
}

