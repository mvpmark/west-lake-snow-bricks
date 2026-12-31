#!/bin/sh
# From the project root
# node build.mjs --qa
# DIR=work/film W=1920 H=1080 node tests/final-cut.mjs
# DIR=work/film node tests/cut-audio.mjs
# sh tests/ending.sh
set -eu
dir=${DIR:-work/film}
dest=${1:-work/Finale.mp4}
python3 - "$dir" <<'PY'
import sys, pathlib
p=pathlib.Path(sys.argv[1])
for i in range(1332):
 src=p/f'{i:05d}.jpg'
 assert src.exists() and src.stat().st_size>1000, (i,src)
for f in ['spoken','quiet']:
 assert (p/(f+'.f32')).stat().st_size==21312000
PY
ffmpeg -hide_banner -loglevel error -stats -nostdin -y -framerate 24 -i "$dir/%05d.jpg" \
 -f f32le -ar 48000 -ac 2 -i "$dir/spoken.f32" -f f32le -ar 48000 -ac 2 -i "$dir/quiet.f32" \
 -f ffmetadata -i tests/ending.ffmeta -map 0:v -map 1:a -map 2:a -map_metadata 3 -map_chapters 3 \
 -vf "scale=out_range=tv:in_range=pc:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p" \
 -c:v libx264 -crf 16 -preset slow -threads:v 3 -pix_fmt yuv420p -profile:v high -level 4.1 \
 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -g 48 -keyint_min 12 \
 -force_key_frames chapters -af volume=3.05dB -c:a aac -b:a 224k \
 -metadata:s:a:0 language=zho -metadata:s:a:0 handler_name="中文对白 · 舟子" -disposition:a:0 default \
 -metadata:s:a:1 language=zxx -metadata:s:a:1 handler_name="无对白 · 雪声与配乐" -disposition:a:1 0 \
 -t 55.5 -movflags +faststart "$dest"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration:stream_tags=handler_name,language:chapter=start_time,end_time -of compact "$dest"
