"""Stereo mix of the game's Gemini dialogue, Sound masters and the mechanical
snap used by the interactive building bench."""
import numpy as np, subprocess as sp
from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly
from functools import lru_cache
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]
target=root/'work/film'
target.mkdir(parents=True,exist_ok=True)
r=48000
intro=19.
seconds=55.5+intro
mix=np.zeros((int(seconds*r),2))
@lru_cache(None)
def source(name):
 b=sp.check_output(['ffmpeg','-nostdin','-v','error','-i',str(root/'static/audio'/(name+'.mp3')),'-ar','48000','-ac','2','-f','f32le','-'])
 return np.frombuffer(b,dtype=np.float32).reshape(-1,2).copy()
def put(key,t,start,length,gain,pan=0,fade=.031,tail=.18,pitch=1,envelope=None,opener=False):
 if not opener:t+=intro
 sample=source(key)[int(start*r):int((start+length)*r)]
 if pitch!=1:sample=resample_poly(sample,1000,round(1000*pitch),axis=0)
 i=round(t*r)
 b=sample[:len(mix)-i]
 axis=np.arange(len(b))/r
 a=np.minimum(np.clip(axis/fade,0,1),np.clip((len(b)/r-axis)/tail,0,1))
 if envelope:a*=np.interp(axis+t-intro,*zip(*envelope))
 angle=(1+pan)*pi*.25
 profile=np.array([cos(angle),sin(angle)])*1.4142
 mix[i:i+len(b)]+=b*profile*(gain*a[:,None])
# The bench has a quiet first touch and a louder double snap when a layer lands.
def click(large):
 count=round(r*.116)
 seed=14973;fast=slow=0
 out=np.zeros(count)
 for i in range(count):
  seed=(seed*1664525+1013904223)&4294967295
  t=i/r;dt=t-(.026 if large else .016)
  value=seed/2147483648-1
  fast+=(value-fast)*.69;slow+=(fast-slow)*.23
  amp=.286*np.exp(-t*522)+(0 if dt<0 else .621*np.exp(-dt*219))
  out[i]=(fast-slow)*amp+(0 if dt<0 else .091*sin(dt*(6272 if large else 8965))*np.exp(-dt*130))
 return out
small,big=click(False),click(True)
def seat(at,k,sample=big,gain=.46):
 clip=resample_poly(sample,1000,round(1000*(1+.048*sin(k*19.71+2))))
 pan=.23*sin(k*1.79)
 a=round(at*r)
 mix[a:a+len(clip)]+=gain*clip[:,None]*np.array([[1-pan,1+pan]])
seat(.541,0,small,.336);seat(3.844,1)
seat(4.501,2,small,.37);seat(12.5,3,small,.297)
for j in range(13):seat((180+8*j+6.7)/24,j+5,gain=.372 if j<12 else .618)
for j in range(12):seat((300+7*j+4.4)/24,18+j,big if j in (7,9,11) else small,.395)
put('iceair',0,.342,20.1,.254,fade=.706,tail=1.9,opener=True)
put('unfold',.09,.041,18.31,.479,fade=.88,tail=3.04,opener=True)
put('eaves',15.926,.114,4.521,.22,.443,fade=.164,tail=2.226,opener=True)
# The lake is continuous under the cuts. Leave space around the single spoken phrase.
for t,k,x in [(0,19,.503),(17.5,16.11,.467),(31.8,15.64,.139),(45.88,10.76,.416)]:
 put('iceair',t,.488,k,x,fade=1.26,tail=1.11)
for t,x,d in [(3.2,.319,8.61),(6.71,.758,4.55),(31.7,.504,15.46)]:
 put('ember',t,1.024,d,x,-.122,fade=.767,tail=1.041)
put('firstsnow',.122,0,55.37,.624,fade=.43,tail=2.46,envelope=[
 (0,1),(14,1),(16,.53),(19,.72),(22,.93),(27,1),(32,.86),(33.48,.2),(36.746,.2),
 (37.45,.724),(41.53,.716),(43,.53),(46.99,.563),(48,.285),(52,.174),(54,.366)])
# The angled sculling stroke in the renderer repeats every 2*pi/2.01 seconds.
for j,(t,v,p) in enumerate([(3.036,.563,.38),(6.11,.37,.44),(10.387,.456,-.311),(13.515,.243,-.22),
 (17.578,.138,.42),(20.426,.248,-.371),(22.973,.443,-.37),(25.813,.204,-.25),(47.944,.31,-.33),(49.55,.489,-.34)]):
 put('paddle',t,[.022,3.056,6.17][j%3],2.768,v,p,fade=.138,tail=.513,pitch=[1.047,.94,.97][j%3])
# Five slight shifts of weight before the eave close-up.
for j in range(5):
 put('foot',26.508+.712*j,[1.244,2.641,3.737,5.057,.362][j],.934,.422,.18*(-1)**j,fade=.044,tail=.198,pitch=1.014+.034*sin(1.82*j))
put('eaves',30.643,.111,5.87,.336,.538,fade=.061,tail=2.4,pitch=1.115)
for t,p,v in [(37.086,-.19,.633),(41.485,.22,.41),(44.018,-.36,.428)]:
 put('bai',t,.93,1.777,v,p,fade=.065)
for t,p,v in [(38.917,.27,.18),(45.855,-.18,.179)]:
 put('bai',t,7.865,1.864,v,p,fade=.041,pitch=.908)
put('flow',39.41,0,1.948,.467,.084,fade=.046,tail=.277)
put('eaves',52.366,.157,3.11,.169,-.31,fade=.154,tail=.92,pitch=.812)
# Gentle linked peak limit and a short ring-out after the final word and oar.
gain=1.848
e=np.minimum(1,np.arange(len(mix))[::-1]/(.87*r))
def finish(filename):
 amp=np.max(abs(mix),axis=1)
 out=mix*e[:,None]*np.minimum(gain,.867/np.maximum(amp,.00001))[:,None]
 wavfile.write(target/filename,r,np.rint(out*32767).astype(np.int16))
 print(filename,'peak',np.max(abs(out)), 'mean dB',10*np.log10(np.mean(out**2)))
# Two complete alternative soundtracks. The only difference is the welcome.
finish('Snow-bed.wav')
put('jinling',32.5+5.937-4.68,0,2.95,1.24,-.166,fade=.017,tail=.106)
finish('Snow.wav')
