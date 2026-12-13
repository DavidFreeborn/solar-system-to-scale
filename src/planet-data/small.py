"""Convert downloaded NASA/JPL Horizons geometric positions to browser tables.

Run python small.py /path/to/de440s.bsp /path/to/horizons-folder
See PLANETS.md for the exact queries. No network access is used here.
"""
import json
from pathlib import Path
import sys
import numpy as np
from pack import segments, source, pin, pack, SCALE


# Horizons body IDs, start JD TDB, stop JD TDB, cadence (days), spacings per
# segment, coefficient count. Each file has the stem in the first column.
INPUTS = {
    'ceres': ('1;', 2413000, 2490000, 10, 24, 12),
    'vesta': ('4;', 2413000, 2490000, 10, 24, 12),
    'bennu': ('101955;', 2415021.5, 2488069.5, 4, 16, 12),
    'itokawa': ('25143;', 2414000, 2489000, 4, 16, 12),
    'comet': ('90000703;', 2410000, 2493000, 5, 16, 12),
    'arrokoth': ('486958;', 2310000, 2590000, 48, 24, 9),
    'haumea': ('136108;', 2310000, 2590000, 48, 24, 9),
    'makemake': ('136472;', 2310000, 2590000, 48, 24, 9),
    'eris': ('136199;', 2310000, 2590000, 48, 24, 9)
}
# Intervals whose rapid curvature during a planetary encounter needs more samples.
# Each file covers the original interval at 1024 equal spacings.
FINE = {
    'bennu': [2419245.5, 2440813.5, 2451437.5, 2453613.5, 2471533.5, 2473709.5, 2481005.5],
    'itokawa': [2417008, 2417328, 2429680, 2430896, 2451952, 2453168, 2464816, 2477552, 2478704],
    'comet': [2436560],
}
LIMIT = 43500


def read(folder, stem):
    data = (Path(folder) / (stem + '.txt')).read_text(encoding='utf8')
    header, body = data.split('$$SOE')
    for phrase in ['Sun (10)', 'GEOMETRIC cartesian states', 'Ecliptic of J2000.0', 'KM-S']:
        assert phrase in header
    rows = [r.split(',') for r in body.split('$$EOE')[0].strip().splitlines()]
    return np.array([[float(r[0]), *map(float, r[2:5])] for r in rows])


def convert(blocks, data, n, order, fine=False):
    # Fit in barycentric coordinates. This removes the fast displacement of
    # the Sun by the inner planets from the slowly varying outer orbits.
    # The distant portions of plotted paths outside DE440s use heliocentric
    # fits and lower precision. They are never used for object positions.
    t = data[:, 0] - 2451545
    step = t[1] - t[0]
    assert np.all(np.diff(t) == step)
    days = n * step
    offsets = np.arange(0, len(t) - n, n)
    slots = offsets[:, None] + np.arange(n+1)
    times, xyz = t[slots], data[slots, 1:].copy()
    use_sun = np.abs(times[:, 0] + days/2) < LIMIT
    xyz[use_sun] += source(blocks, 10, times[use_sun])
    grid = np.polynomial.chebyshev.chebvander(np.linspace(-1, 1, n+1), order-1)
    # The higher-cadence data reserve every other sample to check the fit.
    stride = 2 if fine else 1
    coeff = np.linalg.pinv(grid[::stride]) @ xyz[:, ::stride]
    quantised = pin(coeff.transpose(0, 2, 1), xyz[:, [0, -1]])
    error = np.linalg.norm(grid @ quantised.transpose(0, 2, 1) / SCALE - xyz, axis=-1)
    return [days, order, len(offsets), pack(quantised), t[0]], error[use_sun].max()


def main(kernel, folder):
    blocks = segments(kernel)
    tables = {}
    for name, (_, first, last, step, n, order) in INPUTS.items():
        data = read(folder, name)
        assert data[0, 0] == first and 0 <= last - data[-1, 0] < step
        if name == 'bennu':
            more = read(folder, 'bennu-end-verify')
            assert more[0, 0] == data[-1, 0] and np.linalg.norm(more[0] - data[-1]) < .1
            data = np.concatenate([data, more[1:]])
        row, _ = convert(blocks, data, n, order)
        zoom = {}
        for jd in FINE.get(name, []):
            raw = read(folder, f'{name}-{jd}')
            assert len(raw) == 1025 and raw[0, 0] == jd and raw[-1, 0] == jd + n * step
            index = int((jd - first) / (n * step))
            assert first + index*n*step == jd
            zoom[index], error = convert(blocks, raw, 32, 12, True)
            print(name, jd, 'peak high-cadence error (km)', round(error, 4))
        tables[name] = [*row, zoom]
    encoded = json.dumps(tables, separators=(',', ':'))
    Path(__file__).with_name('small.js').write_text(
        '// JPL Horizons positions. See small.py and PLANETS.md.\n'
        f'export const limit = {LIMIT}, trajectories = {encoded}\n', encoding='ascii')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
