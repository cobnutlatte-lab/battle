// 3D 거리장 장면 → 빛·그림자·안개·반사 계산. 720×405 한 칸 = 도트 한 칸
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef float F; typedef struct{F x,y,z;}V; typedef struct{F d;int m;}H;
static inline V v3(F x,F y,F z){V r={x,y,z};return r;} static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,F s){return v3(a.x*s,a.y*s,a.z*s);} static inline V mv(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);} static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline F len(V a){return sqrtf(dot(a,a));}
static inline V norm(V a){return mul(a,1/(len(a)+1e-9f));} static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static inline F mixf(F a,F b,F t){return a+(b-a)*t;} static inline V mix(V a,V b,F t){return add(mul(a,1-t),mul(b,t));}
static inline F sst(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);} static inline F fr(F x){return x-floorf(x);} static inline F mx(F a,F b){return a>b?a:b;} static inline F mn(F a,F b){return a<b?a:b;}
static inline V hex(int c){V r=v3(((c>>16)&255)/255.f,((c>>8)&255)/255.f,(c&255)/255.f);return v3(powf(r.x,2.2f),powf(r.y,2.2f),powf(r.z,2.2f));}
static inline F h1(F n){return fr(sinf(n*127.1f+11.7f)*43758.5453f);} static inline F h2(F a,F b){return fr(sinf(a*127.1f+b*311.7f)*43758.5453f);} static inline F h3(F a,F b,F c){return fr(sinf(a*127.1f+b*311.7f+c*74.7f)*43758.5453f);}
static F noi(F x,F y){F i=floorf(x),j=floorf(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mixf(mixf(h2(i,j),h2(i+1,j),u),mixf(h2(i,j+1),h2(i+1,j+1),u),v);} static F fbm(F x,F y){return .5f*noi(x,y)+.25f*noi(x*2.1f+5,y*2.1f)+.125f*noi(x*4.3f,y*4.3f+9)+.0625f*noi(x*8.7f,y*8.7f);}
static F noi3(V p){F i=floorf(p.z),w=p.z-i;w=w*w*(3-2*w);return mixf(noi(p.x+i*17.3f,p.y+i*9.1f),noi(p.x+(i+1)*17.3f,p.y+(i+1)*9.1f),w);} static F fbm3(V p){return .5f*noi3(p)+.25f*noi3(mul(p,2.1f))+.125f*noi3(mul(p,4.3f));}
static inline V ry(V p,F a){F c=cosf(a),s=sinf(a);return v3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);} static inline V rz(V p,F a){F c=cosf(a),s=sinf(a);return v3(c*p.x+s*p.y,-s*p.x+c*p.y,p.z);} static inline V rx(V p,F a){F c=cosf(a),s=sinf(a);return v3(p.x,c*p.y+s*p.z,-s*p.y+c*p.z);}
static inline V P_(V p,F x,F y,F z){return v3(p.x-x,p.y-y,p.z-z);} static inline F box(V p,F x,F y,F z){F a=fabsf(p.x)-x,b=fabsf(p.y)-y,c=fabsf(p.z)-z;F o=sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0)+mx(c,0)*mx(c,0));return o+mn(mx(a,mx(b,c)),0);}
static inline F sph(V p,F r){return len(p)-r;} static inline F ell(V p,F a,F b,F c){V q=v3(p.x/a,p.y/b,p.z/c);F k=len(q);V g=v3(p.x/(a*a),p.y/(b*b),p.z/(c*c));return k*(k-1)/(len(g)+1e-6f);}
static inline F cyl(V p,F r,F h){F a=sqrtf(p.x*p.x+p.z*p.z)-r,b=fabsf(p.y)-h;return mn(mx(a,b),0)+sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0));} static inline F cap(V p,V a,V b,F r,F r2){V pa=sub(p,a),ba=sub(b,a);F h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-mixf(r,r2,h);}
static inline F torus(V p,F R,F r){F q=sqrtf(p.x*p.x+p.y*p.y)-R;return sqrtf(q*q+p.z*p.z)-r;} static inline F smin(F a,F b,F k){F h=cl(.5f+.5f*(b-a)/k,0,1);return mixf(b,a,h)-k*h*(1-h);} static inline F rep(F x,F c){return x-c*roundf(x/c);} static inline F repl(F x,F c,F a,F b){return x-c*cl(roundf(x/c),a,b);}
static int PX,PY;
#pragma omp threadprivate(PX,PY)
static inline F bay(){static const int B[16]={0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5};return (B[(PY&3)*4+(PX&3)]+.5f)/16;}
static inline F band(F x,F n,F w){if(n<=0)return x;return cl(floorf(x*n+.5f+(bay()-.5f)*w)/n,0,1.2f);}
// 잎: 아래는 짙은 그림자 띠, 위는 밝은 잎 덩어리
static V leafc(V p,V n,int dk,int md,int lt,int hl){F t=noi3(mul(p,3.3f))*.6f+.4f*noi3(mul(p,7.5f));F u=n.y*.75f+(t-.5f)*.9f;V c=u<-.25f?hex(dk):u<.25f?hex(md):hex(lt);if(u>.25f&&t>.62f)c=hex(hl);if(u>-.25f&&u<.25f&&t>.70f)c=hex(lt);return c;}
#define U(D,M) do{F _d=(D);if(_d<h.d){h.d=_d;h.m=(M);}}while(0)
typedef struct{V c;F e,r,flat;}M_; // 색, 스스로 빛남, 반사
typedef struct{V p,c;F r;int sh;}LT;
typedef struct{V cam;F f,hy,cx;V key,keyc,amb,ground,fog;F fogd,fogh,fogb,shaft;V shaftc;F sat,exp,glow,cel,celw;LT l[10];int nl;F maxd;int k;}SC;
static SC S; static int near_; // near_: 0 전체, 1 앞쪽 물체 빼기, 2 앞쪽 물체만
static H map(V p); static M_ mat(int m,V p,V n); static V sky(V d);
