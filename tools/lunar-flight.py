"""Rebuild the illustrative Apollo 11 command module track, without network access.

Requires Node and Python with NumPy and SciPy. See LUNAR-FLIGHT.md for sources,
approximations and checks. Coordinates are Earth-relative J2000 ecliptic km.
"""
from pathlib import Path
import json
import subprocess

import numpy as np
from numpy import sin, cos, pi, cross, dot
from numpy.linalg import norm
from scipy.integrate import solve_ivp
from scipy.interpolate import CubicSpline, CubicHermiteSpline, PchipInterpolator
from scipy.optimize import root
from scipy.spatial.transform import Rotation

SRC = Path(__file__).resolve().parents[1] / "src"
probe = """
import {planetPosition, earthMoonPosition, dynamicalDays} from './planets.js'
const launch = Date.parse("1969-07-16T13:32:00Z") / 86400000 + 2440587.5
const rows = []
for(let t = -3600; t < 720000; t += 600){
  const jd = launch+t/86400
  rows.push([t, ...earthMoonPosition(jd), ...planetPosition("earth",jd)])
}
console.log(JSON.stringify([launch, dynamicalDays(launch), rows]))
"""
launch, tt0, positions = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e', probe], cwd=SRC))
samples = np.asarray(positions)
moon = CubicSpline(samples[:,0], samples[:,1:4])
sun = CubicSpline(samples[:,0], -samples[:,4:])
deg = pi/180
nm = 1.852
ft = 0.0003048
GM_E = 398600.435507
GM_M = 4902.800118
GM_S = 132712440041.28
RE = 6378.137
RM = 937.14*nm
ecl = Rotation.from_euler("x", -23.439291111, degrees=True).as_matrix()


def sec(h, m, s):
    return 3600*h + 60*m + s


def unit(v):
    return v / norm(v)


def rotation_earth(t):
    # Greenwich mean sidereal angle followed by inverse precession of date.
    d = launch - 2451545 + t/86400
    T = d / 36525
    theta = 280.46061837 + 360.98564736629*d + .000387933*T*T
    zeta = (2306.2181*T + .30188*T*T + .017998*T**3)/3600
    z = (2306.2181*T + 1.09468*T*T + .018203*T**3)/3600
    tilt = (2004.3109*T - .42665*T*T - .041833*T**3)/3600
    return ecl @ Rotation.from_euler("ZYZ", [-zeta,tilt,theta-z], degrees=True).as_matrix()


def rotation_moon(t):
    # Approximate lunar orientation in the IAU text PCK (BODY301).
    d = tt0 + t/86400
    T = d/36525
    origin = np.array([125.045,250.089,260.008,176.625,357.529,311.589,134.963,
                       276.617,34.226,15.134,119.743,239.961,25.053])
    rates = np.array([-.0529921,-.1059842,13.0120009,13.3407154,.9856003,26.4057084,
                      13.064993,.3287146,1.7484877,-.1589763,.0036096,.1643573,12.9590088])
    E = (origin + rates*d)*deg
    ra = 269.9949 + .0031*T + sin(E) @ [-3.8787,-.1204,.0700,-.0172,0,.0072,0,0,0,-.0052,0,0,.0043]
    dec = 66.5392 + .013*T + cos(E) @ [1.5419,.0239,-.0278,.0068,0,-.0029,.0009,0,0,.0008,0,0,-.0009]
    w = 38.3213 + 13.17635815*d - 1.4e-12*d*d + sin(E) @ [
        3.5610,.1208,-.0642,.0158,.0252,-.0066,-.0047,-.0046,.0028,.0052,.0040,.0019,-.0044]
    return ecl @ Rotation.from_euler("ZXZ", [90+ra,90-dec,w], degrees=True).as_matrix()


def local(lat, lon):
    lat, lon = lat*deg, lon*deg
    up = np.array([cos(lat)*cos(lon),cos(lat)*sin(lon),sin(lat)])
    east = np.array([-sin(lon),cos(lon),0])
    return up, east, cross(up,east)


