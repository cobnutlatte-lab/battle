// 지하도시: 젖은 골목, 층층이 쌓인 집, 네온, 바위 천장의 구멍에서 드는 빛
static void setup(){S.cam=v3(0,1.9f,-3.5f);S.f=430;S.hy=225;S.cx=360;S.key=norm(v3(.10f,1,-.28f));S.keyc=mul(hex(0xc9b4ff),2.6f);S.amb=mul(hex(0x6a4ad0),.42f);S.ground=mul(hex(0xff4fa8),.10f);S.fog=mul(hex(0x7a3fd0),.75f);S.glow=.0045f;S.fogd=.016f;S.fogh=.7f;S.fogb=0;S.shaft=1.2f;S.shaftc=mul(hex(0xb48cff),1.f);S.exp=1.25f;S.sat=1.1f;S.maxd=90;S.k=44;
 LT a[]={{{-3.3f,3.4f,6},mul(hex(0xff3d9a),9),2.2f,0},{{3.4f,2.8f,9},mul(hex(0x35e8ff),9),2.2f,0},{{-3.4f,5.4f,14},mul(hex(0xffc53a),8),2.2f,0},{{3.4f,6.0f,18},mul(hex(0xff3d9a),9),2.5f,0},{{-3.6f,2.6f,22},mul(hex(0x35e8ff),9),2.5f,0},{{3.2f,1.5f,2.5f},mul(hex(0xffb84a),5),1.6f,0}};S.nl=6;memcpy(S.l,a,sizeof a);}
