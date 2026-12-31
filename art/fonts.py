"""Subset the two OFL web typefaces. Only needed after changing the script or UI."""
from pathlib import Path
from fontTools import subset
import re,logging
R=Path(__file__).resolve().parents[1]
logging.getLogger("fontTools").setLevel(logging.ERROR)
source=''.join(p.read_text()for p in (R/'game').rglob('*') if p.suffix in ('.html','.js','.css'))
source+=''.join(chr(x) for x in range(32,127))+'＋×−＝△→↔—〜「」『』【】〔〕（）《》“”・·　、！？，。…ⅠⅡⅢⅣⅤ东南西北春夏秋冬一二三四五六七八九十百千万甲乙丙丁壹贰叁肆伍陆柒捌玖拾药声颜色舟壶山溪岸水高处知归度轻细雪相入梦飞僧塔非凡灯空灵痴痕点芥粒应无所住而生其心余白热暖拏重设同层客余炉'
source+="".join(p.read_text() for p in (R/"art").glob("*.py"))+"№"
calligraphy='积木西湖山水沙盘取景记起伏一芥舟湖心亭金陵席枝梅檐角铎雪压松拼搭台湖心亭看雪明张岱卷一西南北杭州金陵梦忆清喜阁应无所住而生其心系于相守空白照见应缘壹贰叁肆伍陆柒捌玖拾痴我客舟子独往痕点芥粒酒炉余温邀声看风归手水停暖行见映隐听色天地山人道醒观渡经'
for name,src,glyphs in [('brush','brush',calligraphy),('serif','NotoSerifSC',source)]:
 s=subset.Options();s.flavor='woff2';s.layout_features=['kern','vert','liga','locl'];s.hinting=False
 font=subset.load_font(str(R/'work'/(src+'.ttf')),s)
 cs=font.getBestCmap()
 text=''.join(sorted(set(glyphs)))
 missing=[c for c in text if ord(c)>255 and ord(c) not in cs]
 print(name,len(text),'chars, fallback:',''.join(missing))
 sub=subset.Subsetter(options=s);sub.populate(text=text);sub.subset(font)
 subset.save_font(font,str(R/'static'/'fonts'/(name+'.woff2')),s)
