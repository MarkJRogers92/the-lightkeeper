"""Meridian • iron screw packet, 1872. Distances in metres, +X forward, Z up.
See reference.png for the deck plan and silhouette. Starboard faces the keeper.
"""
from math import cos, sin, pi, atan2, degrees
import modelkit as mk

def part(obj, finish, bevel=0):
    if bevel:
        mk.finish(obj, bevel=bevel, segments=2)
    obj['finish'] = finish
    return obj

def box(name, at, size, finish, bevel=0, angle=0):
    return part(mk.box(name, size, at, (0,0,angle)), finish, bevel)

def post(name, at, radius, height, finish, tip=None, count=16):
    return part(mk.cylinder(name, radius, height, at, segments=count, radius_top=tip), finish)

def rod(name, pts, radius, finish='iron', n=7):
    return part(mk.tube_mesh(name,pts,2*radius,segments=n),finish)

def wire(a,b,r=.026,finish='rope'):
    return rod('Stay',[a,b],r,finish,5)

def loft(name, rings, finish):
    # Closed sections sampled along the keel. Caps and each pair of matching rings.
    n=len(rings[0])
    verts=[v for row in rings for v in row]
    faces=[tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
    for j in range(0,len(verts)-n,n):
        for i in range(n):
            a,b=j+i,j+(i+1)%n
            faces.append((a,b,b+n,a+n))
    return part(mk.mesh_from_data(name,verts,faces),finish)

# Station, half breadth, height of weather deck. Round counter and flared bow.
frames=[(-22.4,.12,5.83),(-22.2,1.03,5.82),(-21.65,2.02,5.78),(-20.8,2.88,5.7),
        (-19.4,3.45,5.61),(-17,3.81,5.49),(-12,3.97,5.36),(-8,4,5.3),
        (0,4,5.3),(8,3.94,5.34),(11,3.8,5.40),(14,3.51,5.55),(16,3.12,5.74),
        (18,2.54,5.98),(20,1.65,6.23),(21.5,.68,6.47),(22.4,.055,6.66)]
def section(x):
    for (a,b,h),(c,d,k) in zip(frames,frames[1:]):
        if a<=x<=c:
            t=(x-a)/(c-a)
            return b+t*(d-b),h+t*(k-h)
    raise ValueError(x)

# The keel draws 2.13 m. The bow rakes aft below the waterline.
rings=[]
for x,w,h in frames:
    q=max(0,(x-15)/7.4)
    s=max(0,(-x-17)/5.4)
    side=[(x,w,h),(x,w,h-1.5),(x-.36*q*q+.38*s*s,.975*w,2.18),
          (x-.84*q*q+1.12*s*s,w*.82,.91),(x-q*q+1.64*s*s,w*.39,.19),
          (x-q*q+1.64*s*s,.085*w,0)]
    rings.append(side+[(a,-b,c) for a,b,c in reversed(side)])
loft('Riveted iron shell',rings,'hull')
def deck(name,stations,finish,height,overhang=.0):
    return loft(name,[[(x,y*(w+overhang),h+z) for y,z in [(-1,-.05),(1,-.05),(1,height),(-1,height)]] for x,w,h in stations],finish)
deck('Teak weather deck',frames,'deck',.072)
deck('Raised forecastle',frames[11:],'ivory',.55)
deck('Foredeck',[(x,w,h+.54) for x,w,h in frames[11:]],'deck',.09)
for side in (-1,1):
    def edge(x,inset=0,dy=0):
        w,h=section(x)
        return (x,side*(w-inset),h+dy)
    for name,depth,width,f in [('Sheer strake',-.18,.075,'ochre'),('Bright bulwark',-.006,.113,'ivory'),('Cap rail',.12,.055,'timber')]:
        rod(name,[edge(x,.016,depth) for x,w,h in frames],width,f)
    for depth in [1.11,1.51]:
        rod('Plate lap',[edge(x,0,-depth) for x,w,h in frames],.027,'iron')
    # Boot topping is a contoured belt, including the rake near the bow.
    rod('Antifouling band',[(x-.35*max(0,(x-15)/7.4)**2+.38*max(0,(-x-17)/5.4)**2,side*w*.972,2.17)
                             for x,w,h in frames],.14,'red',10)
    for j in range(32):
        x=-20.5+1.30*j
        w,h=section(x)
        w1=section(x-.05)[0];w2=section(x+.05)[0]
        yaw=degrees(atan2(side*(w2-w1),.10))
        at=(x,side*(w+.011),h-.72)
        part(mk.cylinder('Porthole',.137,.069,at,(90,0,yaw),segments=12),
             'light' if j%7 in (1,2,5) else 'glass')
        rim=part(mk.lathe('Scuttle rim',[(.123,-.04),(.175,-.04),(.175,.053),(.123,.053),(.123,-.04)],at,(90,0,yaw),segments=12),'brass')
        mk.weld(rim)
    for x0,x1,n,b in [(-22.27,14,28,.08),(14,22.32,9,.61)]:
        xs=[x0+i*(x1-x0)/n for i in range(n+1)]
        for x in xs:
            rod('Stanchion',[edge(x,.14,b-.06),edge(x,.14,b+1)],.031,'ivory',6)
        for dz in [.49,.99]:
            rod('Guard wire',[edge(x,.14,b+dz) for x in xs],.029 if dz<.9 else .047,'ivory' if dz<.9 else 'timber')

# Aft saloon, with round-ended walls, brass fanlights and a promenade above.
cab=[(-21.85,1.24),(-21.27,2.04),(-20.1,2.79),(-18.75,3.02),(-11.86,3.02),(-11.54,2.75)]
def saloon(name,base,top,lip,finish):
    loft(name,[[(x,y*(w+lip),z) for y,z in [(-1,base),(1,base),(1,top),(-1,top)]] for x,w in cab],finish)
saloon('Passenger saloon',5.32,7.54,0,'ivory')
saloon('Saloon coaming',5.65,5.91,.057,'timber')
saloon('Cornice',7.43,7.62,.15,'timber')
saloon('Promenade deck',7.60,7.73,.24,'ivory')
saloon('Sun deck',7.71,7.8,.165,'deck')
for side in (-1,1):
    for i in range(10):
        x=-19.69+.812*i
        w=3.02+min(0,x+18.75)*.17
        yaw=side*9.7 if x< -18.75 else 0
        # One extruded arched pane per bay. The dark muntins read at spyglass scale.
        arch=[(-.296,0),(.296,0)]+[(.296*cos(pi*j/10),.932+.296*sin(pi*j/10)) for j in range(11)]
        pane=mk.extrude_profile('Arched saloon window',arch,.08,(x,side*(w+.009)+.04,5.99),(90,0,yaw))
        part(pane,'light' if i not in [3,8] else 'dim')
        def out(u,v):
            return (x+u,side*(w+.065)+u*sin(yaw*pi/180),v+5.99)
        rod('Arched brass reveal',[out(u,v) for u,v in arch+[arch[0]]],.036,'brass',6)
        wire(out(0,.01),out(0,1.209),.022,'timber')
        wire(out(-.29,.87),out(.29,.87),.022,'timber')
    for y in [-2.7,-1.0,1.0,2.7]:
        box('Cabin upright',(-11.527,y,6.54),(.11,.115,1.9),'timber')
    for i in range(9):
        x=-19.95+i*1.02
        post('Promenade post',(x,side*2.9,8.19),.028,.87,'ivory',count=6)
    for h in [7.99,8.57]:
        rod('Promenade rail',[(-19.95,side*2.9,h),(-11.79,side*2.9,h)],.038,'ivory')
    box('Teak bench',(-16,side*2.09,7.97),(4,.43,.38),'timber',.05)
box('Skylight',(-16.86,0,8.03),(3.61,2.14,.5),'timber',.07)
for i in range(7):
    box('Skylight pane',(-18.35+.49*i,0,8.29),(.41,1.86,.046),'glass')
box('Saloon door',(-11.48,0,6.52),(.22,1.13,2.18),'timber',.035)
box('Door glass',(-11.36,0,6.87),(.07,.84,.95),'dim')

# Bridge wings and a fully glazed teak wheelhouse.
box('Bridge deckhouse',(4.12,0,6.48),(5.56,4.72,2.34),'timber',.08)
box('Bridge wings',(4.12,0,7.67),(6.38,6.66,.18),'ivory',.07)
box('Wing deck',(4.12,0,7.78),(6.31,6.52,.10),'deck',.04)
box('Wheelhouse',(4.38,0,8.82),(2.85,3.99,2.03),'timber',.04)
box('Bridge canopy',(4.38,0,9.91),(3.26,4.43,.23),'iron',.08)
box('Canopy edging',(4.38,0,9.82),(3.33,4.51,.088),'ivory')
for side in (-1,1):
    for i in range(6):
        x=1.91+i*.88
        box('Pilots cabin window',(x,side*2.37,6.69),(.64,.076,.86),'dim' if i%3==0 else 'glass')
        box('Lower sill',(x,side*2.4,6.24),(.72,.074,.064),'brass')
    for i in range(4):
        box('Bridge window',(3.35+i*.68,side*2.0,9.08),(.53,.053,1.11),'light' if i!=2 else 'dim')
    for i in range(6):
        box('Bridge screen',(4.38+side*1.43,-1.62+i*.65,9.08),(.059,.53,1.11),'dim')
    for x in [1.04,2.24,3.45,4.65,5.86,7.12]:
        post('Wing post',(x,side*3.17,8.23),.033,.9,'ivory',count=6)
    for h in [8.18,8.66]:
        wire((1.04,side*3.17,h),(7.12,side*3.17,h),.045,'timber')
    for x in [1.38,6.81]:
        wire((x,side*2.32,6.3),(x,side*3.1,7.62),.076,'ivory')
    post('Compass pedestal',(6.6,side*2.79,8.21),.16,.92,'brass')
    part(mk.sphere('Navigation lantern',.196,(6.6,side*2.79,8.71),segments=12,rings=7),'port' if side==1 else 'starboard')
post('Whistle',(4.38,0,10.33),.118,.78,'brass')
post('Steam valve',(4.38,0,10.65),.235,.184,'brass')

# One raked buff funnel. Local ring centres trace its lean and align the smoke emitter.
def stack(z): return (-1.61-(z-5.38)*.148,0,z)
for z0,z1,r,f in [(5.31,5.78,1.138,'iron'),(5.76,10.92,.815,'ochre'),(10.91,11.56,.83,'red'),(11.55,12.52,.855,'iron'),(12.46,12.61,.9,'hull')]:
    rod('Raked funnel',[stack(z0),stack(z1)],r,f,32)
for z in [6.33,8.16,9.86,10.92,11.51,12.42]:
    rod('Stack hoop',[stack(z-.04),stack(z+.04)],.86,'brass' if z>10.4 else 'iron',32)
for sign in [-1,1]:
    for x in [-5.87,.51]:
        wire(stack(12.28),(x,3.11*sign,5.32),.029)
    for x in [-4.32,-.05]:
        y=sign*1.48
        rod('Cowl ventilator',[(x,y,5.31),(x,y,7.31),(x+.09,y,7.61),(x+.35,y,7.76),(x+.58,y,7.76)],.308,'ivory',14)
        rod('Flared lip',[(x+.5,y,7.76),(x+.65,y,7.76)],.378,'ivory',16)
        rod('Air intake',[(x+.64,y,7.76),(x+.67,y,7.76)],.302,'rope',14)

# Two pairs of clinker cutters slung outside the deck rail on swan-neck davits.
for x in [-6.92,9.41]:
    for side in [-1,1]:
        y=side*3.56
        z=6.74 if x<0 else 6.93
        plan=[(-2.08,.06,.23),(-1.74,.45,.09),(-1.12,.626,.016),(0,.68,0),(.97,.607,.029),(1.64,.39,.13),(2.12,.05,.28)]
        boat=[]
        for u,w,b in plan:
            boat.append([(x+u,y+w*k,z+b+o) for k,o in [(-1,.23),(-.83,-.14),(-.29,-.39),(.29,-.39),(.83,-.14),(1,.23),(.78,.23),(.61,-.01),(-.61,-.01),(-.78,.23)]])
        loft('Lifeboat',boat,'ivory')
        for s in [-1,1]:
            rod('Cutter rail',[(x+u,y+s*w*.94,z+b+.245) for u,w,b in plan],.041,'timber')
        for u in [-1.23,-.6,.05,.71,1.25]:
            box('Thwart',(x+u,y,z+.215),(.173,1.06,.063),'timber')
        for s in [-1,1]:
            a=x+s*1.73
            rod('Curved davit',[(a,side*3.22,5.3),(a,side*3.22,z+.74),(a-s*.11,side*3.29,z+.99),(a-s*.29,y,z+1.05),(a-s*.44,y,z+1.05)],.069,'ivory')
            for q in [-1,1]:
                wire((a-s*.42,y,z+1.05),(a-s*.48,y+q*.53,z+.265),.023)
            post('Hoist block',(a-s*.42,y,z+.94),.097,.21,'brass')

# Two tapered masts. The shrouds narrow towards the hounds, carrying the ratlines.
for x,top,boom in [(-10.25,19.47,9.5),(12.21,20.44,6.32)]:
    def centre(h):return x-(h-5.3)*.047
    def at(h):return (centre(h),0,h)
    rod('Lower mast',[at(5.28),at(14.67)],.158,'timber',12)
    rod('Topmast',[at(14.59),at(top)],.096,'timber',12)
    for h in [5.6,8.68,11.58,14.39,14.71,17.21,top-.12]:
        rod('Mast collar',[at(h-.057),at(h+.057)],.203 if h<15 else .131,'brass',10)
    box('Crosstree',at(14.43),(.81,2.4,.11),'timber')
    wire(at(17.58),(centre(17.58)-1.38,0,17.58),.074,'timber')
    for side in [-1,1]:
        for offset in [-1.21,0,1.21]:
            w,h=section(x+offset)
            base=(x+offset,side*(w-.18),h+.03)
            end=(centre(14.46),side*.38,14.46)
            wire(base,end,.034)
            post('Deadeye',base,.102,.35,'timber',count=8)
        def rung(s,t):
            w,h=section(x+s)
            return ((1-t)*(x+s)+t*centre(14.46),side*((w-.18)*(1-t)+.38*t),(h+.03)*(1-t)+14.46*t)
        for j in range(1,21):
            wire(rung(-1.21,j/22),rung(1.21,j/22),.018)
        wire((centre(14.42),side*1.12,14.42),at(top-.21))
        wire((centre(14.42),side*1.12,14.42),rung(1.21,.07))
        wire(at(17.45),(x-3.0,side*2.68,5.37))
    # Bundled canvas has rope ties at regular intervals and droops between ties.
    h=9.08 if x<0 else 10.23
    start=centre(h)
    rod('Gaff',[(start,0,h),(start-boom,0,h-.23)],.083,'timber',8)
    for j in range(8):
        u0=j/8
        u1=(j+1)/8
        def bundle(u):return (start-boom*u,0,h+.094-.23*u)
        p=bundle(u0)
        q=bundle(u1)
        rod('Reefed main', [p,((p[0]+q[0])/2,0,(p[2]+q[2])/2-.066),q],.141,'canvas',8)
        rod('Gasket',[(p[0]-.034,0,p[2]),(p[0]+.034,0,p[2])],.161,'rope',8)
    for h2 in (14.46,top-.15):
        wire((start-boom,0,h-.23),at(h2),.024)
    wire(at(top-.12),(x+4.41,0,5.39))
wire((-10.91,0,19.32), (11.51,0,20.25),.03)
wire((-10.91,0,19.32), (11.78,0,14.46))
wire((-10.68,0,14.46), (11.51,0,20.25))
wire((-10.91,0,19.32),(-21.45,0,7.78))
rod('Bowsprit',[(19.07,0,6.54),(22.48,0,7.13),(26.47,0,8.12)],.106,'timber',10)
wire((11.51,0,20.25),(26.42,0,8.105),.03)
wire((11.78,0,14.46),(24.29,0,7.58),.03)
wire((21.96,0,3.37),(25.52,0,7.84),.041,'iron')
for side in (-1,1):
    x=19.33
    w,h=section(x)
    y=(w+.057)*side
    part(mk.cylinder('Hawse collar',.24,.19,(x,y,5.74),(90,0,0),segments=14),'brass')
    rod('Admiralty anchor',[(x,y,5.77),(x+.36,y,4.21)],.102,'iron')
    rod('Flukes',[(x-.27,y,4.78),(x-.16,y,4.45),(x+.36,y,4.21),(x+.83,y,4.61),(x+.91,y,4.92)],.091,'iron')
    for i in range(2):
        post('Bollard',(17+i*.64,side*1.64,6.83),.158,1.05,'iron')
        post('Bollard head',(17+i*.64,side*1.64,7.32),.24,.13,'iron')

# Hooded bow lantern. The pulsing light itself is driven by watch.js.
post('Lantern pedestal',(20.18,0,7.54),.083,1.74,'iron')
for h in [8.23,8.79]:
    post('Lamp cowl',(20.18,0,h),.295,.125,'brass')
post('Signal lens',(20.18,0,8.5),.232,.51,'glass')
