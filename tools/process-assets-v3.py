# v3 assets: key the icon sheet and the legendary fish into game/assets.
from PIL import Image
import os
src='/home/hatch/workspace/makefun/assets-v3'
out='/home/hatch/workspace/makefun/lantern-tide-fishing/game/assets'

def key_magenta(im):
    im=im.convert('RGBA'); px=im.load(); W,H=im.size
    for y in range(H):
        for x in range(W):
            r,g,b,a=px[x,y]; m=min(r,b)-g
            if m>70 and r>90 and b>90:
                alpha=max(0,min(255,int((170-m)*2.2)))
                px[x,y]=(int(g+(r-g)*0.25),g,int(g+(b-g)*0.25),alpha)
            elif m>35 and r>80 and b>80:
                px[x,y]=(int(g+(r-g)*0.55),g,int(g+(b-g)*0.55),255)
    return im

def trim(im, pad=6):
    bbox=im.getchannel('A').getbbox()
    if not bbox: return im
    x0,y0,x1,y1=bbox
    return im.crop((max(0,x0-pad),max(0,y0-pad),min(im.width,x1+pad),min(im.height,y1+pad)))

sheet=Image.open(f'{src}/media-generation-lantern-tide-icons-v3-0-09deb45b-0180-4628-81c4-f25f80cb15f0.png')
names=['worm','corn','grub','lure','rod','reel','line','coins']
W,H=sheet.size
for i,name in enumerate(names):
    col,row=i%4,i//4
    cell=sheet.crop((col*W//4,row*H//2,(col+1)*W//4,(row+1)*H//2))
    icon=trim(key_magenta(cell))
    icon.thumbnail((160,160), Image.LANCZOS)
    icon.save(f'{out}/icon-{name}.webp', quality=86, method=6)
    print(name, icon.size, os.path.getsize(f'{out}/icon-{name}.webp'))

lev=Image.open(f'{src}/media-generation-lantern-leviathan-0-d6fad88b-bd40-4e9c-806e-6901ce6091fa.png')
lev=trim(key_magenta(lev))
lev.thumbnail((520,300), Image.LANCZOS)
lev.save(f'{out}/fish-leviathan.webp', quality=86, method=6)
print('leviathan', lev.size, os.path.getsize(f'{out}/fish-leviathan.webp'))
