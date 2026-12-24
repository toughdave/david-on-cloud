"""Build the two redrawn covers (still pictures) from the renders in render/."""
import sys; sys.path.insert(0,'render')
import cv2,numpy as np,os,shutil
from layers import *
from view import load,tone
from dn import pic
os.makedirs('new',exist_ok=True)
SCREEN=[(295.06,69.79),(559.54,67.91),(553.86,231.54),(293.82,220.15)]
_M=cv2.getPerspectiveTransform(np.float32([(0,0),(2016,0),(2016,1200),(0,1200)]),np.float32(SCREEN))
def at(x,y): v=_M@np.array([x,y,1.]); return (round(v[0]/v[2],1),round(v[1]/v[2],1))
COLS=[40,660,960,1260,1560,1976]
def cell(i,j): y=210+i*190; return [at(COLS[j],y),at(COLS[j+1],y),at(COLS[j+1],y+190),at(COLS[j],y+190)]
def tick(i): x=1768; y=305+i*190; return [at(x-62,y+4),at(x-18,y+46),at(x+66,y-46)]
def lum(f): return load(f)[...,:3]
def shadow(a,b,ids,s):
    r=(a.mean(2)+1e-4)/(b.mean(2)+1e-4); r=np.where(b.mean(2)<1e-5,1,r); m=(ids<.02).astype(np.float32); m*=(b.mean(2)>1e-5)
    g=lambda x:cv2.GaussianBlur(x.astype(np.float32),(0,0),s); r=g(r*m)/np.maximum(g(m),1e-3); r=np.where(g(m)<.01,1,r)
    return np.clip(r,.35,1)
def cut(f,bare,s):
    """Arrow sprite (BGR, straight alpha) and its soft shadow strength."""
    A=load(f); B=load(bare)[...,:3]; a=A[...,3]; sh=shadow(A[...,:3],B,a,s)
    bg=B*sh[...,None]; c=(A[...,:3]-(1-a[...,None])*bg)/np.maximum(a,.05)[...,None]
    i=(tone(c)[...,::-1]*255).clip(0,255).astype(np.uint8); i=cv2.fastNlMeansDenoisingColored(i,None,2.2,6,5,11)
    i=cv2.inpaint(i,((a<.97)*255).astype(np.uint8)&(grow_px(a>.02,2)*255).astype(np.uint8),3,cv2.INPAINT_TELEA)
    return i.astype(float),a,1-sh
def grow_px(m,r): return cv2.dilate(m.astype(np.uint8),np.ones((2*r+1,)*2,np.uint8))
def fade(sh,W0):
    """Keep the shadow inside the drawn window and off its borders."""
    h,w=sh.shape; x=np.linspace(0,1,w)[None]; y=np.linspace(0,1,h)[:,None]
    k=np.clip(np.minimum(np.minimum(x-.34,.81-x)/.05,np.minimum(y-.30,.91-y)/.05),0,1); return sh*k
def grade(i):
    """A little more contrast and darker corners, like the other covers."""
    h,w=i.shape[:2]; y,x=np.mgrid[-1:1:h*1j,-1:1:w*1j]; f=i.astype(float); f=(f-105)*1.13+103; return (f*(1.03-.10*(x*x+y*y))[...,None]).clip(0,255).astype(np.uint8)
if __name__=='__main__':
    n='systems-implementation-change-check'
    import plate
    P=plate.rebuild(cv2.imread(sys.argv[1]+'/img/projects/covers/systems-implementation-qa-playbooks.jpg')).astype(np.float32)
    i,a,sh=cut('render/arrowL.bin','render/abareL.bin',9); sh=fade(sh,1536)[...,None]*.8; a=a[...,None]
    out=(P*(1-sh))*(1-a)+i*a
    cv2.imwrite(f'new/{n}.png',out.clip(0,255).astype(np.uint8)); cv2.imwrite('new/clear.png',P.clip(0,255).astype(np.uint8))
    if len(sys.argv)<3:
        cv2.imwrite('new/student-records-scanner.png',grade(pic('render/full.bin',4))); cv2.imwrite('new/plate.png',grade(pic('render/plate.bin',4)))
        from PIL import Image
        for k in (n,'student-records-scanner'):
            im=Image.fromarray(cv2.imread(f'new/{k}.png')[...,::-1]); o=sys.argv[1]+'/img/projects/covers/'+k
            im.save(o+'.jpg',quality=88,optimize=True); im.resize((1200,800),Image.LANCZOS).save(o+'-web.webp',quality=88,method=6); im.resize((720,480),Image.LANCZOS).save(o+'-720.webp',quality=82,method=6)
            shutil.copyfile(o+'-web.webp',f'src/{k}-web.webp')
