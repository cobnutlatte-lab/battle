// 대나무 숲 사이로 보이는 저택: 등불, 이끼 낀 돌길, 숲을 뚫고 드는 빛
static void setup(){S.cam=v3(0,1.55f,-4);S.f=470;S.hy=232;S.cx=360;S.key=norm(v3(-.42f,.80f,-.30f));S.keyc=mul(hex(0xfff0b0),5.2f);S.amb=mul(hex(0x3aa07a),.46f);S.ground=mul(hex(0x9ac24a),.10f);S.fog=mul(hex(0x7fd0a0),.62f);S.glow=.004f;S.fogd=.0155f;S.fogh=.35f;S.fogb=.35f;S.shaft=.55f;S.shaftc=mul(hex(0xeaffa0),.9f);S.exp=1.05f;S.sat=1.1f;S.maxd=90;S.k=44;
 LT a[]={{{-2.5f,2.35f,8.1f},mul(hex(0xff8a3a),7),1.8f,0},{{2.5f,2.35f,8.1f},mul(hex(0xff8a3a),7),1.8f,0},{{-1.9f,.95f,1.9f},mul(hex(0xffa84a),5),1.3f,0},{{0,2.2f,12.2f},mul(hex(0xffb85a),8),2.4f,0}};S.nl=4;memcpy(S.l,a,sizeof a);}
