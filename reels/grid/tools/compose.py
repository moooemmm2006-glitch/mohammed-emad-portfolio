import subprocess as sp, numpy as np, json, math, sys
from PIL import Image, ImageDraw, ImageFilter
W,H=1080,1920;FS=W*H*3;FPS=30
import os
D=sys.argv[1]; os.chdir(D); C=json.load(open('config.json'))
OUT=sys.argv[2] if len(sys.argv)>2 else 'out/reel.mp4'
T0=float(sys.argv[3]) if len(sys.argv)>3 else 0; DUR=float(sys.argv[4]) if len(sys.argv)>4 else 999
L=json.load(open('lines.json'))
subsF=[Image.open(f'out/subs/f{i:02d}.png') for i in range(len(L))]
subsP=[Image.open(f'out/subs/p{i:02d}.png') for i in range(len(L))]
grid=Image.open('out/h_grid.png').convert('RGB')
hkt=C['hook']['parts']; HOOK_END=C['hook']['until']
hk={k:Image.open(f'out/h_{k}.png') for k in hkt}
plan0=Image.open(C['plan_image']).convert('RGB'); S=plan0.width/C['plan_preview_width']; PD=int(300*S)
plan=Image.new('RGB',(plan0.width+2*PD,plan0.height+2*PD),plan0.getpixel((5,5))); plan.paste(plan0,(PD,PD))
planH=plan.reduce(2)
def sm(x): x=min(max(x,0),1); return x*x*(3-2*x)
def win(t,a,b,f=.35): return sm((t-a)/f)*sm((b-t)/f)
def G(t):
    v=0
    for a,b in C['grid_ranges']:
        if a<=t<b+.4: v=max(v,(1 if a<=0.01 else sm((t-a)/.3))*(1-sm((t-b)/.4)))
    return v
# face card
FX,FY,FW,FH=240,60,600,713; CR=tuple(C['face_crop']); R=44; B=8
m=Image.new('L',(FW,FH),0);ImageDraw.Draw(m).rounded_rectangle((0,0,FW-1,FH-1),R,fill=255)
fr=Image.new('L',(FW+2*B,FH+2*B),0);ImageDraw.Draw(fr).rounded_rectangle((0,0,FW+2*B-1,FH+2*B-1),R+B,fill=255)
sh=Image.new('L',(FW+2*B+120,FH+2*B+120),0);ImageDraw.Draw(sh).rounded_rectangle((60,74,60+FW+2*B,74+FH+2*B),R+B,fill=90);sh=sh.filter(ImageFilter.GaussianBlur(24))
# plan viewport
VX,VY,VW,VH=40,1020,1000,840;VR=36
vm=Image.new('L',(VW,VH),0);ImageDraw.Draw(vm).rounded_rectangle((0,0,VW-1,VH-1),VR,fill=255)
vfr=Image.new('L',(VW+10,VH+10),0);ImageDraw.Draw(vfr).rounded_rectangle((0,0,VW+9,VH+9),VR+5,fill=255)
vsh=Image.new('L',(VW+130,VH+130),0);ImageDraw.Draw(vsh).rounded_rectangle((60,76,60+VW+10,76+VH+10),VR+5,fill=90);vsh=vsh.filter(ImageFilter.GaussianBlur(24))
base=grid.copy()
blk=Image.new('RGB',(W,H),(0,0,0));
def paste_shadow(img,shm,x,y):
    img.paste(Image.new('RGB',shm.size,(0,0,0)),(x,y),shm)
paste_shadow(base,sh,FX-B-60,FY-B-60)
base.paste((255,255,255),(FX-B,FY-B,FX+FW+B,FY+FH+B),fr)
KF=[tuple(k) for k in C['plan_keyframes']]
def cam(t):
    k=KF[0][1:]
    for i,(tt,*c) in enumerate(KF):
        if t>=tt:
            prev=KF[i-1][1:] if i else c
            a=sm((t-tt)/0.9); a=a
            k=[p+(q-p)*a for p,q in zip(prev,c)]
    return k
def planview(t):
    cx,cy,w=cam(t); h=w*VH/VW
    x0,y0=(cx-w/2)*S+PD,(cy-h/2)*S+PD; x1,y1=(cx+w/2)*S+PD,(cy+h/2)*S+PD
    src,f=(planH,2) if (x1-x0)>2*VW else (plan,1)
    return src.resize((VW,VH),Image.BICUBIC,box=(x0/f,y0/f,x1/f,y1/f))
def sub_at(t):
    for i,(a,b,_) in enumerate(L):
        if a<=t<b: return i
    return None
A=sp.Popen(['ffmpeg','-loglevel','error','-ss',str(T0),'-i',C['video'],'-t',str(DUR),'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=sp.PIPE)
O=sp.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-framerate','30','-i','-','-ss',str(T0),'-t',str(DUR),'-i',C['video'],
 '-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','20','-maxrate','8M','-bufsize','16M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',OUT],stdin=sp.PIPE)
i=0
while True:
    a=A.stdout.read(FS)
    if len(a)<FS: break
    t=T0+i/FPS; face=Image.frombuffer('RGB',(W,H),a)
    g=G(t); si=sub_at(t); meet=any(a<=t<b for a,b in C.get('raw_ranges',[]))
    out=None
    if g<1:
        f=face.copy()
        out=f
    if g>0:
        c=base.copy()
        c.paste(face.crop(CR).resize((FW,FH),Image.BICUBIC),(FX,FY),m)
        if t<HOOK_END:
            for k,im in hk.items():
                al=sm((t-hkt[k])/.28)
                if al>0:
                    dy=int((1-al)*30); lay=im if al>=1 else Image.blend(Image.new('RGBA',im.size,(0,0,0,0)),im,al)
                    c.paste(lay,(0,dy),lay)
        else:
            paste_shadow(c,vsh,VX-5-60,VY-5-60)
            c.paste((17,17,17),(VX-5,VY-5,VX+VW+5,VY+VH+5),vfr)
            c.paste(planview(t),(VX,VY),vm)
        out=c if out is None else Image.blend(out,c,g)
    if si is not None and not meet:
        if g>=0.5: out.paste(subsP[si],(0,790),subsP[si])
        else: out.paste(subsF[si],(0,1190),subsF[si])
    O.stdin.write(out.tobytes()); i+=1
O.stdin.close();O.wait();print('frames',i)
