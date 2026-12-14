# Asset pipeline: key the magenta sprite sheets, slice the eight fish,
# trim and compress everything into game/assets (312 KB total, offline).
# Raw generated art lives outside the repo; rerun after regenerating it.
from PIL import Image
import os, math
src='/home/hatch/workspace/makefun/assets-v2'
out='/home/hatch/workspace/makefun/lantern-tide-fishing/game/assets'
os.makedirs(out, exist_ok=True)
bg=Image.open(f'{src}/media-generation-lantern-tide-bg-0-577e78d5-8b02-4774-8f6a-57bf97065e16.jpg').convert('RGB')
print('bg',bg.size)
# crop to 920x720 ratio, keep left dock: crop width = h*920/720
w,h=bg.size; cw=int(h*920/720)
if cw<=w:
    bg=bg.crop((0,0,cw,h))
else:
    ch=int(w*720/920); bg=bg.crop((0,0,w,ch))
bg=bg.resize((920,720), Image.LANCZOS)
bg.save(f'{out}/lake-dusk.jpg', quality=80, optimize=True)

def key_magenta(im):
    im=im.convert('RGBA')
    px=im.load(); W,H=im.size
    for y in range(H):
        for x in range(W):
            r,g,b,a=px[x,y]
            # distance to magenta; magenta has high r,b low g
            m=min(r,b)-g
            if m>70 and r>90 and b>90:
                alpha=max(0,min(255,int((170-m)*2.2)))
                # despill: pull r,b toward g
                r=int(g+(r-g)*0.25); b=int(g+(b-g)*0.25)
                px[x,y]=(r,g,b,alpha)
            elif m>35 and r>80 and b>80:
                r=int(g+(r-g)*0.55); b=int(g+(b-g)*0.55)
                px[x,y]=(r,g,b,255)
    return im

def trim(im, pad=6):
    bbox=im.getchannel('A').getbbox()
    if not bbox: return im
    x0,y0,x1,y1=bbox
    return im.crop((max(0,x0-pad),max(0,y0-pad),min(im.width,x1+pad),min(im.height,y1+pad)))

sheet=Image.open(f'{src}/media-generation-lantern-tide-fish-sheet-0-d505f116-6f5e-4f22-9a85-277386a28761.png')
print('sheet',sheet.size)
names=['minnow','perch','carp','trout','koi','catfish','eel','pike']
W,H=sheet.size
for i,name in enumerate(names):
    col,row=i%4,i//4
    cell=sheet.crop((col*W//4,row*H//2,(col+1)*W//4,(row+1)*H//2))
    fish=trim(key_magenta(cell))
    # resize max width 380
    if fish.width>380:
        fish=fish.resize((380,int(fish.height*380/fish.width)), Image.LANCZOS)
    fish.save(f'{out}/fish-{name}.webp', quality=86, method=6)
    print(name, fish.size, os.path.getsize(f'{out}/fish-{name}.webp'))

ang=Image.open(f'{src}/media-generation-lantern-tide-angler-0-e02f42d8-c547-48a8-b431-4c6db7aa7ebf.png')
print('angler',ang.size)
ang=trim(key_magenta(ang))
ang=ang.resize((int(ang.width*420/ang.height),420), Image.LANCZOS)
ang.save(f'{out}/angler.webp', quality=86, method=6)
print('angler out',ang.size, os.path.getsize(f'{out}/angler.webp'))
print('bg bytes', os.path.getsize(f'{out}/lake-dusk.jpg'))
