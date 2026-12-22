// 비행기 객실: 한 점으로 모이는 통로, 오른쪽 창으로 드는 햇빛
static void setup(){S.cam=v3(0,1.62f,-2.2f);S.f=400;S.hy=214;S.cx=360;S.key=norm(v3(.80f,.44f,-.12f));S.keyc=mul(hex(0xfff0c0),6.0f);S.amb=mul(hex(0x8ac0ff),.62f);S.ground=mul(hex(0xffb080),.2f);S.fog=mul(hex(0xbfe4ff),.7f);S.fogd=.016f;S.fogh=0;S.fogb=0;S.shaft=1.5f;S.shaftc=mul(hex(0xfff0c8),1.f);S.glow=.0008f;S.exp=1.0f;S.maxd=40;
 LT a[]={{{0,2.75f,3},mul(hex(0xd8f0ff),2.6f),2.4f,0},{{0,2.75f,8},mul(hex(0xd8f0ff),2.6f),2.4f,0},{{0,2.75f,13},mul(hex(0xd8f0ff),2.6f),2.4f,0},{{0,2.0f,16.2f},mul(hex(0xffb070),6),1.8f,0}};S.nl=4;memcpy(S.l,a,sizeof a);}
static H map(V p){H h={1e9,0};F ax=fabsf(p.x);U(p.y,ax<1.42f?1:2);F r=sqrtf(p.x*p.x*.86f+(p.y-.9f)*(p.y-.9f));F z=rep(p.z,1.7f),J=roundf(p.z/1.7f);
 F wall=3.05f-r;V w=v3(ax-3.0f,p.y-1.62f,z);F win=mx(sqrtf(mx(fabsf(w.y)-.20f,0)*mx(fabsf(w.y)-.20f,0)+mx(fabsf(w.z)-.10f,0)*mx(fabsf(w.z)-.10f,0))-.20f,2.6f-ax);
 if(ax<3.35f){F d=mx(wall,-win);d=mx(d,r-3.35f);U(d*.8f,3);F rim=mx(fabsf(sqrtf(mx(fabsf(w.y)-.20f,0)*mx(fabsf(w.y)-.20f,0)+mx(fabsf(w.z)-.10f,0)*mx(fabsf(w.z)-.10f,0))-.24f)-.035f,fabsf(r-3.02f)-.05f);U(rim*.8f,4);}
 // 천장 조명 띠와 선반
 U(box(P_(p,0,3.56f,7),.52f,.12f,10),5);U(box(P_(p,0,3.46f,7),.30f,.04f,10),10);{V q=v3(ax-2.05f,p.y-2.78f,z);F d=box(rz(q,-.20f),.62f,.27f,.82f)-.05f;U(d,6);U(box(rz(P_(q,-.64f,-.12f,0),-.2f),.03f,.03f,.12f),7);}
 // 좌석: 양쪽 두 개씩
 if(J>=0&&J<9){for(int k=0;k<2;k++){V q=v3(ax-(1.86f+k*.66f),p.y,z-.1f);F b=box(rx(P_(q,0,.92f,.32f),.14f),.24f,.42f,.055f)-.05f;b=smin(b,box(rx(P_(q,0,1.42f,.40f),.14f),.17f,.12f,.05f)-.05f,.05f);U(b,8);U(box(P_(q,0,.46f,.02f),.24f,.07f,.27f)-.04f,8);U(box(rx(P_(q,0,1.38f,.31f),.14f),.16f,.13f,.025f),9);U(box(P_(q,-.32f,.68f,.02f),.035f,.035f,.26f)-.01f,7);U(box(P_(q,-.32f,.38f,.05f),.03f,.3f,.04f),7);}}
 // 앞쪽 칸막이와 커튼, 비상등
 {V q=P_(p,0,1.6f,16.8f);F d=box(q,3.4f,2.2f,.08f);d=mx(d,-box(P_(q,0,-.45f,0),.75f,1.25f,.4f));U(d,11);F fo=.05f*sinf(p.x*22);U(mx(box(P_(q,0,-.45f,.25f+fo),.8f,1.3f,.03f),.16f-ax)*.6f,12);U(box(P_(q,0,1.05f,-.12f),.42f,.13f,.05f),13);U(box(P_(p,0,1.5f,18.5f),2.5f,2,.1f),14);}
 // 카트와 떨어진 가방
 {V q=ry(P_(p,.62f,0,9.2f),.16f);U(box(P_(q,0,.60f,0),.28f,.48f,.42f)-.02f,7);U(box(P_(q,0,1.13f,0),.32f,.03f,.46f),4);U(cyl(P_(q,.08f,1.28f,-.1f),.07f,.14f),12);U(cyl(P_(q,-.12f,1.25f,-.2f),.06f,.1f),13);}
 {V q=ry(P_(p,-1.22f,.26f,1.7f),.5f);U(box(q,.26f,.24f,.15f)-.03f,15);U(torus(P_(q,0,.30f,0),.09f,.022f),9);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F ax=fabsf(p.x);if(m==1){a.c=hex(0x3f5fb8);if(fabsf(rep(p.x,.42f))<.035f)a.c=hex(0x5a80d8);if(fabsf(ax-1.32f)<.05f){a.c=hex(0xfff0b0);a.e=.9f;}}if(m==2)a.c=hex(0x34467a);if(m==3){a.c=hex(0xe4eaf4);if(p.y<.95f)a.c=hex(0x8fb4e0);if(fabsf(p.y-.98f)<.05f)a.c=hex(0xff8a5a);if(fabsf(rep(p.z+.85f,1.7f))<.02f)a.c=mul(a.c,.72f);}if(m==4)a.c=hex(0xffffff);if(m==5)a.c=hex(0xd0dcf0);if(m==6){a.c=hex(0xf4f0ea);if(fabsf(rep(p.y,.7f))<.0f)a.c=mul(a.c,.8f);}if(m==7)a.c=hex(0x8a98b8);
 if(m==8){a.c=(int)roundf(p.z/1.7f)%3==1?hex(0xff7a4a):hex(0x2f6fd8);if(fabsf(rep(p.y,.3f))<.02f)a.c=mul(a.c,.7f);}if(m==9)a.c=hex(0xfff4e0);if(m==10){a.c=hex(0xe0f4ff);a.e=1.1f;}if(m==11)a.c=hex(0xb8cce8);if(m==12)a.c=hex(0xe84a6a);if(m==13){a.c=hex(0x4affa0);a.e=1.6f;}if(m==14){a.c=hex(0xffb070);a.e=.6f;}if(m==15){a.c=hex(0xffc83a);if(fabsf(p.y-.3f)<.03f)a.c=hex(0xa86a20);}return a;}
static V sky(V d){F f=fbm(d.x*2+d.z*3,d.y*7+3);V c=mix(mul(hex(0x9fdcff),1.2f),mul(hex(0x3f9af0),1.0f),cl(d.y*2+.3f,0,1));return mix(c,v3(1.7f,1.65f,1.6f),sst(.46f,.55f,f)*.85f);}
