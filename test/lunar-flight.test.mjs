import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apolloTimes,apolloPosition} from '../src/lunarJourney.js'
import {earthMoonPosition,dynamicalDays} from '../src/planets.js'

const jd = utc => Date.parse(utc+'Z')/86400000+2440587.5
const launch = jd('1969-07-16T13:32:00')
const difference = (a,b) => a.map((x,i)=>x-b[i])
const lunar = t => difference(apolloPosition(t),earthMoonPosition(t))
const length = p => Math.hypot(...p)
const after = seconds => launch + seconds/86400

test('Apollo 11 runs continuously from launch to splashdown', () => {
  assert.equal(apolloTimes[0],launch)
  assert.ok(Math.abs(apolloTimes.at(-1)-jd('1969-07-24T16:50:35')) < 1e-9)
  for(let i=1;i<apolloTimes.length;i++){
    const a=apolloTimes[i-1],b=apolloTimes[i]
    const p=apolloPosition(a),q=apolloPosition(b)
    assert.ok(a<b)
    assert.ok(length(difference(q,p)) < 11.3*(b-a)*86400)
    const midpoint = p.map((x,j)=>(x+q[j])/2)
    assert.ok(length(difference(midpoint,apolloPosition((a+b)/2))) < 3)
    assert.ok(length(p)>6371 && length(lunar(a))>1737.4)
  }
  assert.ok(length(apolloPosition(apolloTimes.at(-1)))<6379)
})

test('Apollo reconstruction passes near the separately reconstructed S-IVB while attached', () => {
  // JPL Horizons -399110 relative to 399 in ecliptic J2000 km. The first
  // two are before CSM separation. The final three follow redocking.
  const reference=[
    [2440419.195138889,1256.3354,10986.4189,1546.6816],
    [2440419.199305556,-848.0270,12949.0451,1789.8232],
    [2440419.206250000,-4305.0195,15591.2023,2108.2604],
    [2440419.219444444,-10487.7065,19305.1820,2537.0328],
    [2440419.242361111,-20097.9902,23700.9689,3011.8701]
  ]
  for(const [tdb,...expected] of reference){
    const utc=tdb-(dynamicalDays(tdb)-(tdb-2451545))
    assert.ok(length(difference(apolloPosition(utc),expected)) < 4.5)
  }
})

test('Columbia circles the Moon retrograde through the landing and rendezvous', () => {
  const start=after(273347.90),end=after(487422.28)
  let previous,turns=0
  for(const t of apolloTimes){
    if(t<start||t>end)continue
    const p=lunar(t)
    assert.ok(length(p)>1820 && length(p)<2070)
    if(previous){
      const [x,y]=previous
      const angle=Math.atan2(y*p[0]-x*p[1],x*p[0]+y*p[1])
      assert.ok(angle>0 && angle<.15)
      turns+=angle/(2*Math.PI)
    }
    previous=p
  }
  assert.ok(turns>29.8 && turns<30)
  const atLanding=length(lunar(jd('1969-07-20T20:17:40')))
  assert.ok(atLanding>1825 && atLanding<1865)
})

test('Both main transfers approach the published Apollo 11 speeds and altitudes',()=>{
  const speed=(p,t) => length(difference(p(after(t+1)),p(after(t-1))))/2
  // Injection, first course correction, lunar capture and return entry.
  for(const [time,ftPerSec] of [[10213.03,35545.6],[96297,5025],[702184.7,36194.4]]){
    assert.ok(Math.abs(speed(apolloPosition,time)-ftPerSec*.0003048)<.02)
  }
  assert.ok(Math.abs(speed(lunar,272990.37)-8250*.0003048)<.012)
  assert.ok(Math.abs(length(lunar(after(273347.9)))-(937.14+60.1)*1.852)<.1)
  assert.ok(Math.abs(length(lunar(after(487573.69)))-(937.14+58.1)*1.852)<.1)
})
