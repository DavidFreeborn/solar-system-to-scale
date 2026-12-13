"""Pack geometric JPL Horizons tables into a compact cubic Hermite interpolant.
Pass the input directory containing <id>.txt and <id>_<date>.txt refinements.
The format and dates for the public read API are described in MISSIONS.md.
"""
from pathlib import Path
import json,sys,math

folder=Path(sys.argv[1])
tracks={}
def evaluate(a,b,t):
    h=b[0]-a[0]
    u=(t-a[0])/h
    return [(1+2*u)*(1-u)**2*a[i] + u*(1-u)**2*h*a[i+3]
            + u*u*(3-2*u)*b[i] + u*u*(u-1)*h*b[i+3] for i in [1,2,3]]

for src in sorted(folder.glob('*.txt')):
    if '_' in src.stem:continue
    table={}
    for f in [src,*sorted(folder.glob(src.stem+'_*.txt'))]:
        content=f.read_text('utf8')
        if '$$SOE' not in content:continue
        for line in content.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
            col=line.split(',')
            sec=round((float(col[0])-2451545)*86400)
            table[sec]=[sec,*[round(float(q),3) for q in col[2:5]],*[round(float(q),9) for q in col[5:8]]]
    rows=sorted(table.values())
    if not rows:continue
    selected={0,len(rows)-1}
    def divide(i,j):
        if j<=i+1:return
        gap,k=max((math.dist(rows[m][1:4],evaluate(rows[i],rows[j],rows[m][0])),m) for m in range(i+1,j))
        if gap>1 or rows[j][0]-rows[i][0]>86400*96:
            if k-i<2 and j-i>30: k=(i+j)//2
            selected.add(k)
            divide(i,k)
            divide(k,j)
    divide(0,len(rows)-1)
    tracks[src.stem]=[rows[i] for i in sorted(selected)]
    print(src.stem,len(rows),len(selected))
dest=Path(__file__).resolve().parents[1]/'src'/'tracks.js'
dest.write_text('// JPL Horizons. Seconds from J2000 TDB, km, km/s. See MISSIONS.md.\nexport const tracks='+json.dumps(tracks,separators=(',',':'))+'\n','utf8')
