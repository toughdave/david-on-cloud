import numpy as np,cv2,sys
def load(f):
    s=np.fromfile(f,np.int32,2); return np.fromfile(f,np.float32,offset=8).reshape(s[1],s[0],6)
def tone(c):
    c=np.maximum(c,0)*1.0; c=np.where(c>.7,.7+.3*(1-np.exp(-(c-.7)/.3)),c); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
if __name__=='__main__':
    a=load(sys.argv[1]); cv2.imwrite(sys.argv[2],(tone(a[...,:3])[...,::-1]*255+.5).clip(0,255).astype(np.uint8))
