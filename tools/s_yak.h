// 약당 뒷방(이달마·이삭 히든): 백악사 의무실 "약당"에서 환자를 받는 앞방 말고, 이삭이 약을 짓는 막힌 뒷방. 밤.
// 마루 바닥, 뒤로 창호지 미닫이(달빛이 푸르게 비침), 왼쪽 벽 가득 작은 서랍이 박힌 약장, 대들보에 매달린 말린 약초 다발,
// 오른쪽에 약탕기가 올라간 화로(주황 불빛), 낮은 상 위에 약연(배 모양 약 가는 그릇)과 호롱불. 가운데는 비워 둠(배틀 자리)
#ifndef CX
#define CX 0
#define CY 1.75f
#define CZ -4.2f
#define CAMYAW 0
#define CAMPITCH .03f
#endif
static void setup(){S.cam=v3(CX,CY,CZ);S.f=430;S.hy=196;S.cx=360;S.key=norm(v3(.15f,.35f,-.9f));S.keyc=mul(hex(0x8aa8ff),1.2f);S.amb=mul(hex(0x6a58b8),.55f);S.ground=mul(hex(0xff9a50),.14f);
 S.fog=mul(hex(0x5a3e8a),.5f);S.fogd=.02f;S.fogh=.2f;S.fogb=.4f;S.glow=.006f;S.exp=1.3f;S.maxd=50;
 LT a[]={{{4.1f,.95f,4.4f},mul(hex(0xff7a30),11),1.9f,1},{{-3.8f,1.05f,5.25f},mul(hex(0xffc060),9),1.6f,1},{{0,2.4f,7.2f},mul(hex(0x7aa0ff),5),3.5f,0}};S.nl=3;memcpy(S.l,a,sizeof a);}
