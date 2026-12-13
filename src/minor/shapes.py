"""Repack local scientific meshes into the atlas's missionFacets.js format.
Run python shapes.py /path/to/downloads. See the credit and input links in MINOR.md.
"""
from pathlib import Path
from struct import unpack_from, pack
import sys
import zlib

import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.spatial.distance import cdist

SOURCE = Path(sys.argv[1])
OUTPUT = Path(__file__).resolve().parents[2]/'assets'/'minor'
OUTPUT.mkdir(exist_ok=True)
MAPPED = {'eros', 'gaspra', 'ida', 'lutetia', 'mathilde'}


def cmod(name):
    raw = (SOURCE/(name+'.cmod')).read_bytes()
    block = bytes.fromhex('f103 f303 0000 0200 0300 0200 0500 0100 f403 f503')
    offset = raw.index(block) + len(block)
    count = unpack_from('<I', raw, offset)[0]
    points = np.frombuffer(raw, '<f4', count*8, offset+4).reshape(-1, 8)
    offset += 4 + count*32
    kind, material, length = unpack_from('<HII', raw, offset)
    assert kind == material == 0 and length % 3 == 0
    assert offset + 12 + length*4 == len(raw)
    tri = np.frombuffer(raw, '<u4', length, offset+10).reshape(-1, 3).astype('i4')
    uv = points[:, 6:].astype(float)
    if name in ('gaspra', 'halley'):
        uv[:, 1] += 1
    assert np.min(uv) > -.0001 and np.max(uv) < 2
    return points[:, :3].astype(float), tri, uv


def shade(p, tri):
    # Weld the texture seam for normal computation. Weighted local
    # concavity helps reveal relief where spacecraft resolution permits.
    a, b, c = p[tri].transpose(1, 0, 2)
    n = np.cross(b-a, c-a)
    points, weld = np.unique(p.round(6), axis=0, return_inverse=True)
    normals = np.zeros_like(points)
    for i in range(3):
        np.add.at(normals, weld[tri[:, i]], n)
    normals /= np.maximum(1e-12, np.linalg.norm(normals, axis=1)[:, None])
    tree = cKDTree(points)
    result = np.zeros(len(points))
    for start in range(0, len(points), 4096):
        s = slice(start, start+4096)
        dist, idx = tree.query(points[s], k=59)
        delta = points[idx[:, 1:]]-points[s, None, :]
        cos = np.einsum('ijk,ik->ij', delta, normals[s])/np.maximum(1e-10, dist[:, 1:])
        positive = np.maximum(0, cos)
        result[s] = .32*positive[:, :11].mean(axis=1) + .68*positive.mean(axis=1)
    return normals[weld], result[weld]


def delta(coords, dtype):
    values = coords.astype(dtype)
    values[1:] = values[1:] - values[:-1]
    return values.T.tobytes()


def process(name):
    points, tri, uv = cmod(name)
    # The longest distance between vertices has both ends on the convex
    # hull. Measure that chord in physical km before packing the mesh.
    hull = points[ConvexHull(points).vertices]
    length = max(cdist(hull[i:i+256], hull).max() for i in range(0, len(hull), 256))
    if np.linalg.det(points[tri]).sum() < 0:
        tri = tri[:, ::-1]
    points -= .5*(points.max(axis=0)+points.min(axis=0))
    points /= length
    encode(name, points, tri, uv)
    if name in MAPPED:
        (OUTPUT/(name+'.jpg')).write_bytes((SOURCE/(name+'.jpg')).read_bytes())
    print(name, len(tri), round(length, 4), np.ptp(points, axis=0).round(3))


def encode(name, points, tri, uv):
    normals, ao = shade(points, tri)
    payload = pack('<IIII', len(points), len(tri), 1, 1)
    payload += delta(np.rint(points*32767), '<i2')
    payload += np.rint(normals*127).astype('i1').tobytes()
    payload += np.rint(np.clip(ao*3.8, 0, .9)*255).astype('u1').tobytes()
    payload += delta(np.rint(uv*30000), '<u2')
    payload += delta(tri, '<u4' if len(points) > 65535 else '<u2')
    (OUTPUT/(name+'.bin')).write_bytes(zlib.compress(payload, 9))


if __name__ == '__main__':
    for model in sorted(MAPPED | {'halley', 'pallas', 'hygiea', 'psyche'}):
        process(model)
