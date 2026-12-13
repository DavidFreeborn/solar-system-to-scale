// Apollo 11 follows Columbia, including the hours when Eagle flew separately.
// Flight reconstruction, uncertainties and NASA sources are in LUNAR-FLIGHT.md.
import {flight} from './apollo-data.js'

const launch = Date.parse('1969-07-16T13:32:00Z') / 86400000 + 2440587.5

// Sample the polyline more densely than the cubic track, especially during
// the tight loops the spacecraft made in Earth and lunar orbit.
export const apolloTimes = flight.flatMap(([t,,,,,,,n],i) => n
  ? Array.from({length:n},(_,j) => launch + (t + (flight[i+1][0]-t)*j/n)/86400)
  : [launch + t/86400])

// Geometric Earth-relative kilometres in the J2000 ecliptic at a UTC JD.
// As with probePosition, clamp at the ends of the available data.
export function apolloPosition(jd){
  const t = (jd-launch)*86400
  let lo = 0, hi = flight.length-1
  while(hi-lo>1){
    const k = (hi+lo)>>1
    if(t>=flight[k][0]) lo=k
    else hi=k
  }
  const a=flight[lo], b=flight[hi], h=b[0]-a[0]
  const u=Math.max(0,Math.min(1,(t-a[0])/h)), v=1-u
  // A short burn can change velocity almost instantly. At these knots,
  // the incoming tangent is stored separately from the outgoing one.
  return [1,2,3].map(i => (1+2*u)*v*v*a[i] + u*v*v*h*a[i+3]
    + u*u*(3-2*u)*b[i] - u*u*v*h*(b[i+7] ?? b[i+3]))
}
