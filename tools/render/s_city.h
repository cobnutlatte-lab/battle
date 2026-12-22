// 밤의 옥상: 물탱크, 실외기, 난간 너머 불 켜진 빌딩숲과 큰 달
static void setup(){S.cam=v3(0,1.9f,-4);S.f=430;S.hy=212;S.cx=360;S.key=norm(v3(-.45f,.62f,.30f));S.keyc=mul(hex(0xbfd0ff),1.9f);S.amb=mul(hex(0x5a50d8),.50f);S.ground=mul(hex(0xff5fa0),.22f);S.fog=mul(hex(0x7a48d8),.62f);S.fogd=.0095f;S.fogh=.3f;S.fogb=.15f;S.glow=.004f;S.exp=1.25f;S.maxd=170;
 LT a[]={{{4.6f,3.5f,4.6f},mul(hex(0xff4f9a),13),2.4f,0},{{-3.55f,2.35f,5.5f},mul(hex(0xffc25a),10),1.8f,1},{{0,-6,26},mul(hex(0xff8a4a),30),12,0}};S.nl=3;memcpy(S.l,a,sizeof a);}
static H map(V p){H h={1e9,0};
 if(p.z<13){U(box(P_(p,0,-3,3),7.6f,3,6),1);F ez=p.z-8.75f;U(box(P_(p,0,.22f,8.8f),7.6f,.22f,.16f),2);U(box(P_(p,0,1.25f,8.8f),7.6f,.035f,.035f),3);U(box(P_(p,0,.85f,8.8f),7.6f,.02f,.02f),3);U(box(v3(rep(p.x,1.3f),p.y-.75f,ez-.05f),.03f,.5f,.03f)+(fabsf(p.x)>7.6f?9:0),3);
 // 옥탑방
 {V q=P_(p,-5.4f,0,6.0f);U(box(P_(q,0,1.5f,0),1.65f,1.5f,1.7f),4);U(box(P_(q,0,3.08f,0),1.85f,.10f,1.9f),2);U(box(P_(q,1.65f,1.0f,-.5f),.05f,.95f,.45f),5);U(box(P_(q,1.75f,2.35f,-.5f),.12f,.06f,.12f),11);U(box(P_(q,.2f,1.75f,-1.7f),.55f,.42f,.05f),12);
  V t=P_(q,-.3f,3.2f,.1f);U(cyl(P_(t,0,1.5f,0),.85f,.8f),6);U(mx(sqrtf(t.x*t.x+t.z*t.z)-.95f+(t.y-2.3f)*1.2f,mx(2.3f-t.y,t.y-3.1f))*.6f,2);for(int a=-1;a<=1;a+=2)for(int b=-1;b<=1;b+=2)U(box(P_(t,a*.6f,.4f,b*.6f),.05f,.45f,.05f),3);U(cap(q,v3(1.2f,3.1f,1),v3(1.2f,5.4f,1),.025f,.02f),3);for(int i=0;i<4;i++)U(cap(q,v3(.8f+.07f*i,4.3f+.3f*i,1),v3(1.6f-.07f*i,4.3f+.3f*i,1),.018f,.018f),3);}
 // 실외기와 배관
 for(int i=0;i<2;i++){V q=P_(p,4.3f+i*1.35f,.5f,6.6f-i*.3f);F d=box(q,.52f,.42f,.32f)-.02f;F r=sqrtf(q.x*q.x+q.y*q.y);d=mx(d,-mx(r-.31f,fabsf(q.z+.34f)-.06f));U(d,7);U(mx(box(P_(q,0,0,-.31f),.30f,.30f,.012f),mx(r-.30f,-(fabsf(rep(r,.09f))-.018f))),3);U(box(P_(q,0,-.46f,0),.4f,.05f,.28f),3);}
 U(cap(p,v3(2.5f,.12f,8.3f),v3(7,.12f,7.9f),.07f,.07f),7);U(cap(p,v3(2.5f,.12f,8.3f),v3(2.5f,.9f,8.3f),.07f,.07f),7);U(sph(P_(p,2.5f,1,8.3f),.14f),7);
 // 간판
 {V q=ry(P_(p,5.6f,3.4f,5.6f),-.35f);U(box(q,1.2f,.72f,.09f),13);U(box(P_(q,0,0,.03f),1.3f,.82f,.06f),3);for(int a=-1;a<=1;a+=2)U(box(P_(q,a*.8f,-2,.15f),.045f,1.5f,.045f),3);}
 U(box(ry(P_(p,-2.9f,.22f,3.3f),.4f),.33f,.22f,.25f),8);U(box(ry(P_(p,3.7f,.25f,3.4f),-.5f),.3f,.25f,.3f),9);U(box(ry(P_(p,3.75f,.68f,3.45f),.2f),.22f,.18f,.22f),8);
 }
 // 빌딩숲
 {F c=8.5f,I=roundf(p.x/c),J=roundf((p.z-20)/c);F best=1e9;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){F i=I+a,j=J+b;if(j<0||j>12)continue;F r=h2(i,j+5),r2=h2(j,i+7);F top=-7+r*8.5f+j*1.15f+(r2>.80f?6:0);if(fabsf(i)<1.5f&&j<5)top=-7+r*4.5f;V q=P_(p,i*c+(r2-.5f)*2.4f,0,20+j*c);F w=2.4f+r2*1.1f;F d=box(P_(q,0,top-20,0),w,20,2.6f+r*.7f);if(r>.45f)d=mn(d,box(P_(q,.3f,top+.8f,0),w*.55f,.8f,1.5f));if(r2>.6f)d=mn(d,box(P_(q,0,top+2.6f,0),.06f,2.2f,.06f));best=mn(best,d);}U(best*.9f,10);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){a.c=mix(hex(0x4a4a86),hex(0x6464a4),fbm(p.x*1.5f,p.z*1.5f)*1.1f);if(mn(fabsf(rep(p.x,1.9f)),fabsf(rep(p.z,1.9f)))<.03f)a.c=mul(a.c,.55f);F w=fbm(p.x*.7f+4,p.z*.9f);a.r=.45f*sst(.50f,.60f,w);if(a.r>.1f)a.c=mul(a.c,.6f);}
 if(m==2)a.c=hex(0x8078b8);if(m==3)a.c=hex(0x3a3a6a);if(m==4){a.c=hex(0xb06a7a);if(fabsf(rep(p.y,.2f))<.015f||fabsf(rep(p.z+p.x+(fr(p.y/.4f)>.5f?.25f:0),.5f))<.015f)a.c=mul(a.c,.68f);}if(m==5)a.c=hex(0x3f9aa8);if(m==6){a.c=hex(0x4a8ad0);if(fabsf(rep(p.y,.5f))<.04f)a.c=hex(0x2a5a9a);}if(m==7)a.c=hex(0xb8bcd8);if(m==8)a.c=hex(0xd0843f);if(m==9)a.c=hex(0x4a9a86);
 if(m==11){a.c=hex(0xffe09a);a.e=5;}if(m==12){a.c=hex(0xffd070);a.e=(fabsf(p.x+5.2f)<.04f||fabsf(p.y-1.75f)<.03f)?.1f:1.8f;}
 if(m==13){V q=ry(P_(p,5.6f,3.4f,5.6f),-.35f);F u=fabsf(q.x),v=q.y;a.c=hex(0xff4f9a);a.e=1.3f;F r=sqrtf(q.x*q.x+v*v);if(r<.45f&&r>.33f){a.c=hex(0xfff2c0);a.e=3;}if(fabsf(v)<.05f&&r<.33f&&r>.12f){a.c=hex(0xfff2c0);a.e=3;}if(r<.12f){a.c=hex(0xfff2c0);a.e=3;}if(u>1.08f||fabsf(v)>.62f){a.c=hex(0x6ff0ff);a.e=2.4f;}}
 if(m==10){F id=roundf(p.x/8.5f)*7+roundf((p.z-20)/8.5f);F r=h1(id);int c[]={0x4a48a0,0x6a4aa8,0x3a5aa8,0x7a4a90};a.c=hex(c[(int)(r*3.99f)]);if(fabsf(n.y)<.5f){F u=fabsf(n.z)>.5f?p.x:p.z;F s=.62f,t=.78f;F fu=rep(u,s),fv=rep(p.y,t);if(fabsf(fu)<.2f&&fabsf(fv)<.24f){F k=h3(roundf(u/s),roundf(p.y/t),id);if(k>.56f){a.c=hex(k>.93f?0x8af4ff:k>.86f?0xff9ad0:0xffcf70);a.e=1.25f;}else a.c=hex(0x262458);}}}
 return a;}
static V sky(V d){V m=norm(v3(-.13f,.27f,.95f));F q=dot(d,m);V c=mix(mul(hex(0xf070b8),.75f),mul(hex(0x2a2a90),.55f),cl(d.y*2.5f+.05f,0,1));if(q>.9945f){F cr=noi(d.x*38,d.y*38);return mul(mix(hex(0xfff6d8),hex(0xf0d8b8),sst(.55f,.65f,cr)),1.35f);}c=add(c,mul(hex(0xffd8f0),.35f*powf(mx(q,0),60)));F f=fbm(d.x*4/(d.y+.3f),d.y*15);c=mix(c,mul(hex(0x9a5ad8),.65f),.7f*sst(.50f,.60f,f));V g=v3(floorf(d.x*210),floorf(d.y*210),0);if(d.y>.12f&&h2(g.x,g.y)>.9965f&&f<.5f)c=add(c,v3(.9f,.9f,.9f));return c;}
