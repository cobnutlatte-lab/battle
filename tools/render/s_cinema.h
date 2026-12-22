// 이도현 B(평범): 극장 로비의 열린 유리문. 문 너머는 달의 땅과 지구. 그쪽에서 들어온 빛이 바닥에 문틀 그림자를 길게 드리움
static void setup(){S.cam=v3(2.3f,1.3f,-3.0f);S.f=420;S.hy=222;S.cx=360;S.key=norm(v3(-.30f,.26f,.92f));S.keyc=mul(hex(0xe8f4ff),7.0f);S.amb=mul(hex(0x4a7a88),.62f);S.ground=mul(hex(0x5ab0b0),.10f);S.fog=mul(hex(0x142830),.3f);S.fogd=.004f;S.fogh=0;S.fogb=0;S.glow=.002f;S.exp=1.15f;S.maxd=120;
 LT a[]={{{-4.4f,2.0f,1.6f},mul(hex(0xffb070),2.0f),1.4f,0},{{4.4f,2.0f,6.4f},mul(hex(0xffb070),2.0f),1.4f,0},{{3.5f,1.9f,3.2f},mul(hex(0xffd090),3.2f),1.5f,0},{{0,3.9f,7.7f},mul(hex(0x4aff8a),1.2f),.8f,0},{{-1.8f,3.9f,2.0f},mul(hex(0xffe0b8),2.4f),2.2f,1},{{1.4f,3.9f,5.2f},mul(hex(0xffe0b8),1.6f),2.0f,1}};S.nl=6;memcpy(S.l,a,sizeof a);}
static H map(V p){H h={1e9,0};
 // 방: 바닥, 천장, 양옆 벽, 뒷벽(문과 위 유리창)
 if(p.z<8.3f){U(p.y,1);U(4.3f-p.y,2);U(5.2f-fabsf(p.x),3);F wall=box(P_(p,0,2.15f,8.15f),5.2f,2.15f,.15f);wall=mx(wall,-box(P_(p,0,1.45f,8.15f),1.55f,1.45f,1.0f));wall=mx(wall,-box(P_(p,0,3.45f,8.15f),1.55f,.5f,1.0f));U(wall,3);
  // 문틀과 가로대
  U(mx(box(P_(p,0,2.2f,8.0f),1.65f,2.2f,.08f),-box(P_(p,0,2.2f,8.0f),1.55f,2.15f,1.0f)),4);U(box(P_(p,0,2.92f,8.0f),1.6f,.06f,.08f),4);U(box(P_(p,0,3.45f,8.0f),.03f,.5f,.04f),4);
  // 열린 유리문 둘: 아래는 판, 위는 유리
  for(int s=-1;s<=1;s+=2){V q=ry(P_(p,s*1.55f,0,8.0f),s*1.45f);q=P_(q,-s*.77f,1.44f,0);F fr=mx(box(q,.76f,1.42f,.035f),-box(P_(q,0,.32f,0),.64f,.98f,.1f));U(fr,5);U(box(P_(q,0,-.62f,.0f),.64f,.66f,.02f),6);}
  // 벽에 걸린 포스터 액자
  {V q=v3(p.x-5.15f,p.y-2.1f,p.z-6.2f);U(box(q,.06f,.92f,.66f),4);U(box(P_(q,-.03f,0,0),.06f,.84f,.58f),20);}
  // 매표소, 비상구 표시
  {V q=ry(P_(p,4.0f,0,3.2f),1.5708f);U(box(P_(q,0,.55f,0),1.25f,.55f,.85f)-.02f,9);U(box(P_(q,0,1.13f,0),1.32f,.04f,.92f),4);U(box(P_(q,0,2.55f,0),1.32f,.06f,.92f),4);for(int k=-1;k<=1;k+=2)U(box(P_(q,k*1.25f,1.84f,-.85f),.04f,.7f,.04f),4);U(box(P_(q,0,2.95f,-.7f),1.0f,.28f,.05f),10);}
  U(box(P_(p,0,3.95f,7.92f),.42f,.14f,.06f),11);
  // 줄 서는 기둥과 벨벳 줄
  for(int s=-1;s<=1;s+=2){F z=cl(roundf((p.z-2.0f)/1.7f),0,3)*1.7f+2.0f;V q=P_(p,s*1.25f,0,z);U(cyl(P_(q,0,.48f,0),.035f,.48f),12);U(sph(P_(q,0,.98f,0),.07f),12);U(cyl(P_(q,0,.02f,0),.17f,.02f),12);
   if(p.z>2&&p.z<7.1f){F t=fr((p.z-2.0f)/1.7f);F y=.9f-.22f*sinf(t*3.1416f);U((sqrtf((p.x-s*1.25f)*(p.x-s*1.25f)+(p.y-y)*(p.y-y))-.03f)*.7f,13);}}
  // 게시판: 사진(장소) 여러 장
  {V q=P_(p,-5.12f,1.95f,7.05f);U(box(q,.05f,.48f,.62f),14);}
  // 천장 등
  U(cyl(P_(p,-1.8f,4.28f,2.0f),.32f,.03f),15);U(cyl(P_(p,1.4f,4.28f,5.2f),.32f,.03f),15);
  // 로비 의자 한 줄
  for(int i=0;i<3;i++){V s=ry(P_(p,-4.3f,0,4.2f+i*.75f),1.5708f);F d=box(rx(P_(s,0,.78f,.18f),.12f),.32f,.40f,.07f)-.06f;U(d,7);U(box(P_(s,0,.44f,-.15f),.32f,.07f,.3f)-.03f,7);}U(box(P_(p,-4.3f,.2f,4.95f),.3f,.2f,1.2f),4);
 }else{F g=.05f*fbm(p.x*.6f,p.z*.6f);F cr=1e9;for(int i=0;i<4;i++){F cx=(h1(i)-.5f)*12,cz=11+h1(i+5)*12,R=.6f+h1(i+3)*1.2f;F r=sqrtf((p.x-cx)*(p.x-cx)+(p.z-cz)*(p.z-cz))/R;g+=.18f*R*(sst(.7f,1,r)*sst(1.4f,1,r))-.25f*R*sst(1,0,r)*.6f;}U((p.y+.05f-g)*.8f,8);}
 return h;}
