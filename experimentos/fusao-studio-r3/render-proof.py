#!/usr/bin/env python3
"""Render actual synthetic frame and detector outputs, NOT a browser screenshot."""
import json,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parent
data=json.loads(subprocess.check_output(['node','-e',"""const D=require('./contrast.js'),S=require('./fixtures.js');const rows=['gradient-low','outline-low','invisible'].map((f,i)=>{const q=S.fixture(f,2017319+i*10009);return {family:f,w:q.frame.width,h:q.frame.height,pixels:Array.from(q.frame.rgba),a:D.baseline(q.frame),a5:D.baseline(q.frame,5),b:D.detect(q.frame)}});console.log(JSON.stringify(rows));"""],cwd=root))
font=ImageFont.truetype("DejaVuSans.ttf",18)
big=ImageFont.truetype("DejaVuSans.ttf",25)
scale=2;out=Image.new('RGB',(1160,1040),(16,30,43));draw=ImageDraw.Draw(out)
draw.text((20,15),'FUSÃO R3 — raster sintético real do ensaio, NÃO screenshot',fill=(151,239,244),font=big)
for i,title in enumerate(['RIP original · 45','RIP sensível · 5','R3 adaptativo']):draw.text((20+i*380,59),title,fill=(240,248,251),font=font)
for j,row in enumerate(data):
    y=98+j*305
    for i,rs in enumerate([row['a'],row['a5'],row['b']['regions']]):
        im=Image.frombytes('RGBA',(row['w'],row['h']),bytes(row['pixels'])).convert('RGB').resize((row['w']*scale,row['h']*scale),Image.Resampling.NEAREST)
        d=ImageDraw.Draw(im)
        for r in rs:
            x=r['x']*row['w']*scale/100;yy=r['y']*row['h']*scale/100;w=r['w']*row['w']*scale/100;h=r['h']*row['h']*scale/100
            d.rectangle((x,yy,x+w-1,yy+h-1),outline=(31,255,223),width=2)
        out.paste(im,(20+i*380,y))
        draw.text((20+i*380,y+im.height+5),row['family']+' · '+str(len(rs))+' hipóteses',fill=(240,248,251),font=font)
draw.text((20,1010),'Sem OCR, sem inferência de função. Contornos reais calculados em pixels autorais.',fill=(177,213,220),font=font)
if len(sys.argv)!=2:raise SystemExit('provide output PNG path')
p=Path(sys.argv[1]);assert not p.exists();out.save(p)

