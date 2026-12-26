"""Station buoy with whistle, cage and oil light. See ../fogbell/reference.png."""
import modelkit as m
from math import tau,cos,sin
def part(o,f='iron',b=0):
    if b:m.finish(o,bevel=b,segments=2)
    o['finish']=f
    return o
def turn(n,profile,f='iron',k=48):
    return part(m.lathe(n,profile,segments=k),f,.009)
def rod(a,b,d=.046,f='iron'):
    part(m.tube_mesh('Strut',[a,b],d,segments=8),f)
def hoop(z,r,d=.03,f='iron'):
    turn('Rail',[(r-d,z-d),(r+d,z-d),(r+d,z+d),(r-d,z+d),(r-d,z-d)],f)
turn('Float',[(0,0),(.77,0),(.77,.107),(.61,.151),(.61,.274),(1.57,1.36),(1.57,2.19),(1.19,2.663),(0,2.663)],'hull')
turn('Belt',[(1.55,1.55),(1.58,1.55),(1.58,1.917),(1.55,1.917),(1.55,1.55)],'ivory')
for z,r in [(1.36,1.57),(2.18,1.57),(2.655,1.18),(3.042,1.25),(3.454,1.25),(4.62,.599),(5.54,.452)]:
    hoop(z,r,.031,'hull' if z<2.7 else 'iron')
for i in range(16):
    a=tau*i/16
    def p(r,z,u=a):return (r*sin(u),r*cos(u),z)
    for r,z in [(.65,.31),(1.578,1.416),(1.581,1.72),(1.58,2.126),(1.39,2.41),(1.099,2.667)]:
        part(m.sphere('Rivet',.035,p(r,z),segments=8,rings=5),'iron')
    rod(p(1.17,2.62),p(1.25,3.057))
    rod(p(1.25,3.035),p(1.25,3.46))
    if i%2==0:
        rod(p(.416,5.55),p(.467,6.459),.029,'brass')
    if i%4:continue
    part(m.cylinder('Foot',.136,.12,p(.942,2.666),segments=12))
    rod(p(.96,2.645),p(.456,5.56),.113)
    for r,h,R,H in [(.96,2.66,.612,4.62),(.612,4.62,.456,5.545)]:
        rod(p(r,h),p(R,H,a+tau/4))
        rod(p(r,h,a+tau/4),p(R,H))
turn('Whistle',[(0,2.65),(.184,2.65),(.174,2.781),(.063,2.81),(.063,3.588),(.156,3.639),(.166,4.14),(.097,4.198),(.058,4.32),(0,4.32)],'brass',24)
part(m.lathe('Mouth',[(0,.04),(.057,.04),(.061,.37),(.075,.465),(.131,.562),(.145,.59),(.123,.59),(.054,.492),(0,.436)],(0,0,3.902),(0,90,0),segments=24),'brass')
turn('Gallery',[(0,5.48),(.512,5.48),(.512,5.594),(0,5.594)])
turn('Lens',[(0,5.58),(.207,5.58),(.292,5.718),(.292,6.265),(.23,6.404),(0,6.404)],'glass')
for h in [5.68,6.07,6.41]:hoop(h,.456,.021,'brass')
turn('Chimney',[(0,6.385),(.57,6.385),(.57,6.425),(.176,6.748),(.143,6.76),(.143,6.852),(.19,6.868),(.055,6.928),(0,6.93)],'brass')
