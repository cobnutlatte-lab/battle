// 통학열차 객실(1988년 오사카 통근 열차 느낌): 양옆 긴 의자, 손잡이 고리, 선풍기, 중간 광고, 노을이 드는 창
// 바닥 y=0, 벽 |x|=1.45, 천장 2.3 근처. 문은 z=5.5와 12.5 양쪽. 끝은 다음 칸으로 가는 문
#define DOOR(z) (fabsf((z)-5.5f)<.68f||fabsf((z)-12.5f)<.68f)
static void setup(){S.cam=v3(.22f,1.58f,-2.2f);S.f=400;S.hy=214;S.cx=360;S.key=norm(v3(.90f,.40f,.18f));S.keyc=mul(hex(0xffa860),7.5f);S.amb=mul(hex(0xa8b4ff),.95f);S.ground=mul(hex(0xffb890),.22f);S.fog=mul(hex(0xffc8a8),.55f);S.fogd=.02f;S.fogh=0;S.fogb=.4f;S.shaft=1.1f;S.shaftc=mul(hex(0xffc890),1.f);S.glow=.0009f;S.exp=1.15f;S.maxd=40;
 LT a[]={{{.5f,2.2f,2},mul(hex(0xe8f4ff),3.0f),2.6f,0},{{-.5f,2.2f,8},mul(hex(0xe8f4ff),3.0f),2.6f,0},{{.5f,2.2f,14},mul(hex(0xe8f4ff),3.0f),2.6f,0},{{0,1.4f,18.6f},mul(hex(0xffd8a0),2.5f),1.6f,0}};S.nl=4;memcpy(S.l,a,sizeof a);}
static F seg(F z){ // 의자가 놓인 구간까지의 z 거리(문 자리 빼고 세 구간)
 F a=fabsf(z-1.35f)-3.35f,b=fabsf(z-9.0f)-2.7f,c=fabsf(z-15.6f)-2.4f;return mn(a,mn(b,c));}
