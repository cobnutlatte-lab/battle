// 심해: 가라앉은 도시. 기울어진 빌딩, 머리 위를 지나는 고래, 물고기 떼, 수면에서 내려오는 빛줄기
static void setup(){S.cam=v3(0,1.3f,-4);S.f=410;S.hy=250;S.cx=360;S.key=norm(v3(.16f,1,.30f));S.keyc=mul(hex(0xc8f6ff),1.8f);S.amb=mul(hex(0x2a6ad0),.60f);S.ground=mul(hex(0x7ad8ff),.10f);S.fog=mul(hex(0x1a5ab8),.62f);S.fogd=.034f;S.fogh=.25f;S.fogb=0;S.shaft=1.1f;S.shaftc=mul(hex(0xa0ecff),.55f);S.glow=.003f;S.exp=1.1f;S.maxd=80;S.cel=3;
 LT a[]={{{-4.6f,2.2f,9.5f},mul(hex(0xff6ac8),4),1.5f,0},{{5.2f,3.4f,11},mul(hex(0x5affe8),4),1.6f,0}};S.nl=2;memcpy(S.l,a,sizeof a);}
static F whale(V q){F d=ell(q,3.3f,1.15f,1.25f);d=smin(d,ell(P_(q,-2.3f,-.25f,0),1.55f,.95f,1.05f),.5f);d=smin(d,cap(q,v3(1.6f,.1f,0),v3(5.4f,.55f,0),.72f,.16f),.6f);V t=P_(q,5.75f,.62f,0);F tl=mn(ell(ry(P_(t,.25f,0,.75f),.55f),.62f,.08f,.42f),ell(ry(P_(t,.25f,0,-.75f),-.55f),.62f,.08f,.42f));d=smin(d,tl,.18f);
 for(int s=-1;s<=1;s+=2){V f=rz(ry(P_(q,-1.4f,-.75f,s*1.0f),s*.9f),.35f);d=smin(d,ell(P_(f,.6f,0,0),1.55f,.09f,.32f),.18f);}return smin(d,ell(P_(q,1.9f,1.05f,0),.45f,.32f,.06f),.12f);}
