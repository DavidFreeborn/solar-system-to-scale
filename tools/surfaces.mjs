// Convert the source grids listed in SURFACES.md to the map's +X prime
// meridian. Source data with the central meridian at 180° need half a turn.
import sharp from 'sharp'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
const source=resolve(process.argv[2]),older=resolve(process.argv[3])
const dest=fileURLToPath(new URL('../assets/detail/',import.meta.url))
mkdirSync(dest,{recursive:true})
sharp.cache(false)
sharp.concurrency(3)
const maps={
  io:['io.tif'],europa:['europa.tif',true],callisto:['callisto.tif',true],
  ganymede:['ganymede-usgs.tif',true],triton:['triton.tif'],
  mercury:['mercury-usgs.tif'],pluto:['Pluto.tif',false,older],charon:['Charon.tif',false,older],
  'earth-clouds':['earth_clouds.jpg',false,older],'earth-night':['earth_nightmap.jpg',false,older]
}
for(const [id,[file,roll,path=source]] of Object.entries(maps)){
  if(process.argv[4]&&!process.argv.slice(4).includes(id))continue
  const widths=['pluto','charon','earth-night','earth-clouds'].includes(id)?[8192]:[8192,3072]
  for(const w of widths){
    const image=sharp(join(path,file),{limitInputPixels:322000000})
    const {width,height}=await image.metadata()
    if(width<w||Math.abs(width-2*height)>2)throw Error('Check source '+file)
    const pixels=await image.resize(w,w/2,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
    if(roll){
      const swap=Buffer.alloc(3*w/2)
      for(let i=0;i<pixels.length;i+=3*w){
        const mid=i+swap.length
        pixels.copy(swap,0,i,mid)
        pixels.copy(pixels,i,mid,mid+swap.length)
        swap.copy(pixels,mid)
      }
    }
    const result=await sharp(pixels,{raw:{width:w,height:w/2,channels:3}}).webp({quality:w===8192?90:89,effort:3}).toFile(join(dest,id+(w===8192?'':'-base')+'.webp'))
    console.log(id,w,result.size)
  }
}
