// 백악사(파주 보광사 느낌) 2판: 맑은 낮, 나무 그늘 아래 정원. 비스듬히 보이는 단청 법당과 휜 기와지붕,
// 앞쪽 연못(연잎·연꽃)과 석등, 디딤돌, 산울타리, 위를 덮는 초록 나뭇잎과 분홍 꽃나무
// 바닥 y=0. 법당은 오른쪽 뒤(z≈20)에 비스듬히, 연못은 왼쪽 앞
static void setup(){S.cam=v3(0,1.5f,-4.0f);S.f=400;S.hy=250;S.cx=360;S.key=norm(v3(-.45f,.75f,-.35f));S.keyc=mul(hex(0xfff2d0),3.2f);S.amb=mul(hex(0xb8d8ff),1.05f);S.ground=mul(hex(0xb8e090),.45f);S.fog=mul(hex(0xd8ecff),.7f);S.fogd=.010f;S.fogh=0;S.fogb=0;S.shaft=.5f;S.shaftc=mul(hex(0xfff4d8),1.f);S.glow=.0005f;S.exp=.92f;S.maxd=80;S.nl=0;}
static F roofY(V q){F dz=fabsf(q.z),ax=fabsf(q.x);return 9.0f-.95f*dz+.06f*mx(ax-5.0f,0)*mx(ax-5.0f,0)+.5f*mx(dz-2.4f,0)*mx(dz-2.4f,0);}
// 나뭇잎: 덩어리 하나가 아니라 작은 잎뭉치 여러 개. 3D 격자 칸마다 공 하나(위치·크기 흔들림), 약 30% 칸은 비워 틈을 냄.
// env: 수관 전체 모양(타원). 바깥쪽 칸일수록 잎뭉치가 작아져 가장자리가 성글게 보임
static F clumps(V p,V c,V r,F cs,F seed){V q=sub(p,c);F env=ell(q,r.x,r.y,r.z);if(env>cs*1.2f)return env-cs*.6f;
 F best=1e9;for(int g=0;g<2;g++){V o=g?v3(cs*.5f,cs*.33f,cs*.5f):v3(0,0,0);V a=add(q,o);V id=v3(floorf(a.x/cs),floorf(a.y/cs),floorf(a.z/cs));F hh=h3(id.x+seed+g*13,id.y,id.z);if(hh<.3f)continue;
  V ctr=v3((id.x+.5f)*cs+(h3(id.x,id.y+5,id.z)-.5f)*cs*.3f,(id.y+.5f)*cs+(h3(id.x+7,id.y,id.z)-.5f)*cs*.3f,(id.z+.5f)*cs);V w=sub(a,ctr);
  F inside=ell(sub(ctr,o),r.x,r.y,r.z);if(inside>0)continue;F rad=cs*(.46f+.2f*hh)*cl(-inside*1.6f+.35f,.35f,1.f);best=mn(best,len(v3(w.x,w.y*1.5f,w.z))-rad);}
 if(best>cs*.6f)return mx(best,env-.05f);
 return mx(best+cs*.32f*(fbm3(mul(p,5.5f))-.45f),env-.05f);}   // 잎 가장자리를 들쭉날쭉하게
