"""A shutter telegraph after reference.png. Front is -Y. One hinge per blade."""
import modelkit as m
from math import cos,sin,tau,sqrt
def part(o,finish='brass',b=0):
    if b:m.finish(o,bevel=b,segments=2)
    o['finish']=finish
    return o
def lathe(n,profile,z=0,f='brass',y=0):
    return part(m.lathe(n,profile,(0,y,z),segments=48),f,.001)
def section(n,profile,f='brass'):
    return part(m.lathe(n,profile,(0,0,1.15),(90,0,0),segments=56),f,.0015)
def tube(n,points,r,f='brass'):
    return part(m.tube(n,points,r,bevel_resolution=1,resolution=4),f)
lathe('Standard',[(0,0),(.221,0),(.221,.043),(.188,.049),(.134,.085),(.102,.137),(.079,.256),(.056,.598),(.064,.645),(.099,.677),(.115,.691),(.115,.748),(0,.748)],0,'enamel')
for i in range(16):
    a=tau*i/16
    def radial(r,z):return (r*sin(a),r*cos(a),z)
    tube('Flute',[radial(.105,.13),radial(.08,.26),radial(.055,.60)],.006,'enamel')
    if i%2: part(m.cylinder('Foot bolt',.018,.028,radial(.186,.055),segments=6))
lathe('Turntable',[(0,.718),(.117,.718),(.117,.748),(.102,.754),(.102,.77),(.12,.78),(.12,.804),(0,.804)])
for s in [-1,1]:
    tube('Yoke',[(0,0,.809),(.14*s,0,.809),(.274*s,0,.91),(.298*s,0,1.15)],.039,'enamel')
    part(m.cylinder('Hinge',.063,.113,(.289*s,0,1.15),(0,90,0),segments=24),'brass',.005)
    part(m.cylinder('Lock',.029,.035,(.351*s,0,1.15),(0,90,0),segments=6))
section('Shell',[(0,-.292),(.076,-.286),(.135,-.26),(.196,-.215),(.239,-.15),(.257,-.066),(.257,.161),(.23,.168),(.22,.104),(0,.095)])
section('Mirror',[(0,.092),(.22,.092),(.236,.145),(.213,.155),(.157,.132),(.079,.109),(0,.106)],'silver')
section('Bulb',[(0,.104),(.037,.104),(.048,.147),(.024,.174),(0,.181)],'glow')
for y in [.177,.124,-.034,-.077]:
    section('Bead',[(.234,y-.008),(.271,y-.008),(.271,y+.008),(.234,y+.008),(.234,y-.008)])
for i in range(10):
    a=tau*i/10
    part(m.cylinder('Bolt',.011,.014,(.25*cos(a),-.19,1.15+.25*sin(a)),(90,0,0),segments=8))
    tube('Rear rib',[(r*cos(a),-y,1.15+r*sin(a)) for r,y in [(.257,-.072),(.24,-.15),(.196,-.215),(.135,-.26),(.045,-.29)]],.005)
for i in range(7):
    h=.064*(i-3)
    o=part(m.box('Blind', (2*sqrt(.243**2-h*h),.077,.007),(0,-.195,1.15+h)),'iron',.002)
    o['joint']='Blade'+str(i)
    o['pivot']=(0,-.195,1.15+h)
lathe('Vent',[(0,0),(.043,0),(.043,.054),(.057,.056),(.057,.062),(0,.084)],1.395,'brass',-.019)
for i in range(10):
    a=tau*i/10
    part(m.cylinder('Vent slot',.008,.013,(.041*sin(a),-.019+.041*cos(a),1.43),(90,0,-i*36),segments=10),'iron')
section('Cable gland',[(0,-.274),(.047,-.277),(.041,-.312),(.022,-.318),(.022,-.343),(0,-.343)])
tube('Lead',[(0,.326,1.15),(0,.356,1.116),(0,.338,.924),(0,.27,.755),(0,.099,.739)],.012,'iron')
tube('Lever',[(.344,0,1.15),(.344,.077,1.218),(.344,.21,1.24)],.017)
part(m.lathe('Grip',[(0,0),(.025,0),(.02,.02),(.035,.15),(.029,.172),(0,.181)],(.344,.189,1.24),(-90,0,0),segments=20),'walnut')
