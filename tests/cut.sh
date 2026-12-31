#!/bin/sh
# node build.mjs --qa
# W=2304 H=1296 DIR=work/opening node tests/prelude.mjs
# W=2304 H=1296 DIR=work/film PROOF=1 node tests/trailer.mjs
# python3 tests/soundtrack.py
set -eu
folder="work/film"
python3 - <<'PY'
import wave
from pathlib import Path
from PIL import Image
p=Path('work/film')
for track in ['Snow.wav','Snow-bed.wav']:
 with wave.open(str(p/track))as f:
  assert f.getframerate()==48000 and f.getnchannels()==2
  assert f.getnframes()==round(74.5*48000)
out=p/'edit'
out.mkdir(exist_ok=True)
i=0
for d,n in [(Path('work/opening'),456),(p,1332)]:
 for j in range(n):
  f=d/f'{j:05}.jpg'
  assert f.stat().st_size>1900,f
  with f.open('rb')as a:
   a.seek(-2,2)
   assert a.read()==bytes([255,217]),f
  with Image.open(f)as im: assert im.size==(2304,1296),f
  to=out/f'{i:05}.jpg'
  if to.exists()or to.is_symlink():
   assert to.is_symlink()
   to.unlink()
  to.symlink_to(f.resolve())
  i+=1
assert i==1788
info=';FFMETADATA1\n'
ch=[(0,'拼搭台'),(4500,'透视查件'),(7500,'装配清喜阁'),(12500,'逐件拼铃'),(16500,'提灯照席'),(19000,'雪夜入湖'),(43000,'亭南泊舟'),(51500,'亭中客'),(68500,'归舟'),(74500,'')]
for j,(t,name) in enumerate(ch[:-1]):
 info+=f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={t}\nEND={ch[j+1][0]}\ntitle={name}\n'
(p/'Chapters.txt').write_text(info)
PY
ffmpeg -nostdin -y -v error -filter_threads 3 -framerate 24 -i "$folder/edit/%05d.jpg" -i "$folder/Snow.wav" -i "$folder/Snow-bed.wav" -f ffmetadata -i "$folder/Chapters.txt" \
 -map 0:v -map 1:a -map 2:a -map_metadata 3 -map_chapters 3 \
 -metadata:s:a:0 language=zho -metadata:s:a:0 handler_name='原文对白 · Gemini TTS' -disposition:a:0 default \
 -metadata:s:a:1 language=zxx -metadata:s:a:1 handler_name='无配音 · 配乐与环境声' -disposition:a:1 0 \
 -vf 'scale=1920:1080:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p' \
 -c:v libx264 -preset slow -threads 3 -crf 16 -pix_fmt yuv420p -profile:v high -level:v 4.1 \
 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -ar 48000 \
 -movflags +faststart -metadata title='湖心亭看雪 · 积木西湖 · 实机节选' -t 74.5 "$folder/Entering.mp4"
python3 tests/film.py "$folder/Entering.mp4"
ffprobe -v error -show_entries 'stream=codec_name,width,height,avg_frame_rate,duration,nb_frames,channels:format=size' "$folder/Entering.mp4"
ffmpeg -v error -xerror -threads 3 -nostdin -i "$folder/Entering.mp4" -map 0:v -map 0:a -f null -
ffmpeg -v error -nostdin -y -i "$folder/Entering.mp4" -vf 'fps=2/5,scale=324:-2,tile=5x6' -q:v 2 -frames:v 1 "$folder/stills.jpg"
