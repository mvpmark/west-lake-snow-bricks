"""Read back the multiplexed ending. Check time coverage and the two real mixes."""
import json,sys,subprocess
import numpy as np
from pathlib import Path

path=Path(sys.argv[1] if len(sys.argv)>1 else 'work/Finale.mp4')
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_chapters','-show_streams','-show_format','-print_format','json',str(path)]))
assert abs(float(probe['format']['duration'])-55.5)<.02
video=[s for s in probe['streams'] if s['codec_type']=='video']
audio=[s for s in probe['streams'] if s['codec_type']=='audio']
assert len(video)==1 and len(audio)==2
v=video[0]
assert v['height']==1080 and v['width']==1920 and v['r_frame_rate']=='24/1' and v['codec_name']=='h264'
assert int(v['nb_frames'])==1332 and v['pix_fmt']=='yuv420p'
assert v['color_space']=='bt709'
assert len(probe['chapters'])==6
for c,t in zip(probe['chapters'],[0,12.917,22.167,28.667,36.625,44.125]):
 assert abs(float(c['start_time'])-t)<.002
assert 'Copernicus' in probe['format']['tags']['comment']
print('Picture',v['nb_frames'],v['width'],v['height'],probe['format']['duration'],flush=True)
def read(spec,ext):
 return subprocess.check_output(['ffmpeg','-v','error','-xerror','-nostdin','-threads','2','-filter_threads','2','-i',str(path),*spec,'-f',ext,'pipe:1'])
def db(a):
 return 20*np.log10(max(1e-9,a))
def rms(a):
 return db(np.sqrt((a*a).mean()))
waves=[]
for j,ui in enumerate(audio):
 assert ui['codec_name']=='aac' and ui['sample_rate']=='48000' and ui['channels']==2
 assert ui['disposition']['default']==1-j
 x=np.frombuffer(read(['-map',f'0:a:{j}'],'f32le'),np.float32).reshape((-1,2))
 assert 55.49<len(x)/48000<55.53
 assert np.isfinite(x).all() and np.max(abs(x))<1
 assert rms(x)>-40
 waves.append(x)
 print(ui['tags']['handler_name'],round(rms(x),1),'dBFS average',round(db(np.max(abs(x))),1),'peak',flush=True)
dif=waves[0]-waves[1]
assert rms(dif[4*48000:9*48000])>-35
# AAC quantises each track using a separate bit reservoir. Even two
# identical stretches of music have slightly different encoded residuals.
# Check coherence of the actual content, and require an identical tail
# before lossy coding when checking the local renders.
def coherence(a,b):
 return np.mean(a*b)/np.sqrt(np.mean(a*a)*np.mean(b*b))
quiet=17*48000
assert coherence(waves[0][quiet:],waves[1][quiet:])>.998
assert rms(dif[quiet:])<rms(waves[0][quiet:])-24
sources=[Path(__file__).resolve().parents[1]/'work/film'/(k+'.f32') for k in ('spoken','quiet')]
if all(f.is_file() for f in sources):
 raw=[np.fromfile(f,'<f4').reshape((-1,2)) for f in sources]
 assert rms(raw[0][quiet:]-raw[1][quiet:])<-100
 assert rms(raw[0][4*48000:9*48000]-raw[1][4*48000:9*48000])>-38
 for original,track in zip(raw,waves):
  score=coherence(original,track[:len(original)])
  print('Decoded vs original correlation',round(float(score),6),flush=True)
  assert score>.995
# Decode every frame and check that the two independent shoots join
# continuously with no discarded or duplicated seconds.
pixels=np.frombuffer(read(['-map','0:v:0','-vf','scale=160:90:flags=area','-pix_fmt','gray'],'rawvideo'),np.uint8).reshape((-1,90,160))
assert len(pixels)==1332
peak=pixels.max(axis=(1,2))
assert np.min(peak[24:-24])>36
assert np.mean(pixels[0])<14 and np.mean(pixels[-1])<14
rmsdelta=np.sqrt(np.mean(np.diff(pixels.astype('float32'),axis=0)**2,axis=(1,2)))
print('Independent pass join at 551, RMS luma',round(float(rmsdelta[550]),3))
# The satellite is still zooming out at the join. Its displacement must
# decrease smoothly across it. A repeated frame also fails this check.
window=rmsdelta[546:555]
assert np.all(np.diff(window)<0),window
assert abs(rmsdelta[550]-(rmsdelta[549]+rmsdelta[551])*.5)<.38,window
assert np.max(rmsdelta[625:842])>1.5 and np.max(rmsdelta[882:1000])>1.5
for a,b in [(4,9),(13,21),(25,32),(35,43)]:
 assert np.mean(abs(pixels[int(a*24)].astype(float)-pixels[int(b*24)]))>1
# The skiff returns to the same detent after each release. Check it
# *during* both strokes instead of comparing an open hand with an open hand.
dial=pixels[:,20:74,10:75].astype('float32')
for rest,held,released in [(1083,1159,1199),(1199,1226,1270)]:
 before=abs(dial[rest]-dial[held]).mean()
 after=abs(dial[held]-dial[released]).mean()
 reset=abs(dial[released]-dial[rest]).mean()
 assert min(before,after)>4 and reset<min(before,after)*.65,(before,after,reset)
print('VERIFIED: 1,332 frames, 2 audio tracks, 6 chapters')
