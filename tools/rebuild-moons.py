"""Rebuild the analytic JPL satellite series. The website uses no network API.

The --download option reads only the relevant SPK records via byte ranges.
With no option the program only reads already cached data. See MOONS.md.
"""

import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"

from pathlib import Path
import argparse
import hashlib
import json
import struct
import time

import numpy as np
import requests
import scipy.fft
from scipy.optimize import minimize_scalar
from scipy.sparse import csc_matrix
from scipy.sparse.linalg import splu

s = requests.Session()
BASE = Path(__file__).resolve().parents[1]
URL = "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/"
# The ring-moon kernel has a shorter validity interval. SAT441 supplies the
# Saturn offset for both satellite kernels. Mars's motion about its system
# barycentre is below the resolution of these fits.

targets = {
    "sat441": [601, 602, 603, 604, 605, 606, 607, 608, 609, 699],
    "ura184_part-3": [701, 702, 703, 704, 705, 799],
    "plu060": [901, 902, 903, 999],
    "nep098_part-1": [801, 899],
    "jup365": [501, 502, 503, 504, 505, 514, 599],
    "mar099": [401, 402],
    "nep098_part-3": [807, 808],
    "sat415": [610, 611, 615, 616, 617, 618],
}

# Maximum cycles/day for the frequency search and a cap on the term count.

specs = {
    501: (1.9, 42),
    502: (1.2, 54),
    503: (0.8, 46),
    504: (0.6, 42),
    599: (0.7, 18),
    505: (4.3, 24),
    514: (4.7, 30),
    401: (9.7, 30),
    402: (2.5, 28),
    601: (3.4, 76),
    602: (2.3, 36),
    603: (1.9, 42),
    604: (1.4, 32),
    605: (1, 32),
    606: (0.55, 56),
    607: (0.4, 190),
    608: (0.2, 64),
    609: (0.06, 120),
    699: (1.1, 28),
    705: (1.6, 32),
    701: (1.6, 50),
    702: (1.2, 50),
    703: (0.85, 52),
    704: (0.75, 48),
    799: (0.8, 20),
    801: (0.6, 15),
    807: (4, 34),
    808: (2.2, 34),
    899: (0.6, 20),
    901: (0.7, 24),
    902: (0.7, 40),
    903: (0.7, 38),
    999: (0.7, 12),
    610: (3.1, 50),
    611: (3.1, 50),
    615: (3.5, 30),
    616: (3.5, 36),
    617: (3.5, 36),
    618: (3.7, 18),
}

# Approximate periods in days just to unwrap mean longitude, and the number
# of cubic interpolation intervals. The least-squares solution refines the
# period and estimates all the residual angular drift.
splines = {
    401: (0.31891, 12),
    601: (0.942423, 66),
    602: (1.370218, 58),
    603: (1.887802, 54),
    610: (0.69459, 925),
    611: (0.69459, 925),
    615: (0.60169, 720),
    616: (0.612988, 475),
    617: (0.628506, 645),
    705: (1.413479, 160),
}


def read(name, start, count):
    f = aux / f"{name}.{start}.{count}"
    if not f.is_file():
        r = s.get(
            URL + name + ".bsp",
            headers={"Range": f"bytes={start}-{start + count - 1}"},
            stream=True,
            timeout=40,
        )
        if r.status_code != 206:
            raise ValueError((r.status_code, r.headers))
        assert len(r.content) == count
        f.write_bytes(r.content)
    return f.read_bytes()


def contents(name):
    """Read the little-endian SPK summary records for the full set of segments."""
    d = read(name, 0, 262144)
    assert d[88:96] == b"LTL-IEEE"
    f, b = struct.unpack_from("<ii", d, 76)
    while f:
        i = (f - 1) * 1024
        p = d[i : i + 1024] if i < len(d) else read(name, i, 1024)
        f, t, n = map(int, struct.unpack_from("<ddd", p))
        for k in range(n):
            h = struct.unpack_from("<ddiiiiii", p, 24 + k * 40)
            yield h


