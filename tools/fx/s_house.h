// 우리집(오수환·오유영): 늪 위에 떠 있는 듯한 너무 예쁜 집. 개나리 한 그루, 하얀 울타리, 햇볕에 마르는 흰 빨래,
// 따뜻하게 불 켜진 창, 집 뒤로 솟은 성당 종탑(수녀가 저격하는 곳). 잔디 섬 바깥은 고요한 늪물과 부들.
#ifndef CX
#define CX 0
#define CY 3.0f
#define CZ -6.5f
#define CAMYAW 0
#define CAMPITCH -.08f
#endif   // 정면 조금 위(사용자가 고른 4번 각도)
static void setup(){S.cam=v3(CX,CY,CZ);S.f=470;S.hy=236;S.cx=360;S.key=norm(v3(.55f,.55f,-.62f));S.keyc=mul(hex(0xffe6b0),4.4f);S.amb=mul(hex(0x9ab8d8),.55f);S.ground=mul(hex(0xb8d070),.14f);
 S.fog=mul(hex(0xf0e0c0),.70f);S.fogd=.0115f;S.fogh=.4f;S.fogb=.3f;S.shaft=0;S.glow=.002f;S.exp=1.05f;S.maxd=120;
 LT a[]={{{0,1.3f,15.4f},mul(hex(0xffc070),3),1.6f,0}};S.nl=1;memcpy(S.l,a,sizeof a);}
