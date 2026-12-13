// Prepare local, progressively loaded surface textures from the credited files.
import sharp from 'sharp'
import {resolve,join} from 'node:path'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const src=resolve(process.argv[2]), dest=fileURLToPath(new URL('../assets/detail/',import.meta.url))
mkdirSync(dest,{recursive:true})
const files={earth:'earth_daymap',moon:'moon',mars:'mars',dione:'PIA18434-orig',enceladus:'PIA18435-orig',iapetus:'PIA18436-orig',rhea:'PIA18438-orig',tethys:'PIA18439-orig'}
for(const [id,name] of Object.entries(files)){
  const img=sharp(join(src,name+'.jpg'))
  const {width,height}=await img.metadata()
  if(process.argv[3]&&!process.argv.slice(3).includes(id))continue
  if(Math.abs(width-height*2)>1)throw Error(name+' has unexpected aspect ratio')
  const out=await img.resize({width:8192,withoutEnlargement:true}).webp({quality:88,effort:4}).toFile(join(dest,id+'.webp'))
  console.log(id,out.width,out.size)
}