static F fish(V q,F s){q=mul(q,1/s);F d=ell(q,.26f,.085f,.06f);V t=P_(q,.30f,0,0);d=mn(d,mx(box(t,.07f,.09f,.012f),fabsf(t.y)-.02f-t.x*.9f));return d*s;}
static const F BL[8][6]={{-9.6f,15,2.3f,2.2f,17,.12f},{9.8f,13,2.6f,2.4f,23,-.17f},{-2.6f,29,3,2.6f,19,.05f},{11.5f,31,3.4f,3,27,-.07f},{-13,26,2.8f,3,22,.14f},{3.6f,44,4,3.6f,26,0},{-9.5f,50,4,4,21,-.10f},{20,46,4,4,24,.08f}};
static H map(V p){H h={1e9,0};F g=.35f*fbm(p.x*.3f,p.z*.3f)+.05f*noi(p.x*2,p.z*2);U((p.y-g)*.8f,1);
 // 잔해
 {F c=1.6f,i=roundf(p.x/c),j=roundf(p.z/c);F r=h2(i,j+2),r2=h2(j,i+4);if(fabsf(i*c)>2.4f&&r>.5f&&j>=0&&j<12){F k=.2f+.5f*r2*r2;V q=rz(ry(P_(p,(i+(r-.7f)*.4f)*c,k*.4f+.3f*fbm(i*c*.3f,j*c*.3f),(j+(r2-.5f)*.4f)*c),r*20),r2*2-1);U(box(q,k*1.3f,k*.55f,k)-.02f,2);}h.d=mn(h.d,mx(.7f,p.y-1.8f));}
 // 가라앉은 빌딩
 for(int i=0;i<8;i++){V q=rz(P_(p,BL[i][0],0,BL[i][1]),BL[i][5]);F hh=BL[i][4];F d=box(P_(q,0,hh*.5f-2,0),BL[i][2],hh*.5f+2,BL[i][3]);d=mx(d,(q.y-hh+1.8f*noi(q.x*.8f+q.z*.5f,i))*.7f);if(i<2){d=mx(d,-box(P_(q,0,hh*.5f,-BL[i][3]),BL[i][2]-.25f,hh*.5f-1.2f,.25f));}U(d*.85f,3);}
 // 간판 하나
 U(box(rz(P_(p,-6.9f,3.6f,13.0f),.12f),.10f,.9f,.45f),14);
 // 고래
 {V q=rz(ry(P_(p,-1.2f,8.9f,17),-.35f),.22f);F L=len(q);if(L<13)U(whale(mul(q,1/1.6f))*1.6f*.75f,12);else h.d=mn(h.d,L-12);}
 // 큰 물고기 떼(오른쪽 위로 흐름)
 {V a=v3(7.5f,2.8f,7),b=v3(5,10,17);F sd=cap(p,a,b,2.0f,2.0f);if(sd<.6f){F c=.95f;F i=roundf(p.x/c),j=roundf(p.y/c),k=roundf(p.z/c);V cc=v3(i*c,j*c,k*c);F r=h3(i,j,k);if(r>.68f&&cap(cc,a,b,2.0f,2.0f)<0){V q=P_(p,cc.x+(r-.7f)*.4f,cc.y+(h1(r*9)-.5f)*.4f,cc.z);q=rz(ry(q,.55f+(r-.5f)*.5f),-.6f+(r-.5f)*.4f);U(fish(q,.8f+r*.35f),13);}h.d=mn(h.d,.45f);}else h.d=mn(h.d,sd-.4f);}
 // 작은 물고기 떼(수면 가까이)
 {V a=v3(-6,9,13),b=v3(4,13,20);F sd=cap(p,a,b,2.0f,2.0f);if(sd<.3f){F c=.45f;F i=roundf(p.x/c),j=roundf(p.y/c),k=roundf(p.z/c);V cc=v3(i*c,j*c,k*c);F r=h3(i,j,k);if(r>.62f&&cap(cc,a,b,2.0f,2.0f)<0){V q=P_(p,cc.x,cc.y,cc.z);q=rz(ry(q,.3f),-.35f);U(fish(q,.55f),13);}h.d=mn(h.d,.2f);}else h.d=mn(h.d,sd-.2f);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};F ca=powf(1-fabsf(sinf(p.x*1.4f+2*noi(p.x*.7f,p.z*.7f)*3+p.z*.9f)),8);
 if(m==1){a.c=mix(hex(0x2c5694),hex(0x42699f),fbm(p.x*2,p.z*2));a.c=mul(a.c,1+.18f*ca);}if(m==2){a.c=mix(hex(0x2f4f8a),hex(0x46689e),noi3(mul(p,3)));if(n.y>.5f)a.c=mul(a.c,1+.6f*ca);}
 if(m==3){a.c=hex(0x2f5aa6);if(fabsf(n.y)<.5f){F u=fabsf(n.x)>fabsf(n.z)?p.z:p.x;F wu=fabsf(rep(u,.9f)),wv=fabsf(rep(p.y,1.1f));if(wu<.30f&&wv<.36f){F k=h3(roundf(u/.9f),roundf(p.y/1.1f),roundf(p.x*.1f));a.c=k>.99f?hex(0x7affe8):k>.98f?hex(0xff8ad0):hex(0x1d3c80);if(k>.98f)a.e=.9f;}}else a.c=hex(0x4a78c0);}
 if(m==4)a.c=hex(0x1a2c5a);if(m==5)a.c=hex(0x101c40);if(m==12){a.c=n.y<-.15f?hex(0x8ab8e0):mix(hex(0x203f88),hex(0x3a64ac),noi3(mul(p,2.5f)));if(n.y<-.15f&&fabsf(rep(p.y*5+p.x*.4f,.5f))<.07f)a.c=hex(0x5a86c0);}
 if(m==13){a.c=n.y<-.2f?hex(0x6a9ad0):hex(0x2a4c90);}if(m==15)a.c=n.y<-.2f?hex(0x4a70a8):hex(0x1a2e60);if(m==14){a.c=hex(0xff6ac8);a.e=1.4f;if(fabsf(rep(p.y,.35f))<.06f)a.c=hex(0xffd0f0);}return a;}
static V sky(V d){F s=mx(dot(d,S.key),0);V c=mix(mul(hex(0x1a5ab8),.62f),mul(hex(0x8af0ff),1.15f),cl(d.y*1.5f+.05f,0,1));F u=d.x/(d.y+.15f),v=d.z/(d.y+.15f);F r=fabsf(sinf(u*5+2.2f*noi(u*1.3f,v*1.3f)*3))*fabsf(sinf(v*4+1.7f*noi(v*1.1f+4,u)));c=add(c,mul(hex(0xe0ffff),.35f*sst(.08f,0,r)*cl(d.y*2,0,1)));return add(c,mul(hex(0xf0ffff),powf(s,24)*.7f));}
