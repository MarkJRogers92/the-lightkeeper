"""Oak belfry with a pivoted marine fog bell. Front is -Y. See reference.png."""
import modelkit as m
from math import cos,sin,tau,atan2,degrees,hypot

def part(o,f='iron',b=0,j=None):
    if b: m.finish(o,bevel=b,segments=2)
    o['finish']=f
    if j:
        o['joint']=j
        o['pivot']=(0,0,2.28 if j=='Yoke' else 2.025)
    return o

def block(n,d,p,b=.009,f='iron',a=0):
    return part(m.box(n,d,p,(a,0,0)),f,b)

def rod(n,path,r,f='iron',j=None):
    return part(m.tube_mesh(n,path,2*r,segments=10),f,0,j)

def bolt(x,y,z):
    for r,h,k in [(.048,.011,12),(.033,.036,6)]:
        part(m.cylinder('Coach bolt',r,h,(x,y,z),(90,0,0),segments=k),'iron',.003)

for s in (-1,1):
    x=.813*s
    block('Sole',(.263,1.68,.212),(x,0,.106),.014,'walnut')
    block('Post',(.209,.255,2.655),(x,0,1.502),.012,'walnut')
    block('Shoe',(.227,.28,.14),(x,0,.26))
    block('Strap',(.13,.297,.328),(x,0,.18))
    block('Iron cheek',(.143,.337,.664),(x,0,2.537))
    block('Corner plate',(.472,.306,.104),(x*.787,0,2.697))
    for d in (-1,1):
        block('Knee',(.147,.145,1.193),(x,d*.36,.692),.011,'walnut',d*29)
        block('Sole strap',(.276,.063,.223),(x,d*.733,.12),.004)
        for z in (.104,.262,2.327,2.527,2.784):
            bolt(x,.158*d,z)
        bolt(x*.60,.156*d,2.695)
        bolt(x,.145*d,1.124)
    for dx,r,w in [(0,.096,.346),(-.128,.132,.046),(.119,.126,.071)]:
        part(m.cylinder('Bearing',r,w,(x+dx*s,0,2.28),(0,90,0),segments=32),'iron',.005)
    rod('Cradle',[(s*r,0,z) for r,z in [(.744,2.28),(.565,2.28),(.502,2.297),(.412,2.416),(.348,2.44),(0,2.44)]],.059,j='Yoke')
    rod('Crown loop',[(s*.135,0,2.147),(s*.135,0,2.421)],.048,j='Yoke')
    part(m.cylinder('Crown nut',.067,.087,(s*.135,0,2.434),segments=6),'brass',.004,'Yoke')
block('Lintel',(2.009,.288,.242),(0,0,2.692),.013,'walnut')
block('Copper cap',(2.065,.33,.043),(0,0,2.823),.006,'iron')
# Hollow casting, rolled lip and raised bands. The clapper has its own pendulum.
profile=[(0,2.284),(.153,2.27),(.238,2.235),(.296,2.188),(.318,2.12),(.33,1.962),(.356,1.82),(.396,1.693),(.449,1.587),(.512,1.497),(.579,1.432),(.609,1.403),(.615,1.363),(.593,1.349),(.533,1.36),(.503,1.414),(.464,1.483),(.411,1.554),(.36,1.655),(.319,1.789),(.28,1.954),(.26,2.097),(.225,2.151),(.146,2.192),(0,2.199)]
part(m.lathe('Sound bow',profile,segments=96),'bronze',.003,'Yoke')
for z,r,w in [(2.145,.316,.016),(2.108,.324,.007),(1.709,.393,.009),(1.68,.409,.016),(1.578,.466,.009),(1.455,.568,.013),(1.386,.618,.018)]:
    part(m.lathe('Inscription rim',[(r-.03,z-w),(r+.005,z-w),(r+.011,z),(r+.004,z+w),(r-.03,z+w),(r-.03,z-w)],segments=80),'brass',0,'Yoke')
for i in range(32):
    a=tau*i/32
    rod('Fleuron',[(r*sin(a+d),-r*cos(a+d),z) for r,d,z in [(.453,-.088,1.582),(.423,-.03,1.629),(.414,0,1.652),(.423,.03,1.629),(.453,.088,1.582)]],.008,'brass','Yoke')
for a in (0,tau/2):
    for i in range(8):
        theta=i*tau/8
        def relief(u,h):
            r=.332-.165*h+.28*h*h
            return (sin(a+u)*r,-cos(a+u)*r,1.94+h)
        def pt(q,d=0):
            return relief((sin(theta)*q+cos(theta)*d)*2.83,cos(theta)*q-sin(theta)*d)
        rod('Compass rose',[pt(.01),pt(.05,.025),pt(.143 if i%2==0 else .094),pt(.05,-.025),pt(.01)],.006,'brass','Yoke')
part(m.lathe('Clapper',[(0,2.23),(.052,2.17),(.038,1.382),(.048,1.29),(.095,1.212),(.106,1.16),(.089,1.1),(.045,1.063),(.037,1.006),(0,1.006)],segments=32),'iron',.005,'Clapper')
for r,x,w,f in [(.726,1.038,.031,'iron'),(.697,1.038,.038,'walnut'),(.724,1.071,.008,'iron')]:
    part(m.lathe('Wheel',[(r-.042,-w),(r,-w),(r,w),(r-.042,w),(r-.042,-w)],(x,0,2.28),(0,90,0),segments=80),f,.003,'Yoke')
for i in range(10):
    a=i*tau/10
    rod('Spoke',[(1.038,0,2.28),(1.038,.694*sin(a),2.28+.694*cos(a))],.022,j='Yoke')
part(m.cylinder('Hub',.11,.19,(1.014,0,2.28),(0,90,0),segments=32),'brass',.012,'Yoke')
rod('Halyard',[(1.036,-.708,.846),(1.036,-.713,2.28)]+[(1.036,-.713*cos(i*.12),2.28+.713*sin(i*.12)) for i in range(1,22)],.018,'rope')
part(m.lathe('Grip',[(0,.611),(.034,.611),(.043,.645),(.03,.686),(.031,.856),(.042,.882),(.032,.91),(0,.91)],(1.036,-.708,0),segments=28),'walnut',.003)
for i in range(5):
    part(m.cylinder('Whipping',.031,.016,(1.036,-.708,.92+.016*i),segments=16),'rope',.003)
