"""Pack six JPL Voyager flyby reconstructions. See MISSIONS.md for sources.
Run python tools/pack-voyager.py DIRECTORY with the mission kernels and
de440s.bsp in DIRECTORY. Requires numpy, scipy and spiceypy.
"""
from datetime import datetime
from pathlib import Path
import hashlib
import json
import sys
import numpy as np
from scipy.interpolate import CubicHermiteSpline
import spiceypy as spice

source = Path(sys.argv[1])
src = Path(__file__).resolve().parents[1] / "src"
tracks = json.loads((src / "tracks.js").read_text("utf8").split("export const tracks=")[1])
encounters = [
    (1, 5, "1979-03-05T12:05", "vgr1_jup230.bsp"),
    (1, 6, "1980-11-12T23:46", "vgr1_sat337.bsp"),
    (2, 5, "1979-07-09T22:29", "vgr2_jup230.bsp"),
    (2, 6, "1981-08-26T03:24", "vgr2_sat337.bsp"),
    (2, 7, "1986-01-24T17:59", "vgr2.ura182.bsp"),
    (2, 8, "1989-08-25T03:56", "vgr2_nep097.bsp")
]
day = 86400

def compress(rows):
    keep = {0, len(rows)-1}
    def divide(i,j):
        if j-i < 2:
            return
        a,b = rows[i],rows[j]
        h = b[0]-a[0]
        u = (rows[i+1:j,0:1]-a[0])/h
        p = (1+2*u)*(1-u)**2*a[1:4]+u*(1-u)**2*h*a[4:]+u*u*(3-2*u)*b[1:4]+u*u*(u-1)*h*b[4:]
        errors = np.linalg.norm(rows[i+1:j,1:4]-p,axis=1)
        m = np.argmax(errors)
        if errors[m]>.015 or h>3600:
            k = (i+j)//2 if h>3600 else i+1+m
            keep.add(k)
            divide(i,k)
            divide(k,j)
    divide(0,len(rows)-1)
    return [[int(r[0]), *np.round(r[1:4],4), *np.round(r[4:],10)] for r in rows[sorted(keep)]]

def states(body,primary,times):
    return np.array([spice.spkgeo(body,float(t),"ECLIPJ2000",primary)[0] for t in times])

def encounter(number,primary,date,kernel):
    # Epoch is TDB seconds from J2000. Retain the old samples in the
    # comparison set so the guides agree at the edges of each splice.
    mid = int((datetime.fromisoformat(date)-datetime(2000,1,1,12)).total_seconds())
    name = "voyager"+str(number)
    raw = np.array(tracks[name])
    t = np.unique(np.r_[np.arange(mid-5*day,mid+5*day+1,60),
                        raw[np.abs(raw[:,0]-mid)<=5*day,0]])
    # Transfer the spacecraft's planet-system-relative state to the
    # same DE440 system barycentre as the map.
    spice.kclear()
    spice.furnsh(str(source/"de440s.bsp"))
    system = states(primary,10,t)
    spice.furnsh(str(source/kernel))
    relative = states(-30-number,primary,t)
    local = system+relative
    base = CubicHermiteSpline(raw[:,0], raw[:,1:4], raw[:,4:])
    p,vel = base(t),base(t,1)
    # Keep the reconstructed flyby within two days of closest approach.
    # Over the next three days ease back into Horizons with continuous
    # position and velocity, including the derivative of the weight.
    dt = t[:,None]-mid
    q = np.clip((5*day-np.abs(dt))/(3*day),0,1)
    w = q**3*(10-15*q+6*q*q)
    dw = -np.sign(dt)*30*q*q*(1-q)**2/(3*day)
    delta = local[:,:3]-p
    result = np.c_[t, p+w*delta, vel+w*(local[:,3:]-vel)+dw*delta]
    packed = compress(result)
    print(kernel,len(packed),'knots, largest shift (km)',round(np.max(np.linalg.norm(w*delta,axis=1)),2),
          'max blend term (km/s)',round(np.max(np.linalg.norm(dw*delta,axis=1)),4))
    return name,packed

def main():
    for path in ["de440s.bsp",*[item[-1] for item in encounters]]:
        print(hashlib.sha256((source/path).read_bytes()).hexdigest(),path)
    data = {"voyager1":[],"voyager2":[]}
    for row in encounters:
        name,arc = encounter(*row)
        data[name].append(arc)
    spice.kclear()
    (src/"voyager-data.js").write_text("// Voyager encounter reconstructions. See MISSIONS.md.\nexport const arcs="+json.dumps(data,separators=(',',':'))+"\n",encoding="utf8")

if __name__=="__main__":
    main()
