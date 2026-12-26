"""Dodecagonal lantern house. Open north bay gives access to the gallery."""
import modelkit as m
from math import sin, cos, pi, tau
def part(o,f='iron',b=0):
    if b: m.finish(o,bevel=b,segments=2)
    o['finish']=f
    return o
def band(r,z,h,f='iron',w=.1):
    part(m.lathe('Band',[(r-w,z),(r,z),(r,z+h),(r-w,z+h),(r-w,z)],segments=72),f)
band(4.22,-.2,.2,'iron',1.67)
band(4.28,-.22,.09,'brass')
for i in range(24):
    a=i*tau/24
    x,y=4.115*sin(a),4.115*cos(a)
    part(m.cylinder('Baluster',.031,1.06,(x,y,.53),segments=12))
    part(m.lathe('Socket',[(0,0),(.078,0),(.078,.055),(.051,.083),(.045,.18),(0,.18)],(x,y,0),segments=16))
    part(m.sphere('Boss',.055,(x,y,1.04),segments=12,rings=8),'brass')
for z in (.31,.68,1.04):
    part(m.tube('Rail',[(4.115*sin(i*tau/96),4.115*cos(i*tau/96),z) for i in range(97)],.032 if z>1 else .019,kind='poly',bevel_resolution=1))
for i in range(12):
    a=i*tau/12
    def bay(n,r,z,w,d,h,f='iron',b=0):
        part(m.box(n,(w,d,h),(r*sin(a),r*cos(a),z),(0,0,-30*i)),f,b)
    if i:
        bay('Apron',2.686,.347,1.46,.114,.70,'enamel',.009)
        bay('Sill',2.686,.716,1.49,.184,.063,'brass',.009)
        bay('OuterPanel',2.756,.361,1.21,.041,.46,'iron',.012)
        bay('InnerPanel',2.626,.361,1.21,.041,.46,'iron',.012)
        bay('Transom',2.686,2.88,1.46,.052,.043)
    bay('Header',2.68,3.406,1.5,.175,.236,'iron',.009)
    b=a+pi/12
    part(m.cylinder('Stanchion',.062,3.52,(2.78*sin(b),2.78*cos(b),1.76),segments=16))
    for z in [.7,3.265]:
        part(m.cylinder('Capital',.09,.11,(2.78*sin(b),2.78*cos(b),z),segments=16),'brass',.008)
profile=[(3.04,3.48),(3.06,3.59),(2.92,3.65),(2.72,3.77),(2.32,4.135),(1.81,4.52),(1.30,4.79),(.71,4.98),(.33,5.033),(0,5.048)]
part(m.lathe('Dome',[(0,3.48)]+profile,segments=72),'copper')
for i in range(24):
    a=i*tau/24
    part(m.tube('Standing seam',[(r*sin(a),r*cos(a),z+.008) for r,z in profile[1:-1]],.026,kind='poly',bevel_resolution=1),'seam')
band(3.09,3.505,.092,'iron')
band(2.95,3.62,.042,'brass')
part(m.lathe('Vent',[(0,5),(.41,5),(.425,5.1),(.29,5.16),(.29,5.5),(.42,5.52),(.43,5.61),(.23,5.74),(.105,5.78),(.05,6.75),(0,6.75)],segments=36),'iron')
for j in range(4): band(.34,5.19+j*.08,.036,'brass')
part(m.sphere('Ball',.15,(0,0,5.94),segments=20,rings=12),'brass')
part(m.box('Yard',(1.66,.04,.04),(0,0,6.41)))
part(m.box('Vane',(.46,.028,.32),(-.6,0,6.41)),'brass')
