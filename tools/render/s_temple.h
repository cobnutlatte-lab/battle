// 백악사 3판(대웅전 레퍼런스): 낮, 자갈 마당 정면에서 올려다본 대웅전.
// 돌 석축과 가운데 돌계단, 양옆 흰 석등, 붉은 기둥과 청록 꽃살문, 빽빽한 단청 공포, 검은 바탕 금색 현판,
// 끝이 들린 넓은 회색 기와지붕, 왼쪽 뒤 작은 전각, 뒤로 짙은 숲 산
// 바닥 y=0, 석축 앞면 z=10(높이 1.4), 법당 앞 기둥 z=12.6
static void setup(){S.cam=v3(-1.0f,1.55f,-6.0f);S.f=430;S.hy=258;S.cx=360;S.key=norm(v3(.55f,.62f,-.55f));S.keyc=mul(hex(0xfff4e0),2.8f);S.amb=mul(hex(0xbcd4ff),.95f);S.ground=mul(hex(0xd8d4c8),.35f);S.fog=mul(hex(0xdde8f4),.6f);S.fogd=.008f;S.fogh=0;S.fogb=0;S.shaft=0;S.glow=.0004f;S.exp=.95f;S.maxd=90;S.nl=0;}
static F roofY(V q){F dz=fabsf(q.z),ax=fabsf(q.x);F s0=mx(dz,(ax-6.2f)*.9f);F e=mx(s0-2.4f,0);return 10.0f-.92f*s0+.5f*e*e+.05f*mx(ax-7.5f,0)*mx(ax-7.5f,0);}   // 사방으로 내려오는 지붕, 끝으로 갈수록 휘어 들림
static H map(V p){H h={1e9,0};F ax=fabsf(p.x);
 U(p.y,1);
 // 석축(돌을 쌓은 단)과 가운데 계단
 {F wall=box(P_(p,0,.7f,13.5f),11.5f,.7f,3.5f);F cut=box(P_(p,0,.7f,9.6f),1.35f,1.0f,.6f);U(mx(wall,-cut),2);
  for(int i=0;i<5;i++)U(box(P_(p,0,.14f*i+.07f,9.7f+.22f*i),1.3f,.07f+.14f*i,.11f),3);
  U(box(P_(p,-1.45f,.85f,9.95f),.14f,.85f,.6f),3);U(box(P_(p,1.45f,.85f,9.95f),.14f,.85f,.6f),3);}
 // 석등 둘(계단 양옆 마당)
 for(int s=-1;s<=1;s+=2){V q=P_(p,s*3.0f,0,8.6f);U(box(P_(q,0,.18f,0),.45f,.18f,.45f),4);U(cyl(P_(q,0,.75f,0),.12f,.42f),4);U(box(P_(q,0,1.3f,0),.32f,.15f,.32f)-.03f,4);U(box(P_(q,0,1.62f,0),.26f,.18f,.26f),4);U(box(P_(q,0,1.92f,0),.42f,.08f,.42f)-.04f,4);U(sph(P_(q,0,2.12f,0),.13f),4);U(box(P_(q,0,1.62f,-.26f),.12f,.1f,.02f),5);}
 // 작은 향나무 두 그루
 for(int s=-1;s<=1;s+=2)U(ell(P_(p,s*5.6f,.55f,8.9f),.75f,.6f,.7f)+.12f*fbm3(mul(p,3.f)),6);
 // 법당 몸체
 {V q=ry(P_(p,0,1.4f,15.5f),0.f);F aq=fabsf(q.x);
  U(box(P_(q,0,.2f,0),8.4f,.2f,3.3f),3);
  F cx=repl(q.x,3.0f,-2,2);U(cyl(v3(cx,q.y-2.2f,q.z+2.9f),.24f,2.0f),7);
  U(box(P_(q,0,2.15f,-2.75f),7.2f,1.95f,.08f),8);U(box(P_(q,0,2.1f,-2.55f),1.3f,1.9f,.3f),9);
  U(box(P_(q,0,4.2f,-2.82f),7.4f,.12f,.12f),9);U(box(P_(q,0,4.75f,-2.9f),7.7f,.42f,.3f),10);U(box(P_(q,0,5.4f,-3.15f),8.2f,.3f,.55f),11);U(box(P_(q,0,5.9f,-3.4f),8.7f,.25f,.7f),10);
  U(box(P_(q,0,4.75f,-3.25f),1.3f,.42f,.06f),12);
  F ry0=roofY(q);F d=mx(mx(q.y-ry0+1.4f,ry0-1.4f-.55f-q.y)*.55f,mx(aq-10.6f,fabsf(q.z)-4.6f));U(d,13);U(box(P_(q,0,8.62f,0),5.6f,.14f,.16f),14);
  for(int s=-1;s<=1;s+=2)U(ell(P_(q,s*5.6f,8.8f,0),.22f,.32f,.18f),14);}
 // 왼쪽 뒤 작은 전각(지붕 일부만 보임)
 {V q=ry(P_(p,-14.5f,0,17.0f),.35f);U(box(P_(q,0,1.6f,0),3.6f,1.6f,2.2f),8);F ry0=5.3f-.75f*fabsf(q.z)+.08f*mx(fabsf(q.x)-3,0)*mx(fabsf(q.x)-3,0);U(mx(mx(q.y-ry0,ry0-.4f-q.y)*.55f,mx(fabsf(q.x)-5.2f,fabsf(q.z)-3.4f)),13);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){a.c=hex(0xa8a296);F g=h2(floorf(p.x*14),floorf(p.z*14));if(g>.8f)a.c=hex(0x8e887c);else if(g<.12f)a.c=hex(0xbcb6aa);if(fabsf(p.x)<1.3f&&p.z<9.6f&&p.z>-2)a.c=hex(0x9c968a);}
 if(m==2){F r=floorf(p.y/.28f);F x=p.x+h1(r)*1.3f;F c=fr(x/1.1f);a.c=hex(0xaaa69a);F t=h2(floorf(x/1.1f),r);if(t>.7f)a.c=hex(0x9a9488);else if(t<.25f)a.c=hex(0xbcb8ac);if(c<.06f||fr(p.y/.28f)<.12f)a.c=hex(0x6e6a62);}
 if(m==3)a.c=hex(0xd4d0c6);if(m==4)a.c=hex(0xeeeae2);if(m==5){a.c=hex(0x3a3630);}
 if(m==6)a.c=leafc(p,n,0x1f4a2a,0x2f6a34,0x4a8a3c,0x6aa84a);
 if(m==7)a.c=hex(0xb03a2a);
 if(m==8){F bx=fr((p.x+.75f)/1.5f);a.c=hex(0x48b0a0);if(fabsf(rep(p.x*3,.5f))<.07f||fabsf(rep(p.y*3,.5f))<.07f||fabsf(rep((p.x+p.y)*3,.7f))<.05f)a.c=hex(0x2a7a6e);if(bx<.07f||bx>.93f||p.y<2.1f||p.y>3.95f)a.c=hex(0x7a4632);}
 if(m==9)a.c=hex(0x2a1e1a);
 if(m==10){F k=fr(p.x*1.6f);a.c=hex(0x2f8a6a);if(k<.18f)a.c=hex(0x2f5fc8);else if(k>.82f)a.c=hex(0x30c0a0);if(fabsf(rep(p.y,.3f))<.04f)a.c=hex(0xffd23a);if(fabsf(rep(p.x,1.2f))<.08f)a.c=hex(0xe84a5a);}
 if(m==11){F k=fr(p.x*2.4f);a.c=k<.5f?hex(0x2a9a72):hex(0x3a6ad8);if(k>.42f&&k<.5f)a.c=hex(0xffffff);if(fabsf(rep(p.x,.6f))<.06f)a.c=hex(0xe84a5a);if(n.y<-.3f)a.c=hex(0x1f6a52);}
 if(m==12){a.c=hex(0x151216);if(fabsf(p.y-1.4f-4.75f)<.22f&&fabsf(p.x)<1.0f&&fabsf(rep(p.x,.66f))<.24f&&fbm(p.x*14,p.y*14)>.42f)a.c=hex(0xffd04a);}
 if(m==13){a.c=hex(0x5c6070);F t=fr(p.x*2.6f);if(t<.25f)a.c=hex(0x484c5c);if(n.y<-.25f){a.c=hex(0x2a8a6a);if(fr(p.x*1.4f)<.3f)a.c=hex(0x3a5ac0);}}
 if(m==14)a.c=hex(0x42465a);
 return a;}
// 하늘과 뒤 숲 산(짙은 나무 덩어리, 위로 갈수록 연하게)
static V sky(V d){F hor=d.y,az=atan2f(d.x,d.z);F mh=.20f+.10f*fbm(az*2.2f,.7f)+.035f*fbm(az*14,2.1f);
 if(hor<mh){F t=fbm(az*28,hor*40),u=fbm(az*70,hor*90);V c=t>.6f?hex(0x4a8a42):t>.44f?hex(0x2f6a36):hex(0x1f4a2c);if(u>.66f)c=hex(0x6aa852);if(hor>mh-.02f&&u>.5f)c=hex(0x5a9a4a);return mix(c,hex(0xc8dce8),cl((hor-.05f)*.8f,0,.25f));}
 V c=mix(hex(0xe8f2ff),hex(0x5a9ae8),cl(hor*1.6f,0,1));F q=fbm(d.x/(d.y+.3f)*1.4f+2,d.z/(d.y+.3f)*1.4f);return mix(mul(c,1.15f),v3(1.8f,1.8f,1.85f),sst(.55f,.65f,q)*cl((hor-mh)*5,0,1));}
