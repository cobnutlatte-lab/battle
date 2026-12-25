// 요도가와 철교 밑(신유청·아즈마 히든): 1988년 오사카, 밤의 강변. 앞은 시멘트 둔치(배틀 자리), 그 너머 검은 강물.
// 강 위로 철골 트러스 철교가 가로지르고, 불 켜진 통학열차가 지나가는 중. 교각에는 낙서, 둔치엔 갈대와 가로등 하나.
// 멀리 강 건너 우메다 쪽 빌딩 불빛과 네온이 물에 번짐(평소 배경 '노을 지는 통학열차'의 밤 쪽)
#ifndef CX
#define CX 0
#define CY 2.5f
#define CZ -4.5f
#define CAMYAW .10f
#define CAMPITCH -.02f
#endif
static void setup(){S.cam=v3(CX,CY,CZ);S.f=420;S.hy=210;S.cx=360;S.key=norm(v3(-.4f,.5f,.5f));S.keyc=mul(hex(0x9ab0ff),.9f);S.amb=mul(hex(0x4a4ab8),.55f);S.ground=mul(hex(0xff8a5a),.12f);
 S.fog=mul(hex(0x6a3a9a),.6f);S.fogd=.010f;S.fogh=.3f;S.fogb=.2f;S.glow=.006f;S.exp=1.3f;S.maxd=140;
 LT a[]={{{-5.2f,3.2f,3.8f},mul(hex(0xffd080),12),2.2f,1},{{2.0f,6.8f,17.0f},mul(hex(0xffc070),12),3.5f,0},{{-6,6.8f,17.0f},mul(hex(0xffc070),10),3.5f,0},{{8.5f,1.6f,15.6f},mul(hex(0xff4fa0),5),2.0f,0}};S.nl=4;memcpy(S.l,a,sizeof a);}
