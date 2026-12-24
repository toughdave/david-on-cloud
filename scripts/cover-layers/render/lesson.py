"""Chalkboard and exercise book textures for the teaching picture (scene.cpp with LESSON=1)."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F='C:/Windows/Fonts/'
def save(a,f):
    a=np.clip(np.asarray(a,np.float32),0,255)/255; Image.fromarray((a*255).astype(np.uint8)).save(f[:-4]+'.png')
    a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32)
    with open(f,'wb') as h: np.array([a.shape[1],a.shape[0]],np.int32).tofile(h); a.tofile(h)
def board():
    W,H=2400,1500; rng=np.random.default_rng(4); base=np.ones((H,W,3))*np.array([32,100,86.])
    n=np.asarray(Image.fromarray((rng.random((12,20))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),float)/255; base+=(n[...,None]-.5)*18
    L=Image.new('RGB',(W,H)); d=ImageDraw.Draw(L); f=lambda s:ImageFont.truetype(F+'segoeprb.ttf',s)
    wh,ye,co,te=(244,244,236),(255,214,110),(255,150,125),(140,236,220)
    def box(x0,y0,x1,y1,c,t,r=26,s=92): d.rounded_rectangle((x0,y0,x1,y1),r,outline=c,width=17); d.text(((x0+x1)/2,(y0+y1)/2),t,font=f(s),fill=c,anchor='mm')
    def arrow(p,c=wh):
        d.line(p,fill=c,width=16,joint='curve'); (a,b),(x,y)=p[-2:]; q=math.atan2(y-b,x-a)
        for s in (2.55,-2.55): d.line((x,y,x+46*math.cos(q+s),y+46*math.sin(q+s)),fill=c,width=16)
    d.text((W/2,140),'Is the number even?',font=f(150),fill=ye,anchor='mm'); d.line((560,248,1840,240),fill=ye,width=9)
    box(130,390,600,570,wh,'Start',90); arrow([(615,480),(800,480)]); box(820,390,1560,570,wh,'Read a number',26,84)
    arrow([(1190,585),(1190,690)]); d.line([(1190,705),(1640,900),(1190,1095),(740,900),(1190,705)],fill=co,width=17,joint='curve'); d.text((1190,872),'Divide by 2.',font=f(76),fill=co,anchor='mm'); 
    d.text((1190,968),'Any left?',font=f(76),fill=co,anchor='mm')
    arrow([(725,900),(400,900),(400,1130)]); d.text((560,840),'No',font=f(84),fill=te,anchor='mm'); box(130,1150,690,1330,te,'It is even')
    arrow([(1655,900),(2000,900),(2000,1130)]); d.text((1840,840),'Yes',font=f(84),fill=te,anchor='mm'); box(1710,1150,2270,1330,te,'It is odd')
    a=np.asarray(L,float); m=a.max(2,keepdims=True)/255; g=np.asarray(Image.fromarray((rng.random((H//2,W//2))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),float)/255; m=m*np.clip(.66+.75*g[...,None],0,1)
    dust=np.asarray(L.filter(ImageFilter.GaussianBlur(26)),float); save(base*(1-m)+a*m+dust*.10,'board.rgb')
def book():
    W,H=1100,1400; im=Image.new('RGB',(W,H),(252,246,230)); d=ImageDraw.Draw(im); f=ImageFont.truetype(F+'segoepr.ttf',112); b=(34,56,170); red=(222,52,44)
    for y in range(230,H-30,130): d.line((0,y,W,y),fill=(170,196,232),width=5)
    d.line((170,0,170,H),fill=(236,150,150),width=6); d.text((210,150),'Even or odd?',font=f,fill=b,anchor='lm')
    for i,(t,ok) in enumerate((('18  even',1),('7  odd',1),('31  even',0),('24  even',1))):
        y=430+i*255; d.text((210,y-20),t,font=f,fill=b,anchor='lm'); x=850
        if ok: d.line([(x-70,y),(x-20,y+55),(x+90,y-85)],fill=red,width=24,joint='curve')
        else: d.line((x-55,y-65,x+65,y+45),fill=red,width=24); d.line((x+65,y-65,x-55,y+45),fill=red,width=24)
    save(im,'book.rgb')
def digits():
    im=Image.new('RGB',(900,300)); d=ImageDraw.Draw(im)
    for i in range(3): d.text((150+300*i,150),str(i+1),font=ImageFont.truetype(F+'segoeuib.ttf',270),fill=(255,255,255),anchor='mm')
    save(im,'digits.rgb')
if __name__=="__main__": board(); book(); digits()
