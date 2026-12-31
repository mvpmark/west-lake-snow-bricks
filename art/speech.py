"""Render the two independent Gemini TTS performances for the snow scene.

Both source WAVs are single takes. All edits run locally. The player needs
only the two MP3s and the 48 Hz curves. No voice service is called at runtime.
Requires NumPy, SciPy and FFmpeg with libmp3lame.
"""
import json,wave
from pathlib import Path
from subprocess import check_output,run
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d

root=Path(__file__).resolve().parents[1]
work=root/'work'
out=root/'static/audio'
voices=root/'art/voices'
rate=48000
envelopes={}
def wav(name):
    with wave.open(str(voices/(name+'.wav')),'rb') as src:
        assert src.getframerate()==24000 and src.getnchannels()==1 and src.getsampwidth()==2
        x=np.frombuffer(src.readframes(src.getnframes()),dtype='<i2')
    return signal.resample_poly(x.astype(float)/32768.,2,1)

def gap(t):
    return np.zeros(round(t*rate))

def cut(w,a,b,edge=.008):
    z=w[round(a*rate):round(b*rate)].copy()
    n=round(edge*rate)
    env=np.sin(np.linspace(0,np.pi*.5,n))**2
    z[:n]*=env
    z[-n:]*=env[::-1]
    return z

def contour(w,points):
    seconds,db=zip(*points)
    return w*10**(np.interp(np.arange(len(w))/rate,seconds,db)/20)

def filter_line(w,eq):
    ff=['ffmpeg','-nostdin','-v','error','-f','f32le','-ar',str(rate),'-ac','1','-i','-',
        '-af',eq,'-f','f32le','-']
    return np.frombuffer(check_output(ff,input=np.float32(w).tobytes()),np.float32).astype(float)

def pad(w,seconds):
    return np.r_[w,gap(seconds-len(w)/rate)]

def welcome():
    # Keep the small intake of breath between 湖中 and 焉得.
    w=wav('Iapetus')
    w=contour(w,[(0,.7),(.5,.3),(.66,.9),(.93,1.3),(1.465,0),(1.628,-1.3),
        (1.89,-.1),(2.04,-1.7),(2.17,-.8),(2.3,-.65),(2.46,.7),(2.79,1.4)])
    return pad(np.r_[gap(.051),cut(w,0,2.79,.004)],2.93)

def murmur():
    # Retain the breath inside the pause. Keep 痴 and 似 distinct.
    w=wav('Algenib')
    w=contour(w,[(0,.68),(.51,.68),(.83,1.61),(1.02,.5),(1.16,-2.8),
        (1.36,-1.47),(1.65,.1),(1.96,.76),(2.165,-2.2),(2.27,-2.2),
        (2.44,2.28),(2.71,2.18),(3,0),(3.84,-2.6),(4.45,.18),(4.91,.4),
        (5.119,-1.12),(5.415,-.36),(5.66,-3.1),(5.774,-2.4),(5.91,1),
        (6.52,1),(6.7,-2.8),(6.835,-1.2),(6.94,1.3),(7.08,-3.2),
        (7.178,-2.4),(7.25,1.61),(7.43,2.9),(7.666,4.6),(8.19,5.48),(8.54,3.7)])
    left=filter_line(cut(w,.001,2.994),'atempo=1.149')
    breath=cut(w,3.585,4.22,.046)
    # Give the nasal coda of 更 room before the vowel in 有. Shape the
    # descending accents of 更 and the second 相 without changing the actor.
    t=np.arange(len(w))/rate
    speed=np.interp(t,[4.61,4.73,4.82,4.934,5.043,5.12,5.22,6.97,7.241,7.324,7.566,7.64,7.77,8.04,8.43],
        [1,1.093,1.062,.926,.804,.93,1,1,1.019,.968,.803,.879,.946,.973,1])
    def word(a,b):
        i,j=round(a*rate),round(b*rate)
        clock=np.cumsum(1/speed[i:j])
        return np.interp(np.arange(1,clock[-1]),clock,cut(w,a,b,.011))
    right=filter_line(np.r_[word(4.615,5.111),gap(.054),word(5.168,6.128),gap(.018),word(6.554,8.54)],'atempo=1.148')
    return np.r_[pad(np.r_[gap(.059),left],2.801),breath,gap(.063),right,gap(.044)]

def render(key,line,offset,eq,reflection):
    w=filter_line(line,eq)
    # Animate the embossed face from the direct voice only. The energy of
    # unvoiced fricatives should not open the jaw as wide as a vowel.
    pos=[]
    for i in range(0,len(w),rate//48):
        y=w[max(0,i-1205):i+1174]
        a=(np.mean(y**2)+1e-10)**.5
        b=(np.mean(np.diff(y)**2)+1e-10)**.5
        pos.append(a/(1+1.77*b/a))
    m=gaussian_filter1d(pos,1.13)
    m=np.clip((m/np.quantile(m,.977))**.63-.041,0,1.)
    if key=='duzhou':
        m[128:166]=0  # Quiet inhale between the spoken halves.
        m[-4:]*=np.linspace(1,0,4)
    else:
        m[32:45]=.085  # The scholar takes a breath before his question.
    envelopes[key]=[offset,48,np.rint(m*255).astype(int).tolist()]
    room=w.copy()
    for millis,amount in reflection:
        n=round(millis*rate/1000.)
        room[n:]+=w[:-n]*amount
    x=signal.resample_poly(room,147,160)
    assert np.max(abs(x))<.88
    path=work/(key+'-final.wav')
    wavfile.write(path,44100,np.int16(np.rint(x*32767)))
    enc=out/(key+'.mp3')
    run(['ffmpeg','-nostdin','-v','error','-y','-i',str(path),'-ac','1','-c:a','libmp3lame','-q:a','1',str(enc)],check=True)
    print(key,round(len(x)/44100,4),round(np.max(abs(x)),4),round(10*np.log10(np.mean(x**2)),2))

if __name__=='__main__':
    work.mkdir(exist_ok=True)
    out.mkdir(parents=True,exist_ok=True)
    render('jinling',welcome(),5.937,
      'highpass=f=84,equalizer=f=462:t=q:w=1.2:g=-1.28,treble=g=0.46:f=3600,volume=-9.34dB,acompressor=threshold=0.217:ratio=1.72:attack=4:release=91:makeup=1.012',
      [(11.35,.097),(19.63,-.057),(27.21,.051),(36.094,.073),(52.25,.067),(71.34,-.034),(91.41,.026),(124.01,.018)])
    render('duzhou',murmur(),3.296,
      'highpass=f=68,equalizer=f=241:t=q:w=1.11:g=1.35,equalizer=f=2850:t=q:w=.96:g=1.1,treble=g=-1.9:f=5150,volume=-1.55dB,acompressor=threshold=0.173:ratio=1.77:attack=4:release=72:makeup=1.035',
      [(9.371,.052),(14.643,-.027),(36.326,.029),(83.4,.021)])
    (root/'game/dialogue.json').write_text(json.dumps(envelopes,separators=(',',':'))+'\n')
