import cv2,numpy as np,sys
from view import load,tone
def pic(f,h=4):
    a=load(f); c=a[...,:3]; i=(tone(c)[...,::-1]*255+.5).clip(0,255).astype(np.uint8); return cv2.fastNlMeansDenoisingColored(i,None,h,h,5,15) if h else i
