import {Matrix3} from 'three'

export const recordSize=24
export const pcKm=149597870.7*648000/Math.PI
const obliquity=23.439291111*Math.PI/180
const c=Math.cos(obliquity),s=Math.sin(obliquity)
const mas=Math.PI/648000000
const yearSeconds=365.25*86400

// Hipparcos/ESA rotation from the equatorial frame to Galactic coordinates.
// The orrery uses the J2000 ecliptic, hence the extra rotation about X.
export const galactic=new Matrix3().set(
  -.0548755604162154,-.8734370902348850,-.4838350155487132,
   .4941094278755837,-.4448296299600112, .7469822444972189,
  -.8676661490190047,-.1980763734312015, .4559837761750669
).multiply(new Matrix3().set(1,0,0,0,c,-s,0,s,c))

// HYG proper motion in RA already includes cos(dec). Tangential velocity
// follows the local east and north unit vectors. Divide position and space
// velocity by the initial distance so unknown parallaxes can use zero.
export function decode(bytes){
  const count=bytes.byteLength/recordSize
  if(!Number.isInteger(count)||!count)throw Error('Invalid stellar catalogue')
  const view=new DataView(bytes), data=new Float32Array(count*8)
  const rgb=new Uint8Array(count*3)
  for(let i=0;i<count;i++){
    const k=i*recordSize
    const a=view.getFloat32(k,true),d=view.getFloat32(k+4,true),inv=view.getFloat32(k+8,true)
    const east=view.getInt16(k+12,true)*mas/4,north=view.getInt16(k+14,true)*mas/4
    const radial=view.getInt16(k+16,true)/80*yearSeconds*inv/pcKm
    const ca=Math.cos(a),sa=Math.sin(a),cd=Math.cos(d),sd=Math.sin(d)
    const x=ca*cd,y=sa*cd,z=sd
    const dx=radial*x-east*sa-north*ca*sd,dy=radial*y+east*ca-north*sa*sd,dz=radial*z+north*cd
    data.set([x,c*y+s*z,c*z-s*y, dx,c*dy+s*dz,c*dz-s*dy,inv,view.getInt16(k+18,true)/1000],i*8)
    for(let j=0;j<3;j++)rgb[i*3+j]=view.getUint8(k+20+j)
  }
  return {count,data,rgb}
}