#define RW 5.6f
#define RD 7.6f
#define RH 3.6f
static H map(V p){H h={1e9,0};
 U(p.y,1);                                              // 마루
 U(RH-p.y,2);                                           // 천장(서까래)
 for(int i=-1;i<=1;i++)U(box(P_(p,i*2.6f,RH-.18f,3),.14f,.18f,8),3);   // 대들보 셋(앞뒤로)
 // 뒷벽: 창호지 미닫이 넷(가운데 둘은 살짝 열림)
 {F w=mx(RD-p.z,p.z-RD-.2f);U(w,4);
  for(int i=0;i<4;i++){F x=-3.3f+i*2.2f+(i==1?-.25f:i==2?.25f:0);V q=P_(p,x,1.45f,RD-.06f);U(mx(box(q,1.05f,1.4f,.05f),-box(q,.95f,1.3f,.1f)),5);U(box(q,.95f,1.3f,.012f),6);}}
 U(p.x+RW,4);U(RW-p.x,4);                               // 양옆 벽
 // 왼쪽 약장(서랍 7칸×6단), 위에 단지들
 {V q=P_(p,-RW+.45f,1.3f,4.0f);U(box(q,.42f,1.3f,2.1f)-.01f,7);for(int k=0;k<4;k++)U(cyl(P_(p,-RW+.45f,2.78f,2.4f+k*1.05f),.18f+.03f*(k&1),.18f),8);}
 // 대들보에 매단 말린 약초 다발
 for(int i=-1;i<=1;i++)for(int k=0;k<4;k++){F hx=i*2.6f+(h2(i,k)-.5f)*.6f,hz=1.6f+k*1.5f;F ln=.35f+h2(k,i+3)*.3f;U(cap(p,v3(hx,RH-.36f,hz),v3(hx,RH-.36f-ln,hz),.008f,.008f),3);
   V b=P_(p,hx,RH-.42f-ln,hz);F d=ell(b,.14f,.28f,.14f)+.05f*(noi3(mul(p,18))-.5f);U(d*.6f,9);}
 // 오른쪽: 화로 위 약탕기
 {V q=P_(p,4.1f,0,4.4f);U(cyl(P_(q,0,.28f,0),.42f,.28f)-.02f,10);U(mx(cyl(P_(q,0,.57f,0),.38f,.02f),-cyl(P_(q,0,.57f,0),.32f,.05f)),11);
  U(ell(P_(q,0,.82f,0),.3f,.26f,.3f),12);U(cyl(P_(q,0,1.08f,0),.12f,.04f),12);U(cap(q,v3(.25f,.85f,0),v3(.52f,.95f,0),.04f,.04f),12);}
 // 낮은 상(왼쪽 앞): 약연, 약봉지, 호롱불
 {V q=P_(p,-3.1f,0,5.4f);U(box(P_(q,0,.42f,0),.95f,.035f,.5f)-.01f,13);for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)U(box(P_(q,s*.85f,.2f,t*.4f),.04f,.2f,.04f),13);
  {V y=P_(q,.25f,.55f,0);F d=box(y,.36f,.09f,.1f)-.03f;d=mx(d,-(len(v3(y.x*.35f,y.y-.32f,y.z))-.3f));U(d,14);U(cyl(rz(P_(y,0,.2f,0),1.5708f),.12f,.24f),14);}   // 약연과 굴림쇠
  for(int k=0;k<3;k++)U(box(ry(P_(q,-.45f+k*.18f,.47f,.25f-k*.1f),k*.4f),.08f,.012f,.08f),15);
  U(cyl(P_(q,-.7f,.52f,-.15f),.07f,.08f),16);U(cyl(P_(q,-.7f,.66f,-.15f),.012f,.05f),17);}
 // 오른쪽 벽 앞 작은 경상과 펼친 의서
 {V q=P_(p,RW-.9f,0,6.3f);U(box(P_(q,0,.36f,0),.6f,.03f,.35f),13);for(int s=-1;s<=1;s+=2)U(box(P_(q,s*.5f,.17f,0),.04f,.17f,.3f),13);U(box(P_(q,0,.41f,0),.32f,.015f,.22f),18);}
 // 방석 둘(가운데 앞, 배틀 자리 양옆을 비켜서)
 U(box(P_(p,-3.2f,.05f,2.4f),.42f,.05f,.42f)-.04f,19);U(box(P_(p,3.0f,.05f,2.2f),.42f,.05f,.42f)-.04f,19);
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){a.c=mix(hex(0x8a5a48),hex(0xa06a52),noi(p.x*.6f,p.z*6)*.8f);if(fabsf(rep(p.z,.42f))<.012f)a.c=mul(a.c,.6f);if(fabsf(rep(p.x+(fr(p.z/.84f)>.5f?.9f:0),1.8f))<.012f)a.c=mul(a.c,.65f);}
 if(m==2){a.c=hex(0x5a4058);if(fabsf(rep(p.x,.55f))<.08f)a.c=hex(0x6e5068);}
 if(m==3)a.c=hex(0x6e4a3a);
 if(m==4){a.c=hex(0xd8c8b0);if(fabsf(rep(p.y,1.2f))<.05f||fabsf(rep(p.z+p.x,2.2f))<.05f)a.c=hex(0x7a5040);}
 if(m==5)a.c=hex(0x6e4a3a);
 if(m==6){a.c=hex(0xe8e0ff);a.e=.9f;if(fabsf(rep(p.x+.11f,.22f))<.015f||fabsf(rep(p.y+.13f,.26f))<.015f){a.c=hex(0x6e4a3a);a.e=0;}}   // 창호지: 달빛
 if(m==7){a.c=hex(0x8a5a40);F u=rep(p.z-4,.6f),v=rep(p.y-1.3f,.43f);if(fabsf(u)<.02f||fabsf(v)<.02f)a.c=hex(0x5a3a2a);if(fabsf(u)<.05f&&fabsf(v-.05f)<.03f&&n.x>.5f)a.c=hex(0xe0b860);}   // 서랍과 놋 손잡이
 if(m==8){int c[]={0xe8e0d0,0x4a6aa8,0xb85a4a,0x6a8a5a};a.c=hex(c[(int)(h1(roundf(p.z))*3.99f)]);}
 if(m==9){F t=noi3(mul(p,9));a.c=t>.55f?hex(0xc8d070):t>.4f?hex(0x8aaa5a):hex(0xc89a5a);}
 if(m==10)a.c=hex(0x4a3a40);if(m==11){a.c=hex(0xff8a3a);a.e=3.2f;}if(m==12)a.c=hex(0x7a5a48);
 if(m==13)a.c=hex(0x7a4a36);if(m==14){a.c=hex(0xb08a50);a.r=.3f;}if(m==15)a.c=hex(0xf0e4c8);
 if(m==16)a.c=hex(0x8a7058);if(m==17){a.c=hex(0xffd890);a.e=7;}if(m==18)a.c=hex(0xf0e8d0);if(m==19)a.c=hex(0x4a6ab0);
 return a;}
static V sky(V d){return hex(0x2a2050);}