def multi(name, ranges):
    """Fetch many disjoint records in a single HTTP range request."""
    f = aux / (name + "." + hashlib.sha256(repr(ranges).encode()).hexdigest() + ".dat")
    if not f.is_file():
        for retry in range(3):
            try:
                r = s.get(
                    URL + name + ".bsp",
                    headers={
                        "Range": "bytes=" + ",".join(f"{a}-{b - 1}" for a, b in ranges)
                    },
                    stream=True,
                    timeout=45,
                )
                if r.status_code != 206:
                    raise ValueError((len(ranges), r.status_code, r.headers))
                items = []
                if "boundary=" in r.headers["Content-Type"]:
                    for item in r.content.split(
                        b"--" + r.headers["Content-Type"].split("boundary=")[1].encode()
                    )[1:-1]:
                        head, content = item.split(b"\r\n\r\n", 1)
                        items.append(content[:-2])
                else:
                    items = [r.content]
                assert len(items) == len(ranges), (len(items), len(ranges))
                for item, (a, b) in zip(items, ranges):
                    assert len(item) == b - a
                f.write_bytes(b"".join(items))
                break
            except Exception as e:
                print(str(e)[:200], flush=True)
                if retry == 2:
                    raise
                time.sleep(1)
    d = f.read_bytes()
    i = 0
    for a, b in ranges:
        yield d[i : i + b - a]
        i += b - a
    assert len(d) == i


def headers(name):
    H = [h for h in contents(name) if h[2] in targets[name]]
    for h, d in zip(H, multi(name, [(h[-1] * 8 - 32, h[-1] * 8) for h in H])):
        t, dt, w, n = struct.unpack("<dddd", d)
        assert (
            n * w + 4 == h[-1] - h[-2] + 1
            and h[4] == 1
            and h[5] in (2, 3)
            and h[3] == h[2] // 100
        ), (h, t, dt, w, n)
        yield h, t / 86400, dt / 86400, int(w), int(n)


def indexes(name):
    """Choose one record at each jittered grid point to avoid aliasing."""
    tables = {}
    for h, t, dt, w, n in headers(name):
        x = h[2]
        rng = np.random.default_rng(x)
        count = 3500 if name == "sat415" else 2800
        lim = 18265 if name == "sat415" else 36980
        epochs = np.r_[
            np.array([-18262.5, -1, 0, 8765.5, 9843.5, 10000, 12999.5, 18262.5]),
            rng.uniform(-lim, lim, 130),
            np.linspace(-lim, lim, count)
            + rng.uniform(-lim / count, lim / count, count),
        ]
        i = np.unique(np.floor((epochs - t) / dt).astype(int))
        f = i[(i >= 0) & (i < n)]
        tables.setdefault(x, []).append((h, t, dt, w, np.sort(f)))
    return tables


def gather(name):
    print(name)
    for x, records in indexes(name).items():
        fn = aux / f"{x}.npz"
        if fn.exists():
            continue
        blocks = []
        for h, t, dt, w, ids in records:
            ranges = []
            for i in ids:
                a = int((h[-2] - 1 + i * w) * 8)
                b = a + w * 8
                if ranges and a - ranges[-1][1] <= 80:
                    ranges[-1] = (ranges[-1][0], b)
                else:
                    ranges.append((a, b))
            for k in range(0, len(ranges), 120):
                d = b"".join(multi(name, ranges[k : k + 120]))
                blocks.append(np.frombuffer(d, dtype="<f8").reshape(-1, w))
        data = np.concatenate(blocks)
        assert np.all(data[:, 1] == dt * 43200), (x, data[:2])
        np.savez(fn, data=data, type=h[5])
        print(x, len(data), flush=True)


# Check epochs use a separate sequence and the original uncompressed records.
def validation_records(name):
    print(name)
    H = list(headers(name))
    rng = np.random.default_rng(415 if name == "sat415" else 440)
    epochs = np.r_[
        np.array(
            [-17121.73, 128.548, 4920.75, 7200.25, 8372.77, 9741.3, 9844.51, 12345.67]
        ),
        rng.uniform(
            -18240 if name == "sat415" else -36500,
            18240 if name == "sat415" else 36780,
            85,
        ),
    ]
    for x in targets[name]:
        fn = aux / f"check{x}.npz"
        if fn.exists():
            continue
        ranges = []
        ticks = []
        for h, t, dt, w, n in H:
            if x != h[2]:
                continue
            width, typ = w, h[5]
            for ts in sorted(epochs):
                i = int(np.floor((ts - t) / dt))
                if 0 <= i < n:
                    a = int((h[-2] - 1 + i * w) * 8)
                    b = a + w * 8
                    if ranges and a - ranges[-1][1] <= 80:
                        continue
                    ranges.append((a, b))
                    ticks.append(ts)
        data = np.frombuffer(b"".join(multi(name, ranges)), dtype="<f8").reshape(
            -1, width
        )
        assert np.all(abs(data[:, 0] / 86400 - np.array(ticks)) <= data[:, 1] / 86400)
        np.savez(fn, data=data, ts=ticks, type=typ)
        print(x, len(data), flush=True)


