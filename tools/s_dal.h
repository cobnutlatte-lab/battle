// 달실수(키리티·스티그마): 달동네 언덕의 밤. 앞은 시멘트 계단참(배틀 자리), 가운데로 가파른 계단이 오르고
// 양옆으로 다닥다닥 붙은 낮은 집들이 층층이 쌓임. 전봇대와 전깃줄, 가로등 하나, 띄엄띄엄 불 켜진 창.
// 하늘엔 붉게 물든 큰 달(스티그마의 붉은 눈·붉은 안감). 「관을 쓴 자」에서 운송조합이 언덕에 오른 밤.
#ifndef CX
#define CX 0
#define CY 2.1f
#define CZ -5.0f
#define CAMYAW 0
#define CAMPITCH .10f
#endif
static void setup(){S.cam=v3(CX,CY,CZ);S.f=440;S.hy=214;S.cx=360;S.key=norm(v3(.50f,.55f,.40f));S.keyc=mul(hex(0xffb0b8),1.5f);S.amb=mul(hex(0x5a4ed0),.55f);S.ground=mul(hex(0xff6a8a),.16f);
 S.fog=mul(hex(0x6a40c8),.55f);S.fogd=.012f;S.fogh=.25f;S.fogb=.15f;S.glow=.005f;S.exp=1.25f;S.maxd=120;
 LT a[]={{{-2.6f,3.05f,3.4f},mul(hex(0xffc060),14),2.2f,1},{{2.9f,4.4f,10.6f},mul(hex(0xff7a40),9),1.6f,0},{{-4.2f,6.3f,17.5f},mul(hex(0xffb050),8),1.6f,0}};S.nl=3;memcpy(S.l,a,sizeof a);}
