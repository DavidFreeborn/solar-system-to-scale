// Prepare New Horizons LORRI/MVIC mosaics from USGS GeoTIFFs. See SPACE-CREDITS.txt.
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const dir=fileURLToPath(new URL('../assets/maps/',import.meta.url))
for(const name of ['Charon','Pluto']){
 const source=sharp(join(process.argv[2],name+'.tif'),{limitInputPixels:315000000})
 await source.resize(4096,2048,{fit:'fill'}).webp({quality:92}).toFile(join(dir,name.toLowerCase()+'.webp'))
}
