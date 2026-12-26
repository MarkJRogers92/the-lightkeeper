"""First-order optic, concentric prismatic belts on a rotating brass carriage."""
from math import pi, sin, cos, tau
import modelkit as m

def part(o, finish='brass', bevel=0, joint='Carriage'):
    if bevel: m.finish(o, bevel=bevel, segments=2)
    o['finish'] = finish
    if joint:
        o['joint'] = joint
        o['pivot'] = (0, -.59, .53) if joint == 'Winder' else (0,0,.88)
    return o

def ring(name, r, z, w, h, f='brass', joint='Carriage'):
    return part(m.lathe(name,[(r-w,z-h),(r,z-h),(r,z+h),(r-w,z+h),(r-w,z-h)],segments=80),f,.003,joint)

part(m.lathe('Casting',[(0,0),(.70,0),(.70,.07),(.63,.10),(.63,.18),(.57,.21),(.53,.26),(.53,.66),(.60,.72),(.60,.78),(.68,.80),(.68,.86),(0,.86)]),'enamel',.009,None)
for z,r in [(.10,.65),(.215,.59),(.68,.58),(.765,.62),(.855,.70)]:
    ring('Moulding',r,z,.09,.022,'brass',None)
for i in range(16):
    a=tau*i/16
    part(m.box('Flute',(.033,.045,.41),(.533*sin(a),-.533*cos(a),.463),(0,0,i*22.5)),'iron',.006,None)
    part(m.cylinder('Nut',.022,.023,(.656*sin(a),.656*cos(a),.073),segments=6),'brass',.002,None)
part(m.cylinder('Axle',.085,.24,(0,-.56,.53),(90,0,0)),'brass',.004,None)
part(m.box('Lever',(.059,.047,.25),(0,-.678,.42)),'brass',.008,'Winder')
part(m.cylinder('Grip',.037,.19,(0,-.77,.32),(90,0,0),segments=24),'walnut',.007,'Winder')
part(m.cylinder('Turntable',.722,.103,(0,0,.918),segments=80),'brass',.007)
for i in range(60):
    a=tau*i/60
    part(m.box('Cog',(.042,.075,.06),(.74*sin(a),-.74*cos(a),.918),(0,0,i*6)),'brass')
part(m.lathe('Mantle',[(0,.95),(.16,.95),(.16,1.32),(.105,1.40),(.14,1.48),(.14,2.43),(.1,2.51),(0,2.51)]),'flame')
for j in range(28):
    z=1.006+j*.073
    r=.761-.18*((z-1.99)/1.035)**2
    part(m.lathe('Prism',[(r-.079,z-.0365),(r-.015,z-.0365),(r+.008,z-.024),(r,z+.011),(r-.048,z+.0365),(r-.079,z+.0365),(r-.079,z-.0365)],segments=96),'crystal')
for z,r in [(.987,.657),(1.40,.751),(2.58,.751),(3.014,.662)]:
    ring('Gallery',r,z,.12,.026)
for j in range(8):
    a=tau*(j+.5)/8
    def arc(z):
        r=.776-.18*((z-1.99)/1.035)**2
        return (r*sin(a),r*cos(a),z)
    part(m.tube('Rib',[arc(.98+i*.102) for i in range(21)],.022,resolution=8))
    for z in [1.4,2.58]:
        part(m.sphere('Stud',.037,arc(z),segments=10,rings=6))
for s in (-1,1):
    def disc(name,profile,finish):
        part(m.lathe(name,profile,(0,s*.71,1.99),(-s*90,0,0),segments=64),finish)
    disc('Fitting',[(.445,-.126),(.49,-.126),(.49,.105),(.475,.13),(.445,.13),(.445,-.126)],'brass')
    disc('Eye',[(0,.015),(.46,.015),(.46,.075)]+[(r,z) for i in range(8,1,-1) for r,z in [(i*.05+.05,.08),(i*.05,.12)]]+[(.10,.12),(.05,.145),(0,.152)],'crystal')
part(m.lathe('Cap',[(0,3),(.62,3),(.605,3.075),(.46,3.13),(.33,3.24),(.25,3.26),(.25,3.33),(0,3.33)]),'enamel',.008)
ring('Cowl',.29,3.30,.07,.026)