static F bend(F x,F w){F t=fabsf(x)/w;return .42f*t*t*t;}
static F roof(V p,F w,F dz,F ht){F y=p.y-bend(p.x,w)-bend(p.z,dz)*.5f;F k=cl(y/ht,0,1);F ex=fabsf(p.x)-mixf(w,w*.62f,k),ez=fabsf(p.z)-mixf(dz,.12f,k);F d=mx(mx(ex*.8f,ez*(ht/sqrtf(ht*ht+dz*dz))),fabsf(y-ht*.5f)-ht*.5f);return d*.75f;}
static H map(V p){H h={1e9,0};F path=fabsf(p.x-.25f*sinf(p.z*.35f))-1.15f;F g=.22f*fbm(p.x*.7f,p.z*.7f)*sst(0,1.2f,path);U((p.y-g)*.8f,1);
 // 디딤돌
 {F iz=roundf(p.z/1.05f);V q=v3(p.x-.25f*sinf(iz*1.05f*.35f)-(h1(iz)-.5f)*.5f,p.y-.03f,p.z-iz*1.05f);if(p.z<8.5f)U(cyl(q,.42f+h1(iz+9)*.12f,.045f)-.02f,2);}
 // 저택
 V m=P_(p,0,0,14);U(box(P_(m,0,.25f,0),6.6f,.25f,3.4f),3);for(int i=0;i<2;i++)U(box(P_(m,0,.1f+i*.12f,-3.75f+i*.3f),1.5f,.1f+i*.05f,.3f),3);
 F wall=box(P_(m,0,2,.2f),5.6f,1.55f,2.3f);{V q=v3(repl(m.x,1.6f,-3,3),p.y-1.9f,m.z+2.1f);wall=mx(wall,-box(q,.62f,1.05f,.18f));}U(wall,4);
 {V q=v3(repl(m.x,1.6f,-4,3)-.8f,p.y-2,m.z+2.95f);U(cyl(q,.13f,1.6f),5);}U(box(P_(m,0,3.55f,-2.95f),6.1f,.14f,.14f),5);U(mx(box(P_(m,0,.98f,-3.2f),6.4f,.05f,.05f),-(fabsf(m.x)-1.4f)),5);{V q=v3(rep(m.x,.4f),p.y-.75f,m.z+3.2f);if(fabsf(m.x)>1.4f&&fabsf(m.x)<6.4f)U(box(q,.035f,.25f,.035f),5);else U(mx(box(q,.035f,.25f,.035f),mx(fabsf(m.x)-6.4f,1.4f-fabsf(m.x))),5);}
 U(roof(P_(m,0,3.75f,0),7.6f,4.3f,1.9f),6);U(box(P_(m,0,5.9f,.2f),3.1f,.75f,1.3f),4);U(roof(P_(m,0,6.6f,0),4.5f,2.6f,1.5f),6);U(box(P_(m,0,5.62f,0),4.7f,.12f,.14f),7);U(box(P_(m,0,8.1f,0),2.8f,.13f,.15f),7);
 // 등불
 for(int s=-1;s<=1;s+=2){V q=P_(p,s*2.5f,2.35f,8.1f);U(cyl(P_(p,s*3.0f,1.6f,8.1f),.07f,1.6f),5);U(box(P_(p,s*2.72f,3.1f,8.1f),.36f,.05f,.05f),5);U(ell(q,.27f,.34f,.27f),10);U(cyl(P_(q,0,.36f,0),.14f,.05f),5);U(cyl(P_(q,0,-.36f,0),.14f,.05f),5);}
 // 돌등
 {V q=P_(p,-1.9f,0,1.9f);U(cyl(P_(q,0,.3f,0),.13f,.3f),3);U(box(P_(q,0,.66f,0),.3f,.06f,.3f),3);U(mx(box(P_(q,0,.92f,0),.21f,.2f,.21f),-box(P_(q,0,.92f,0),.12f,.12f,.5f)),3);U(box(P_(q,0,.92f,0),.1f,.1f,.1f),10);{F k=cl((p.y-1.12f)/.3f,0,1);U(mx(box(P_(q,0,1.27f,0),mixf(.44f,.05f,k),.15f,mixf(.44f,.05f,k)),0)*.6f,3);}}
 // 대나무: 칸마다 하나, 길과 집 앞은 비움
 F c=1.25f;F ix=roundf(p.x/c),iz=roundf(p.z/c);F best=1e9;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){F i=ix+a,j=iz+b,r1=h2(i,j),r2=h2(i+31,j),r3=h2(i,j+57);F bx=(i+(r1-.5f)*.7f)*c,bz=(j+(r2-.5f)*.7f)*c;F lim=bz<7.5f?2.3f+bz*.24f:bz<18.5f?7.9f:0;if(fabsf(bx)<lim||bz<-1.5f||r3<.18f)continue;F ln=(r2-.5f)*.09f;F dx=p.x-bx-ln*p.y,dz=p.z-bz-(r1-.5f)*.06f*p.y;F rr=.085f+.05f*r3;F nd=fabsf(rep(p.y+r1*2,.72f));F d=sqrtf(dx*dx+dz*dz)-rr-.016f*sst(.05f,.0f,nd);best=mn(best,d);}U(best*.85f,8);
 // 잎 뭉치
 {F y=p.y-6.4f-1.5f*noi(p.x*.5f,p.z*.5f);F lim=p.z<8?1.7f:p.z<19?6.5f:-1;F d=fabsf(y)-1.6f;F n=fbm3(mul(p,1.6f));d=mx(d*.5f,(.52f-n-.10f*sst(.4f,.8f,noi3(mul(p,5.f))))*.62f);d=mx(d,(lim-fabsf(p.x))*.6f);U(d*.8f,9);}
 // 풀과 이끼 돌
 {F i=roundf(p.x/.9f),j=roundf(p.z/.9f);F r=h2(i+7,j+3);F bx=(i+(r-.5f)*.5f)*.9f,bz=(j+(h2(j,i)-.5f)*.5f)*.9f;if(fabsf(bx)>1.7f&&bz<9.5f){if(r>.72f)U(ell(P_(p,bx,.08f,bz),.32f*r,.24f*r,.28f*r),3);else if(r<.45f){V q=P_(p,bx,.0f,bz);for(int k=0;k<4;k++){F an=k*1.7f+r*9;U(cap(q,v3(0,0,0),v3(cosf(an)*.2f,.42f+r*.3f,sinf(an)*.2f),.035f,.008f),11);}}}if(p.y<1.2f&&fabsf(p.x)>1.2f)h.d=mn(h.d,.35f);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};if(m==1){F path=fabsf(p.x-.25f*sinf(p.z*.35f))-1.15f;F g=fbm(p.x*2,p.z*2);a.c=mix(hex(0x3f7a3e),hex(0x6fae4a),g*1.1f);a.c=mix(mix(hex(0x8a7a4e),hex(0xa89a62),g),a.c,sst(-.25f,.2f,path+g*.5f-.25f));if(h2(floorf(p.x*9),floorf(p.z*9))>.93f)a.c=mul(a.c,1.35f);}
 if(m==2||m==3){a.c=mix(hex(0x8d9a8c),hex(0xaeb8a0),noi(p.x*5,p.z*5));if(n.y>.5f&&fbm(p.x*3,p.z*3)>.5f)a.c=hex(0x6d9a4e);}
 if(m==4){a.c=hex(0xf0dfb8);F X=p.x,ry_=p.y-1.9f;F q=repl(X,1.6f,-3,3);F zz=p.z-14;if(zz>-2.09f&&zz<-1.8f&&fabsf(q)<.63f&&fabsf(ry_)<1.06f){if(fabsf(X)<.8f){a.c=hex(0x6a2f22);if(fabsf(q)<.03f)a.c=hex(0xd8a84a);}else if(fabsf(rep(q,.31f))<.028f||fabsf(rep(ry_,.35f))<.028f)a.c=hex(0x5a2a1c);else{a.c=hex(0xffd684);a.e=1.4f;}}if(p.y>5.2f&&fabsf(rep(X,.9f))>.09f&&fabsf(p.y-5.9f)<.42f&&n.z<-.5f){a.c=hex(0xffd684);a.e=1.2f;if(fabsf(rep(X,.3f))<.03f)a.e=0,a.c=hex(0x5a2a1c);}}
 if(m==5)a.c=hex(0x9a3a28);if(m==6){F u=fabsf(rep(p.x,.34f));a.c=mix(hex(0x1f3f52),hex(0x3f6f80),sst(.02f,.16f,u));if(fabsf(rep(p.z*1.3f+p.y,.45f))<.03f)a.c=mul(a.c,.7f);if(n.y<-.2f)a.c=hex(0x8a4a2c);}if(m==7)a.c=hex(0x15303f);
 if(m==8){F r=h2(roundf(p.x/1.25f),roundf(p.z/1.25f));a.c=mix(hex(0x3f8f4a),hex(0x8fc04e),r);F nd=fabsf(rep(p.y+h2(roundf(p.x/1.25f),roundf(p.z/1.25f))*2,.72f));if(nd<.03f)a.c=hex(0xd8e89a);}
 if(m==9){a.c=leafc(p,n,0x1f4a30,0x3f8a3a,0x7ab84a,0xb8e070);a.flat=.25f;}if(m==10){a.c=hex(0xff8a48);a.e=2.6f;if(fabsf(rep(p.y,.14f))<.02f)a.e=1.4f;}if(m==11)a.c=hex(0x7fc04a);return a;}
static V sky(V d){F s=mx(dot(d,S.key),0);return add(mix(mul(hex(0xbdf0b0),.8f),mul(hex(0x4fb08a),.7f),cl(d.y*1.6f,0,1)),mul(hex(0xfff2b0),powf(s,8)*.8f));}
