# Hurricane oil lantern. Metres, Z up. "finish" says which engine material each part gets.
import math
import modelkit as mk

def part(o, finish, bevel=0.001, segments=2):
    mk.finish(o, bevel=bevel, segments=segments)
    o["finish"] = finish
    return o

part(mk.lathe("Tank", [(0, 0), (0.066, 0), (0.07, 0.004), (0.07, 0.012), (0.066, 0.016), (0.071, 0.024), (0.072, 0.044), (0.066, 0.056), (0.045, 0.066), (0.03, 0.07), (0, 0.07)], segments=56), "paint")
part(mk.lathe("Collar", [(0, 0.066), (0.034, 0.066), (0.036, 0.072), (0.047, 0.076), (0.049, 0.084), (0.044, 0.09), (0.02, 0.094), (0.012, 0.106), (0, 0.106)], segments=48), "steel")
part(mk.box("Wick", (0.014, 0.003, 0.014), (0, 0, 0.109)), "soot", 0.0005, 1)
globe = mk.lathe("Globe", [(0.040, 0.088), (0.052, 0.104), (0.060, 0.130), (0.060, 0.150), (0.051, 0.182), (0.040, 0.206), (0.037, 0.206), (0.048, 0.182), (0.057, 0.150), (0.057, 0.130), (0.049, 0.104), (0.037, 0.088), (0.040, 0.088)], segments=56)
part(globe, "glass", 0.0005, 1)
part(mk.lathe("Hood", [(0, 0.2), (0.048, 0.2), (0.052, 0.206), (0.046, 0.214), (0.043, 0.226), (0.05, 0.23), (0.05, 0.236), (0.036, 0.246), (0.034, 0.262), (0.041, 0.266), (0.039, 0.273), (0.018, 0.284), (0, 0.286)], segments=48), "paint")
part(mk.cylinder("Cap", 0.017, 0.011, (0.043, -0.03, 0.0655), segments=20), "steel", 0.0015)
part(mk.cylinder("Winder_Rod", 0.0018, 0.045, (0.0, -0.055, 0.082), (90, 0, 0), segments=10), "steel", 0.0003, 1)
part(mk.cylinder("Winder", 0.009, 0.003, (0.0, -0.078, 0.082), (90, 0, 0), segments=18), "steel", 0.0006)
for s, n in ((-1, "L"), (1, "R")):  # the side tubes carry air down to the flame
    part(mk.tube(f"Side_{n}", [(s * 0.045, 0, 0.236), (s * 0.078, 0, 0.238), (s * 0.091, 0, 0.215), (s * 0.091, 0, 0.12), (s * 0.088, 0, 0.06), (s * 0.062, 0, 0.04)], 0.0075, resolution=10), "paint", 0.0004, 1)
for i, z in enumerate((0.128, 0.156)):  # wire guard round the glass
    r = 0.0625
    part(mk.tube(f"Guard_{i}", [(math.cos(a) * r, math.sin(a) * r, z) for a in [math.tau * k / 24 for k in range(25)]], 0.0013, resolution=5), "steel", 0.0002, 1)
for i in range(2):
    a = math.pi / 2 + i * math.pi
    c, s = math.cos(a), math.sin(a)
    part(mk.tube(f"Guard_Up_{i}", [(c * 0.046, s * 0.046, 0.08), (c * 0.063, s * 0.063, 0.12), (c * 0.0635, s * 0.0635, 0.16), (c * 0.049, s * 0.049, 0.206)], 0.0013, resolution=5), "steel", 0.0002, 1)
arc = [(math.cos(math.pi * k / 16) * 0.093, 0, 0.245 + math.sin(math.pi * k / 16) * 0.105) for k in range(17)]
part(mk.tube("Handle", [(0.09, 0, 0.215)] + arc + [(-0.09, 0, 0.215)], 0.0018, resolution=6), "steel", 0.0003, 1)
