"""Repaint what the old arrow hid in the systems-implementation cover (1536 x 1024 frame)."""
import cv2,numpy as np
def rebuild(I):
    I=I.astype(np.float32); H,W=I.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    def pg(p,s=4):
        m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(np.array(p,float)*16).astype(np.int32)],255,cv2.LINE_AA,4); return m/255.
    old=pg([(548,608),(552,590),(735,454),(755,456),(764,470),(764,534),(830,534),(900,548),(960,580),(1000,630),(1008,680),(1006,790),(985,832),(930,868),(850,890),(740,897),(560,897),(545,895),(520,880),(520,768),(600,764),(750,764),(860,750),(905,730),(880,700),(830,676),(762,668),(762,730),(752,748),(730,752),(715,748),(556,626)])
    old=cv2.dilate((old>0).astype(np.uint8),np.ones((13,13)))>0; ok=(cv2.dilate(old.astype(np.uint8),np.ones((25,25)))==0)&(I.mean(2)>165)
    old|=(xx>722)&(xx<826)&(yy>505)&(yy<770); old|=(xx>690)&(xx<900)&(yy>690)&(yy<770); old|=(xx>512)&(xx<1012)&(yy>758)&(yy<926); old|=(xx>517)&(xx<724)&(yy>530)&(yy<560); old|=(xx>826)&(xx<1033)&(yy>530)&(yy<560); old|=(xx>517)&(xx<724)&(yy>552)&(yy<766); old|=(xx>826)&(xx<1033)&(yy>556)&(yy<772)
    def fill(zone,src,s):
        """Continue src smoothly over the hidden part of a zone, from its visible part only."""
        z=(zone&ok).astype(np.float32); num=0; den=0
        for q,w in ((s,1.),(s*3,1e-2),(s*9,1e-4)):
            g=lambda a:cv2.GaussianBlur(a,(0,0),q,borderType=cv2.BORDER_REPLICATE); num=num+w*g(src*z[...,None]); den=den+w*g(z)
        return num/np.maximum(den,1e-9)[...,None]
    far=ok|((cv2.dilate(old.astype(np.uint8),np.ones((9,9)))==0)); grain=I-cv2.GaussianBlur(I,(0,0),3); gr=lambda x,y:np.roll(grain,(y,x),(0,1))
    # 1. wall and circle, floor, back of the stand
    wall=(xx>790)&(xx<822)&(yy>380)&(yy<530); circ=(xx>724)&(xx<774)&(yy>380)&(yy<452)
    ex=786-np.maximum(yy-500,0)**2*.00062-np.maximum(500-yy,0)**2*.0004; a=np.clip(ex-xx+.5,0,1)[...,None]; a=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.6)[...,None]
    cw=I[380:530,790:822].mean((0,1)); cc=I[380:452,728:770].mean((0,1)); B=cw*(1-a)+cc*a
    row=I[:, 772:822].mean(1); row[752:]=row[748:752].mean(0); fl=np.clip(yy-681+.5,0,1)[...,None]; B=B*(1-fl)+row[:,None]*fl
    # 2. stand, carried across from both sides along its curve
    sh=lambda x:8*(1-((x-772)/300)**2); L=cv2.GaussianBlur(I,(1,1),0)[:,484:512].mean(1); R=I[:,1014:1040].mean(1); t=np.clip((xx-498)/(1027-498),0,1); t=t*t*(3-2*t)
    def prof(P,x0): return cv2.remap(P[:,None].repeat(2,1),np.zeros_like(xx),np.maximum(yy-(sh(xx)-sh(x0)),774),cv2.INTER_LINEAR)
    S=prof(L,498)*(1-t[...,None])+prof(R,1027)*t[...,None]; k=np.clip((yy-752)/16,0,1)[...,None]; B=B*(1-k)+S*k
    # 3. panels
    def corner(cx,cy,r,a0,a1): return [(cx+r*np.cos(q),cy+r*np.sin(q)) for q in np.linspace(a0,a1,14)]
    pl=[(480,560),(480,400),(720,400),(720,690)]+corner(664,697,56,0,np.pi/2)+[(480,765.5)]
    pr=[(1060,400),(827,400),(827,690)]+corner(888,694,61,np.pi,np.pi/2)+[(1060,766)]
    F0=np.ones_like(I)*200
    for p,e,s0 in ((pl,720,-1),(pr,827,1)):
        m=pg(p); body=m>.99; tiles=np.zeros((H,W),bool)
        for (x0,x1,ys) in (((526,663,(278,422,563)),) if s0<0 else ((884,1026,(281,422,566)),(1040,1184,(279,422,567)))):
            for y0 in ys: tiles|=(xx>x0-9)&(xx<x1+9)&(yy>y0-10)&(yy<y0+138)
        inner=cv2.erode(body.astype(np.uint8),np.ones((11,11)))>0
        F=fill(inner&~tiles,I,16)+gr(0,-60)*0
        d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); rim=(np.clip(1-np.abs(d-1.5)/2,0,1)*.55*np.clip((742-yy)/16,0,1))[...,None]; F=F*(1-.20*np.clip(1-d/9,0,1)*np.clip((yy-742)/12,0,1))[...,None]; F=F*(1-rim)+np.array([246,232,232.])*rim
        c=cv2.GaussianBlur(np.roll(m,5,0).astype(np.float32),(0,0),5)[...,None]*np.clip((yy-735)/20,0,1)[...,None]; B=B*(1-.35*c)
        low=np.clip((yy-738)/14,0,1); ln=np.clip(1.*cv2.GaussianBlur(np.roll(m,4,0).astype(np.float32),(0,0),2)-m,0,1)*low*1.5; ln=np.clip(ln,0,.95); B=B*(1-ln[...,None])+np.array([140,96,18.])*ln[...,None]
        m=m*(1-low)+cv2.GaussianBlur(m.astype(np.float32),(0,0),2.2)*low; B=B*(1-m[...,None])+F*m[...,None]
        F0=F0*(1-m[...,None])+F*m[...,None]
    P=np.where(old[...,None],B,I)
    # 4. tiles, copied from the row above and matched to what is visible around them
    for x0,x1,y0,dy,sx in ((512,676,406,144,0),(512,676,548,141,0),(870,1030,408,141,1),(870,1030,552,143,1)):
        z=(xx>x0)&(xx<x1)&(yy>y0)&(yy<y0+146)&old; T=np.roll(P,(dy,sx),(0,1)); G=np.roll(F0,(dy,sx),(0,1)); q=np.clip(T/np.maximum(G,1),0,1.1)
        dark=np.clip((150-T.mean(2))/60,0,1); keep=((dark>.9)&(xx>x0)&(xx<x1)&(yy>y0)&(yy<y0+146)&far).astype(np.float32); g=lambda a:cv2.GaussianBlur(a,(0,0),45); res=g((P-T)*keep[...,None])/np.maximum(g(keep),1e-4)[...,None]
        if y0>540: res=res*0+(np.array([0,-4,8.]) if x0>800 else 0)
        e=np.clip((196-T.mean(2))/50,0,1)[...,None]; e=e*e*(3-2*e); Q=F0*(1-e)+F0*np.minimum(q,1)*e; Q=Q*(1-dark[...,None])+(T*.94+res)*dark[...,None]; P=np.where(z[...,None],Q,P)
    m=np.clip(cv2.GaussianBlur(old.astype(np.float32),(0,0),2)*2,0,1)[...,None]; rng=np.random.default_rng(3); P=P+cv2.GaussianBlur(rng.normal(0,3.2,(H,W,1)),(0,0),.8)[...,None]; O=np.clip(P*m+I*(1-m),0,255).astype(np.float32)
    o=old.astype(np.uint8); band=((cv2.dilate(o,np.ones((9,9)))>0)&(cv2.erode(o,np.ones((9,9)))==0)).astype(np.float32); lm=O.mean(2); flat=(cv2.dilate(lm,np.ones((13,13)))-cv2.erode(lm,np.ones((13,13)))<42).astype(np.float32)
    b=cv2.GaussianBlur(band*flat,(0,0),1.5)[...,None]; b=np.clip(b*1.4,0,1); f=cv2.erode(flat,np.ones((5,5)))[...,None]; g=lambda a:cv2.GaussianBlur(a,(0,0),6); n=g(O*f)/np.maximum(g(f[...,0]),1e-3)[...,None]; b=b*f; return O*(1-b)+n*b
if __name__=='__main__':
    a=cv2.imread('src/old/arrow.jpg'); p=rebuild(a); cv2.imwrite('new/clear.png',p.astype(np.uint8))
    cv2.imwrite('new/v.png',cv2.resize(p[380:960,480:1080],None,fx=1.8,fy=1.8,interpolation=cv2.INTER_CUBIC))
