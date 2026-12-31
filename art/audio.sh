#!/bin/sh
# Keep the original Sound takes in work/. Play short variations by sample offset.
set -eu
mkdir -p static/audio
clip() {
  ffmpeg -nostdin -v error -y -ss "$2" -t "$3" -i "work/$1.wav" \
   -af "$4,alimiter=limit=0.86:latency=1:level=false" -ar 44100 -ac "${5:-2}" \
   -c:a libmp3lame -q:a 3 "static/audio/$1.mp3"
}
bed(){
  ffmpeg -nostdin -v error -y -i "work/$1.wav" -i "work/$1.wav" -filter_complex \
    "[0]$2,atrim=start=1.7:end=$3,asetpts=PTS-STARTPTS[a];[1]$2,atrim=start=0:end=1.7,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=1.7:c1=qsin:c2=qsin,alimiter=limit=0.78:latency=1:level=false" \
    -ac "${4:-2}" -ar 44100 -c:a libmp3lame -q:a 3 "static/audio/$1.mp3"
}
clip firstsnow 0 62 'highpass=f=55,volume=3dB,afade=t=in:d=0.19,afade=t=out:st=59.3:d=2.6'
clip unfold 0 18.52 'highpass=f=42,volume=6.3dB,afade=t=out:st=15.66:d=2.67'
bed iceair 'highpass=f=83,lowpass=f=1520:poles=2,lowpass=f=1640:poles=2,volume=29dB' 23
bed ember 'highpass=f=112,volume=32dB,acompressor=threshold=0.047:ratio=2.7:attack=1:release=28:makeup=2.4' 21 1
clip paddle 0 12 'highpass=f=73,volume=20dB,acompressor=threshold=0.11:ratio=2:attack=1:release=50:makeup=1.6' 1
clip bai 0 11 'highpass=f=94,volume=18dB,acompressor=threshold=0.14:ratio=2.2:attack=1:release=24:makeup=1.2' 1
clip foot 0 10 'highpass=f=76,volume=30dB,acompressor=threshold=0.08:ratio=2.4:attack=0.8:release=52:makeup=1.6' 1
clip eaves 0 7.41 'highpass=f=136,volume=30dB,afade=t=out:st=4.8:d=2.55' 1
clip flow 0.33 2.52 'highpass=f=95,atempo=1.231,volume=10dB,afade=t=in:d=0.047,afade=t=out:st=1.69:d=0.34' 1
clip pour 1.753 1.58 'highpass=f=131,volume=14dB,afade=t=out:st=1:d=0.54' 1