static M_ mat(int m,V p,V n){M_ a={{.5,.5,.5},0,0,0};if(m==1){a.c=mix(hex(0x5a6e72),hex(0x6e8286),noi(p.x*3,p.z*3));if(fabsf(p.x)<.95f&&p.z>-3){a.c=hex(0x8a2a3a);if(fabsf(fabsf(p.x)-.85f)<.05f)a.c=hex(0xd8a850);a.r=0;}else if(fabsf(rep(p.z,1.2f))<.02f||fabsf(rep(p.x,1.2f))<.02f)a.c=mul(a.c,.85f);a.r=.08f;}if(m==2){a.c=hex(0x34525a);if(fabsf(rep(p.x,1.3f))<.025f||fabsf(rep(p.z,1.3f))<.025f)a.c=hex(0x26404a);}if(m==3){a.c=hex(0x3f6a72);if(p.y<.9f)a.c=hex(0x24404a);if(fabsf(p.y-.9f)<.04f)a.c=hex(0xd8b070);}if(m==9){a.c=hex(0x6a3a3a);if(fabsf(rep(p.z,.3f))<.02f)a.c=hex(0x4a2a2a);}if(m==10){a.c=hex(0xffc070);a.e=2.2f;if(fabsf(rep(p.z-3.2f,.34f))<.05f)a.c=hex(0xa04a2a);}if(m==11){a.c=hex(0x3aff7a);a.e=2.5f;}if(m==4)a.c=hex(0x5a5a60);if(m==5)a.c=hex(0xe0d8c8);if(m==6){a.c=hex(0xe8dcc0);if(fabsf(rep(p.y,.16f))<.012f)a.c=hex(0xc8b898);}if(m==7)a.c=hex(0xc03a50);if(m==12){a.c=hex(0xd8b060);a.r=.2f;}if(m==13)a.c=hex(0x9a1a3a);if(m==15){a.c=hex(0xfff0d0);a.e=3;}
 if(m==14){a.c=hex(0xa87a4a);F u=(p.z-7.05f)/.62f,v=(p.y-1.95f)/.48f;if(n.x>.5f){F i=floorf(u*3.2f+1.6f),j=floorf(v*2.6f+1.3f);F cu=fr(u*3.2f+1.6f)-.5f,cv=fr(v*2.6f+1.3f)-.5f;F r=h2(i,j);F au=cu*cosf((r-.5f)*.5f)-cv*sinf((r-.5f)*.5f),av=cu*sinf((r-.5f)*.5f)+cv*cosf((r-.5f)*.5f);if(fabsf(au)<.36f&&fabsf(av)<.42f){a.c=hex(0xf4f0e8);if(fabsf(au)<.29f&&av>-.22f&&av<.35f){int c[]={0x4a9ae0,0xff9a5a,0x5ac07a,0x8a6ad0,0xffd04a,0x3a5ab0};V k=hex(c[(int)(r*5.99f)]);a.c=mix(k,hex(0xfff0d0),cl(av*1.4f+.3f,0,1)*.6f);}}if(fabsf(au)<.05f&&fabsf(av-.38f)<.05f&&r>.2f)a.c=hex(0xe03a3a);}}if(m==8){a.c=mix(hex(0x5a5a62),hex(0x7a7a84),noi(p.x*2,p.z*2));F k=roundf((p.z-8.6f)/.62f);if(k>=0&&k<26){F side=((int)k&1)?.16f:-.16f;F cx=.35f*sinf(k*.18f)+k*.06f+side,cz=8.6f+k*.62f;F ex=(p.x-cx)/.09f,ez=(p.z-cz)/.16f;if(ex*ex+ez*ez<1)a.c=hex(0x3a3a44);}}
 if(m>=20){int k=m-20;F v=(p.y-2.1f)/.84f,u=-(p.z-6.2f)/.58f;a.e=1.0f;
  if(k==0){a.c=mix(hex(0x0e1640),hex(0x2a2a70),cl(v*.5f+.5f,0,1));F r=sqrtf((u+.35f)*(u+.35f)+(v+.42f)*(v+.42f));if(r<.42f){a.c=hex(0xd8a850);if(fabsf(r-.25f)<.02f||fabsf(r-.36f)<.015f||r<.06f)a.c=hex(0x8a6020);}
   F du=u-.18f,dv=v-.30f;F dr=sqrtf(du*du+dv*dv*2.2f);if(dr<.26f&&dv<.05f)a.c=hex(0xf0f0f8);if(fabsf(dv+.02f-du*.15f)<.02f&&du>.2f&&du<.85f)a.c=hex(0xf0f0f8);if(fabsf(du+.02f)<.02f&&dv<0&&dv>-.32f)a.c=hex(0xf0f0f8);if(h2(floorf(u*30),floorf(v*30))>.97f)a.c=hex(0xfff8e0);if(v<-.86f)a.c=hex(0xd8a850);}
  else{a.c=mix(hex(0x3a1a6a),hex(0xff8ac0),cl(v*.5f+.5f,0,1));F gx=floorf(u*9),gy=floorf(v*9);if(h2(gx,gy)>.86f&&fabsf(fr(u*9)-.5f)<.12f&&fabsf(fr(v*9)-.5f)<.12f)a.c=hex(0xfff4d0);if(fabsf(u)<.26f&&v>-.62f&&v<.30f){a.c=hex(0xffd070);if(fabsf(u)<.20f&&v>-.56f&&v<.24f)a.c=hex(0xfff4c8);}if(fabsf(u-.33f)<.07f&&v>-.62f&&v<.30f)a.c=hex(0x2a1a40);if(v<-.62f)a.c=mix(hex(0x1a0e30),hex(0x2a1a50),u*.5f+.5f);if(fabsf(v+.82f)<.05f&&fabsf(u)<.6f)a.c=hex(0xf4f0e8);}}
 return a;}
static V sky(V d){V c=v3(.004f,.004f,.01f);if(h2(floorf(d.x*300),floorf(d.y*300))>.994f)c=v3(.7f,.7f,.75f);
 {V q=norm(v3(-.24f,.07f,.97f));F k=dot(d,q);if(k>.9977f){V u=sub(d,mul(q,k));F lit=sst(-.002f,.006f,dot(u,norm(v3(.5f,.9f,0))));V ec=mix(hex(0x2a5ab8),hex(0x6aa8e0),noi(d.x*60,d.y*60));ec=mix(ec,hex(0xffffff),sst(.48f,.62f,fbm(d.x*70,d.y*80+d.x*20)));c=mul(ec,.04f+1.1f*lit);}}
 {V q=norm(v3(-.42f,.40f,.81f));if(dot(d,q)>.99985f)c=v3(.9f,.88f,.85f);}return c;}
