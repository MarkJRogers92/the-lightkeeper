"""A distant oilskin-clad passenger, hands down, facing -Y."""
import math
import modelkit as m

def skin(name, rings):
    points=[]; faces=[]; n=12
    for j,(x,y,z,w,d) in enumerate(rings):
        for k in range(n):
            a=k*math.tau/n
            points.append((x+w*math.sin(a),y+d*math.cos(a),z))
            p=j*n+k;q=j*n+(k+1)%n
            if j: faces.append((p-n,p,q,q-n))
    faces.extend([tuple(range(n)), tuple(reversed(range(len(points)-n,len(points))))])
    m.mesh_from_data(name, points, faces)['finish']='oilskin'
for side in [-1,1]:
    x=.118*side
    skin('Boot',[(x,-.042,0,.079,.158),(x,-.04,.075,.079,.155),(x,0,.147,.069,.087),(x,.01,.34,.078,.093),(x*.92,0,.51,.078,.089),(x*.89,-.009,.73,.085,.097)])
    skin('Hand',[(side*.252,-.043,.739,.03,.033),(side*.26,-.052,.824,.046,.053),(side*.26,-.047,.951,.043,.048)])
    skin('Sleeve',[(side*.26,-.05,.89,.077,.077),(side*.268,-.025,.96,.067,.081),(side*.255,.021,1.13,.076,.095),(side*.207,.014,1.389,.09,.122),(side*.172,0,1.451,.076,.085)])
skin('Coat',[(0,.032,.56,.257,.169),(0,.026,.631,.245,.167),(0,0,.899,.196,.132),(0,0,1.024,.169,.12),(0,0,1.23,.204,.146),(0,.004,1.416,.216,.125),(0,0,1.486,.119,.114)])
skin('Collar',[(0,.01,1.344,.234,.145),(0,.015,1.439,.169,.143),(0,.029,1.54,.13,.137)])
skin('Face',[(0,-.048,1.47,.065,.083),(0,-.039,1.563,.095,.125),(0,-.02,1.692,.105,.116),(0,0,1.756,.072,.088)])
skin('Hat',[(0,0,1.638,.172,.198),(0,0,1.666,.172,.19),(0,-.01,1.67,.122,.148),(0,-.01,1.741,.115,.134),(0,0,1.789,.052,.07)])
