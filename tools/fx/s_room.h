// 우리집 안(오수환·오유영 배틀): 햇살이 드는 1층 거실. 아이 눈에 보이는 집처럼 밝고 따뜻함.
// 민무늬 세이지색 벽지, 단색 커튼, 빈티지 가구(겨자색 소파·둥근 탁자·축음기형 오르골), 개나리 꽃병, 벽의 가족사진들.
// 오른쪽 벽의 닫힌 문 아래로 빛이 새고, 2층으로 가는 계단은 어디에도 없음
static void setup(){S.cam=v3(0,1.7f,-3.8f);S.f=430;S.hy=178;S.cx=360;S.key=norm(v3(-.45f,.62f,.65f));S.keyc=mul(hex(0xfff2c8),6.0f);S.amb=mul(hex(0xe8dcc8),.95f);S.ground=mul(hex(0xe0a860),.18f);
 S.fog=mul(hex(0xfff0d8),.5f);S.fogd=.012f;S.fogh=.2f;S.fogb=.5f;S.shaft=.5f;S.shaftc=mul(hex(0xfff0c0),.9f);S.glow=.0015f;S.exp=1.15f;S.maxd=60;
 LT a[]={{{5.6f,.1f,4.5f},mul(hex(0xffd890),1.5f),.6f,0}};S.nl=1;memcpy(S.l,a,sizeof a);}
