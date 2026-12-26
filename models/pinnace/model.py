"""Clinker-built pulling boat, +X forward. Planks follow the sheer and rising keel."""
from math import sin, cos, pi
import modelkit as m
def part(o,f='oak',b=0):
    if b:m.finish(o,bevel=b,segments=2)
    o['finish']=f
    return o
def rod(name,points,r,f='oak'):
    return part(m.tube_mesh(name,points,2*r,segments=8),f)
def plank(name,rings,f):
    pts=[p for ring in rings for p in ring]
    faces=[(3,2,1,0),tuple(range(len(pts)-4,len(pts)))]
    for i in range(4,len(pts),4):
        for j in range(4):
            a,b=i+j,i+(j+1)%4
            faces.append((a-4,b-4,b,a))
    part(m.mesh_from_data(name,pts,faces),f)
# t across a half-frame, u along the keel. Each strake overlaps the one below it.
def hull(u,t,s,offset=0):
    a=t*1.44
    y=.04+(1-abs(u)**2.22)*(.028+1.15*sin(a)**.78)
    return ((3.56+.48*t)*u,s*(y+offset),.12+(.19+.1*t)*u*u+1.26*(1-cos(a))+.067*t)
U=[i/18 for i in range(-18,19)]
rod('Keel',[(3.56*u,0,.083+.19*u*u) for u in U],.083)
for s in (-1,1):
    rod('Stem',[(s*(3.56+.48*j/16),0,hull(1,j/16,s)[2]) for j in range(17)],.088)
    for j in range(10):
        a,b=j*.1,(j+1)*.1
        plank('Weatherboard',[[hull(u,t,s,r) for t,r in [(a,-.042),(a,.036),(b,.004),(b,-.055)]] for u in U],'ivory' if j>=5 and j!=8 else 'paint')
    for u in U[2:-1:2]:
        rod('Frame',[hull(u,j*.1,s,-.065) for j in range(11)],.043)
    rod('Gunwale',[hull(u,1,s) for u in U],.076)
    for i in range(-4,4):
        rod('Grab line',[tuple(v-(.28*sin(j*pi/10) if k==2 else 0) for k,v in enumerate(hull((i+j*.1)/4,1,s,.081+.049*sin(j*pi/10)))) for j in range(11)],.022,'rope')
    for i in (-.53,-.25,.1,.42):
        x,y,z=hull(i,1,s)
        rod('Crutch',[(x,y,z),(x,y,z+.14)],.035,'iron')
        rod('Rowlock',[(x-.09,y,z+.22),(x-.065,y,z+.14),(x,y,z+.115),(x+.065,y,z+.14),(x+.09,y,z+.22)],.021,'iron')
for j in range(-3,4):
    w=abs(j)/3
    part(m.box('Grating',(5.1-1.61*w,.186,.074),(0,j*.202,.48)),'oak',.009)
for u in (-.76,-.48,-.18,.155,.46,.75):
    x,y,z=hull(u,.813,1)
    part(m.box('Thwart',(.312,2*y-.079,.096),(x,0,z)),'oak',.015)
    part(m.box('Pillar',(.093,.092,z-.221),(x,0,z*.5+.11)),'oak',.009)
for side in (-1,1):
    rod('Loom',[(-2.47,side*.624,1.16),(2.519,side*.578,1.126)],.048)
    part(m.box('Blade',(1.23,.185,.056),(-2.14,side*.624,1.16)),'paint',.017)
rod('Lamp staff',[(-3.09,0,.875),(-3.256,0,2.96),(-3.214,0,3),(-2.72,0,3)],.039)
rod('Hook',[(-2.797,0,3),(-2.797,0,2.736)],.021,'iron')
part(m.lathe('Chimney',[(0,2.298),(.113,2.298),(.138,2.438),(.105,2.701),(0,2.72)],(-2.797,0,0),segments=20),'glass')
for z in (2.31,2.712):
    part(m.cylinder('Lamp cover',.165,.072,(-2.797,0,z),segments=20),'iron',.015)
for i in range(5):
    x,y=-2.797+.14*sin(i*pi*.4),.14*cos(i*pi*.4)
    rod('Lamp guard',[(x,y,2.31),(x,y,2.712)],.011,'iron')
