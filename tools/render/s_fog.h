// 이청류: 허공. 끝없는 구름 바다 위, 겹겹이 물러나는 구름 둑, 안개 너머 달
static void setup(){S.cam=v3(0,2.3f,-4);S.f=430;S.hy=214;S.cx=360;S.key=norm(v3(.10f,.50f,.86f));S.keyc=mul(hex(0xffe0b0),3.0f);S.amb=mul(hex(0x4a5aa0),.62f);S.ground=mul(hex(0x8a90d0),.20f);S.fog=mul(hex(0x6a78b0),.62f);S.fogd=.0125f;S.fogh=.4f;S.fogb=.35f;S.shaft=3.4f;S.shaftc=mul(hex(0xffd8a0),.45f);S.glow=0;S.exp=1.15f;S.maxd=170;S.nl=0;S.celw=0;S.amb=mul(hex(0x7a84cc),1.05f);S.ground=mul(hex(0xffc8a0),.25f);}
// 둥근 뭉게 윤곽: 크기가 다른 반원이 줄지어 이어짐
static F scal(F x,F w,F k){F u=x/w+noi(x*.05f,k)*2;F i=floorf(u);F s=.65f+.7f*h2(i,k);F t=(u-i)*2-1;return sqrtf(mx(1-t*t,0))*s;}
// 구름 둑: 둥근 덩이가 줄지어 쌓임(앞줄 큰 덩이 + 뒷줄 작은 덩이)
static F bank(V p,F z0,F A,F k){F d=(p.y-A*.35f)*.6f;d=mx(d,(z0-p.z)*.6f);for(int row=0;row<2;row++){F w=A*(row?.75f:1.15f),zz=z0+row*A*.5f,yb=A*(row?.75f:.45f);F i=roundf((p.x+row*w*.5f)/w);for(int a=-1;a<=1;a++){F I=i+a,r=h2(I,k+row*7);V c=v3(I*w-row*w*.5f+(r-.5f)*w*.4f,yb+r*A*.25f,zz+(h2(k,I)-.5f)*w*.5f);d=smin(d,len(sub(p,c))-w*(.55f+.25f*r),w*.15f);}}return d;}
static F tower(V p,F R,F Hh,F k){F d=1e9;for(int i=0;i<16;i++){F t=i/15.f,r=h2(i,k),r2=h2(k,i);V c=v3((r-.5f)*R*1.8f*(1-t*.55f),t*Hh*(.8f+.3f*r2),(r2-.5f)*R*.8f);d=smin(d,len(sub(p,c))-R*(.55f-.28f*t)*(.7f+.6f*r),R*.12f);}return d;}
#define CEIL 10.5f
static F gap(F x,F z){F f=fbm(x*.16f+3,z*.16f)+.30f*noi(x*.7f,z*.7f);return sst(.74f,.76f,f);}
static F smask(V p){if(p.y>CEIL)return 1;F t=(CEIL-p.y)/S.key.y;return gap(p.x+S.key.x*t,p.z+S.key.z*t);}
#define SMASK smask
static H map(V p){H h={1e9,0};
 // 발밑 구름: 크고 작은 덩이 + 가운데 솟은 언덕 + 양옆 큰 덩어리
 {F d=(p.y+.6f+.6f*sst(9,22,fabsf(p.x)))*.5f;for(int L=0;L<2;L++){F c=L?4.6f:2.3f,R=L?2.1f:1.05f,yb=L?-1.7f:-.85f;F i=roundf(p.x/c),j=roundf(p.z/c);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){F I=i+a,J=j+b,r=h2(I+L*31,J+40);d=smin(d,len(v3(p.x-I*c-(r-.5f)*c*.5f,p.y-yb-r*.3f*R,p.z-J*c-(h2(J,I+L)-.5f)*c*.5f))-R*(.75f+.4f*r),.3f);}}
  d=smin(d,ell(P_(p,0,-.9f,3.5f),4.6f,1.25f,3.2f),.6f);U(d*.85f,1);}
 {for(int s_=-1;s_<=1;s_+=2){F d=1e9;for(int k=0;k<6;k++){V c=v3(s_*(7.4f+h1(k)*2.0f),-.2f+k*.55f+h1(k+3)*.5f,4.5f+h1(k+7)*4);d=smin(d,len(sub(p,c))-(1.4f-k*.13f),.4f);}U(d,7);}}
 // 겹겹이 물러나는 구름 둑
 static const F BK[4][3]={{13,1.7f,1},{24,2.2f,2},{40,2.6f,3},{66,3.0f,4}};for(int i=0;i<4;i++){F d=bank(p,BK[i][0],BK[i][1],BK[i][2]);U(d*.9f,2+(i>2));}
 // 먼 구름 기둥
 U(tower(P_(p,22,-4,80),9,24,7)*.7f,4);U(tower(P_(p,-30,-4,95),7,16,3)*.7f,4);
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F t=noi3(mul(p,.9f));
 if(m==1){a.c=mix(hex(0x9aa4dc),hex(0xbcc2ee),t);a.flat=.2f;}if(m==2){a.c=mix(hex(0xa8b0e4),hex(0xd4d8f6),t);}if(m==3){a.c=mix(hex(0x9098d0),hex(0xb8bce8),t);}if(m==4)a.c=hex(0xf4e0c8);if(m==5){a.c=hex(0xdcdcf8);a.flat=.7f;}if(m==7){a.c=mix(hex(0x9aa2d8),hex(0xc4c8ee),t);a.flat=.3f;}return a;}
static V sky(V d){V c=mix(mul(hex(0xffd8a8),1.25f),mul(hex(0x3a4a90),.7f),cl(powf(mx(d.y,0),.6f)*2.4f,0,1));V sn=norm(v3(.06f,.05f,1));F q=mx(dot(d,sn),0);c=add(c,mul(hex(0xfff0c8),.9f*powf(q,80)+.35f*powf(q,10)));if(q>.99955f)c=v3(2.2f,2.0f,1.7f);
 if(d.y>.02f){F t=(CEIL-S.cam.y)/d.y;F x=S.cam.x+d.x*t,z=S.cam.z+d.z*t;F g=gap(x,z);F f=fbm(x*.16f+3,z*.16f)+.30f*noi(x*.7f,z*.7f);F puff=noi(x*.7f,z*.7f);
  V und=mix(mul(hex(0x3a4278),.75f),mul(hex(0x6a6ea8),.85f),puff);F rim=sst(.66f,.74f,f)*(1-g);und=mix(und,mul(hex(0xffd8a0),1.5f),rim*.9f);
  V hole=mix(mul(hex(0xfff0d0),1.8f),mul(hex(0xa0c8ff),1.1f),cl(1-d.y*1.4f,0,1));V cc=mix(und,hole,g);F far=sst(.02f,.18f,d.y);c=mix(c,cc,far);}
 return c;}
