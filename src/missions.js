import {tracks as horizons} from './tracks.js'
import {arcs} from './voyager-data.js'
import {dynamicalDays} from './planets.js'

// Both the flight line and the moving probe use these same encounter states.
export const tracks={...horizons}
for(const [id,visits] of Object.entries(arcs)){
  for(const arc of visits){
    const rows=tracks[id],a=arc[0][0],b=arc.at(-1)[0]
    tracks[id]=[...rows.filter(r=>r[0]<a),...arc,...rows.filter(r=>r[0]>b)]
  }
}

// Approximate deployed spans in metres. Dates are convenient points on each track.
const catalogue=[
 ['pioneer10','Pioneer 10',8.3,'1973-12-04','pioneer'],
 ['pioneer11','Pioneer 11',8.3,'1979-09-01','pioneer'],
 ['voyager1','Voyager 1',17,'1979-03-05','voyager'],
 ['voyager2','Voyager 2',17,'1989-08-25','voyager'],
 ['galileo','Galileo',13.7,'1993-08-28'],
 ['ulysses','Ulysses',72.5,'1992-02-08'],
 ['cassini','Cassini',13.5,'2004-07-01'],
 ['rosetta','Rosetta',32,'2014-08-06'],
 ['deepimpact','Deep Impact',3.9,'2005-07-04'],
 ['horizons','New Horizons',3,'2015-07-14'],
 ['stereo','STEREO A',6.47,'2023-08-12'],
 ['dawn','Dawn',19.7,'2011-07-17'],
 ['kepler','Kepler',4.7,'2009-05-13'],
 ['juno','Juno',20,'2016-07-05'],
 ['osiris','OSIRIS-REx',6.2,'2020-10-20'],
 ['parker','Parker Solar Probe',6.6,'2024-12-24'],
 ['webb','James Webb Space Telescope',21.2,'2022-01-25']
]
export const missions=catalogue.map(([id,name,width,date,mesh=id])=>{
  const data=tracks[id]
  const utc=row=>{
    const first=2451545+row[0]/86400
    return first+(row[0]/86400-dynamicalDays(first))
  }
  return {id,name,alias:id==='webb'?'JWST':'',r:width/2000,parent:'sun',kind:'craft',mission:true,mesh,
    metric:'Approx. span',a:Math.max(...data.map(row=>Math.hypot(row[1],row[2],row[3]))),
    start:utc(data[0]),end:utc(data.at(-1)),epochJD:Date.parse(date+'T12:00Z')/86400000+2440587.5}
})
export const available=(b,jd)=>b.kind!=='craft'||jd>=b.start&&jd<=b.end

export function probePosition(id,jd){
  const t=dynamicalDays(jd)*86400, rows=tracks[id]
  let lo=0,hi=rows.length-1
  while(hi-lo>1){
    const k=(hi+lo)>>1
    if(t>=rows[k][0])lo=k
    else hi=k
  }
  const a=rows[lo],b=rows[hi],h=b[0]-a[0]
  const u=Math.max(0,Math.min(1,(t-a[0])/h)),v=1-u
  return [1,2,3].map(i=>(1+2*u)*v*v*a[i]+u*v*v*h*a[i+3]+u*u*(3-2*u)*b[i]-u*u*v*h*b[i+3])
}
export function probePath(b){
  return tracks[b.id].map(row=>row.slice(1,4))
}
