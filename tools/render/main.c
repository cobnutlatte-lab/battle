#include "core.h"
#include SCENE
static V nrm(V p,F e){V k1=v3(1,-1,-1),k2=v3(-1,-1,1),k3=v3(-1,1,-1),k4=v3(1,1,1);return norm(add(add(mul(k1,map(add(p,mul(k1,e))).d),mul(k2,map(add(p,mul(k2,e))).d)),add(mul(k3,map(add(p,mul(k3,e))).d),mul(k4,map(add(p,mul(k4,e))).d))));}
static F march(V o,V d,F tm,int*m,F t0){F t=t0;for(int i=0;i<240;i++){H h=map(add(o,mul(d,t)));if(h.d<.0012f*t+.0008f){*m=h.m;return t;}t+=h.d*.88f;if(t>tm)break;}*m=0;return tm;}
static F shad(V o,V d,F tm,F k){F r=1,t=.04f;for(int i=0;i<70&&t<tm;i++){F h=map(add(o,mul(d,t))).d;if(h<.001f)return 0;r=mn(r,k*h/t);t+=cl(h*.9f,.02f,1.2f);}return cl(r,0,1);}
static F ao(V p,V n){F a=0,s=1;for(int i=1;i<=5;i++){F e=.12f*i*i*.35f+.05f;a+=(e-map(add(p,mul(n,e))).d)*s;s*=.62f;}return cl(1-1.25f*a,0,1);}
static V shade(V p,V d,F t,int m,int depth);
static V fogmix(V c,V d,F t,V o){F y=o.y+d.y*t*.5f;F a=1-expf(-powf(t*S.fogd,1.35f)*(1+S.fogh*expf(-mx(y+1.6f,0)*.45f)));V f=S.fog;F s=mx(dot(d,S.key),0);f=add(f,mul(S.keyc,S.fogb*powf(s,6)));return mix(c,f,a);}
static V trace(V o,V d,int depth,F*T,int*mm){int m;F t=march(o,d,S.maxd,&m,.02f);*T=t;*mm=m;V c;if(!m)c=sky(d);else c=shade(add(o,mul(d,t)),d,t,m,depth);if(m)c=fogmix(c,d,t,o);return c;}
static V shade(V p,V d,F t,int m,int depth){V n=nrm(p,.0009f*t+.002f);M_ a=mat(m,p,n);F o=ao(p,n);o=S.cel>0?band(o,S.cel,.5f):o;V L=mul(S.amb,(.55f+.45f*n.y));L=add(L,mul(S.ground,mx(-n.y*.5f+.5f,0)));L=mul(L,o);
  F nl=dot(n,S.key);if(a.flat>0)nl=mixf(nl,.6f,a.flat);if(nl>0&&dot(S.keyc,S.keyc)>1e-5f){F kd=nl*shad(add(p,mul(n,.02f)),S.key,40,14);
#ifdef SMASK
 kd*=SMASK(p);
#endif
kd=band(kd,S.cel,S.celw);L=add(L,mul(S.keyc,kd));}
  for(int i=0;i<S.nl;i++){V q=sub(S.l[i].p,p);F r=len(q);if(r>S.l[i].r*4)continue;q=mul(q,1/r);F k=mx(dot(n,q)*.8f+.2f,0)/(1+(r*r)/(S.l[i].r*S.l[i].r)*3);if(k<.004f)continue;if(S.l[i].sh)k*=shad(add(p,mul(n,.03f)),q,r-.35f,10);L=add(L,mul(S.l[i].c,k*(.4f+.6f*o)));}
  V c=add(mv(a.c,L),mul(a.c,a.e));F rim=powf(1-mx(-dot(n,d),0),4);c=add(c,mul(S.amb,rim*.25f*o));
  if(a.r>0&&depth<1){V r=sub(d,mul(n,2*dot(d,n)));F T;int mm;V q=trace(add(p,mul(n,.02f)),r,depth+1,&T,&mm);F fz=a.r+(1-a.r)*powf(1-mx(-dot(n,d),0),4)*.7f*(a.r>.02f);c=mix(c,q,cl(fz,0,.9f));}
  return c;}
int main(int ac,char**av){int W=720,Hh=405;near_=ac>2?atoi(av[2]):0;S.cel=3;S.celw=.55f;setup();float*o=calloc(W*Hh*5,4);
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){PX=x;PY=y;V d=norm(v3((x+.5f-S.cx)/S.f,-(y+.5f-S.hy)/S.f,1));F T;int m;V c=trace(S.cam,d,0,&T,&m);
    if(S.shaft>0){F s=0;int N=36;F mt=mn(T,34);F j=h2(x&3,(y&3)+.5f);for(int i=0;i<N;i++){F t=mt*(i+j)/N;V p=add(S.cam,mul(d,t));
#ifdef SMASK
 s+=SMASK(p);
#else
 s+=shad(p,S.key,30,40)>.5f;
#endif
}c=add(c,mul(S.shaftc,S.shaft*s/N*mt/34));}
    if(S.nl)for(int i=0;i<S.nl;i++){V q=sub(S.l[i].p,S.cam);F tt=cl(dot(q,d),0,T);F r=len(sub(q,mul(d,tt)));c=add(c,mul(S.l[i].c,S.glow*S.l[i].r/(r*r+.10f*S.l[i].r)));}
    F em=0;if(m){V hp=add(S.cam,mul(d,T));em=mat(m,hp,nrm(hp,.002f)).e;}
    float*q=o+(y*W+x)*5;q[0]=c.x*S.exp;q[1]=c.y*S.exp;q[2]=c.z*S.exp;q[3]=T;q[4]=m+(em>.3f?10000:0);}
  FILE*f=fopen(av[1],"wb");fwrite(o,4,W*Hh*5,f);fclose(f);return 0;}
