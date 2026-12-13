"""Dawn shape, map and residual topography alignment. See MINOR.md for the four inputs."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from shapes import SOURCE, OUTPUT, cmod, encode


def vesta():
    p, tri, uv = cmod('vesta')
    # The composite Vesta mesh uses the Dawn-Claudia frame with the
    # prime meridian at -X. Longitude increases another 150° in the mosaic.
    angle = np.deg2rad(-30.)
    c, s = np.cos(angle), np.sin(angle)
    x, y, z = p.T
    p = np.column_stack((c*x+s*z, y, -s*x+c*z))
    uv[:, 0] += 150/360
    volume = np.linalg.det(p[tri]).sum()/6
    print('Vesta volume (km³)', volume)
    assert abs(volume-75006400)<2
    encode('vesta', p/np.cbrt(6*volume/np.pi), tri, uv)


def ceres():
    # NASA/USGS product is uncompressed, signed 16-bit heights in metres
    # relative to a 470 km reference sphere, 0° to 360° east, north first.
    dtm = np.memmap(SOURCE/'Ceres_Dawn_FC_HAMO_DTM_DLR_Global_60ppd_Oct2016.tif',
                    dtype='<i2', mode='c', offset=87217, shape=(10800,21600))
    assert dtm[:-1].min()>-32760 and (dtm[-1]==-32768).all()
    dtm[-1] = dtm[-2]  # south edge is a single row of nulls
    rows = 2160
    h = np.empty((rows, 2*rows), np.float32)
    for i in range(0,rows,60):
        h[i:i+60] = dtm[5*i:5*(i+60)].reshape(60,5,2*rows,5).mean((1,3),dtype=np.float32)
    h = np.roll(h,rows,axis=1)
    low = gaussian_filter(h,4., mode=('nearest','wrap'))
    n = rows//8
    y, x = np.meshgrid(np.arange(n+1), np.arange(2*n+1), indexing='ij')
    # Extend horizontally across the prime texture seam.
    r = map_coordinates(np.pad(low, ((1,1),(1,1)), mode='wrap'),
                        [np.clip(y*8+.5,1,rows), x*8+.5], order=1)
    r[0] = h[0].mean()
    r[-1] = h[-1].mean()
    r = (r.astype(float)+470000)/(2*469700)
    u, v = x/(2*n), y/n
    lon, colat = (u-.5)*2*np.pi, v*np.pi
    p = np.stack((np.cos(lon)*np.sin(colat),np.cos(colat),-np.sin(lon)*np.sin(colat)),axis=2)
    p = (p*r[:,:,None]).reshape(-1,3)
    w = 2*n+1
    a = (y*w+x)[:-1,:-1]
    tri = np.vstack((np.stack((a+1,a,a+w),axis=2)[1:].reshape(-1,3),
                     np.stack((a+w,a+w+1,a+1),axis=2)[:-1].reshape(-1,3)))
    vol = np.linalg.det(p[tri]).sum()/6
    print('Ceres equivalent radius (km)',np.cbrt(vol*6/np.pi)*469.7)
    assert abs(vol*6/np.pi-1)<.012
    encode('ceres', p, tri, np.stack((u,v),axis=2).reshape(-1,2))

    # Subtract the broad slopes already present on the mesh.
    z = h-low
    step = (470000+h)*(np.pi/rows)
    coslat = np.maximum(.045,np.sin(np.pi*(np.arange(rows)+.5)/rows)).astype('f')[:,None]
    east = (np.roll(z,-1,1)-np.roll(z,1,1))/(2*step*coslat)
    north = -np.gradient(z,axis=0)/step
    slopes = np.zeros((*z.shape,3),dtype=np.uint8)
    for index, ground in enumerate((east,north)):
        slopes[:,:,index] = np.clip(np.rint(ground*160+128),0,255)
    slopes.tofile(SOURCE/'ceres-terrain.rgb')


vesta()
ceres()
