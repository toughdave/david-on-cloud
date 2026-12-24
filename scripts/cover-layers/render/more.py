"""Textures for the switch, manual and padlock covers."""
from lesson import *
B=ImageFont.truetype
def ft(n,s): return B(F+n,s)
def term(state,f):
    im=Image.new('RGB',(1800,1040),(10,20,58)); d=ImageDraw.Draw(im); d.rectangle((0,0,1800,120),fill=(30,62,180))
    for i,c in enumerate(((255,120,100),(255,190,90),(90,225,190))): d.ellipse((50+80*i,38,94+80*i,82),fill=c)
    m=ft('consolab.ttf',104)
    if state: d.text((90,235),'> ping VLAN 30',font=m,fill=(255,214,120),anchor='lm')
    if state==2:
        for i in range(4):
            y=410+165*i; d.text((90,y),'Reply received',font=m,fill=(150,240,220),anchor='lm'); p=[(1390,y),(1436,y+44),(1530,y-54)]; d.line(p,fill=(80,240,150),width=30,joint='curve'); [d.ellipse((a-15,b-15,a+15,b+15),fill=(80,240,150)) for a,b in p]
    if state==1:
        for i in range(4): d.text((90,410+165*i),'No reply',font=m,fill=(255,140,120),anchor='lm')
    save(im,f)
def panel():
    im=Image.new('RGB',(1800,340)); d=ImageDraw.Draw(im); d.text((40,170),'3850',font=ft('segoeuib.ttf',190),fill=(255,255,255),anchor='lm'); d.text((1160,170),'VLAN 30',font=ft('segoeuib.ttf',150),fill=(255,255,255),anchor='mm'); save(im,'panel.rgb')
def page(kind,f):
    W,H=1160,1440; im=Image.new('RGB',(W,H),(250,242,222)); d=ImageDraw.Draw(im); n=(30,48,150); g=(150,164,210); acc={'L':(38,84,214),'A':(232,92,72),'B':(22,160,150)}[kind]
    d.rounded_rectangle((90,90,W-90,270),36,fill=acc); d.text((W/2,176),{'L':'Chapters','A':'Coach guide','B':'Client guide'}[kind],font=ft('segoeuib.ttf',120),fill=(255,255,255),anchor='mm')
    if kind=='L':
        for i in range(6):
            y=390+i*170; c=((232,92,72),(22,160,150),(255,158,70),(38,84,214))[i%4]; d.rounded_rectangle((100,y-46,192,y+46),20,fill=c); d.text((146,y-3),str(i+1),font=ft('segoeuib.ttf',66),fill=(255,255,255),anchor='mm'); w=(700,560,760,620,680,520)[i]; d.rounded_rectangle((240,y-34,240+w,y-6),14,fill=n); d.rounded_rectangle((240,y+14,240+w*.7,y+34),10,fill=g)
    else:
        a=kind=='A'; d.rounded_rectangle((110,330,W-110,800),34,fill=(22,40,130)); d.rounded_rectangle((140,400,W-140,770),16,fill=(206,240,236) if a else (255,226,204))
        for i in range(3): d.ellipse((150+44*i,350,176+44*i,376),fill=(255,255,255))
        if a:
            for r in range(3):
                for c in range(5): d.rounded_rectangle((185+c*162,430+r*108,315+c*162,512+r*108),12,fill=acc if (r,c)==(1,2) else (120,200,205))
        else: d.ellipse((230,455,400,625),fill=acc); d.pieslice((190,640,440,880),180,360,fill=acc); d.rectangle((190,771,440,880),fill=(22,40,130)); [d.rounded_rectangle((520,470+90*i,(950,860,700)[i],515+90*i),20,fill=(acc if i==2 else n)) for i in range(3)]
        if not a: d.rounded_rectangle((110,771,W-110,800),10,fill=(22,40,130)); d.rectangle((110,800,W-110,890),fill=(250,242,222))
        for i in range(3):
            y=905+i*165; d.ellipse((110,y-52,214,y+52),fill=acc); d.text((162,y-4),str(i+1),font=ft('segoeuib.ttf',72),fill=(255,255,255),anchor='mm'); w=((760,600,700),(640,740,560))[not a][i]; d.rounded_rectangle((260,y-36,260+w,y-6),15,fill=n); d.rounded_rectangle((260,y+16,260+w*.66,y+38),11,fill=g)
    save(im,f)
if __name__=='__main__':
    term(0,'term0.rgb'); term(1,'term1.rgb'); term(2,'term2.rgb'); panel(); page('L','pageL.rgb'); page('A','pageA.rgb'); page('B','pageB.rgb')
