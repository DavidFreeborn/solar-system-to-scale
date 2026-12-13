"""Build the visualiser's JPL DE440s position tables from NASA's SPICE kernel.

Run python pack.py /path/to/de440s.bsp with Python 3 and NumPy.
Only the checked file is accepted. No network or SPICE installation is required.
"""

import base64
import hashlib
from pathlib import Path
import struct
import sys
import numpy as np

# TDB days from J2000, with margin around the full years 1900 through 2100.
START, STOP = -36528, 36900
SUN_START, SUN_STOP = -45000, 45000
SCALE = 100                     # coefficient units per km
OBLIQUITY = np.deg2rad(84381.448 / 3600)
C, S = np.cos(OBLIQUITY), np.sin(OBLIQUITY)
TO_ECLIPTIC = np.array([[1, 0, 0], [0, C, S], [0, -S, C]])


def segments(file):
    """Read each SPK type 2 polynomial segment from the one directory record."""
    raw = Path(file).read_bytes()
    if hashlib.md5(raw).hexdigest() != '3917ee56769db332790c751e2168843d':
        raise ValueError('Expected NAIF de440s.bsp. See the NAIF planet kernel checksums.')
    words = np.frombuffer(raw, dtype='<f8')
    offset = (struct.unpack_from('<i', raw, 76)[0] - 1) * 1024
    nxt, _, count = struct.unpack_from('<3d', raw, offset)
    assert nxt == 0
    blocks = {}
    for index in range(int(count)):
        _, _, target, centre, frame, fmt, lo, hi = struct.unpack_from(
            '<2d6i', raw, offset + 24 + index * 40)
        assert frame == 1 and fmt == 2
        start, step, size, n = words[hi-4:hi]
        records = words[lo-1:hi-4].reshape(int(n), int(size))
        coeff = records[:, 2:].reshape(int(n), 3, -1)
        blocks[target] = start / 86400, step / 86400, coeff
        assert centre == (3 if target in (301, 399) else 0 if target < 100 else target // 100)
    return blocks


def source(blocks, target, t):
    """Return J2000 ecliptic positions in km at TDB offsets t in days."""
    start, step, coeff = blocks[target]
    fraction, index = np.modf((t - start) / step)
    selected = coeff[index.astype(int)]
    r = np.polynomial.chebyshev.chebval(
        2 * fraction[..., None] - 1, np.moveaxis(selected, -1, 0), tensor=False)
    return r @ TO_ECLIPTIC.T


def sample(blocks, target, t):
    pos = source(blocks, target, t)
    return pos if target != 301 else pos - source(blocks, 399, t)


def pin(coeff, endpoints):
    """Round polynomial coefficients while preserving common endpoints."""
    rounded = np.rint(coeff * SCALE).astype(np.int64)
    # Fit both endpoints to a 20 m grid. The 10 m coefficient grid then
    # represents their average and half difference exactly, including ties.
    ends = np.rint(endpoints * SCALE / 2)
    left, right = ends.astype(np.int64).transpose(1, 0, 2)
    rounded[:, :, 0] = right + left - rounded[:, :, 2::2].sum(axis=-1)
    rounded[:, :, 1] = right - left - rounded[:, :, 3::2].sum(axis=-1)
    return rounded


def fit(blocks, target, days, order):
    """Interpolate on roots, then pin rounded endpoints to prevent visual jumps."""
    lo, hi = (SUN_START, SUN_STOP) if target == 10 else (START, STOP)
    starts = np.arange(lo, hi, days)[:, None]
    theta = np.pi * (np.arange(order) + .5) / order
    basis = np.cos(np.outer(theta, np.arange(order))) * (2 / order)
    basis[:, 0] /= 2
    t = starts + days / 2 * (1 + np.cos(theta))
    coeff = sample(blocks, target, t).transpose(0, 2, 1) @ basis
    return pin(coeff, sample(blocks, target, starts + np.array([0, days])))


def check(blocks, target, days, coefficients):
    """Test positions at independent epochs throughout every interpolation interval."""
    x = np.linspace(-1, 1, 65)
    basis = np.polynomial.chebyshev.chebvander(x, coefficients.shape[-1]-1)
    delta = 0
    for i in range(0, len(coefficients), 200):
        group = coefficients[i:i+200]
        t = (SUN_START if target == 10 else START) + days * (i + np.arange(len(group))[:, None] + (1 + x) / 2)
        truth = sample(blocks, target, t)
        fit_pos = basis @ group.transpose(0, 2, 1) / SCALE
        delta = max(delta, np.linalg.norm(truth-fit_pos, axis=-1).max())
    return float(delta)


def pack(array):
    """Signed integer encoding with seven payload bits per byte."""
    out = bytearray()
    for val in array.flat:
        n = 2 * int(val) if val >= 0 else -2 * int(val) - 1
        while n >= 128:
            out.append(n % 128 + 128)
            n //= 128
        out.append(n)
    return base64.b64encode(out).decode('ascii')


# Target, segment width (days), number of Chebyshev coefficients per axis.
TABLES = [(1, 36, 21), (2, 80, 12), (3, 64, 10), (4, 130, 12),
          (5, 360, 9), (6, 500, 8), (7, 700, 8), (8, 700, 8),
          (9, 700, 8), (10, 56, 8), (301, 28, 24)]


def main(file):
    blocks = segments(file)
    tables = []
    for target, days, order in TABLES:
        coeff = fit(blocks, target, days, order)
        maximum = check(blocks, target, days, coeff)
        assert maximum < .25
        encoded = pack(coeff)
        print(f'{target:3} {len(coeff):5} intervals  {maximum:.6f} km max  {len(encoded):7} bytes')
        lo = SUN_START if target == 10 else START
        tables.append(f"  {target}: [{days},{order},{len(coeff)},'{encoded}',{lo}]")
    rows = ',\n'.join(tables)
    body = f"""// Derived from NASA/JPL DE440s by pack.py. See PLANETS.md.
export const start = {START}, stop = {STOP}, scale = {SCALE}
export const tables = {{
{rows}
}}
"""
    Path(__file__).with_name('de440.js').write_text(body, encoding='ascii')


if __name__ == '__main__':
    main(sys.argv[1])
