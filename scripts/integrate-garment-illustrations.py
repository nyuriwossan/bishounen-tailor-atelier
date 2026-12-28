"""Append reviewed garment-only artwork to the existing manifest.
Usage: python scripts/integrate-garment-illustrations.py ../garment-sheets
The source sheets, row-major plan, and reviewed grid boundaries must be present.
Never rewrite or regenerate existing assets.
"""
import hashlib,json,sys
from pathlib import Path
from collections import Counter
from PIL import Image, ImageOps, ImageStat

root=Path(__file__).resolve().parents[1]
sheets=Path(sys.argv[1]).resolve()
manifest_path=root/'data/image-manifest.json'
manifest=json.loads(manifest_path.read_text())
prior=list(manifest['assets'])
assert len(prior)==296, 'Run once against the rc.3 manifest'
existing={m['key'] for m in prior}
prior_hashes={m['image']:hashlib.sha256((root/m['image']).read_bytes()).hexdigest() for m in prior}
plan=json.loads((sheets/'plan.json').read_text())
review=json.loads((sheets/'review.json').read_text())
assert len(plan)==len(review['sheets'])
accepted=[]
rejected=[]
for number,items in enumerate(plan,1):
    sid=f'garment-exp-{number:02}'
    src=sheets/f'garment-{number:02}.png'
    entry=review['sheets'][str(number)]
    assert entry['reviewed'],sid
    im=Image.open(src).convert('RGB')
    w,h=im.size
    rb,cb=entry['rows'],entry['columns']
    assert rb[0]==cb[0]==0 and rb[-1]==h and cb[-1]==w
    manifest['groups'].append(dict(id=sid,labelJa='衣装拡充見本 '+str(number),sourceSheet='garment-sheets/'+src.name,rows=3,columns=3,sourceSize=[w,h],gridBoundaries={'rows':rb,'columns':cb},sha256=hashlib.sha256(src.read_bytes()).hexdigest()))
    for i,item in enumerate(items):
        r,c=divmod(i,3)
        if item.get('reject'):
            rejected.append(dict(key=item['key'],sheetId=sid,row=r+1,column=c+1,reason=item['reject']))
            continue
        key=item['key']
        assert key not in existing,key
        x0,x1=cb[c]+5,cb[c+1]-5
        y0,y1=rb[r]+5,rb[r+1]-5
        size=384
        if key=="garment:belly_dance":
            y0,y1,size=6,rb[r+1]-2,374
        cell=im.crop((x0,y0,x1,y1))
        thumb=ImageOps.contain(cell,(size,size),Image.Resampling.LANCZOS)
        paper=tuple(round(v) for v in ImageStat.Stat(cell.crop((0,0,min(12,cell.width),min(12,cell.height)))).median)
        crop=Image.new('RGB',(384,384),paper)
        crop.paste(thumb,((384-thumb.width)//2,(384-thumb.height)//2))
        file='assets/'+key.replace(':','--')+'.webp'
        assert not (root/file).exists(),file
        crop.save(root/file,'WEBP',quality=82,method=6)
        m=dict(type='garment',id=item['id'],key=key,labelJa=item['labelJa'],image=file,sheetId=sid,row=r+1,column=c+1,sourceRect=dict(x=x0,y=y0,width=x1-x0,height=y1-y0),width=384,height=384,exampleOnly=True,category=item['category'])
        manifest['assets'].append(m)
        accepted.append(m)
        existing.add(key)
assert len(accepted)==142,len(accepted)
assert len(manifest['assets'])==438
assert len([m for m in manifest['assets'] if m['type']=='garment'])==248
assert len({m['key'] for m in manifest['assets']})==438
assert len({m['image'] for m in manifest['assets']})==438
hashes={}
for m in manifest['assets']:
    p=root/m['image']
    with Image.open(p) as im:
        assert im.format=='WEBP' and im.size==(384,384),p
        im.load()
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    assert digest not in hashes,(p,hashes.get(digest))
    hashes[digest]=m['key']
    if m['image'] in prior_hashes: assert digest==prior_hashes[m['image']],p
assert len(list((root/'assets').glob('*.webp')))==438
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
p=root/'src/phase2-data.js'
s=p.read_text()
prefix=s.split('export const imageManifest = ')[0]
assert prefix!=s
p.write_text(prefix+'export const imageManifest = '+json.dumps(manifest['assets'],ensure_ascii=False,separators=(',',':'))+';\n')
old=sum((root/m['image']).stat().st_size for m in prior)
total=sum((root/m['image']).stat().st_size for m in manifest['assets'])
report=dict(previousCount=len(prior),newCount=len(accepted),totalCount=len(manifest['assets']),previousBytes=old,totalBytes=total,addedBytes=total-old,counts=dict(Counter(m['category'] for m in accepted)),rejected=rejected,accepted=accepted)
(root/'data/garment-image-expansion.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
(root/'data/garment-image-plan.json').write_text(json.dumps({'sheets':plan,'review':review},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ('accepted','rejected')},ensure_ascii=False,indent=2))
