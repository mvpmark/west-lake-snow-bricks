"""Subset the same OFL book face used in the adventure.
Needed only when changing the album text. See README for the source file.
"""
from pathlib import Path
import logging
from fontTools import subset

logging.getLogger('fontTools').setLevel(logging.ERROR)
root=Path(__file__).resolve().parents[1]
source=''.join((root/'docs'/f).read_text() for f in ('album.html','album.mjs','westlake.html'))
source+=''.join(chr(i) for i in range(32,127))
opts=subset.Options()
opts.flavor='woff2'
opts.layout_features=['kern','vert','liga','locl']
opts.hinting=False
font=subset.load_font(str(root/'work/NotoSerifSC.ttf'),opts)
cmap=font.getBestCmap()
chars=''.join(sorted(set(source)))
print(len(chars),'characters, fallback:',''.join(c for c in chars if ord(c)>255 and ord(c) not in cmap))
glyphs=subset.Subsetter(options=opts)
glyphs.populate(text=chars)
glyphs.subset(font)
dest=root/'docs/plates/gallery.woff2'
dest.parent.mkdir(exist_ok=True)
subset.save_font(font,str(dest),opts)
print(dest.name,dest.stat().st_size)