static H map(V p){H h={1e9,0};F ax=fabsf(p.x);
 U(mx(p.y,ax-1.62f),1);
 // 벽: 두께 있는 껍데기에 창 구멍. 문 자리는 좁고 긴 문 창
 {F wl=mx(1.45f-ax,ax-1.62f);F zr=rep(p.z-1.35f,1.6f);F hole=DOOR(p.z)?box(v3(ax-1.5f,p.y-1.42f,fabsf(fabsf(p.z-(fabsf(p.z-5.5f)<1?5.5f:12.5f))-.33f)),.3f,.36f,.13f):box(v3(ax-1.5f,p.y-1.36f,zr),.3f,.36f,.6f);
  if(seg(p.z)>.2f&&!DOOR(p.z))hole=1;U(mx(wl,-hole),2);
  F fr=mx(fabsf(hole)-.03f,fabsf(ax-1.47f)-.04f);U(fr,4);}
 // 천장: 살짝 둥근 지붕
 {F cy=2.24f+.16f*(1-(ax/1.45f)*(ax/1.45f));U(mx(mx(cy-p.y,p.y-cy-.2f),ax-1.62f),3);}
 // 긴 의자: 방석·등받이·끝 칸막이 봉
 {F sz=seg(p.z);V q=v3(ax-1.2f,p.y-.40f,0);F cu=sqrtf(mx(q.x*q.x/(.25f*.25f)+0,0))-1;cu=box(v3(q.x,q.y,0),.25f,.07f,1)-.035f;cu=mx(cu,sz);U(cu,5);
  F bk=box(rz(v3(ax-1.40f,p.y-.74f,0),-.08f),.05f,.27f,1)-.03f;bk=mx(bk,sz);U(bk,6);
  F zz[6]={-2.0f,4.7f,6.3f,11.7f,13.3f,18.0f};for(int i=0;i<6;i++){U(cap(v3(ax,p.y,p.z),v3(.98f,.05f,zz[i]),v3(.98f,1.95f,zz[i]),.022f,.022f),7);U(cap(v3(ax,p.y,p.z),v3(.98f,.62f,zz[i]),v3(1.42f,.62f,zz[i]),.02f,.02f),7);}}
 // 그물 선반과 손잡이 봉, 손잡이 고리
 {F sz=seg(p.z);U(mx(box(v3(ax-1.27f,p.y-1.98f,0),.17f,.012f,1),sz),15);U(mx(sqrtf((ax-1.11f)*(ax-1.11f)+(p.y-1.99f)*(p.y-1.99f))-.016f,sz),7);
  U(box(v3(ax-.80f,p.y-2.02f,p.z-8),.014f,.014f,10.5f),7);
  F zr=rep(p.z-.1f,.42f);if(p.z>-1.5f&&p.z<18.3f){V s=v3(ax-.80f,p.y-1.86f,zr);U(box(s,.012f,.15f,.022f),9);U(torus(v3(s.x,s.y+.21f,s.z),.055f,.011f),8);}}
 // 천장 형광등과 선풍기
 {F zr=rep(p.z-1.35f,1.6f);U(box(v3(ax-.52f,p.y-2.30f,zr),.05f,.035f,.62f),10);
  F zf=repl(p.z-1.4f,6.4f,0,2);V q=v3(p.x,p.y-2.26f,zf);U(cyl(q,.10f,.06f),11);U(cyl(v3(q.x,q.y-.09f,q.z),.035f,.05f),11);
  F an=atan2f(q.z,q.x);F sec=rep(an,1.5708f);F rr=sqrtf(q.x*q.x+q.z*q.z);U(box(v3(rr-.30f,q.y+.06f,rr*sinf(sec)),.22f,.008f,.07f),11);}
 // 가운데 매달린 광고(통로를 따라 걸림)
 {F zr=rep(p.z-.55f,1.6f);if(p.z>-1&&p.z<17.6f)U(box(v3(p.x,p.y-2.02f,zr),.006f,.15f,.36f),12);}
 // 끝: 다음 칸으로 가는 문(창 너머가 밝음)
 {F w=box(P_(p,0,1.2f,19.1f),1.5f,1.3f,.06f);F dh=box(P_(p,0,1.0f,19.1f),.42f,1.0f,.2f);U(mx(w,-dh),13);U(mx(box(P_(p,0,1.0f,19.14f),.42f,1.0f,.03f),-box(P_(p,0,1.36f,19.1f),.25f,.32f,.2f)),13);U(box(P_(p,0,1.2f,20.4f),1.5f,1.3f,.05f),14);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F ax=fabsf(p.x);
 if(m==1){a.c=hex(0xb8a68c);if(ax<.30f)a.c=hex(0x9c8a76);if(fabsf(rep(p.z,.8f))<.015f)a.c=mul(a.c,.82f);}
 if(m==2){a.c=p.y<1.0f?hex(0x9ad8c4):hex(0xf2ead8);if(fabsf(p.y-1.0f)<.03f)a.c=hex(0xff8a5a);if(DOOR(p.z))a.c=hex(0xc8ccd8);}
 if(m==3){a.c=hex(0xfaf4ea);a.flat=.7f;}if(m==4){a.c=hex(0xd8dce8);a.r=.08f;}
 if(m==5){a.c=hex(0x2fa89a);if(fabsf(rep(p.z,.5f))<.012f)a.c=hex(0x23887c);}if(m==6)a.c=hex(0x36b8a8);
 if(m==7){a.c=hex(0xd8dce8);a.r=.22f;}if(m==8)a.c=hex(0xffd23a);if(m==9)a.c=hex(0xf4f0e4);
 if(m==10){a.c=hex(0xeef8ff);a.e=1.2f;}if(m==11)a.c=hex(0xe8e2d0);
 if(m==12){int k=(int)roundf((p.z-.55f)/1.6f);int pal[5]={0xff5a8a,0x3a8cff,0xffd23a,0x7a5aff,0xff8a3a};a.c=hex(pal[((k%5)+5)%5]);if(fabsf(p.y-2.02f)>.10f)a.c=hex(0xfff8ee);}
 if(m==13)a.c=hex(0xb0b6c8);if(m==14){a.c=hex(0xffe0b0);a.e=.9f;}if(m==15){a.c=hex(0xc0c6d4);a.r=.1f;}
 return a;}
// 창밖: 노을 하늘과 멀리 지나가는 건물 실루엣(창이 드문드문 켜짐)
static V sky(V d){F hor=d.y;V c=mix(hex(0xffb070),hex(0xff6a8a),cl(hor*3+.2f,0,1));c=mix(c,hex(0x6a5ad8),cl(hor*2.2f-.35f,0,1));c=mul(c,1.25f);
 F az=atan2f(d.z,fabsf(d.x))*9;F b=floorf(az);F hb=-.04f+.16f*h1(b+(d.x>0?40:0));if(hor<hb){c=mul(hex(0x4a3a78),.55f);F wx=fr(az*5),wy=fr(hor*60);if(wx<.4f&&wy<.45f&&h2(floorf(az*5),floorf(hor*60))>.72f)c=mul(hex(0xffd890),2.2f);}
 if(hor<-.06f)c=mul(hex(0x2a2048),.6f);return c;}
