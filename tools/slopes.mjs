import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
for(const name of ['moon','mars']){
 const grid=readFileSync(join(process.argv[2],name+'.rgb'))
 const target=fileURLToPath(new URL('../assets/detail/'+name+'-terrain.webp',import.meta.url))
 const result=await sharp(grid,{raw:{width:5760,height:2880,channels:3}}).resize(4096,2048).webp({lossless:true,effort:3}).toFile(target)
 console.log(name,result.size)
}