#define RW 6.f
#define RD 7.5f
#define RH 4.2f
static H map(V p){H h={1e9,0};
 U(p.y,1);                                             // 마루
 U(RH-p.y,2);                                          // 천장
 {F w=mx(RD-p.z,p.z-RD-.25f); V q=P_(p,-2.9f,2.1f,RD); F win=box(q,1.1f,1.3f,.5f); w=mx(w,-win); U(w,3);          // 뒷벽 + 큰 창(햇빛)
  U(mx(box(q,1.2f,1.4f,.1f),-box(q,1.1f,1.3f,.5f)),5); U(box(P_(q,0,0,.02f),.035f,1.3f,.04f),5); U(box(P_(q,0,.2f,.02f),1.1f,.035f,.04f),5);
  U(box(P_(q,0,-1.42f,-.12f),1.3f,.04f,.14f),5);
  for(int s=-1;s<=1;s+=2){V c=P_(p,-2.9f+s*1.45f,2.05f,RD-.15f);U(box(c,.32f,1.9f,.06f+.04f*sinf(p.x*22))*.8f,8);}}
 {F w=p.x+RW; U(w,4);}
 {F w=RW-p.x; U(w,4);}                                 // 오른쪽 벽
 U(box(P_(p,RW-.02f,1.1f,4.5f),.06f,1.1f,.55f),6);     // 오른쪽 벽의 닫힌 문
 U(box(P_(p,RW-.08f,1.15f,4.05f),.06f,.06f,.06f),7);   // 문손잡이
 // 걸레받이와 천장 몰딩
 U(mn(box(P_(p,0,.08f,RD-.03f),RW,.08f,.05f),mn(box(P_(p,-RW+.03f,.08f,0),.05f,.08f,RD),box(P_(p,RW-.03f,.08f,0),.05f,.08f,RD))),5);
 U(mn(box(P_(p,0,RH-.08f,RD-.05f),RW,.08f,.08f),box(P_(p,-RW+.05f,RH-.08f,0),.08f,.08f,RD)),5);
 // 커튼(창 양옆, 단색 주름)
 // 겨자색 빈티지 소파(뒷벽 앞)
 {V q=P_(p,1.4f,0,RD-.75f);U(box(P_(q,0,.45f,0),1.55f,.22f,.5f)-.06f,9);U(box(P_(q,0,.95f,.35f),1.55f,.4f,.14f)-.08f,9);
  for(int s=-1;s<=1;s+=2)U(box(P_(q,s*1.6f,.62f,0),.16f,.28f,.52f)-.06f,9);for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)U(cyl(P_(q,s*1.4f,.12f,t*.4f),.04f,.12f),7);
  U(box(P_(q,-.6f,.78f,.12f),.32f,.22f,.06f)-.05f,10);}           // 쿠션
 // 둥근 깔개와 둥근 탁자
 {V q=P_(p,-.3f,0,3.3f);F r=sqrtf(q.x*q.x+q.z*q.z);U(mx(r-2.2f,q.y-.012f),11);
  U(cyl(P_(q,0,.52f,0),.62f,.03f),12);U(cyl(P_(q,0,.27f,0),.06f,.25f),12);U(cyl(P_(q,0,.02f,0),.3f,.02f),12);
  U(cyl(P_(q,.15f,.62f,.1f),.09f,.08f),13);                          // 꽃병
  {V f=P_(q,.15f,.95f,.1f);F d=ell(f,.28f,.3f,.28f)+.08f*(noi3(mul(p,14))-.5f);U(d*.6f,14);}  // 개나리 가지
  U(box(P_(q,-.3f,.56f,-.15f),.14f,.01f,.1f),15);}                    // 펼쳐 둔 공책
 // 오른쪽: 작은 협탁 위 오르골(축음기 나팔 모양)과 스탠드
 {V q=P_(p,3.2f,0,4.6f);U(box(P_(q,0,.62f,0),.42f,.03f,.32f),12);for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)U(box(P_(q,s*.36f,.3f,t*.26f),.025f,.3f,.025f),12);
  U(box(P_(q,-.08f,.73f,0),.17f,.08f,.13f)-.01f,16);V hn=P_(q,-.08f,.82f,0);U(cap(hn,v3(0,0,0),v3(.18f,.3f,-.06f),.015f,.12f),17);
  U(cyl(P_(q,.3f,.9f,.15f),.015f,.28f),7);}
 {V q=P_(p,3.2f,0,3.0f);U(cyl(P_(q,0,.75f,0),.025f,.75f),7);U(cyl(P_(q,0,.02f,0),.18f,.02f),7);F k=cl((q.y-1.5f)/.35f,0,1);U(mx(cyl(P_(q,0,1.67f,0),mixf(.32f,.18f,k),.17f),0),18);}
 // 뒷벽 가족사진 액자들(크기가 제각각)
 {static const F P[6][4]={{-.9f,2.6f,.3f,.38f},{-.2f,2.95f,.22f,.27f},{.7f,2.65f,.36f,.27f},{1.7f,2.85f,.27f,.34f},{2.6f,2.55f,.2f,.25f},{3.3f,2.9f,.33f,.25f}};
  for(int i=0;i<6;i++)U(box(P_(p,P[i][0],P[i][1],RD-.03f),P[i][2],P[i][3],.03f),20+i);}
 // 왼쪽 앞: 흔들의자
 {V q=ry(P_(p,-3.8f,0,1.6f),.6f);U(box(P_(q,0,.48f,0),.38f,.04f,.36f),12);U(box(P_(q,0,.95f,.34f),.36f,.45f,.04f),12);
  for(int s=-1;s<=1;s+=2){V r=P_(q,s*.36f,.0f,0);U(mx(fabsf(torus(rx(P_(r,0,1.3f,0),1.5708f),1.3f,.025f))-.0f,r.y-.25f)*.9f,12);U(box(P_(q,s*.34f,.25f,0),.025f,.24f,.3f),12);}}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){F b=rep(p.x,.42f);a.c=mix(hex(0xb07a48),hex(0xc88e58),noi(p.x*.8f,p.z*6+floorf(p.x/.42f)*7));if(fabsf(b)<.012f)a.c=hex(0x7a4a2a);if(fabsf(rep(p.z+floorf(p.x/.42f)*1.3f,2.6f))<.012f)a.c=hex(0x8a5a34);a.r=.02f;}
 if(m==2)a.c=hex(0xf4ecdc);if(m==3||m==4){a.c=hex(0xb8c8a0);if(p.y<1.0f)a.c=hex(0xa8b890);if(fabsf(p.y-1.0f)<.03f)a.c=hex(0xf0e6d0);}
 if(m==5)a.c=hex(0xf6efe2);if(m==6){a.c=hex(0x8a5a3a);if(fabsf(rep(p.y-1.1f,.7f))<.02f||fabsf(rep(p.z-4.5f,.55f))<.02f)a.c=hex(0x6a4228);}
 if(m==7)a.c=hex(0xc8a050);if(m==8){a.c=mix(hex(0xd07a6a),hex(0xe8988a),.5f+.5f*sinf(p.z*18));}
 if(m==9){a.c=hex(0xe0a838);if(fabsf(rep(p.x,.5f))<.02f)a.c=hex(0xb8842a);}if(m==10)a.c=hex(0xf4e8d0);
 if(m==11){F dx=p.x+.3f,dz=p.z-3.3f,r=sqrtf(dx*dx+dz*dz);a.c=hex(0xd8705a);if(r>1.7f)a.c=hex(0xf0d8b0);if(r>1.85f)a.c=hex(0x9a4a3a);if(r<1.7f&&fr(atan2f(dz,dx)*1.91f)<.12f&&r>1.3f)a.c=hex(0xf0d8b0);if(r<.5f)a.c=hex(0xf0d8b0);}
 if(m==12){a.c=hex(0x7a4a2a);if(n.y>.5f)a.c=hex(0x9a6038);a.r=.1f;}if(m==13)a.c=hex(0x6ab0b8);if(m==14){F t=noi3(mul(p,16));a.c=t>.55f?hex(0xffe050):t>.35f?hex(0xf2c020):hex(0x6a8a3a);a.flat=.4f;}
 if(m==15)a.c=hex(0xfaf6ee);if(m==16){a.c=hex(0x6a3a22);if(fabsf(p.y-.75f)<.012f)a.c=hex(0xe0b860);}if(m==17){a.c=hex(0xe8c060);a.r=.35f;}
 if(m==18){a.c=hex(0xfff0c8);a.e=.8f;}
 if(m>=20&&m<=25){V q=p;int i=m-20;static const F P[6][4]={{-.9f,2.6f,.3f,.38f},{-.2f,2.95f,.22f,.27f},{.7f,2.65f,.36f,.27f},{1.7f,2.85f,.27f,.34f},{2.6f,2.55f,.2f,.25f},{3.3f,2.9f,.33f,.25f}};
  F u=(q.x-P[i][0])/P[i][2],v=(q.y-P[i][1])/P[i][3];a.c=hex(0xc89a48);
  if(fabsf(u)<.8f&&fabsf(v)<.8f){a.c=hex(0xe8dcc4);F hx=u*.8f-.2f,hy=v+.1f;F hx2=u*.8f+.35f;          // 빛바랜 사진 속 두 사람(큰 사람·작은 사람)
   if(hx*hx+(hy-.35f)*(hy-.35f)<.04f||(fabsf(hx)<.17f&&hy<.25f&&hy>-.6f))a.c=hex(0x8a7a6a);
   if(hx2*hx2+(hy-.15f)*(hy-.15f)<.025f||(fabsf(hx2)<.12f&&hy<.05f&&hy>-.6f))a.c=hex(0x9a8a78);}}
 return a;}
static V sky(V d){return mul(hex(0xfff8e0),2.2f);}   // 창밖: 하얗게 빛나는 햇살(정원은 보이지 않음)
