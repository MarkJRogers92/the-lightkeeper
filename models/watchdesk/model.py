"""Oak bureau and turned brass nautical instruments. Register surface is at .84m."""
import modelkit as m
from math import sin, cos, tau
def put(o,f='walnut',b=.003):
    if b: m.finish(o,bevel=b,segments=2)
    o['finish']=f
    return o
def box(name,s,x,y,z,f='walnut',b=.003):
    return put(m.box(name,s,(x,y,z)),f,b)
box('Top',(2.18,.91,.075),0,0,.8025,b=.012)
box('Edge',(2.115,.864,.024),0,0,.76,'brass')
box('Apron',(2.04,.78,.155),0,0,.68)
for x in (-.9,.9):
    for y in (-.29,.29):
        put(m.lathe('Leg',[(0,0),(.062,0),(.062,.039),(.044,.054),(.048,.10),(.07,.13),(.05,.2),(.064,.42),(.084,.48),(.08,.53),(.06,.55),(.06,.63),(0,.63)],(x,y,0),segments=24))
        put(m.cylinder('Ferrule',.067,.032,(x,y,.056),segments=24),'brass')
for x in (-.665,0,.665):
    box('Drawer',(.648,.04,.129),x,-.4,.68,b=.006)
    box('Plate',(.126,.015,.052),x,-.423,.68,'brass')
    put(m.cylinder('Knob',.022,.054,(x,-.45,.68),(90,0,0),segments=16),'brass')
for x in (-.79,.79):
    box('Locker',(.43,.3,.37),x,.262,1.02)
    for z in (.9,1.02,1.14):
        box('File',(.396,.035,.105),x,.106,z,b=.006)
        box('Handle',(.10,.03,.038),x,.08,z,'brass')
box('Back', (2.02,.035,.37),0,.40,1.02)
box('Shelf',(2.11,.345,.038),0,.267,1.22)
for i in range(9):
    h=.21+(i*7%5)*.024
    x=-.515+i*.077
    box('Ledger',(.073,.225,h),x,.24,.84+h/2,['enamel','leather','walnut'][i%3])
    for z in (.87,.84+h-.04):
        box('Spine',(.074,.013,.009),x,.124,z,'brass',.001)
# Brass mantle clock and twin supports
for x in (-.095,.095):
    box('Foot',(.048,.15,.114),x,.24,1.29,'brass')
put(m.lathe('Case',[(0,-.06),(.186,-.06),(.193,-.04),(.193,.049),(.185,.068),(.155,.068),(.155,.053),(0,.053)],(0,.24,1.45),(90,0,0)),'brass')
put(m.cylinder('Dial',.156,.024,(0,.18,1.45),(90,0,0)),'paper')
for i in range(12):
    a=tau*i/12
    put(m.box('Tick',(.007,.005,.021),(.129*sin(a),.166,1.45+.129*cos(a)),(0,30*i,0)),'iron',0)
put(m.box('Minute',(.009,.008,.139),(-.028,.164,1.497),(0,-31,0)),'iron',0)
put(m.box('Hour',(.012,.008,.1),(-.035,.164,1.449),(0,90,0)),'iron',0)
for s in (-1,1):
    box('OpenLog',(.309,.404,.042),s*.156,-.19,.861,'paper')
    box('Binding',(.322,.42,.012),s*.161,-.19,.846,'leather')
put(m.lathe('Pot',[(0,0),(.055,0),(.055,.08),(.036,.092),(.036,.118),(0,.118)],(.46,-.204,.84),segments=28),'iron')
put(m.cylinder('Pen',.007,.235,(.492,-.204,1.026),(0,23,0),segments=12),'brass',.0007)
