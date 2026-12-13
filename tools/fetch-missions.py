"""Optional refresh of the JPL tables used by pack-missions.py.

Run with a dedicated output directory. Existing complete responses are reused.
No network access is needed by the published visualiser or its normal build.
"""
from datetime import date, datetime, timedelta
from bisect import bisect_left
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
import sys

# Horizons target ID, start TDB, requested stop TDB, sample interval.
BASE = {
    'voyager1': (-31, '1977-09-07', '2099-12-31', '2d'),
    'voyager2': (-32, '1977-08-22', '2099-12-31', '2d'),
    'pioneer10': (-23, '1972-03-05', '2049-12-30', '2d'),
    'pioneer11': (-24, '1973-04-08', '2049-12-30', '2d'),
    'webb': (-170, '2021-12-26', '2027-01-01', '1d'),
    'horizons': (-98, '2006-01-21', '2030-01-01', '1d'),
    'parker': (-96, '2018-08-14', '2027-01-01', '4h'),
    'dawn': (-203, '2007-09-29', '2011-07-15', '1d'),
    'cassini': (-82, '1997-10-17', '2004-06-30', '1d'),
    'juno': (-61, '2011-08-07', '2016-07-04', '1d'),
    'galileo': (-77, '1989-10-20', '1995-12-06', '1d'),
    'rosetta': (-226, '2004-03-04', '2014-08-05', '1d'),
    'osiris': (-64, '2016-09-10', '2023-09-24', '1d'),
    'kepler': (-227, '2009-03-09', '2018-10-30', '2d'),
    'ulysses': (-55, '1990-10-08', '2009-06-30', '1d'),
    'deepimpact': (-140, '2005-01-14', '2010-11-06', '1d'),
    'stereo': (-234, '2007-01-02', '2026-12-31', '2d')
}
CLOSE = {
    'voyager1': ['1979-03-05', '1980-11-12'],
    'voyager2': ['1979-07-09', '1981-08-26', '1986-01-24', '1989-08-25'],
    'pioneer10': ['1973-12-04'],
    'pioneer11': ['1974-12-03', '1979-09-01'],
    'horizons': ['2007-02-28', '2015-07-14', '2019-01-01'],
    'rosetta': ['2010-07-10'],
    'deepimpact': ['2005-07-04', '2010-11-04'],
    'galileo': ['1991-10-29', '1993-08-28'],
    'osiris': ['2023-09-23'],
    'ulysses': ['1992-02-08'],
    'parker': ['2024-12-24']
}
EXTENDED = {
    'dawn': ('2011-07-15', '2011-08-08', '2h'),
    'cassini': ('2004-06-30', '2004-07-08', '10m'),
    'juno': ('2016-07-04', '2016-07-10', '5m'),
    'galileo': ('1995-12-06', '1995-12-11', '10m'),
    'rosetta': ('2014-08-05', '2014-08-22', '1h'),
    'parker': ('2027-01-01', '2027-06-01', '4h'),
    'webb': ('2027-01-01', '2027-06-01', '1d')
}


# Samples after injection. Launch vehicle ascent lies outside the
# interplanetary ephemerides. Times in this table are TDB.
DEPARTURES = {
    'cassini':'1997-10-15 09:30', 'horizons':'2006-01-19 19:54',
    'ulysses':'1990-10-06 23:00', 'voyager2':'1977-08-20 17:00',
    'parker':'2018-08-12 08:18'
}
ASSISTS = {
    'cassini':['1998-04-26','1999-06-24','1999-08-18','2000-12-30'],
    'parker':['2018-10-03','2019-12-26','2020-07-11','2021-02-20',
              '2021-10-16','2023-08-21','2024-11-06']
}


def requests():
    yield from BASE.items()
    for key, dates in CLOSE.items():
        for stamp in dates:
            d = date.fromisoformat(stamp)
            delta = timedelta(days=6)
            yield key + '_' + stamp, (BASE[key][0], d - delta, d + delta, '15m')
    for key, span in EXTENDED.items():
        yield key + '_end', (BASE[key][0], *span)
    for key, start in DEPARTURES.items():
        yield key + '_departure', (BASE[key][0], start, BASE[key][1], '2m')
    for key, dates in ASSISTS.items():
        for stamp in dates:
            d = date.fromisoformat(stamp)
            yield key + '_' + stamp, (BASE[key][0], d - timedelta(days=1), d + timedelta(days=2), '2m')


def fetch(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for name, (target, start, stop, step) in requests():
        out = folder / (name + '.txt')
        if out.exists() and '$$EOE' in out.read_text(encoding='utf8'):
            continue
        args = dict(COMMAND=target, CENTER='500@10', EPHEM_TYPE='VECTORS',
                    START_TIME=start, STOP_TIME=stop, STEP_SIZE=step,
                    VEC_TABLE=2, CSV_FORMAT='YES', REF_PLANE='ECLIPTIC', OUT_UNITS='KM-S')
        params = urlencode({k: f"'{v}'" for k, v in args.items()})
        url = 'https://ssd.jpl.nasa.gov/api/horizons.api?format=text&' + params
        with urlopen(url, timeout=90) as response:
            text = response.read().decode('utf8')
        if '$$SOE' not in text or '$$EOE' not in text or 'GEOMETRIC cartesian states' not in text:
            raise ValueError(f'No geometric state table for {name}. {text[-250:]}')
        out.write_text(text, encoding='utf8')


def check(folder):
    """Compare every distinct source position with the packed interpolant offline."""
    packed = Path(__file__).resolve().parents[1] / 'src' / 'tracks.js'
    tracks = json.loads(packed.read_text('utf8').split('export const tracks=')[1])
    if set(tracks) != set(BASE):
        raise ValueError('Unexpected set of mission tracks')
    tables = {key: {} for key in BASE}
    for name, (target, start, stop, step) in requests():
        text = (folder / (name + '.txt')).read_text(encoding='utf8')
        rows = text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
        dt = int(step[:-1]) * {'m': 60, 'h': 3600, 'd': 86400}[step[-1]]
        duration = datetime.fromisoformat(str(stop)) - datetime.fromisoformat(str(start))
        if len(rows) != duration.total_seconds() // dt + 1 or f'({target})' not in text:
            raise ValueError(f'Check target and coverage for {name}')
        for line in rows:
            values = line.split(',')
            sec = round((float(values[0]) - 2451545) * 86400)
            tables[name.split('_')[0]][sec] = tuple(float(v) for v in values[2:5])
    worst = (0, '')
    for key, rows in tracks.items():
        times = [r[0] for r in rows]
        for sec, original in tables[key].items():
            if not times[0] <= sec <= times[-1]:
                raise ValueError(f'Incomplete trajectory for {key}')
            j = max(1, bisect_left(times, sec))
            a, b = rows[j-1:j+1]
            h = b[0] - a[0]
            u = (sec - a[0]) / h
            v = 1 - u
            pos = [(1+2*u)*v*v*a[i] + u*v*v*h*a[i+3]
                   + u*u*(3-2*u)*b[i] - u*u*v*h*b[i+3] for i in (1, 2, 3)]
            worst = max(worst, (math.dist(original, pos), key))
    print(f'{sum(map(len, tables.values()))} distinct samples. Maximum difference '
          f'{worst[0]:.6f} km for {worst[1]}.')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--check':
        check(Path(sys.argv[2]))
    elif len(sys.argv) == 2 and not sys.argv[1].startswith('-'):
        fetch(Path(sys.argv[1]))
    else:
        raise SystemExit('Usage: python tools/fetch-missions.py [--check] DIRECTORY')
