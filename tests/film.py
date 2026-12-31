"""Verify both decoded audio choices against the game and the final timeline."""
import json,sys
import subprocess as sp
from pathlib import Path
import numpy as np

base=Path(__file__).resolve().parents[1]
movie=Path(sys.argv[1]) if len(sys.argv)>1 else base/'work/film/Entering.mp4'
probe=json.loads(sp.check_output(['ffprobe','-v','error','-print_format','json',
    '-show_format','-show_streams','-show_chapters',movie]))
video,=[x for x in probe['streams'] if x['codec_type']=='video']
full,bed=[x for x in probe['streams'] if x['codec_type']=='audio']
assert (video['codec_name'],video['width'],video['height'],video['pix_fmt'])==('h264',1920,1080,'yuv420p')
assert video['avg_frame_rate']=='24/1'and video['nb_frames']=='1788'
assert abs(float(probe['format']['duration'])-74.5)<.021
assert [c['tags']['title']for c in probe['chapters']]==['拼搭台','透视查件','装配清喜阁','逐件拼铃','提灯照席','雪夜入湖','亭南泊舟','亭中客','归舟']
assert [float(c['start_time'])for c in probe['chapters']]==[0,4.5,7.5,12.5,16.5,19,43,51.5,68.5]
assert full['disposition']['default']==1 and bed['disposition']['default']==0
assert 'Gemini TTS'in full['tags']['handler_name']
assert '无配音'in bed['tags']['handler_name']
with movie.open('rb')as f:
 chunk=f.read(512*1024)
 assert 0<chunk.find(b'moov')<chunk.find(b'mdat')
rate=48000
length=round(74.5*rate)

def decode(file,i):
 raw=sp.check_output(['ffmpeg','-nostdin','-v','error','-threads','1','-i',file,
    '-map','0:a:'+str(i),'-ac','2','-ar',str(rate),'-f','f32le','-'])
 return np.frombuffer(raw,dtype='<f4').reshape(-1,2)
def db(w):
 return round(10*np.log10(1e-15+np.mean(w**2)),2)
tracks=[]
for i,stream in enumerate([full,bed]):
 assert stream['codec_name']=='aac'and stream['channels']==2 and stream['sample_rate']=='48000'
 assert abs(float(stream['duration'])-74.5)<.021
 v=decode(movie,i)
 assert length<=len(v)<length+2048
 v=v[:length]
 print(stream['tags']['handler_name'],len(v),db(v),np.max(abs(v)))
 assert np.isfinite(v).all() and np.max(abs(v))<1
 assert -29<db(v)<-20
 assert all(db(v[s*rate:(s+4)*rate])>-56 for s in range(0,70,4))
 tracks.append(v)
dry=decode(base/'static/audio/jinling.mp3',0).mean(axis=1)
offset=round((19+32.5+5.937-4.68)*rate)
a,b=offset,offset+len(dry)
delta=(tracks[0]-tracks[1]).mean(axis=1)
r=np.corrcoef(dry,delta[a:b])[0,1]
print('Guest correlation',r,'absolute difference outside dialogue',db(delta[:a-rate//6]),db(delta[b+rate//6:]))
assert r>.975
assert db(delta[:a-rate//6])<-50 and db(delta[b+rate//6:])<-48
assert db(tracks[1][a:b])>-54
print('FILM VERIFIED',movie.name,movie.stat().st_size,'bytes')