static F twist(V p,V a,V b,F r0,F r1){return cap(p,a,b,r0,r1);}
static F pond(V p){return ell(v3(p.x+3.6f,0,p.z-5.2f),3.4f,1,2.4f);}
static H map(V p){H h={1e9,0};
 {F pd=pond(p);F g=p.y+.25f*sst(.3f,-.3f,pd);U(g,1);if(pd<.5f)U(mx(p.y+.12f,pd),2);}
 {V q=v3(rep(p.x+3.6f,.55f),p.y+.11f,rep(p.z-5.2f,.55f));F jx=h2(roundf((p.x+3.6f)/.55f),roundf((p.z-5.2f)/.55f));if(pond(p)<-.2f&&jx>.35f){U(cyl(v3(q.x+.08f*(jx-.5f),q.y,q.z),.21f,.008f),3);if(jx>.86f)U(ell(v3(q.x,q.y-.07f,q.z),.08f,.07f,.08f),4);}}
 {V q=P_(p,-6.8f,0,4.4f);U(box(P_(q,0,.25f,0),.5f,.25f,.5f)-.08f,5);U(cyl(P_(q,0,.9f,0),.14f,.45f),5);U(box(P_(q,0,1.55f,0),.34f,.24f,.34f),5);U(mx(cyl(P_(q,0,1.95f,0),.62f,.1f),-cyl(P_(q,0,1.95f,0),.2f,.2f))-.03f,6);U(sph(P_(q,0,2.2f,0),.16f),6);U(box(P_(q,0,1.55f,-.33f),.15f,.13f,.03f),7);}
 {F r=1e9;V c[5]={v3(-5.2f,.2f,.6f),v3(4.8f,.15f,.4f),v3(-1.8f,.02f,1.6f),v3(1.4f,.02f,2.3f),v3(6.8f,.3f,3.4f)};F s[5]={1.3f,1.1f,.55f,.5f,1.2f};for(int i=0;i<5;i++){V q=sub(p,c[i]);r=mn(r,ell(q,s[i],s[i]*(i==2||i==3?.25f:.7f),s[i]*.8f)+.04f*fbm3(mul(p,3)));}U(r,8);}
 {F hz=11.5f+.6f*sinf(p.x*.4f);F b=ell(v3(p.x,p.y-.45f,p.z-hz),40,.6f,.7f)+.12f*fbm3(mul(p,2.2f));U(b,9);}
 {V q=ry(P_(p,5.0f,0,20.0f),.5f);F aq=fabsf(q.x);
  U(box(P_(q,0,.5f,0),7.2f,.5f,3.6f),10);
  F cx=repl(q.x,2.3f,-3,3);U(cyl(v3(cx,q.y-2.85f,q.z+2.9f),.22f,2.35f),11);U(box(P_(q,0,2.8f,.3f),6.9f,2.3f,2.4f),12);
  U(box(P_(q,0,5.4f,0),7.3f,.32f,3.05f),13);U(box(P_(q,0,5.9f,0),7.6f,.22f,3.3f),14);
  {F ry0=roofY(q);F d=mx(mx(q.y-ry0,ry0-.5f-q.y)*.55f,mx(aq-9.2f,fabsf(q.z)-3.9f));U(d,15);U(box(P_(q,0,9.02f,0),5.4f,.2f,.2f),16);}}
 // 앞의 큰 나무 둘: 휜 줄기 → 굵은 가지 → 잎뭉치 수관(참고: 줄기가 길게 서고 잎은 여러 덩어리로 겹침)
 {U(twist(p,v3(-7.2f,0,8),v3(-6.4f,4.2f,8.4f),.42f,.3f),19);U(twist(p,v3(-6.4f,4.2f,8.4f),v3(-3.4f,6.6f,7.6f),.26f,.12f),19);U(twist(p,v3(-6.4f,4.2f,8.4f),v3(-8.6f,6.8f,9.4f),.22f,.1f),19);U(twist(p,v3(-5.2f,5.4f,8.0f),v3(-1.2f,7.4f,9.2f),.14f,.06f),19);
  U(clumps(p,v3(-4.6f,7.6f,8.2f),v3(6.2f,2.4f,3.4f),.9f,1),18);
  U(twist(p,v3(8.2f,0,10),v3(7.4f,5.0f,9.6f),.4f,.28f),19);U(twist(p,v3(7.4f,5.0f,9.6f),v3(4.4f,7.2f,8.8f),.22f,.1f),19);U(twist(p,v3(7.4f,5.0f,9.6f),v3(9.6f,7.0f,10.4f),.2f,.1f),19);
  U(clumps(p,v3(6.4f,7.9f,9.6f),v3(5.0f,2.2f,3.2f),.85f,7),18);}
 {U(clumps(p,v3(-3.6f,4.4f,13.4f),v3(3.0f,1.5f,2.0f),.55f,3),20);U(twist(p,v3(-3.8f,0,13.6f),v3(-3.4f,3.6f,13.3f),.18f,.1f),19);U(twist(p,v3(-3.5f,3.0f,13.3f),v3(-5.6f,4.2f,13.8f),.09f,.05f),19);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};
 if(m==1){F g=fbm(p.x*.6f,p.z*.6f),path=fabsf(p.x-.4f*sinf(p.z*.3f))-1.3f;a.c=hex(0xbfa27a);if(path>.0f&&(p.z>8.0f||fabsf(p.x)>3.0f||g>.55f))a.c=g>.62f?hex(0x6aa848):hex(0x58963e);if(path<0&&fbm(p.x*3,p.z*3)>.6f)a.c=hex(0xc8ac84);}
 if(m==2){a.c=hex(0x2a4a5a);a.r=.55f;}if(m==3){a.c=hex(0x6ab85a);if(fbm(p.x*7,p.z*7)>.6f)a.c=hex(0x8ad06a);}if(m==4){a.c=hex(0xff7aa8);a.e=.15f;}
 if(m==5)a.c=hex(0xb8b4a8);if(m==6)a.c=hex(0x9a968c);if(m==7){a.c=hex(0xfff0b0);a.e=.6f;}
 if(m==8){a.c=hex(0x8a867e);if(n.y>.6f&&fbm(p.x*4,p.z*4)>.55f)a.c=hex(0x7aa860);}
 if(m==9)a.c=leafc(p,n,0x1f5a32,0x2f7a3a,0x4aa04a,0x7ac85a);
 if(m==10)a.c=hex(0xc8c2b4);if(m==11)a.c=hex(0xb83a2c);if(m==12){a.c=hex(0xe8c890);if(fabsf(rep(p.x*.88f+p.z*.47f,.25f))<.035f||fabsf(rep(p.y,.25f))<.035f)a.c=hex(0x8a5a32);}
 if(m==13){a.c=hex(0x2fa07a);if(fabsf(rep(p.x*.8f+p.z*.5f,.6f))<.08f)a.c=hex(0xffd23a);if(fabsf(rep(p.x*.8f+p.z*.5f,.6f)-.25f)<.06f)a.c=hex(0xe84a5a);}
 if(m==14){a.c=hex(0x2f6fd8);if(fabsf(rep(p.x+p.z,.4f))<.07f)a.c=hex(0x30c0a0);}
 if(m==15){a.c=hex(0x4a5068);if(fabsf(rep(p.x*.88f+p.z*.47f,.32f))<.05f)a.c=hex(0x363b52);if(n.y<-.2f)a.c=hex(0x2f8a6a);}if(m==16)a.c=hex(0x363b52);
 if(m==17)a.c=leafc(p,n,0x2a5a46,0x3a7a54,0x5a9a62,0x7ab870);if(m==21)a.c=hex(0x4a5a52);
 if(m==18){F t=h3(floorf(p.x/.9f),floorf(p.y/.9f),floorf(p.z/.9f));F u=n.y*.8f+(t-.5f)*.7f+(noi3(mul(p,6))-.5f)*.5f;a.c=u<-.35f?hex(0x2f6a34):u<.0f?hex(0x4f9a3a):u<.35f?hex(0x7cc844):hex(0xc8ec6a);a.flat=.45f;a.e=.28f;}   // 잎은 햇빛이 비쳐 보이게 살짝 스스로 밝힘(0.3 미만이라 깜빡임 대상은 아님)
 if(m==19){F b=fbm(p.y*2.2f,atan2f(p.z,p.x)*6+p.x*3);a.c=b>.6f?hex(0xa86a3a):b>.42f?hex(0x6a4428):hex(0x3e2a1e);if(n.x>.3f&&b>.5f)a.c=hex(0xc8884a);}
 if(m==20)a.c=leafc(p,n,0xc8608a,0xe888b0,0xffb0cc,0xffe0ec);
 return a;}
static V sky(V d){F hor=d.y;F az=atan2f(d.x,d.z);F fh=.05f+.10f*fbm(az*5,1.3f)+.05f*fbm(az*19,4.1f);
 if(hor<fh){F t=fbm(az*40,hor*60);V fc=t>.62f?hex(0x6aa860):t>.45f?hex(0x4a8a52):hex(0x2f6a48);if(fabsf(fr(az*14+h1(floorf(az*14))*.3f)-.5f)<.05f&&hor<fh-.04f)fc=hex(0x3a4a3e);return mix(fc,hex(0xbfe0f0),.25f);}
 V c=mix(hex(0xbfe4ff),hex(0x3a8ae8),cl(hor*2.2f,0,1));F q=fbm(d.x/(d.y+.25f)*1.6f+3,d.z/(d.y+.25f)*1.6f);return mix(mul(c,1.25f),v3(1.9f,1.9f,1.95f),sst(.52f,.62f,q)*cl(hor*4,0,1));}
