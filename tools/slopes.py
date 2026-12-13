"""Derive east and north ground slopes and height at 16 samples per degree.
Write uncompressed numerical grids. Pack with tools/slopes.mjs.
"""
from pathlib import Path
import sys
import numpy as np
root=Path(sys.argv[1])
for body,filename,dtype,step,radius in [('moon','ldem_16.img','<i2',.5,1737400),('mars','megt90n000eb.img','>i2',1.,3389500)]:
    z=np.fromfile(root/filename,dtype=dtype).astype(np.float32).reshape((2880,5760))*step
    z=np.roll(z,2880,axis=1)
    east_metres=np.maximum(.025,np.sin(np.pi*(np.arange(2880)+.5)/2880))[:,None]*radius*np.pi/2880
    x=(np.roll(z,-1,axis=1)-np.roll(z,1,axis=1))/(2*east_metres)
    y=-np.gradient(z,axis=0)/(radius*np.pi/2880)
    out=np.empty((2880,5760,3),dtype='uint8')
    out[:,:,0]=np.clip(np.rint(x*160)+128,0,255)
    out[:,:,1]=np.clip(np.rint(y*160)+128,0,255)
    out[:,:,2]=np.clip(np.rint(z/128)+96,0,255)
    out.tofile(root/(body+'.rgb'))
