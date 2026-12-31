"""Pack the optional native edition, including a rebuildable source tree.
Use only the files in the last source commit plus declared local outputs.
No local paths, credentials, or browser traces are included in either package.
"""
import hashlib
import os
from pathlib import Path
from subprocess import check_output
import shutil
import sys
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED

repo=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1] if len(sys.argv)>1 else repo/'work'/'package').resolve()
out.mkdir(parents=True,exist_ok=True)
def sha(name):
 with open(name,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(z,source,target):
 flag=ZIP_STORED if source.suffix in ('.blend','.mp4','.mp3','.webp','.png','.woff2','.snow','.gear') else ZIP_DEFLATED
 z.write(source,target,compress_type=flag,compresslevel=5 if flag==ZIP_DEFLATED else None)

# Keep the five-scene modelling input in Source/art. The assembled six-scene
# file is independent of that original once saved in Blender.
sources=check_output(['git','-C',str(repo),'ls-tree','--name-only','-rz','HEAD']).decode('utf-8').split('\0')
assert not check_output(['git','-C',str(repo),'diff','--name-only','HEAD']).strip()
sources=[(repo/f,'Source/'+f)for f in sources if f]
assert all(not target.startswith(('Source/.env','Source/work/','Source/node_modules/')) for _,target in sources)
assert any(name=='Source/art/Huxinting.blend' for _,name in sources)
root={'Huxinting.html':'dist/index.html','Huxinting.blend':'work/turn/Huxinting.blend',
 'OneLake.blend':'work/turn/OneLake.blend','Finale.mp4':'work/Finale.mp4','开卷.txt':'docs/归舟.txt'}
if (repo/'work/look-Gear530.png').is_file():root['Exploded.png']='work/look-Gear530.png'
for name,f in root.items():
 assert (repo/f).is_file(),f
 assert (repo/f).stat().st_size>1000
 if not (out/name).is_file() or sha(out/name)!=sha(repo/f):shutil.copy2(repo/f,out/name)
entries=[(out/f,f) for f in root]+sources
assert len({dest for _,dest in entries})==len(entries)
records=''.join(sha(src)+'  '+dst+'\n' for src,dst in entries)
archive=out/'Huxinting-V3.1.zip'
with ZipFile(archive.with_suffix('.tmp'),'w',allowZip64=True) as z:
 for source,name in entries:save(z,source,'Huxinting/'+name)
 z.writestr('Huxinting/SHA256SUMS.txt',records)
with ZipFile(archive.with_suffix('.tmp')) as z:
 assert len(z.namelist())==len(entries)+1
 for record in z.read('Huxinting/SHA256SUMS.txt').decode().splitlines():
  digest,dst=record.split('  ',1)
  with z.open('Huxinting/'+dst) as f:assert hashlib.file_digest(f,'sha256').hexdigest()==digest
os.replace(archive.with_suffix('.tmp'),archive)
digest=sha(archive)
archive.with_suffix('.zip.sha256').write_text(digest+'  '+archive.name+'\n')
print('All entries, CRC and contents verified',len(entries),archive.stat().st_size,digest)
