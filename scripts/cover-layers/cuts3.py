"""Moving layers of the three covers made by pics2.py."""
from pics2 import *
C={}
def cover(n): return lambda f:C.setdefault(n,f)
@cover('switch-vlan-check')
def f(c):
    blank=frame('sw/blank.bin'); none=frame('sw/none.bin'); s=scr
    body=poly(s(30,320),s(1770,320),s(1770,1000),s(30,1000)); low=rect(350,235,250,165)
    for i,y in enumerate(ROWS):
        c.items.append(('+row%d'%i,delta(c.src,blank,20,poly(s(60,y-80),s(1300,y-80),s(1300,y+80),s(60,y+80)),g=1))); c.items.append(('+tick%d'%i,delta(c.src,blank,20,poly(s(1300,y-80),s(1700,y-80),s(1700,y+80),s(1300,y+80)),g=1)))
    c.items.append(('+none',delta(none,blank,20,body,g=1))); F=[frame('sw/%d.bin'%i) for i in range(13)]
    leds=np.zeros((H,W),bool); led=lambda i,y:rect(ledx(i,y)[0]-7,ledx(i,y)[1]-4,14,8)
    for i in range(8,12):
        for y in (.31,-.23): leds|=led(i,y)
    own=led(10,-.23); leds&=~own; soft1=lambda m:cv2.GaussianBlur(m.astype(np.float32),(0,0),1) # the light above the cable stays with the cable
    c.items.append(('+up',np.dstack([c.src,soft1(leds)*255]))); a=delta(F[0],blank,10,low)[...,3]
    c.items.append(('+f0',np.dstack([c.src,np.maximum(a*(1-soft1(leds)),soft1(own)*255)])))
    for i,f in enumerate(F[1:],1): c.items.append(('+f%d'%i,delta(f,blank,10,low)))
    c.patch(blank,(delta(c.src,blank,9,low)[...,3]>20)|leds|own); c.patch(blank,body)
@cover('role-guides-manual')
def f(c):
    A=frame('mn/A.bin',7); B=frame('mn/B.bin',7); box=~(ell(546,308,61,61)|rect(488,262,112,138)) # leave the tick badge alone
    c.patch(c.src,rect(262,200,8,8)); c.items.append(('+next',delta(B,A,box=box)))
    for i in range(1,13): c.items.append(('+a%d'%i,delta(frame('mn/a%d.bin'%i,7),B,13,box,300,12,5,True)))
@cover('sign-in-padlock')
def f(c):
    P=clean_lock(Cover('systems-support-troubleshooting')); scr_=poly(*SCREEN)
    h=cv2.cvtColor(P.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(float); k=np.clip((h[...,1]-60)/60,0,1); h[...,0]-=13*k; h[...,2]=np.clip(h[...,2]*(1+.08*k),0,255); T=cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(float)
    c.items.append(('+open',np.dstack([T,cv2.GaussianBlur(scr_.astype(np.float32),(0,0),1)*255])))
    for i in range(14):
        im,a,sh=cut('render/lk/%d.bin'%i,'render/lk/b.bin',7); sh=lockfade(sh)*.75; sh=np.where(sh<.02,0,sh); t=a+(1-a)*sh; c.items.append(('+f%d'%i,np.dstack([im*(a/np.maximum(t,1e-3))[...,None],t*255])))
    c.peel('tick',line([(498,181),(505,188.5),(516.5,174.5)],12),thr=50); c.patch(P,scr_&rect(150,75,180,160))