static H map(V p){H h={1e9,0};F wet=.012f*sinf(p.x*3)*sinf(p.z*2.3f);U(p.y+wet,1);
 // 양쪽 건물: 칸마다 튀어나온 정도와 높이가 다름
 F sx=p.x<0?-1:1,id=floorf(p.z/4.2f+.5f),z=rep(p.z,4.2f);for(int k=-1;k<=1;k+=2){F j=id;F off=h2(j,sx*3)*1.3f,ht=5.5f+h2(j,sx*7)*7;V q=v3(fabsf(p.x)-(5.9f+off),p.y-ht,z);F d=box(q,1.9f,ht,1.98f);
   // 층 구분 처마와 창 홈
   F fl=rep(p.y-1.35f,2.7f);d=mn(d,box(v3(q.x+.0f,fl,q.z),2.12f,.09f,2.05f)+(p.y>ht*2?9:0));V w=v3(q.x+1.9f,rep(p.y,2.7f),repl(z,1.25f,-1,1));if(p.y<ht*2-.6f)d=mx(d,-box(w,.16f,.62f,.40f));U(d*.8f,2);
   // 2층 발코니와 난간
   if(h2(j,sx+20)>.35f){F by=2.7f*(1+floorf(h2(j,sx)*2.9f))+.05f;V b=v3(fabsf(p.x)-(3.55f+off),p.y-by,z);U(box(b,.55f,.07f,1.3f),3);U(mx(box(P_(b,-.52f,.42f,0),.03f,.38f,1.3f),-(fabsf(rep(p.z,.26f))-.035f)),3);U(box(P_(b,-.52f,.82f,0),.05f,.04f,1.3f),3);}
   // 옥상 물탱크
   if(h2(j,sx+40)>.5f){U(cyl(v3(fabsf(p.x)-(5.2f+off),p.y-ht*2-.9f,z),.75f,.9f),3);}break;}
 // 네온 간판
 U(box(P_(p,-3.75f,3.4f,6),.09f,1.05f,.38f),10);U(box(P_(p,3.75f,2.8f,9),.09f,.55f,.95f),11);U(box(P_(p,-3.7f,5.4f,14),.09f,1.25f,.42f),12);U(box(P_(p,3.75f,6.f,18),.09f,1.4f,.5f),10);U(box(P_(p,-3.8f,2.6f,22),.09f,.5f,1.f),11);
 // 가로지르는 다리와 전선, 등
 V b=P_(p,0,5.9f,11);U(box(b,6,.16f,.75f),3);U(mx(box(P_(b,0,.55f,-.7f),6,.42f,.04f),-(fabsf(rep(p.x,.42f))-.05f)),3);U(box(P_(b,0,1,-.7f),6,.05f,.06f),3);V b2=P_(p,0,9.5f,24);U(box(b2,7,.3f,1),3);
 for(int i=0;i<3;i++){F zz=3.5f+i*6,yy=5.1f+i*1.3f+p.x*p.x*.045f;U((sqrtf((p.y-yy)*(p.y-yy)+(p.z-zz)*(p.z-zz))-.022f)*.7f,4);V q=v3(repl(p.x,1.5f,-2,2),p.y-yy+.22f,p.z-zz);U(sph(q,.13f),13);}
 // 노점과 상자
 V s=P_(p,2.9f,0,2.6f);U(box(P_(s,0,.5f,0),.7f,.5f,.5f),5);U(box(rz(P_(s,-.1f,2.0f,-.1f),-.16f),1.0f,.05f,.9f),6);U(cyl(P_(s,-.75f,1,-.6f),.035f,1),3);U(cyl(P_(s,.75f,1,-.6f),.035f,1),3);U(box(ry(P_(p,-3.0f,.35f,3.1f),.3f),.38f,.35f,.38f),5);U(box(ry(P_(p,-3.05f,.95f,3.2f),-.2f),.28f,.26f,.28f),5);U(cyl(P_(p,-2.5f,.4f,2.2f),.28f,.4f),7);
 // 천장 바위: 가운데 구멍
 F hole=sqrtf((p.x-.6f)*(p.x-.6f)+(p.z-15)*(p.z-15)*.35f)-3.1f;F roof=15.5f-3.2f*fbm(p.x*.32f,p.z*.32f)*2-1.6f*powf(noi(p.x*.9f,p.z*.9f),3)*2.4f-p.y;U(mx(roof*.5f,-hole*.7f),8);return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F sx=p.x<0?-1:1,j=floorf(p.z/4.2f+.5f);
 if(m==1){F g=noi(p.x*1.6f,p.z*1.6f);a.c=mix(hex(0x3a2f6e),hex(0x54448e),g);F tx=fabsf(rep(p.x,1.2f)),tz=fabsf(rep(p.z,1.2f));if(mn(tx,tz)<.03f)a.c=mul(a.c,.5f);a.r=.12f+.55f*sst(.42f,.62f,fbm(p.x*.5f,p.z*.35f+3)*1.05f);}
 if(m==2){int c[]={0x5b4bb0,0x8a4a9a,0x3f6aa8,0x6a3f8e,0x4a7a9a};a.c=hex(c[(int)(h2(j,sx*5)*4.99f)]);if(fabsf(n.x)>.6f||fabsf(n.z)>.6f){F br=fabsf(rep(p.y,.34f));if(br<.028f)a.c=mul(a.c,.72f);}
   F wx=fabsf(p.x)-(5.9f+h2(j,sx*3)*1.3f)+1.9f;F wz=repl(rep(p.z,4.2f),1.25f,-1,1),wy=rep(p.y,2.7f);if(wx>.10f&&fabsf(wz)<.43f&&fabsf(wy)<.66f&&fabsf(rep(p.z,4.2f))<1.8f){F iz=roundf(rep(p.z,4.2f)/1.25f),iy=roundf(p.y/2.7f),r=h3(iz+j*7,iy,sx);if(fabsf(wz)<.03f||fabsf(wy)<.03f)a.c=hex(0x2a1f55);else if(r>.42f){a.c=hex(r>.8f?0x6ff0e0:r>.62f?0xff9ad0:0xffd070);a.e=1.5f;}else a.c=hex(0x1c1540);}}
 if(m==3)a.c=hex(0x4a3f86);if(m==4)a.c=hex(0x1a1436);if(m==5){a.c=hex(0xb0703a);if(fabsf(rep(p.y,.22f))<.02f)a.c=mul(a.c,.5f);}if(m==6){a.c=hex(fr(p.x*2.2f)>.5f?0xff5f7a:0xfff0d8);}if(m==7)a.c=hex(0x3f8a9a);if(m==8){a.c=mix(hex(0x3a2a6a),hex(0x6a4a9e),fbm3(p));}
 if(m==10||m==11||m==12){int c=m==10?0xff4fa8:m==11?0x4ff0ff:0xffcf4a;F u=fabsf(rep(p.y,.55f)),w=fabsf(rep(p.z,.30f));a.c=hex(c);a.e=(u<.09f||w<.05f)?3.2f:1.1f;}if(m==13){a.c=hex(0xffd98a);a.e=3;}return a;}
static V sky(V d){return mul(hex(0xd8c4ff),1.6f);}
