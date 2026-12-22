# 계산한 그림 → 도트: 윤곽, 채도, 단계 디더, 색 수 제한
import numpy as np,sys,cv2
from PIL import Image
def run(name,k=56,sat=1.22,dith=.75,src=None):
  a=np.fromfile(src or f'{name}.raw','<f4').reshape(405,720,5);c=a[...,:3].copy();z=a[...,3]
  # 밝은 곳 번짐
  br=np.clip(c-1.0,0,3);g=cv2.GaussianBlur(cv2.resize(br,(180,101),interpolation=cv2.INTER_AREA),(0,0),4);c+=cv2.resize(g,(720,405))*.35
  c=c*(1+c*.12)/(1+c*.55);c=np.clip(c,0,1)**(1/2.2);lo,hi=np.percentile(c.mean(2),(1.5,99));m=np.clip((c.mean(2,keepdims=True)-lo*.75)/(max(hi,.72)-lo*.75),0,1.15);c=c*(m/(c.mean(2,keepdims=True)+1e-4));c=c+.10*np.sin((np.clip(c,0,1)-.5)*np.pi*2)*.5
  l=c.mean(2,keepdims=True);c=np.clip(l+(c-l)*sat,0,1)
  # 앞뒤가 갈리는 곳: 뒤쪽은 어둡게, 앞쪽 위 모서리는 밝게
  lz=np.log(z);e=np.zeros_like(z)
  for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
    s=np.roll(lz,(dy,dx),(0,1));e=np.maximum(e,lz-s)
  c*=(1-.45*np.clip((e-.04)/.10,0,1))[...,None]
  up=np.roll(lz,1,0)-lz;c=np.clip(c*(1+.16*np.clip((up-.06)/.12,0,1))[...,None],0,1)
  lab=cv2.cvtColor(c.astype('f4'),cv2.COLOR_RGB2LAB);s=lab[::3,::3].reshape(-1,3).copy();cv2.setRNGSeed(3)
  _,_,p=cv2.kmeans(s,k,None,(3,24,.3),2,cv2.KMEANS_PP_CENTERS)
  B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47;t=np.tile(B,(102,180))[:405,:720]
  # 가장 가까운 두 색 사이만 규칙 무늬로 섞음
  f=lab.reshape(-1,1,3);d=np.empty((f.shape[0],k),'f4')
  for i in range(k):d[:,i]=((lab.reshape(-1,3)-p[i])**2).sum(1)
  i1=d.argmin(1);dd=d.copy();dd[np.arange(len(i1)),i1]=1e9;i2=dd.argmin(1);a1=p[i1];a2=p[i2];v=a2-a1;w=((lab.reshape(-1,3)-a1)*v).sum(1)/((v*v).sum(1)+1e-6)
  close=((v*v).sum(1)<15**2);pick=np.where(close&(w+ t.reshape(-1)*dith*.55>.42),i2,i1).reshape(405,720).astype('u1')
  # 외톨이 점 정리
  n=np.stack([np.roll(pick,s,(0,1)) for s in((0,1),(0,-1),(1,0),(-1,0))]);lone=(n!=pick).all(0)&((n[0]==n[1])|(n[2]==n[3]));pick[lone]=np.where(n[0]==n[1],n[0],n[2])[lone]
  pal=(np.clip(cv2.cvtColor(p[None].astype('f4'),cv2.COLOR_LAB2RGB)[0],0,1)*255+.5).astype('u1');im=Image.fromarray(pick,'P');im.putpalette(pal.flatten().tolist());im.save(f'{name}.png')
  # 빛나는 곳: 연결된 덩어리마다 두 갈래로 나눠, 어둡게 한 색을 투명 그림으로 저장(게임에서 깜빡임)
  em=(a[...,4]>=9999).astype('u1');em=cv2.dilate(em,np.ones((3,3),'u1'))&(pal[pick].mean(2)>70)
  n,lab=cv2.connectedComponents(em.astype('u1'),connectivity=8);rgb=pal[pick].astype('f4')
  for g in(1,2):
    sel=(lab>0)&((((lab.astype('i8')*2654435761)%1000003)%2)==g-1);out=np.zeros((405,720,4),'u1');out[...,:3]=(rgb*.5).astype('u1');out[...,3]=sel*255
    Image.fromarray(out,'RGBA').save(f'{name}_g{g}.png')
  return im
if __name__=='__main__':
  for n in sys.argv[1:]:run(n)