def earth(t, lat, lon, altitude, speed=0, angle=0, heading=0, ascent=False):
    frame = rotation_earth(t)
    e2 = 0.00669437999
    if ascent:  # Latitude in the launch table is geocentric.
        geocentric = lat*deg
        for _ in range(3):
            radius = RE / np.sqrt(1-e2*sin(lat*deg)**2)
            lat = np.arctan(np.tan(geocentric)/(1-e2*radius/(radius+nm*altitude)))/deg
    up, east, north = local(lat, lon)
    radius = RE / np.sqrt(1-e2*up[2]**2)
    p = up * (radius + nm*altitude)
    p[2] -= radius*e2*up[2]
    fwd = sin(heading*deg)*east + cos(heading*deg)*north
    v = speed*ft*(sin(angle*deg)*up + cos(angle*deg)*fwd)
    return t, frame @ p, frame @ v


def lunar(t, lat, lon, altitude):
    p = rotation_moon(t) @ local(lat,lon)[0] * (RM + altitude*nm)
    return t, moon(t)+p


# NASA SP-4029 ascent table and MSC-00171 table 7-II. Times since launch
# in s. Degrees N and E, nautical miles of altitude and ft/s where given.
ascent = [earth(*row, ascent=True) for row in [
    [0,28.4470,-80.6041,.032,1340.7,.06,90],
    [66.3,28.4523,-80.5853,4.236,2023.9,27.88,85.32],
    [83.0,28.4624,-80.5499,7.326,2671.9,29.23,82.41],
    [161.63,28.7007,-79.6908,35.701,9068.6,19.114,75.439],
    [460.62,30.9513,-69.4309,97.280,18725.5,.897,79.646],
    [548.22,31.7089,-64.1983,101.142,22690.8,.619,82.396],
    [699.33,32.4865,-53.4588,103.202,25561.6,.011,88.414],
    [709.33,32.5027,-52.6491,103.176,25567.9,.012,88.848]]]
parking = ascent[-1]
ignition = earth(sec(2,44,16.20),-5.03,172.55,105.8,25560.2,.02,57.78)
injection = earth(sec(2,50,13.03),9.98,-164.84,180.581,35545.6,7.367,60.073)
evasion = earth(sec(4,40,1.72),21.16,-68.46,16620.8,14680,64.30,113.73)
mcc1 = earth(sec(26,44,58.64),5.99,-11.16,109475.3,5025,77.05,120.88)
mcc1end = earth(sec(26,45,1.77),6.0,-11.17,109477.2,5010,76.88,120.87)
arrive = lunar(sec(75,49,50.37),-1.57,-169.58,86.7)
capture = lunar(sec(75,55,47.90),.16,167.13,60.1)
circularise = lunar(sec(80,11,36.75),-.02,170.09,61.8)
circular = lunar(sec(80,11,53.63),-.02,169.16,61.6)
undock = lunar(sec(100,12,0),1.11,116.21,62.9)
dock = lunar(sec(128,3,0),1.18,67.31,60.6)
depart = lunar(sec(135,23,42.28),-.16,164.02,52.4)
returning = lunar(sec(135,26,13.69),.50,154.02,58.1)
mcc2 = earth(sec(150,29,57.4),-13.16,-37.79,169087.2,4075,-80.34,129.30)
entry = earth(sec(195,3,5.7),-3.19,171.96,400000*ft/nm,36194.4,-6.48,50.18)
splash = earth(sec(195,18,35),13.31667,-169.15,0)
pole = rotation_earth(0)[:,2]


def derivative(t, state):
    p = state[:3]
    r = norm(p)
    z = dot(p,pole)
    J2 = 1.08262668e-3
    a = -GM_E*p/r**3 + 1.5*J2*GM_E*RE**2/r**5*((5*(z/r)**2-1)*p-2*z*pole)
    for gm, body in ((GM_M, moon(t)), (GM_S, sun(t))):
        a += gm*((body-p)/norm(body-p)**3 - body/norm(body)**3)
    return np.concatenate((state[3:],a))


