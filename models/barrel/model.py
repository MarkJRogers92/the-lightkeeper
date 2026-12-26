# Oak barrel: 22 separate staves, so real gaps catch the light. Metres, Z up.
import math, random
import bmesh
import modelkit as mk

random.seed(4)
N, H = 22, 0.90
radius = lambda z: 0.265 + 0.062 * (1 - ((z - H / 2) / (H / 2)) ** 2)

def part(o, finish, bevel, segments=2):
    mk.finish(o, bevel=bevel, segments=segments)
    o["finish"] = finish
    return o

for i in range(N):  # each stave bulges, and no two sit at quite the same depth
    a, half, sit, rows = math.tau * i / N, math.pi / N * 0.972, random.uniform(-0.0022, 0.0022), []
    bm = bmesh.new()
    for k in range(15):
        z = H * k / 14
        ring = []
        for r, t in ((radius(z) + sit, -half), (radius(z) + sit, 0), (radius(z) + sit, half), (radius(z) - 0.024, half), (radius(z) - 0.024, 0), (radius(z) - 0.024, -half)):
            ring.append(bm.verts.new((math.cos(a + t) * r, math.sin(a + t) * r, z)))
        rows.append(ring)
    for p, q in zip(rows, rows[1:]):
        for j in range(6):
            bm.faces.new((p[j], p[(j + 1) % 6], q[(j + 1) % 6], q[j]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    part(mk._object_from_bmesh(f"Stave_{i:02d}", bm, (0, 0, 0), (0, 0, 0), None), "oak", 0.003)

for name, z in (("Head_Base", 0.045), ("Head_Top", H - 0.045)):
    part(mk.cylinder(name, radius(z) - 0.012, 0.022, (0, 0, z), segments=48), "oak", 0.002)
for i, z in enumerate((0.03, 0.16, 0.30, 0.60, 0.74, 0.87)):
    lo, hi, out = radius(z - 0.019), radius(z + 0.019), 0.0052
    part(mk.lathe(f"Hoop_{i}", [(lo - 0.004, z - 0.019), (lo + out, z - 0.019), (hi + out, z + 0.019), (hi - 0.004, z + 0.019), (lo - 0.004, z - 0.019)], segments=72), "iron", 0.0008, 1)
    a = i * 2.1
    r = radius(z) + out
    for j in (-1, 1):
        part(mk.sphere(f"Rivet_{i}_{'a' if j < 0 else 'b'}", 0.006, (math.cos(a) * r, math.sin(a) * r, z + j * 0.008), segments=10, rings=6), "iron", 0.0002, 1)
part(mk.cylinder("Bung", 0.024, 0.03, (0, -radius(H / 2) + 0.004, H / 2), (90, 0, 0), segments=20), "oak", 0.003)