#define BZ 17.0f   // 철교 가운데
#define BY 5.8f    // 상판 아래 높이
static H map(V p){H h={1e9,0};
 // 둔치(앞 시멘트) → 비탈 → 강물
 U(mx(p.y,p.z-5.2f),1);U(mx(p.y+(p.z-5.2f)*.55f,mx(p.z-6.4f,5.2f-p.z)),2);
 if(p.z>6.0f)U(p.y+.66f,3);
 // 철교: 교각(콘크리트), 상판, 트러스
 for(int i=-2;i<=2;i++){F x=i*9.0f;U(box(P_(p,x,2.55f,BZ),.75f,3.25f,1.0f)-.05f,4);}
 U(box(P_(p,0,BY+.35f,BZ),60,.35f,1.6f),5);
 {F tx=rep(p.x,3.0f);for(int s=-1;s<=1;s+=2){V q=v3(tx,p.y-BY-.7f,p.z-BZ-s*1.5f);F d=box(v3(q.x,q.y-2.3f,q.z),1.6f,.09f,.09f);d=mn(d,box(q,1.6f,.09f,.09f));
   d=mn(d,box(v3(q.x-1.5f,q.y-1.15f,q.z),.09f,1.2f,.09f));V r=rz(q,.66f);d=mn(d,box(v3(r.x,r.y-.95f,r.z),.07f,1.45f,.07f));U(d,6);}}
 // 열차(상판 위): 차량 여러 칸
 {F cx=rep(p.x+2,5.6f);V q=v3(cx,p.y-BY-1.55f,p.z-BZ);F car=box(q,2.6f,.8f,1.25f)-.06f;U(mx(car,fabsf(p.x+2)-17),7);
  U(mx(box(v3(q.x,q.y+.82f,q.z),2.6f,.05f,1.0f),fabsf(p.x+2)-17),6);}
 // 가로등과 둔치 소품: 낙서 교각 옆 자전거 거치대, 버려진 확성기 상자
 U(cap(p,v3(-5.2f,0,3.8f),v3(-5.2f,3.3f,3.8f),.06f,.05f),6);U(box(P_(p,-5.2f,3.42f,3.8f),.22f,.08f,.22f),6);U(box(P_(p,-5.2f,3.32f,3.8f),.16f,.03f,.16f),8);

 U(box(ry(P_(p,1.6f,.25f,4.0f),.5f),.35f,.25f,.25f),9);
 // 갈대(둔치 가장자리와 비탈)
 {F gx=rep(p.x,.33f);F id=roundf(p.x/.33f);F zz=4.9f+h1(id)*1.2f;F hh=.35f+h1(id+3)*.45f;F by=-(zz-5.2f)*.55f*(zz>5.2f);if(fabsf(p.x)>3.2f&&h1(id+7)>.35f){V q=v3(gx+sinf(p.y*3+id)*.05f*p.y,p.y-by,p.z-zz);U(mx(sqrtf(q.x*q.x+q.z*q.z)-.025f,mx(-q.y,q.y-hh)),10);U(ell(v3(q.x,q.y-hh,q.z),.05f,.16f,.05f),11);}}
 // 강 건너 빌딩숲과 네온
 {F c=4.0f,I=roundf(p.x/c);for(int a=-1;a<=1;a++){F i=I+a;F r=h1(i*2.3f),r2=h1(i+9);F top=2+r*9+(r2>.85f?7:0);U(box(P_(p,i*c,top*.5f-.6f,62+r2*6),1.5f+r*.4f,top*.5f,1.5f),12);
   if(r2>.6f)U(box(P_(p,i*c,top-.6f+.6f,60.4f+r2*6),.9f,.35f,.06f),13);}}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){a.c=mix(hex(0x5a5488),hex(0x6e68a0),fbm(p.x*1.1f,p.z*1.1f));if(fabsf(rep(p.x,2.4f))<.02f)a.c=mul(a.c,.7f);}
 if(m==2)a.c=mix(hex(0x3a5a4a),hex(0x4a6a50),noi(p.x*3,p.z*3));
 if(m==3){a.c=hex(0x1c2050);a.r=.45f;F w=noi(p.x*2.2f,p.z*.5f);if(w>.6f)a.c=hex(0x3a3a78);if(fabsf(rep(p.z+noi(p.x*.8f,p.z)*1.5f,1.1f))<.05f)a.c=hex(0x4a4a90);}
 if(m==4){a.c=hex(0x6a6488);F g=noi(p.x*2.3f+3,p.y*2.3f);if(fabsf(n.z)>.5f&&p.y<2.4f&&p.y>.3f&&g>.55f){int c[]={0xff4fa0,0x4ad8e0,0xffd23f};a.c=hex(c[(int)(noi(p.x*.7f,p.y*.7f)*2.99f)]);}}   // 낙서
 if(m==5)a.c=hex(0x2c2a50);if(m==6)a.c=hex(0x3a3866);
 if(m==7){a.c=hex(0x8a8ab8);if(fabsf(n.z)>.5f){F u=rep(p.x+2,1.0f),v=p.y-BY-1.55f;if(fabsf(u)<.36f&&v>-.05f&&v<.45f&&fabsf(rep(p.x+2,5.6f))<2.3f){a.c=hex(0xffe0a0);a.e=2.6f;}if(fabsf(v+.45f)<.06f)a.c=hex(0xff6a4a);}}
 if(m==8){a.c=hex(0xffe0a0);a.e=6;}if(m==9)a.c=hex(0xd8c050);
 if(m==10)a.c=hex(0x4a5a3a);if(m==11)a.c=hex(0xc8a878);
 if(m==12){a.c=hex(0x2e2a5a);if(fabsf(n.z)>.5f&&h2(roundf(p.x*2.4f),roundf(p.y*2.0f))>.7f&&fabsf(rep(p.x,.42f))<.12f&&fabsf(rep(p.y,.5f))<.14f){a.c=hex(0xffc878);a.e=1.4f;}}
 if(m==13){int c[]={0xff4fa0,0x4ad8e0,0xff8a3d};a.c=hex(c[(int)(h1(roundf(p.x/4))*2.99f)]);a.e=3.5f;}
 return a;}
static V sky(V d){V c=mix(mul(hex(0xff7a6a),.55f),mul(hex(0x1a1a60),.6f),cl(d.y*3.2f,0,1));F s=h2(floorf(d.x*240),floorf(d.y*240));if(s>.996f&&d.y>.2f)c=add(c,v3(.4f,.4f,.5f));return c;}