def coast(start, end, seed=None):
    t, p = start[:2]
    stop, goal = end[:2]
    if seed is None:
        seed = start[2]
    def propagate(v, dense=False):
        return solve_ivp(derivative,(t,stop),np.concatenate((p,v)),
                         method="DOP853",rtol=2e-11,atol=1e-10,dense_output=dense)
    def miss(v):
        return propagate(v).y[:3,-1] - goal
    result = root(miss,seed,options={'xtol':1e-11, 'eps':1e-14})
    path = propagate(result.x,True)
    print("coast",round(t/3600,2),round(stop/3600,2),"miss",norm(result.fun),
          "dv (m/s)",(result.x-seed)*1000,"speed start/end ft/s",
          *[norm(path.sol(s)[3:] - moon(s,1)*(norm(path.sol(s)[:3]-moon(s))<1e4))/ft for s in (t,stop)])
    if norm(result.fun) > .01:
        raise ValueError("Failed to converge")
    return path.sol


def lunar_seed(start,end,speed,angle):
    t, p = start
    s, q = end
    up = unit(p-moon(t))
    axis = unit(cross(up,q-moon(s)))
    if axis[2] > 0: axis *= -1
    forward = cross(axis,up)
    return moon(t,1)+speed*ft*(cos(angle*deg)*forward+sin(angle*deg)*up)



def atmospheric_return():
    # Smooth bridge from entry to splashdown. Approximate altitude and angular
    # progress, including parachute descent. These are not measured samples.
    t0, t1 = entry[0], splash[0]
    dt = [0,30,130,234,sec(195,12,6.9)-t0,sec(195,12,55)-t0,t1-t0]
    altitude = PchipInterpolator(dt,[121.92,92,54,66,7.1,3.2,0])
    distance = PchipInterpolator(dt,[0,.109,.45,.715,.998,1,1])
    a = local(-3.19,171.96)[0]
    b = local(13.31667,-169.15)[0]
    theta = np.arccos(dot(a,b))
    result = []
    for elapsed in np.unique(np.r_[np.arange(0,t1-t0,10),dt]):
        f = distance(elapsed)
        u = (a*sin((1-f)*theta)+b*sin(f*theta))/sin(theta)
        _,p,_ = earth(t0+elapsed,np.arcsin(u[2])/deg,np.arctan2(u[1],u[0])/deg,
                      altitude(elapsed)/nm)
        result.append([t0+elapsed,*p])
    samples = np.array(result)
    return CubicSpline(samples[:,0],samples[:,1:])


def bridge(*nodes):
    return CubicHermiteSpline(*zip(*nodes))


def fit():
    park = coast(parking,ignition)
    out1 = coast(injection,evasion)
    out2 = coast(evasion,mcc1)
    out3 = coast(mcc1,arrive,mcc1end[2])
    back1 = coast(mcc2,returning)
    back2 = coast(entry,mcc2)
    ellipse = coast(capture,circularise,lunar_seed(capture,circularise,5479,-.20))
    orbit1 = coast(circular,undock,lunar_seed(circular,undock,5338.3,.32))
    orbit2 = coast(undock,dock,lunar_seed(undock,dock,5333.8,.16))
    orbit3 = coast(dock,depart,lunar_seed(dock,depart,5341.5,.16))

    # Independent checks, taken from the mission report and SP-4029. These
    # points are not boundary conditions on the integrations.
    for path, node in [
        (out1,earth(sec(3,24,3.7),30.18,-81.71,5317.6,22662.5)),
        (orbit2,lunar(sec(100,39,52.9),.99,31.86,62.7)),
        (orbit3,lunar(sec(130,9,31.2),1.10,41.85,61.6)),
        (back2,earth(sec(194,49,12.7),-35.09,122.54,1778.3,29615.5))]:
        t, goal = node[:2]
        print("Withheld landmark at",t,"position residual (km)",norm(path(t)[:3]-goal))
    for path in [ellipse,orbit1,orbit2,orbit3]:
        times = np.arange(path.ts[0],path.ts[-1],10)
        rel = path(times)[:3].T - moon(times)
        radius = np.linalg.norm(rel,axis=1)
        turns = -np.unwrap(np.arctan2(rel[:,1],rel[:,0]))/(2*pi)
        print("Lunar orbit heights (nmi), turns", (min(radius)-RM)/nm,
              (max(radius)-RM)/nm,turns[-1]-turns[0])

    def state(node, path):
        t = node[0]
        return t, node[1], path(t)[3:]

    # The motion during the major engine burns and ascent is interpolated
    # separately from free flight. Shorter corrections act instantaneously.
    tli = bridge(state(ignition,park),state(injection,out1))
    loi = bridge(state(arrive,out3),state(capture,ellipse))
    circ = bridge(state(circularise,ellipse),state(circular,orbit1))
    tei = bridge(state(depart,orbit3),state(returning,back1))
    return [bridge(*ascent), park, tli, out1, out2, out3,
            loi, ellipse, circ, orbit1, orbit2, orbit3, tei, back1, back2, atmospheric_return()]


