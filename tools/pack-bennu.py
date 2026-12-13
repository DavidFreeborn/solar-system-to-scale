"""Pack the OLA v21 global model. Requires NumPy and SciPy.

Download the kernel below and run python tools/pack-bennu.py path/to/kernel.bds
from the visualiser folder. The extractor accepts only this exact file.
"""
import hashlib
from pathlib import Path
import struct
import sys
import zlib

import numpy as np
from scipy.spatial import cKDTree

URL = 'https://naif.jpl.nasa.gov/pub/naif/ORX/kernels/dsk/bennu_g_03250mm_alt_obj_0000n00000_v021.bds'
SHA256 = '19aa822be6b85e2bcbbc7006e8d2ce841b9f66e8079cbf01abbd52c748c8cbcc'
DIAMETER_KM = np.cbrt(6*.061354/np.pi)


def surface(source):
    # This DSK has one segment and contiguous little-endian data sections.
    # 1 file record, 6 comment records, 1 directory, 2341 double records.
    if hashlib.sha256(source).hexdigest() != SHA256:
        raise ValueError('Expected the kernel at '+URL)
    real = np.frombuffer(source, '<f8', 299572, 8*1024)
    integer = np.frombuffer(source, '<i4', 1865186, (8+2341)*1024)
    assert tuple(real[:5]) == (303250021, 2101955, 2, 2, 10106)
    assert tuple(integer[11:13]) == (99846, 196608)
    p = real[34:].reshape(-1, 3)
    t = integer[21:21+3*196608].reshape(-1, 3)-1
    assert np.array_equal(real[24:30].reshape(3, 2), np.stack((p.min(0), p.max(0)), 1))
    p, remap = np.unique(p, axis=0, return_inverse=True)
    t = remap[t]
    # Weld only exactly coincident tile borders. Preserve every plate.
    edges = np.stack((t, np.roll(t, 1, axis=1)), 2).reshape(-1, 2)
    assert np.all(np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)[1] == 2)
    det = np.linalg.det(p[t])
    assert (det > 0).all() and abs(det.sum()/6 - .06131080166) < 1e-10
    return p, t


def mapped(points, faces):
    x, y, z = points.T
    u = .5 + np.arctan2(y, x)/(2*np.pi)
    v = .5 - np.arctan2(z, np.hypot(x, y))/np.pi
    # Give each polar triangle its own pole longitude. Unwrap the date
    # line before interpolation, retaining a single normal at each point.
    polar = (np.hypot(x, y) < 1e-12)[faces]
    longitude = u[faces].copy()
    longitude[polar] = .5
    split = (np.ptp(longitude, axis=1) > .5)[:, None]
    longitude += split & (longitude < .5)
    longitude[polar] = ((longitude.sum(1) - .5)/2)[polar.any(1)]
    assert np.ptp(longitude, axis=1).max() <= .25
    pairs = np.column_stack((faces.ravel(), np.rint(longitude.ravel()*30000))).astype(int)
    distinct, order = np.unique(pairs, axis=0, return_inverse=True)
    indices, tex = distinct.T
    uv = np.column_stack((tex, np.rint(v[indices]*30000)))
    return indices, uv, order.reshape(-1, 3)


def attributes(p, t):
    a, b, c = p[t].transpose(1, 0, 2)
    normals = np.zeros_like(p)
    faces = np.cross(b-a, c-a)
    for idx in t.T:
        np.add.at(normals, idx, faces)
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    # Same two-scale concavity estimate as the other spacecraft meshes.
    tree = cKDTree(p)
    shade = np.zeros(len(p))
    for start in range(0, len(p), 8192):
        part = slice(start, start+8192)
        dist, idx = tree.query(p[part], 59)
        cosine = np.einsum('ijk,ik->ij', p[idx[:, 1:]]-p[part, None], normals[part])/dist[:, 1:]
        raised = np.maximum(cosine, 0)
        shade[part] = .32*raised[:, :11].mean(1)+.68*raised.mean(1)
    return normals, shade


def delta(a, dtype):
    stream = a.astype(dtype)
    stream[1:] = stream[1:]-stream[:-1]
    return stream.T.tobytes()


def pack(source):
    p, triangles = surface(source)
    indices, uv, t = mapped(p, triangles)
    # The viewer uses +Y north, +X at zero longitude and -Z at 90°E.
    # Its physical display scale is twice the catalogue radius.
    p = p[:, [0, 2, 1]]*[1, 1, -1]/DIAMETER_KM
    n, ao = attributes(p, triangles)
    assert 65535 < len(indices) < 200000
    data = struct.pack('<IIII', len(indices), len(t), 1, 1)
    data += delta(np.rint(p[indices]*32767), '<i2')
    data += np.rint(n[indices]*127).astype('i1').tobytes()
    data += np.rint(np.clip(ao[indices]*3.8, 0, .9)*255).astype('u1').tobytes()
    data += delta(uv, '<u2')
    data += delta(t, '<u4')
    return zlib.compress(data, 9)


if __name__ == '__main__':
    output = pack(Path(sys.argv[1]).read_bytes())
    (Path(__file__).resolve().parents[1]/'assets/detail/bennu.bin').write_bytes(output)
    print(len(output), hashlib.sha256(output).hexdigest())
