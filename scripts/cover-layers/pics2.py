"""Switch, manual and padlock covers: still pictures from render/, then their moving layers."""
import sys; sys.path.insert(0,'render')
import cv2,numpy as np,os,shutil,math
from layers import *
import pics
from pics import grade,cut,fade,load
from dn import pic
def big(i): return cv2.resize(i,(W,H),interpolation=cv2.INTER_AREA).astype(float) if i.shape[1]!=W else i.astype(float)
def frame(f,h=5): return big(grade(pic('render/'+f,h)))
def delta(new,old,thr=9,box=None,least=40,g=2,soft=1.5,solid=False):
    """The part of one picture that differs from another, as a sprite."""
    d=cv2.GaussianBlur(np.abs(new-old).max(2),(0,0),1.6); seen=((new.max(2)>0)&(old.max(2)>0)).astype(np.uint8); seen=cv2.morphologyEx(seen,cv2.MORPH_CLOSE,np.ones((5,5))); seen[:12]=seen[12]; seen=cv2.erode(seen,np.ones((25,25)))>0; m=(d>thr)&seen
    if box is not None: m&=box
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); keep=np.zeros(n,bool); keep[1:]=st[1:,4]>least; m=keep[lab]
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))>0
    if solid: cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=cv2.drawContours(np.zeros((H,W),np.uint8),cs,-1,1,-1)>0
    a=cv2.GaussianBlur(grow(m,g).astype(np.float32),(0,0),soft)*seen
    if box is not None: a=a*box
    return np.dstack([new,a*255])
# Where a point of the scene lands in the 600 x 400 frame (same camera as scene.cpp).
def rot(yaw,pitch):
    cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pitch),math.sin(pitch)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])
def cam(eye,look,tn):
    eye,look=np.array(eye,float),np.array(look,float); f=look-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
    def p(v): q=np.array(v)-eye; z=q@f; return [round(float((q@r/z/tn/1.5+1)*300),1),round(float((1-q@u/z/tn)*200),1)]
    return p
SW=cam((0,5,15.3),(0,2.22,0),math.tan(.2175)); MM=rot(-.10,-.04); MC=np.array([-1.0,3.62,-2.3])
def scr(x,y): return SW(MC+MM@np.array([(x/1800*2-1)*2.54,.05+(1-y/1040*2)*1.467,.10])) # terminal pixel to frame
def ledx(i,y): return SW(np.array([0,.80,0])+rot(.10,0)@np.array([-1.55+.40*i,y,1.4]))
ROWS=[410+165*i for i in range(4)]
SCREEN=[(67,51.5),(313.5,68.5),(324.5,224.5),(74.5,231.5)]
def clean_lock(c):
    region=grow(poly((224,169),(263,169),(265,203),(223,203)),3)|line([(231,174),(231,162),(236,153),(243,150),(250,153),(255,162),(255,174)],12)|poly((231,174),(231,160),(243,150),(255,160),(255,174))
    side=rect(208,140,60,56); wide=(region|(grow(ell(198.8,193,43.5,46),7)&side))&~ell(198,120,30,28)
    bare=smooth(c.base,wide|(ell(198.6,193,44,47)&rect(140,100,120,96)))
    # The shoulder behind the lock mirrors the one on the left.
    xx,yy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); flip=cv2.remap(c.base.astype(np.float32),2*198.75*K-1-xx,yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    out=np.where(wide[...,None],bare,c.base); a=np.clip((flip[...,2]-45)/120,0,1)[...,None]*side[...,None]; w=np.where(side,np.clip((xx/K-208)/6,0,1),1)[...,None]
    return c.base*(1-w)+(out*(1-a)+flip*a)*w
NAMES=('switch-vlan-check','role-guides-manual','sign-in-padlock')
def save(im,k,R):
    from PIL import Image
    im=Image.fromarray(im.clip(0,255).astype(np.uint8)[...,::-1]); o=R+'/img/projects/covers/'+k
    im.save(o+'.jpg',quality=88,optimize=True); im.resize((1200,800),Image.LANCZOS).save(o+'-web.webp',quality=88,method=6); im.resize((720,480),Image.LANCZOS).save(o+'-720.webp',quality=82,method=6); shutil.copyfile(o+'-web.webp',f'src/{k}-web.webp')
def lock_still(R):
    c=Cover('systems-support-troubleshooting'); P=clean_lock(c); S=(1536,1024); b=cv2.imread(R+'/img/projects/covers/systems-support-troubleshooting.jpg').astype(np.float32)
    m=cv2.resize(cv2.GaussianBlur((np.abs(P-c.base).max(2)>1).astype(np.float32),(0,0),2),S)[...,None]; m=np.clip(m*2,0,1); b=b*(1-m)+cv2.resize(P,S,interpolation=cv2.INTER_CUBIC)*m
    i,a,sh=cut('render/lk/full.bin','render/lk/bare.bin',9); sh=lockfade(sh)[...,None]*.75; a=a[...,None]; return b*(1-sh)*(1-a)+i*a,P
def lockfade(sh):
    h,w=sh.shape; x=np.linspace(0,1,w)[None]; y=np.linspace(0,1,h)[:,None]; return sh*np.clip(np.minimum(np.minimum(x-.24,.66-x)/.05,np.minimum(y-.18,.74-y)/.05),0,1)*(poly(*[(x,y) for x,y in SCREEN]) if w==W else cv2.resize(poly(*SCREEN).astype(np.float32),(w,h)))
if __name__=='__main__':
    R=sys.argv[1]; w=sys.argv[2:] or NAMES
    if NAMES[0] in w: save(grade(pic('render/sw/full.bin',4)),NAMES[0],R)
    if NAMES[1] in w: save(grade(pic('render/mn/full2.bin',4)),NAMES[1],R)
    if NAMES[2] in w: save(lock_still(R)[0],NAMES[2],R)
