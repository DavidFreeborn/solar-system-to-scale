"""Prepare the three flyby nucleus models. Source records and filenames in MINOR.md."""
import numpy as np
from struct import unpack_from
from scipy.spatial import ConvexHull
from scipy.spatial.distance import cdist
from shapes import SOURCE, encode


def positions(name):
    if name == 'tempel':
        rows = [line.split() for line in (SOURCE/'tempel.obj').read_text().splitlines() if line.strip()]
        p = np.array([line[1:] for line in rows if line[0]=='v'], dtype=float)[:, [0, 2, 1]]
        p[:, 2] *= -1
        tri = np.array([line[1:] for line in rows if line[0]=='f'], dtype=np.int32)-1
    else:
        # PDS data mirror. Signed int16 vertex positions use +Z of the
        # original frame as the vertical coordinate. Retain all its facets.
        raw = (SOURCE/('engine-'+name+'2.bin')).read_bytes()
        fmt, n, count, r = unpack_from('<IIIf', raw)
        assert fmt == 0x31504853 and n < 65536 and count % 3 == 0
        p = np.frombuffer(raw, '<i2', n*3, 16).reshape(-1, 3).astype(float)*r/32767
        tri = np.frombuffer(raw, '<u2', count, len(raw)-count*2).reshape(-1, 3).astype(np.int32)
        if name == 'hartley':
            # +Z is the long axis in this PDS frame. Take it as our
            # prime direction and approximate the short-axis rotation about +X.
            p = p[:, [1, 0, 2]]
            p[:, 2] *= -1
    vol = np.linalg.det(p[tri]).sum()/6
    if vol < 0:
        tri = tri[:, ::-1]
    assert abs(abs(vol)-dict(tempel=95.20166, wild=28.80148, hartley=.809618)[name]) < .00005
    return p, tri


for name in ('tempel','wild','hartley'):
    p, tri = positions(name)
    hull = p[ConvexHull(p).vertices]
    span = max(cdist(hull[i:i+256], hull).max() for i in range(0, len(hull), 256))
    print(name, len(tri), span, np.ptp(p, axis=0))
    x, y, z = p.T
    # The atlas expects UVs even for dynamically lit bodies without mosaics.
    u = .5+np.arctan2(-z, x)/(2*np.pi)
    v = .5-np.arctan2(y, np.hypot(x, z))/np.pi
    uv = np.column_stack((u, v))
    seam = (np.ptp(u[tri], axis=1)>.5)[:, None] & (u[tri]<.5)
    extra, indices = np.unique(tri[seam], return_inverse=True)
    tri[seam] = len(p)+indices
    encode(name, np.vstack((p, p[extra]))/span, tri, np.vstack((uv, uv[extra]+[1,0])))
