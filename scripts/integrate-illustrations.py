"""Crop the reviewed 3×3 artwork sheets without altering the legacy WebPs.
Usage: python scripts/integrate-illustrations.py /path/to/expansion-sheets
Only rows explicitly admitted by the review ledger are included.
"""
import hashlib, json, sys
from collections import Counter
from pathlib import Path
from PIL import Image, ImageOps, ImageStat

root = Path(__file__).resolve().parent.parent
sheets = Path(sys.argv[1]).resolve()
manifest_path = root/'data/image-manifest.json'
manifest=json.loads(manifest_path.read_text())
plan=json.loads((root/'data/phase2-image-plan.json').read_text())['candidates']
review=json.loads((root/'data/phase2-image-review.json').read_text())
approved=set(review['approvedSheetNumbers'])
rejected=review['rejected']
legacy=[m for m in manifest['assets'] if not m['sheetId'].startswith('ext-')]
assert len(legacy)==99
for m in manifest['assets']:
    if m['sheetId'].startswith('ext-'):
        (root/m['image']).unlink(missing_ok=True)
manifest['assets']=legacy.copy()
manifest['groups']=[g for g in manifest['groups'] if not g['id'].startswith('ext-')]
groups=[plan[i:min(i+9,192)] for i in range(0,192,9)]+[plan[192:]]
counts=Counter()
decisions=[]
for number,items in enumerate(groups,1):
    sheet_id=f'ext-{number:02}'
    if number not in approved:
        decisions.extend(dict(key=item['key'],status='not-reviewed',sheetId=sheet_id) for item in items)
        continue
    src=sheets/f'{sheet_id}.png'
    im=Image.open(src).convert('RGB')
    w,h=im.size
    assert abs(w-h)<=3, (sheet_id,w,h)
    grid=review['gridBoundaries'][sheet_id]
    rb,cb=grid['rows'],grid['columns']
    assert rb[0]==cb[0]==0 and rb[-1]==h and cb[-1]==w
    manifest['groups'].append(dict(id=sheet_id,labelJa='拡張見本 '+str(number),sourceSheet='expansion-sheets/'+src.name,rows=3,columns=3,sourceSize=[w,h],gridBoundaries=grid,sha256=hashlib.sha256(src.read_bytes()).hexdigest()))
    for i,item in enumerate(items):
        r,c=divmod(i,3)
        key=item['key']
        if key in rejected:
            decisions.append(dict(key=key,status='rejected',sheetId=sheet_id,row=r+1,column=c+1,reason=rejected[key]))
            continue
        # Use the observed grid separators, not assumed thirds. Preserve aspect ratio.
        x0,x1=cb[c]+5,cb[c+1]-5
        y0,y1=rb[r]+5,rb[r+1]-5
        cell=im.crop((x0,y0,x1,y1))
        thumb=ImageOps.contain(cell,(384,384),Image.Resampling.LANCZOS)
        # Fill any small outer margin with sampled paper, without stretching the clothes.
        border=cell.crop((0,0,min(12,cell.width),min(12,cell.height)))
        paper=tuple(round(v) for v in ImageStat.Stat(border).median)
        crop=Image.new('RGB',(384,384),paper)
        crop.paste(thumb,((384-thumb.width)//2,(384-thumb.height)//2))
        file='assets/'+key.replace(':','--')+'.webp'
        assert not (root/file).exists(), key
        crop.save(root/file,'WEBP',quality=82,method=6)
        manifest['assets'].append(dict(type=key.split(':')[0],id=item['id'],key=key,labelJa=item['labelJa'],image=file,sheetId=sheet_id,row=r+1,column=c+1,sourceRect=dict(x=x0,y=y0,width=x1-x0,height=y1-y0),width=384,height=384,exampleOnly=True,category=item['category']))
        counts[item['category']]+=1
        decisions.append(dict(key=key,status='accepted',sheetId=sheet_id,row=r+1,column=c+1))
assert len({m['key'] for m in manifest['assets']})==len(manifest['assets'])
assert len({m['image'] for m in manifest['assets']})==len(manifest['assets'])
hashes={}
for m in manifest['assets']:
    p=root/m['image']
    with Image.open(p) as im:
        assert im.format=='WEBP' and im.size==(384,384),p
        im.load()
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    assert digest not in hashes,(p,hashes.get(digest))
    hashes[digest]=m['key']
assert len(list((root/'assets').glob('*.webp')))==len(manifest['assets'])
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
p=root/'src/phase2-data.js'
source=p.read_text()
prefix=source.split('export const imageManifest = ')[0]
assert prefix!=source
p.write_text(prefix+'export const imageManifest = '+json.dumps(manifest['assets'],ensure_ascii=False,separators=(',',':'))+';\n')
old=sum((root/m['image']).stat().st_size for m in legacy)
total=sum((root/m['image']).stat().st_size for m in manifest['assets'])
report=dict(legacyCount=len(legacy),newCount=sum(counts.values()),totalCount=len(manifest['assets']),legacyBytes=old,totalBytes=total,addedBytes=total-old,counts=dict(counts),decisions=decisions)
(root/'data/phase2-image-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='decisions'},ensure_ascii=False,indent=2))