def pack(paths):
    # Each row supplies seconds, xyz in km, derivative in km/s, and the number
    # of segments needed to draw this arc. Vary sampling to resolve the fast
    # Earth and lunar orbits without oversampling the long coasts.
    knots = []
    for path in paths:
        if hasattr(path,'x'):
            times = path.x
            source = lambda t: np.concatenate([path(t),path(t,1)])
        else:
            times = sorted([path.ts[0],path.ts[-1]])
            source = path
        def refine(t0,t1):
            a,b = source(t0),source(t1)
            u = np.array([.25,.5,.75])
            interpolator = CubicHermiteSpline([t0,t1],[a[:3],b[:3]],[a[3:],b[3:]])
            trial = t0+u*(t1-t0)
            errors = [norm(interpolator(t)-source(t)[:3]) for t in trial]
            if max(errors)>.08 or t1-t0>4000:
                mid = .5*(t0+t1)
                refine(t0,mid)
                refine(mid,t1)
                return
            sag = norm(.5*(a[:3]+b[:3])-interpolator(trial[1]))
            count = max(1,int(np.ceil(np.sqrt(sag/2))))
            knots.append([round(float(t0),3),*[round(float(x),3) for x in a[:3]],
                          *[round(float(x),7) for x in a[3:]],count])
        for start,stop in zip(times,times[1:]):
            refine(start,stop)
    t = splash[0]
    knots.append([t,*[round(float(x),3) for x in source(t)[:3]],
                  *[round(float(x),7) for x in source(t)[3:]],0])
    # Keep the actual left derivative where an impulsive correction or change
    # of fitted orbit would otherwise distort the preceding cubic interpolant.
    for path in paths[:-1]:
        t = path.x[-1] if hasattr(path,'x') else max(path.ts[0],path.ts[-1])
        v = path(t,1) if hasattr(path,'x') else path(t)[3:]
        row = next(row for row in knots if row[0]==round(t,3))
        if norm(v-row[4:7]) > 1e-6:
            row.extend(round(float(x),7) for x in v)
    # Compare with each integration after rounding both time and state.
    largest = 0
    index = 0
    for a,b in zip(knots,knots[1:]):
        path = paths[index]
        if a[0] >= (path.x[-1] if hasattr(path,'x') else max(path.ts[0],path.ts[-1])):
            index += 1
            path = paths[index]
        polynomial = CubicHermiteSpline([a[0],b[0]],[a[1:4],b[1:4]],
                                         [a[4:7],b[-3:] if len(b)>8 else b[4:7]])
        times = np.linspace(a[0],b[0],17)
        target = path(times) if hasattr(path,'x') else path(times)[:3].T
        largest = max(largest,float(np.max(norm(polynomial(times)-target,axis=1))))
    print('Largest sampled interpolation difference (km)',largest)
    if largest > .1:
        raise ValueError('Packing error exceeds 100 metres')
    text = "// Generated by tools/lunar-flight.py. See LUNAR-FLIGHT.md.\nexport const flight=[\n"
    text += ",\n".join(json.dumps(row,separators=(',',':')) for row in knots)
    (SRC/'apollo-data.js').write_text(text+'\n]\n', encoding='utf8')
    print(len(knots),'knots,',sum(row[7] for row in knots),'line segments')


if __name__ == "__main__":
    pack(fit())