#define HZ 21.f
static F isl(V p){return mx(fabsf(p.x)-11.5f-1.3f*noi(p.z*.4f,1),p.z-28-2*noi(p.x*.3f,3));} // 잔디 섬 경계(음수=섬 안)
static F prism(V q,F w,F dz,F h){F k=sqrtf(h*h+dz*dz);return mx(mx(fabsf(q.x)-w,-q.y),(fabsf(q.z)*h+q.y*dz-h*dz)/k);}
static H map(V p){H h={1e9,0};F e=isl(p);F g=.05f*fbm(p.x*.7f,p.z*.7f)-.35f*sst(-.3f,.6f,e);U((p.y-g)*.8f,1);U(p.y+.16f,20);
 // 디딤돌 길
 {F iz=roundf(p.z/1.0f);V q=v3(p.x-.18f*sinf(iz*.9f)-(h1(iz)-.5f)*.3f,p.y-.025f,p.z-iz*1.0f);if(p.z<15.2f&&p.z>-1)U(cyl(q,.34f+h1(iz+9)*.08f,.035f)-.02f,2);}
 // 저택: 가운데 2층 본채(앞으로 나온 현관부, 기둥 현관 위 발코니, 지붕창), 양옆에 낮은 날개채
 {V q=P_(p,0,0,HZ);U(box(P_(q,0,.2f,0),10.2f,.2f,4.2f),2);
  F w=box(P_(q,0,3.2f,0),5.6f,3.0f,3.6f);V r=v3(repl(q.x,1.9f,-2,2),repl(q.y-1.75f,3.0f,0,1),q.z+3.6f);F win=fabsf(q.x)<1.2f?1:box(r,.46f,.86f,.2f);w=mx(w,-win);
  F bay=box(P_(q,0,3.6f,-3.9f),1.55f,3.4f,.6f);V rb=v3(q.x,repl(q.y-1.75f,3.0f,0,1),q.z+4.5f);bay=mx(bay,-box(rb,.62f,.98f,.62f));w=mn(w,bay);U(w,3);
  U(box(P_(q,0,3.2f,.1f),5.45f,2.85f,3.45f),8);U(box(P_(q,0,3.4f,-3.6f),1.42f,3.2f,.42f),8);
  for(int k=0;k<2;k++){V f=k?v3(rb.x,rb.y,rb.z):r;F hw=k?.62f:.46f,hh=k?.98f:.86f;if(k||fabsf(q.x)>1.2f){U(mx(box(f,hw+.12f,hh+.12f,.07f),-box(f,hw,hh,.3f)),4);U(box(P_(f,0,-hh-.06f,-.1f),hw+.2f,.05f,.12f),4);U(box(f,.03f,hh,.03f),4);}}
  U(box(v3(q.x,repl(q.y-3.0f,3.0f,0,1),q.z),5.7f,.1f,3.7f),4);
  {F k=sqrtf(2.6f*2.6f+3.6f*3.6f);F a=(fabsf(q.z)*2.6f+(q.y-6.2f)*3.6f-2.6f*3.6f)/k,b=((fabsf(q.x)-2.2f)*2.6f+(q.y-6.2f)*3.6f-2.6f*3.6f)/k;U(mx(mx(a,b),6.2f-q.y),5);}
  {F k=sqrtf(1.3f*1.3f+1.7f*1.7f);V g=P_(q,0,6.8f,-3.9f);U(mx(mx(fabsf(g.z)-.75f,-g.y),(fabsf(g.x)*1.3f+g.y*1.7f-1.3f*1.7f)/k),5);}
  for(int s=-1;s<=1;s+=2){V d=P_(q,s*3.4f,7.4f,-1.9f);U(box(P_(d,0,-.2f,0),.55f,.6f,.4f),3);F k=sqrtf(.5f*.5f+.6f*.6f);U(mx(mx(fabsf(d.z)-.55f,-(d.y-.4f)),(fabsf(d.x)*.5f+(d.y-.4f)*.6f-.5f*.6f)/k),5);U(box(P_(d,0,-.25f,-.42f),.3f,.36f,.03f),8);
   U(box(P_(q,s*4.2f,9.0f,.8f),.36f,1.3f,.36f),3);}
  // 기둥 현관과 발코니 난간
  U(box(P_(q,0,3.05f,-5.4f),1.75f,.12f,1.05f),4);for(int s=-1;s<=1;s+=2)for(int t=0;t<2;t++)U(cyl(P_(q,s*(.55f+t*1.0f),1.5f,-6.25f),.1f,1.45f),4);
  {V b=P_(q,0,3.5f,-6.35f);if(fabsf(b.x)<1.7f)U(box(v3(rep(b.x,.22f),b.y,b.z),.03f,.32f,.03f),4);U(box(P_(b,0,.34f,0),1.75f,.05f,.06f),4);}
  for(int i=0;i<3;i++)U(box(P_(q,0,.08f+i*.13f,-5.6f-i*.35f+.7f),1.6f+i*.15f,.07f,.6f),2);
  // 날개채
  for(int s=-1;s<=1;s+=2){V g=P_(q,s*7.9f,0,1.2f);F ww=box(P_(g,0,2.3f,0),2.3f,2.1f,2.6f);V rr=v3(repl(g.x,1.5f,-1,1),g.y-1.9f,g.z+2.6f);ww=mx(ww,-box(rr,.42f,.8f,.2f));U(ww,3);U(box(P_(g,0,2.3f,.1f),2.15f,1.95f,2.45f),8);
   U(mx(box(rr,.54f,.92f,.07f),-box(rr,.42f,.8f,.3f)),4);{F k=sqrtf(1.8f*1.8f+2.6f*2.6f);F a=(fabsf(g.z)*1.8f+(g.y-4.4f)*2.6f-1.8f*2.6f)/k,b=((fabsf(g.x)-.4f)*1.8f+(g.y-4.4f)*2.6f-1.8f*2.6f)/k;U(mx(mx(a,b),4.4f-g.y),5);}}
 }
 // 늪 건너편 먼 숲
 {F bx=roundf(p.x/4.5f);F zz=50+5*h1(bx+2);U((ell(P_(p,bx*4.5f,1.0f,zz),2.8f,3.2f+1.5f*h1(bx),2.6f)+.6f*(noi3(mul(p,.9f))-.5f))*.7f,18);}
 // 현관문(DOORA가 있으면 문짝이 경첩 기준 안쪽으로 열림)
#ifdef DOORA
 {V q=P_(p,-.62f,1.75f,HZ-4.06f);q=ry(q,-(DOORA));U(box(P_(q,.62f,0,0),.62f,.98f,.035f),19);}
#endif
 // 다듬은 둥근 나무와 낮은 생울타리(현관 앞 길 양옆)
 for(int s=-1;s<=1;s+=2){U((ell(P_(p,s*2.3f,.75f,13.2f),.75f,.8f,.75f)+.08f*(noi3(mul(p,7))-.5f))*.8f,17);U(cyl(P_(p,s*2.3f,.15f,13.2f),.35f,.15f),2);
  {V q=P_(p,s*2.0f,.35f,10.5f);U((box(q,.35f,.35f,2.1f)-.08f+.05f*(noi3(mul(p,8))-.5f))*.8f,17);}}
 // 성당: 저택 뒤의 긴 지붕과 높은 종탑
 {V q=P_(p,-3.5f,0,36);U(box(P_(q,0,4.5f,0),6.5f,4.5f,3.5f),6);U(prism(P_(q,0,9,0),6.6f,3.6f,3.6f),7);}
 {F sc=1.16f;V q=mul(P_(p,5.2f,0,33),1/sc);F t=box(P_(q,0,6,0),1.5f,6,1.5f);V a=P_(q,0,10.4f,0);F op=mn(box(a,.55f,.9f,2),box(a,2,.9f,.55f));op=mn(op,mn(cyl(rx(P_(a,0,.9f,0),1.5708f),.55f,2),cyl(rz(P_(a,0,.9f,0),1.5708f),.55f,2)));t=mx(t,-op);
  F d=t;d=mn(d,box(P_(q,0,12.1f,0),1.7f,.15f,1.7f));U(d*sc,6);{F k=cl((q.y-12.2f)/4.6f,0,1);U(mx(box(P_(q,0,14.5f,0),mixf(1.55f,.04f,k),2.3f,mixf(1.55f,.04f,k)),0)*.6f*sc,7);}
  U(box(P_(q,0,17.4f,0),.05f,.55f,.05f)*sc,4);U(box(P_(q,0,17.6f,0),.3f,.05f,.05f)*sc,4);U(cyl(P_(q,0,10.9f,0),.4f,.35f)*sc,9);}
 // 하얀 울타리(가운데 문은 열려 있음)
 {V q=P_(p,0,0,6.2f);F lim=fabsf(q.x);if(lim>1.0f&&lim<11.0f){F x=rep(q.x,.32f);F pk=box(v3(x,q.y-.5f,q.z),.055f,.5f,.03f);pk=mx(pk,(fabsf(x)*1.2f+q.y-1.06f));U(pk,4);U(box(v3(q.x,rep(q.y-.3f,.45f),q.z+.05f),10.9f,.04f,.025f)+(q.y>.8f||q.y<.1f)*1.f,4);}else h.d=mn(h.d,mx(mx(lim<1?1.0f-lim:lim-11.0f,fabsf(q.z)-.12f),q.y-1.2f));}
 // 개나리: 휘어 늘어진 가지 끝마다 노란 꽃 덩어리
 {V q=P_(p,-4.4f,0,8.6f);if(len(q)<5.5f){F d=1e9;for(int k=0;k<15;k++){F an=k*.419f+.6f*h1(k+11),sp=1.1f+.9f*h1(k);V a=v3(0,0,0),b=v3(cosf(an)*sp*.45f,1.8f+.6f*h1(k+4),sinf(an)*sp*.45f),c=v3(cosf(an)*sp,1.1f+.5f*h1(k+7),sinf(an)*sp),e2=v3(cosf(an)*sp*1.25f,.25f+.3f*h1(k+2),sinf(an)*sp*1.25f);
    U(cap(q,a,b,.07f,.05f),10);U(cap(q,b,c,.05f,.035f),10);U(cap(q,c,e2,.035f,.02f),10);d=mn(d,mn(cap(q,b,c,.22f,.18f),cap(q,c,e2,.17f,.07f)));}
   d+=.20f*(fbm3(mul(p,5.5f))-.5f)+.06f*(noi3(mul(p,14))-.5f);U(d*.55f,11);}else h.d=mn(h.d,len(q)-5);}
 // 꽃밭: 집 앞
 {V q=P_(p,0,0,HZ-4.3f);if(fabsf(q.x)>2.0f&&fabsf(q.x)<5.6f){F d=box(P_(q,0,.05f,0),5.6f,.12f,.45f)+.12f*(fbm3(mul(p,6))-.5f);U(d*.7f,12);}}
 // 빨랫줄과 흰 이불
 {V q=P_(p,4.9f,0,8.4f);for(int s=-1;s<=1;s+=2){U(cyl(P_(q,s*1.9f,1.05f,0),.05f,1.05f),4);U(box(P_(q,s*1.9f,2.08f,0),.32f,.04f,.04f),4);}F sg=.12f*(1-q.x*q.x/3.6f);U(cap(q,v3(-1.9f,2.06f,0),v3(1.9f,2.06f,0),.012f,.012f)+0*sg,4);
  for(int i=0;i<2;i++){V b=P_(q,-.95f+i*1.9f,1.45f-sg,.06f*sinf(q.x*5+i)+.05f*sinf(q.y*4));U(box(b,.8f-.05f*i,.58f+.06f*i,.015f),13);}}
 // 부들과 늪가 풀
 {F i=roundf(p.x/.55f),j=roundf(p.z/.55f);F r=h2(i+3,j+9);F bx=(i+(r-.5f)*.5f)*.55f,bz=(j+(h2(j,i)-.5f)*.5f)*.55f;F ee=isl(v3(bx,0,bz));if(ee>-.4f&&ee<1.6f&&r>.35f&&bz>-2){V q=P_(p,bx,-.16f,bz);F ht=.7f+.9f*r;U(cap(q,v3(0,0,0),v3(.06f*(r-.5f),ht,0),.018f,.012f),14);if(r>.7f)U(cap(q,v3(.06f*(r-.5f),ht-.05f,0),v3(.06f*(r-.5f),ht-.32f,0),.04f,.04f),15);}if(p.y<2)h.d=mn(h.d,mx(.3f,-isl(p)-.9f));}
 // 잔디 풀포기
 {F i=roundf(p.x/.7f),j=roundf(p.z/.7f);F r=h2(i+7,j+3);F bx=(i+(r-.5f)*.5f)*.7f,bz=(j+(h2(j,i)-.5f)*.5f)*.7f;if(r<.18f&&fabsf(bx)>.8f&&bz<10&&isl(v3(bx,0,bz))<-.6f){V q=P_(p,bx,0,bz);for(int k=0;k<3;k++){F an=k*2.1f+r*9;U(cap(q,v3(0,0,0),v3(cosf(an)*.12f,.22f+r,sinf(an)*.12f),.025f,.006f),16);}}}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F g=fbm(p.x*1.6f,p.z*1.6f);
 if(m==1){a.c=mix(hex(0x5f9a48),hex(0x8ec05a),g*1.15f);F e=isl(p);if(e>-.35f)a.c=mix(hex(0x6a6a40),hex(0x4a5a38),g);if(h2(floorf(p.x*8),floorf(p.z*8))>.96f&&e<-1)a.c=hex(0xf8f0d0);}
 if(m==2)a.c=mix(hex(0xc8c0b0),hex(0xe0d8c8),noi(p.x*4,p.z*4));
 if(m==3){a.c=hex(0xf4ead2);F y=p.y;if(y<.9f)a.c=hex(0xd8c8b0);if(n.z<-.5f&&y<5.6f&&fabsf(rep(y,.28f))<.018f)a.c=hex(0xe8dcc0);}
 if(m==4)a.c=hex(0xfbf8f0);if(m==5){a.c=mix(hex(0xa8483a),hex(0xc85a44),noi(p.x*2,p.y*2));if(fabsf(rep(p.y*1.7f+fabsf(p.z),.32f))<.035f)a.c=hex(0x7a3028);}
 if(m==8){V q=P_(p,0,0,HZ);a.c=hex(0xffd690);a.e=1.1f;F lx=rep(q.x,1.9f);if(fabsf(q.x)<.7f&&q.y<2.9f&&q.z<-3.9f){
#ifdef DOORA
  a.c=hex(0xffe2a8);a.e=2.2f;return a;   // 문 너머: 따뜻한 빛이 가득한 집 안
#endif
  a.c=hex(0x3a6a50);a.e=0;if(fabsf(q.x-.35f)<.06f&&fabsf(q.y-1.4f)<.06f)a.c=hex(0xe8c860);}
  else{if(fabsf(lx)<.03f||fabsf(rep(q.y-1.75f,3.0f))<.03f)a.e=0,a.c=hex(0xfbf8f0);F cu=(fabsf(lx)>.26f)*(.55f+.45f*sinf(lx*40)*.5f);if(cu>0)a.c=hex(0xfff2e0),a.e=.75f;if(q.y>4.2f)a.e*=.75f;}}
 if(m==6)a.c=mix(hex(0xb8b0a8),hex(0xd0c8b8),noi(p.x*2,p.y*2));if(m==7)a.c=mix(hex(0x5a6478),hex(0x6a7488),noi(p.x*3,p.y*3));if(m==9)a.c=hex(0x9a7a48);
 if(m==10)a.c=hex(0x7a5a38);if(m==11){F t=noi3(mul(p,9));a.c=t>.62f?hex(0xfff070):t>.3f?hex(0xffd21e):hex(0xe8a812);if(noi3(mul(p,5.3f))>.78f)a.c=hex(0x7aa040);a.flat=.35f;}
 if(m==12){F r=h3(floorf(p.x*7),floorf(p.y*7),floorf(p.z*7));a.c=r>.75f?hex(0xffffff):r>.5f?hex(0xf8a8c0):r>.3f?hex(0xffe070):hex(0x5a9a48);a.flat=.3f;}
 if(m==13){a.c=hex(0xffffff);a.flat=.25f;}if(m==14)a.c=hex(0x7a8a48);if(m==15)a.c=hex(0x6a4028);if(m==16)a.c=hex(0x7ab050);if(m==19){a.c=hex(0x3a6a50);if(fabsf(rep(p.y,.5f))<.03f)a.c=hex(0x2a5040);}if(m==18){a.c=mix(hex(0x3a5a48),hex(0x4a6a50),noi(p.x,p.y));a.flat=.5f;}if(m==17){a.c=leafc(p,n,0x2a5a30,0x3f7a3a,0x5f9a44,0x8ab850);a.flat=.2f;}
 if(m==20){a.c=mix(hex(0x2a4a48),hex(0x3a5a50),noi(p.x*2,p.z*2));a.r=.55f;}
 return a;}
static V sky(V d){F y=mx(d.y,0);V c=mix(mul(hex(0xfff0d0),1.05f),mul(hex(0x8ab8e8),.85f),cl(powf(y,.7f)*2.0f,0,1));F s=mx(dot(d,S.key),0);
 F cl_=fbm(d.x*2.4f/(d.y+.25f),d.y*9+2);c=mix(c,mul(hex(0xfffaf0),1.08f),.75f*sst(.52f,.64f,cl_)*sst(.02f,.12f,d.y));return c;}