# ICRF to ECLIPJ2000 using a rotation about the first axis.
K = 84381.448 * np.pi / (180 * 3600)
ECL = np.array([[1, 0, 0], [0, np.cos(K), -np.sin(K)], [0, np.sin(K), np.cos(K)]])


def samples(x):
    d = np.load(aux / f"{x}.npz")
    data = d["data"]
    n = len(data)
    h = (
        data[:, 2:]
        .reshape(n, 3 if d["type"] == 2 else 6, -1)[:, :3, :]
        .transpose(2, 1, 0)
    )
    rng = np.random.default_rng(x + 1)
    z = rng.uniform(-1, 1, n)
    t = (data[:, 0] + data[:, 1] * z) / 86400
    y = np.polynomial.chebyshev.chebval(z, h, tensor=False).T @ ECL
    return t, y


def evalcoef(coef, t):
    p = np.outer(t, coef[:, 0])
    return np.cos(p) @ coef[:, 1:4] + np.sin(p) @ coef[:, 4:7], (
        -np.sin(p) * coef[:, 0]
    ) @ coef[:, 1:4] + (np.cos(p) * coef[:, 0]) @ coef[:, 4:7]


def phase(x, training):
    """Estimate the slow timing correction from position and orbital velocity.
    Rotate each instantaneous orbit to the mean orbital plane. Remove
    the first-order eccentricity variation before unwrapping longitude.
    """
    d = np.load(aux / f"{x}.npz")
    data = d["data"]
    n = len(data)
    t, y = samples(x)
    h = (
        data[:, 2:]
        .reshape(n, 3 if d["type"] == 2 else 6, -1)[:, :3, :]
        .transpose(2, 1, 0)
    )
    z = (t * 86400 - data[:, 0]) / data[:, 1]
    v = (
        np.polynomial.chebyshev.chebval(
            z, np.polynomial.chebyshev.chebder(h), tensor=False
        ).T
        @ ECL
        * 86400
        / data[:, 1, None]
    )
    if x // 100 in [6, 7, 8]:
        coeff = models[x // 100 * 100 + 99]
        y0, v0 = evalcoef(coeff, t)
        y -= y0
        v -= v0
    k = np.cross(y, v)
    k /= np.linalg.norm(k, axis=1)[:, None]
    u = k[training].mean(axis=0)
    u /= np.linalg.norm(u)
    a = np.cross([0, 0, 1], u)
    a /= np.linalg.norm(a)
    b = np.cross(u, a)
    Y = y - ((y @ u) / (1 + k @ u))[:, None] * (u + k)
    f = np.angle(Y @ a + 1j * (Y @ b))
    r = np.linalg.norm(y, axis=1)
    w = 2 * np.pi / splines[x][0]
    es = np.sum(y * v, axis=1) / (w * r[training].mean() ** 2)
    idx = np.argsort(t)
    mean = np.unwrap((f - 2 * es - w * t)[idx])[np.argsort(idx)]
    w0, p0 = np.polyfit(t[training], mean[training], 1)
    res = mean - p0 - w0 * t
    return y, res / (w + w0)


def basis(t, knots):
    x = np.clip((t - knots[0]) / (knots[1] - knots[0]), 0, len(knots) - 1)
    i = np.minimum(x.astype(int), len(knots) - 2)
    f = x - i
    h = np.array(
        [
            -0.5 * f * (1 - f) ** 2,
            1 - 2.5 * f * f + 1.5 * f**3,
            0.5 * f + 2 * f * f - 1.5 * f**3,
            -0.5 * f * f * (1 - f),
        ]
    )
    ix = i + np.arange(4)[:, None]
    B = np.zeros((len(t), len(knots) + 2))
    B[np.arange(len(t))[None, :], ix] = h
    return csc_matrix(B)


def fit(x, lim, maxn, rtol=3e-5):
    """Greedy frequency search with joint refinement of all three Cartesian
    coordinates. Reserve 250 samples to decide when to stop adding terms.
    """
    t, y = samples(x)
    order = np.random.default_rng(x + 9).permutation(len(t))
    check = order[:250]
    train = order[250:]
    count = splines.get(x, (0, 0))[1]
    if count:
        y, offset = phase(x, train)
        limt = 18265 if 610 <= x <= 618 else 36980
        knots = np.linspace(-limt, limt, count + 1)
        b = basis(t[train], knots)
        bv = basis(t[check], knots)
        lu = splu(
            (b.T @ b).tocsc()
            + csc_matrix(
                np.eye(count + 3) * 1e-8
                + np.diff(np.eye(count + 3), 2, axis=0).T
                @ np.diff(np.eye(count + 3), 2, axis=0)
                * 0.002
            )
        )
        initial = lu.solve(b.T @ offset[train])
        t[train] += b @ initial
        t[check] += bv @ initial
    tv, yv = t[check], y[check]
    t, y = t[train], y[train]
    span = np.max(np.abs(t))
    u = t / span
    uv = tv / span
    scale = np.mean(np.linalg.norm(y, axis=1))
    omega = []
    r = y.copy()
    steps = scipy.fft.next_fast_len(int(2 * span * lim * 3.5), real=True)
    ix = np.round(t * (steps / 2 / span)).astype(int) % steps
    fft = np.zeros((3, steps))
    before = time.perf_counter()

    def mat(w, u):
        phase = np.outer(w, u)
        return np.concatenate([np.cos(phase), np.sin(phase)], axis=0)

    def solve(M, y):
        A = M @ M.T
        b = M @ y
        A.flat[:: A.shape[0] + 1] += 2e-8
        return np.linalg.solve(A, b)

    # Triton's slowly rotating orbital plane is better represented by a
    # narrow band of frequencies around the orbital frequency.
    if x == 801:
        w0 = 2 * np.pi / 5.87685
        w = w0 * span + np.arange(-11, 12) * 1.85
        w = np.r_[w, 0.55]
        M = mat(w, u)
        A = solve(M, y)
        errs = np.linalg.norm(yv - mat(w, uv).T @ A, axis=1)
        print(x, "Triton", np.mean(errs), np.max(errs), np.max(np.abs(A)))
        return np.column_stack([w / span, A[: len(w)], A[len(w) :]])
    for j in range(maxn):
        # Update the timing spline from the along-track component of the residual.
        if count and j >= 3 and j % 5 == 0:
            V = (-M[j:].T * (omega / span)) @ A[:j] + (M[:j].T * (omega / span)) @ A[j:]
            d = lu.solve(b.T @ ((r * V).sum(axis=1) / (V * V).sum(axis=1)))
            initial += d
            t += b @ d
            tv += bv @ d
            u = t / span
            uv = tv / span
            M = mat(omega, u)
            A = solve(M, y)
            r = y - M.T @ A
        # Locate a frequency with a coarse FFT, then refine on the ungridded data.
        fft.fill(0.0)
        for coord in range(3):
            np.add.at(fft[coord], ix, r[:, coord])
        ps = np.sum(np.abs(scipy.fft.rfft(fft)) ** 2, axis=0)
        ps = ps[: int(2 * span * lim)]
        for w in omega:
            a = round(w / np.pi)
            if abs(w - a * np.pi) < 1.55:
                ps[a] = 0
        k = np.argmax(ps)

        def loss(w):
            M = mat([w], u)
            b = M @ r
            A = solve(M, r)
            return -(A * b).sum()

        wref = minimize_scalar(
            loss,
            bounds=(max(0.000001, (k - 0.65) * np.pi), (k + 0.65) * np.pi),
            method="bounded",
            options={"xatol": 1e-8},
        ).x
        omega = np.r_[omega, wref]
        for it in range(4 if j < 2 else 2):
            M = mat(omega, u)
            A = solve(M, y)
            r = y - M.T @ A
            if it == 3 and j < 2 or it == 1 and j >= 2:
                break
            # Orthogonal projection of the phase derivatives. This removes the
            # linear amplitudes from the Gauss-Newton step for the frequencies.
            deriv = np.vstack((-M[j + 1 :], M[: j + 1])) * u
            deriv -= solve(M, deriv.T).T @ M
            G = (deriv @ deriv.T) * (A @ A.T)
            B = np.sum((deriv @ r) * A, axis=1)
            G = (
                G[: j + 1, : j + 1]
                + G[j + 1 :, : j + 1]
                + G[: j + 1, j + 1 :]
                + G[j + 1 :, j + 1 :]
            )
            B = B[: j + 1] + B[j + 1 :]
            G.flat[:: j + 2] += 1e-14
            change = np.linalg.solve(G, B)
            cand = change * min(1, 0.08 / np.max(np.abs(change)))
            for _ in range(8):
                Mt = mat(omega + cand, u)
                if np.linalg.norm(y - Mt.T @ solve(Mt, y)) < np.linalg.norm(r):
                    omega = omega + cand
                    break
                cand *= 0.4
        errs = np.linalg.norm(yv - mat(omega, uv).T @ A, axis=1)
        if np.max(errs) < scale * rtol:
            break
    if count:
        timing[x] = initial
    print(
        x,
        j + 1,
        "terms, t=",
        round(time.perf_counter() - before, 3),
        "s, err mean/max km, ppm",
        round(np.mean(errs), 3),
        round(np.max(errs), 3),
        round(np.max(errs) / scale * 1e6, 2),
        "period",
        round(2 * np.pi * span / omega[0], 9),
    )
    return np.column_stack([omega / span, A[: j + 1], A[j + 1 :]])


def write():
    out = [
        "// Generated by tools/rebuild-moons.py from JPL SPKs. See MOONS.md.",
        "export const series = {",
    ]
    for x in sorted(specs):
        mat = models[x]
        out.append(f"  {x}: [")
        for row in mat:
            s = [repr(float(row[0]))] + [str(float(round(v, 5))) for v in row[1:]]
            out.append("    " + ",".join(s) + ",")
        out.append("  ],")
    out.append("}\nexport const timing = {")
    for x in sorted(specs):
        if x in timing:
            v = timing[x]
            out.append(f"  {x}: [")
            for i in range(0, len(v), 12):
                out.append(
                    "    "
                    + ",".join(str(int(round(z * 1e9))) for z in v[i : i + 12])
                    + ","
                )
            out.append("  ],")
    out.append("}")
    output.write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")


def checks(path):
    """Emit independent records for checking the JS evaluator. Evaluate
    Chebyshev polynomials by a direct cosine sum to avoid sharing the
    recurrence used for the training samples.
    """
    refs = {}
    for x in sorted(specs):
        d = np.load(aux / f"check{x}.npz")
        data = d["data"]
        h = data[:, 2:].reshape(len(data), 3 if d["type"] == 2 else 6, -1)[:, :3, :]
        z = (d["ts"] * 86400 - data[:, 0]) / data[:, 1]
        c = np.cos(np.outer(np.arccos(z), np.arange(h.shape[-1])))
        v = np.einsum("ijk,ik->ij", h, c) @ ECL
        refs[x] = np.column_stack((d["ts"], v)).tolist()
    path.write_text(json.dumps(refs), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache",
        type=Path,
        required=True,
        help="Directory for the source record cache",
    )
    parser.add_argument(
        "--download",
        action="store_true",
        help="Read missing JPL records from the NASA server",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=BASE / "src" / "moon-data.js",
        help="Destination of the fitted coefficients",
    )
    parser.add_argument(
        "--references", type=Path, help="Output JSON for MOON_VECTORS in moons.test.mjs"
    )
    parser.add_argument(
        "--references-only",
        action="store_true",
        help="Skip fitting and only export independent checks",
    )
    args = parser.parse_args()
    aux = args.cache
    output = args.output
    if args.download:
        aux.mkdir(parents=True, exist_ok=True)
        for name in targets:
            if not args.references_only:
                gather(name)
            if args.references:
                validation_records(name)
    if args.references:
        checks(args.references)
    if not args.references_only:
        models = {}
        timing = {}
        for x in sorted(specs, key=lambda code: (code % 100 != 99, code)):
            models[x] = fit(x, *specs[x])
        write()
