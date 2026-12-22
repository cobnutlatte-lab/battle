# 깊이 지도: 가까울수록 밝게(1/z 기준). 하늘은 0
import numpy as np,sys
from PIL import Image
for n in sys.argv[1:]:
  a=np.fromfile(f'{n}.raw','<f4').reshape(405,720,5);z=a[...,3];m=a[...,4]%10000
  zn,zf=2.5,45.;d=np.clip((1/np.maximum(z,1e-3)-1/zf)/(1/zn-1/zf),0,1);d[m==0]=0
  Image.fromarray((d*255+.5).astype('u1'),'L').save(f'{n}_d.png')
