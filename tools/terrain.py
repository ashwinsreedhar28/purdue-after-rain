"""Resample the public N40W087 SRTM tile onto the approved local grid."""
from array import array
import gzip
import math
import sys
from bake import DATA, LAT, LON, KX, KZ, project

source = array('h', gzip.decompress((DATA/'raw.hgt.gz').read_bytes()))
if sys.byteorder == 'little':
    source.byteswap()
n = math.isqrt(len(source))
assert n*n == len(source)
def elevation(x,z):
    col = (LON+x/KX+87)*(n-1)
    row = (41-LAT+z/KZ)*(n-1)
    i,j = int(col),int(row)
    u,v = col-i,row-j
    p=j*n+i
    return (source[p]*(1-u)+source[p+1]*u)*(1-v)+(source[p+n]*(1-u)+source[p+n+1]*u)*v

west,north=project(40.438,-86.930)
east,south=project(40.4165,-86.895)
step=5
origin=elevation(0,0)
height=array('h')
for z in range(math.ceil((south-north)/10/step)+1):
    for x in range(math.ceil((east-west)/10/step)+1):
        height.append(round((elevation(west/10+x*step,north/10+z*step)-origin)*100))
if sys.byteorder != 'little':
    height.byteswap()
(DATA/'terrain.bin.gz').write_bytes(gzip.compress(height.tobytes(),mtime=0))
print(n,len(height))