#define Z0 5.6f      // 계단참 끝, 언덕 시작
#define RW 2.6f      // 한 층(줄) 깊이
#define RH 1.05f     // 한 층 높이
#define SW 1.0f      // 계단 반폭
static F terr(int j){return (j+1)*RH;}
static H map(V p){H h={1e9,0};
 // 계단참(시멘트 바닥)
 U(box(P_(p,0,-1,0),14,1,Z0),1);
 // 언덕 층(계단 자리 비움): 양쪽 축대
 {int J=(int)floorf((p.z-Z0)/RW);for(int j=J-1;j<=J+1;j++){if(j<0||j>7)continue;F zc=Z0+j*RW+RW*.5f+RW*7;F top=terr(j);
   F d=box(P_(p,0,top*.5f-3,zc),16,top*.5f+3,RW*.5f+RW*7);if(j<5)d=mx(d,SW+.35f-fabsf(p.x));U(d,8);}}
 // 계단: 한 단 높이 .21, 깊이 .52(언덕 기울기와 같음)
 if(fabsf(p.x)<SW+.6f&&p.z>Z0-.6f&&p.z<Z0+RW*5){int K=(int)floorf((p.z-Z0)/.52f);for(int k=K-1;k<=K+1;k++){if(k<0||k>24)continue;F top=(k+1)*.21f;U(box(P_(p,0,top*.5f-1.5f,Z0+k*.52f+.26f+.52f*20),SW,top*.5f+1.5f,.26f+.52f*20),2);}
   // 쇠난간
   for(int s=-1;s<=1;s+=2){F x=p.x-s*(SW-.06f);F y0=(p.z-Z0)*.404f+.95f;U(mx(mx(sqrtf(x*x+(p.y-y0)*(p.y-y0)*.86f)-.035f,Z0-.3f-p.z),p.z-(Z0+RW*4.9f)),6);
     F zr=rep(p.z-Z0,1.3f);if(p.z>Z0&&p.z<Z0+RW*4.9f)U(cap(v3(x,p.y,zr),v3(0,y0-.95f+((p.z-Z0)-zr)*.404f-.2f,0),v3(0,y0,0),.03f,.03f),6);}}
 // 집: 층마다 칸(폭 2.5)을 나눠 하나씩. 계단 옆 칸은 비움
 {int J=(int)floorf((p.z-Z0)/RW);for(int j=J-1;j<=J+1;j++){if(j<0||j>7)continue;F base=terr(j),zc=Z0+j*RW+RW*.5f;F off=h1(j*3.1f)*1.2f;int I=(int)floorf((p.x-off)/2.5f+.5f);
   for(int i=I-1;i<=I+1;i++){F xc=off+i*2.5f;if(fabsf(xc)<SW+1.1f&&j<5)continue;F r=h2(i,j),r2=h2(j+9,i*2.3f);if(r2<.12f)continue;
     F w=.85f+r*.25f,hh=.62f+r2*.45f,dd=.85f;V q=P_(p,xc+(r-.5f)*.3f,base+hh,zc+(r2-.5f)*.5f);U(box(q,w,hh,dd)-.01f,3);
     // 지붕: 슬레이트 박공 또는 평지붕+천막
     if(r>.45f){V t=v3(q.x,q.y-hh,q.z);F ang=.42f;F roof=mx(fabsf(t.x)-w-.12f,mx(-t.y,mx(t.y*cosf(ang)+fabsf(t.z)*sinf(ang)-(dd+.15f)*sinf(ang)-.02f,-(t.y*cosf(ang)+fabsf(t.z)*sinf(ang)-(dd+.15f)*sinf(ang))-.09f)));U(roof*.8f,4);}
     else{U(box(P_(q,0,hh+.05f,0),w+.08f,.05f,dd+.08f),4);if(r2>.55f)U(box(P_(q,.2f,hh+.28f,-.1f),.32f,.22f,.3f),11);}   // 옥상 물통
     // 창(앞면)과 문
     if(h2(i+3,j)>.25f)U(box(P_(q,(r-.5f)*.6f,.12f,-dd-.005f),.26f,.20f,.02f),5);
     if(h2(i,j+5)>.55f)U(box(P_(q,-w*.55f,-hh+.42f,-dd-.005f),.2f,.42f,.02f),9);}}}
 // 전봇대와 전깃줄
 {F px[]={-3.3f,3.6f,-6.2f,5.4f};F pz[]={4.6f,9.2f,13.5f,17.8f};for(int i=0;i<4;i++){F by=i==0?0:terr((int)floorf((pz[i]-Z0)/RW));U(cap(p,v3(px[i],by,pz[i]),v3(px[i],by+6.2f,pz[i]),.09f,.07f),6);U(box(P_(p,px[i],by+5.7f,pz[i]),.7f,.04f,.04f),6);}
  for(int i=0;i<3;i++){F by0=i==0?0:terr((int)floorf((pz[i]-Z0)/RW)),by1=terr((int)floorf((pz[i+1]-Z0)/RW));V A=v3(px[i],by0+5.7f,pz[i]),B=v3(px[i+1],by1+5.7f,pz[i+1]);
   for(int k=-1;k<=1;k+=2){V a=add(A,v3(k*.55f,0,0)),b=add(B,v3(k*.55f,0,0));V ab=sub(b,a);F t=cl(dot(sub(p,a),ab)/dot(ab,ab),0,1);V c=add(a,mul(ab,t));c.y-=sinf(t*3.14159f)*.55f;U(len(sub(p,c))-.018f,6);}}}
 // 가로등(앞 왼쪽)
 U(cap(p,v3(-2.6f,0,3.4f),v3(-2.6f,3.0f,3.4f),.06f,.05f),6);U(cap(p,v3(-2.6f,3.0f,3.4f),v3(-2.05f,3.15f,3.4f),.04f,.04f),6);U(box(P_(p,-2.05f,3.07f,3.4f),.16f,.05f,.10f),6);U(box(P_(p,-2.05f,3.0f,3.4f),.11f,.025f,.06f),7);
 // 계단참 소품: 연탄 무더기, 화분, 빈 평상
 for(int i=0;i<6;i++){V q=P_(p,4.2f+(i%3)*.32f,.16f+(i/3)*.32f,4.2f);U(cyl(v3(q.x,q.y,q.z),.15f,.15f),10);}
 U(cyl(P_(p,-4.6f,.22f,4.6f),.32f,.22f),12);U(sph(P_(p,-4.6f,.62f,4.6f),.38f),13);
 U(box(P_(p,3.2f,.38f,2.2f),1.0f,.05f,.6f),9);for(int a=-1;a<=1;a+=2)for(int b=-1;b<=1;b+=2)U(box(P_(p,3.2f+a*.9f,.17f,2.2f+b*.5f),.05f,.17f,.05f),9);
 // 먼 언덕 너머 집들(실루엣+창)
 {F c=2.2f,I=roundf(p.x/c);for(int a=-1;a<=1;a++){F i=I+a;F r=h1(i*1.7f+3);F top=terr(7)+2.5f+r*2.2f+sinf(i*.4f)*1.5f;U(box(P_(p,i*c,top*.5f,44+r*4),1.0f,top*.5f,1.5f),14);}}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){a.c=mix(hex(0x5e5890),hex(0x7a72a8),fbm(p.x*1.3f,p.z*1.3f));if(fabsf(rep(p.x,2.0f))<.02f||fabsf(rep(p.z,2.0f))<.02f)a.c=mul(a.c,.7f);if(noi(p.x*2.5f,p.z*2.5f)>.78f)a.c=mul(a.c,.82f);}
 if(m==2){a.c=hex(0x9c96c4);if(n.y<.5f)a.c=hex(0x7a72a8);if(noi(p.x*4,p.z*4)>.8f)a.c=mul(a.c,.85f);}
 if(m==8){a.c=hex(0x6c6498);if(fabsf(rep(p.y,.35f))<.025f||fabsf(rep(p.x+(fr(p.y/.7f)>.5f?.3f:0),.6f))<.025f)a.c=mul(a.c,.72f);if(n.y>.5f)a.c=hex(0x7e78a8);}
 if(m==3){F id=h2(roundf(p.x/2.5f)*1.3f,roundf((p.z-Z0)/RW));int c[]={0xe8d6b8,0xb8c8e8,0xe8b0a8,0xb8e0c8,0xd8c0e0};a.c=hex(c[(int)(id*4.99f)]);if(noi(p.x*3,p.y*3+p.z)>.72f)a.c=mul(a.c,.86f);}
 if(m==4){F id=h2(roundf(p.x/2.5f),roundf((p.z-Z0)/RW)+4);int c[]={0x4a5aa8,0xc85a5a,0x3a8a90,0x6a4a9a};a.c=hex(c[(int)(id*3.99f)]);if(fabsf(rep(p.x,.22f))<.03f)a.c=mul(a.c,.78f);}
 if(m==5){F id=h2(roundf(p.x*2.1f),roundf(p.z*2.3f)+roundf(p.y*3));if(id>.45f){a.c=hex(id>.8f?0xff9a6a:0xffd88a);a.e=id>.8f?1.6f:2.2f;}else a.c=hex(0x2a2860);if(fabsf(rep(p.x+.13f,.26f))<.02f)a.c=mul(a.c,.5f),a.e*=.4f;}
 if(m==6)a.c=hex(0x2a2650);if(m==7){a.c=hex(0xffe0a0);a.e=6;}if(m==9)a.c=hex(0x7a5a6a);if(m==10)a.c=hex(0x3a3448);if(m==11)a.c=hex(0x4a8ad8);
 if(m==12)a.c=hex(0xb05a4a);if(m==13)a.c=leafc(p,n,0x2a5a5a,0x3a7a6a,0x5aa07a,0x8ac89a);
 if(m==14){a.c=hex(0x3a3070);if(fabsf(n.z)>.5f&&h2(roundf(p.x*3),roundf(p.y*2.5f))>.82f&&fabsf(rep(p.x,.33f))<.09f&&fabsf(rep(p.y,.4f))<.1f){a.c=hex(0xffc070);a.e=1.6f;}}
 return a;}
static V sky(V d){V m=norm(v3(.30f,.30f,.90f));F q=dot(d,m);V c=mix(mul(hex(0xff7aa0),.65f),mul(hex(0x2a2488),.55f),cl(d.y*2.6f-.05f,0,1));
 F s=h2(floorf(d.x*260),floorf(d.y*260));if(s>.995f&&d.y>.12f)c=add(c,v3(.5f,.45f,.6f));
 if(q>.9935f){F cr=noi(d.x*40,d.y*40);V mc=mix(hex(0xff6a5a),hex(0xffb08a),cr*.8f);F sh=dot(sub(d,m),norm(v3(-1,.4f,0)));if(sh>.06f*(1-q)*0+.035f)mc=mul(mc,.35f);return mul(mc,1.6f);}   // 붉은 달(한쪽이 그늘진 반달 모양 아님: 살짝 이지러짐)
 F g=powf(mx(q,0),180);c=add(c,mul(hex(0xff7a6a),g*.9f));return c;}
