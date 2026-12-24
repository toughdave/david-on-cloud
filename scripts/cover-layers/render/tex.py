import numpy as np
from PIL import Image, ImageDraw, ImageFont
F='C:/Windows/Fonts/'
def save(im,f):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32)
    with open(f,'wb') as h: np.array([a.shape[1],a.shape[0]],np.int32).tofile(h); a.tofile(h)
SC=[(78,64,71),(55,82,69),(91,73,88),(62,58,66),(84,79,90)]
NW=(150,205,120,175,140)
def screen(rows,ticks,f):
    W,H=2016,1200; im=Image.new('RGB',(W,H),(9,64,110)); d=ImageDraw.Draw(im); font=ImageFont.truetype(F+'segoeuib.ttf',104)
    m=40; cols=[m,660,960,1260,1560,W-m]; hh=170; rh=(H-2*m-hh)/5; g=5
    for j in range(5):
        d.rounded_rectangle((cols[j]+g,m+g,cols[j+1]-g,m+hh-g),10,fill=(22,66,214))
        w=(cols[j+1]-cols[j])*(.5 if j else .42); cx=(cols[j]+cols[j+1])/2
        d.rounded_rectangle((cx-w/2,m+hh/2-15,cx+w/2,m+hh/2+15),15,fill=(150,190,255))
    for i in range(5):
        y=m+hh+i*rh
        for j in range(5):
            c=(255,158,84) if j==4 else (118,226,200) if i%2 else (132,236,210)
            d.rounded_rectangle((cols[j]+g,y+g,cols[j+1]-g,y+rh-g),10,fill=c)
        if i in rows:
            d.ellipse((cols[0]+60,y+rh/2-40,cols[0]+140,y+rh/2+40),fill=(22,48,150)); d.rounded_rectangle((cols[0]+175,y+rh/2-20,cols[0]+175+NW[i]*1.9,y+rh/2+20),20,fill=(22,48,150))
            for j in range(3): d.text(((cols[j+1]+cols[j+2])/2,y+rh/2),str(SC[i][j]),fill=(16,34,120),font=font,anchor='mm')
        if i in ticks:
            cx=(cols[4]+cols[5])/2; cy=y+rh/2; p=[(cx-62,cy+4),(cx-18,cy+46),(cx+66,cy-46)]
            d.line(p,fill=(22,32,130),width=30,joint='curve'); [d.ellipse((x-15,z-15,x+15,z+15),fill=(22,32,130)) for x,z in p]
    save(im,f); im.save(f[:-4]+'.png')
def sheet(f):
    W,H=1060,1420; im=Image.new('RGB',(W,H),(250,240,212)); d=ImageDraw.Draw(im); font=ImageFont.truetype(F+'segoeuib.ttf',74); n=(30,48,150)
    d.rounded_rectangle((90,85,620,135),25,fill=n); d.rounded_rectangle((90,170,430,200),15,fill=(120,140,215))
    x=[90,440,615,790,970]; y0=265; rh=128
    d.rectangle((90,y0,970,y0+90),fill=(38,84,214))
    for j in range(4): cx=(x[j]+x[j+1])/2; w=(x[j+1]-x[j])*.45; d.rounded_rectangle((cx-w/2,y0+36,cx+w/2,y0+54),9,fill=(190,212,255))
    for i in range(7):
        y=y0+90+i*rh
        if i<6:
            d.rounded_rectangle((120,y+rh/2-15,120+(210,270,170,250,190,230)[i],y+rh/2+15),15,fill=(70,86,165))
            for j in range(3): d.text(((x[j+1]+x[j+2])/2,y+rh/2),str((SC+[(47,68,75)])[i][j]),fill=n,font=font,anchor='mm')
        d.line((90,y,970,y),fill=(110,130,205),width=5)
    for k in x: d.line((k,y0,k,y0+90+6*rh),fill=(110,130,205),width=5)
    save(im,f); im.save(f[:-4]+'.png')
R=range(5); screen(R,R,'full.rgb'); screen([],[],'blank.rgb'); screen(R,[],'rows.rgb'); sheet('sheet.rgb')
