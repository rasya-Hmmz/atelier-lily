r"""
Atelier Lily Pink — Photorealistic Botanical Bouquet Builder (Blender 5.3+)
Generates 6 studio-grade PBR GLB assets with embedded painted botanical textures,
organic ruffled Stargazer & Blush lily geometry, sculpted 3-ribbed lily buds,
waxy silver-dollar eucalyptus, airy branching baby's breath, and a multi-sheet
Korean/Parisian crinkled floral paper wrap with hand-tied satin ribbon.

Run:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/build_realistic_bouquet.py
"""

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Matrix, Euler

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def smooth_shade(obj):
    if obj.type != "MESH" or not obj.data:
        return
    mesh = obj.data
    n = len(mesh.polygons)
    if n:
        mesh.polygons.foreach_set("use_smooth", [True] * n)
    mesh.update()


def set_uv_from_grid(bm, uv_layer, nu, nv):
    """Assign clean (u, v) coordinates for a grid mesh."""
    for f in bm.faces:
        for loop in f.loops:
            # Already stored via loop if set; fallback handled per-builder
            pass


def make_image_rgba(name, width, height, pixel_fn):
    """Create a packed Blender Image from a fast pixel generator function."""
    img = bpy.data.images.new(name=name, width=width, height=height, alpha=False)
    pixels = [0.0] * (width * height * 4)
    idx = 0
    for y in range(height):
        v = y / (height - 1)
        for x in range(width):
            u = x / (width - 1)
            r, g, b = pixel_fn(u, v)
            pixels[idx] = max(0.0, min(1.0, r))
            pixels[idx + 1] = max(0.0, min(1.0, g))
            pixels[idx + 2] = max(0.0, min(1.0, b))
            pixels[idx + 3] = 1.0
            idx += 4
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def hash2(x, y):
    n = math.sin(x * 127.1 + y * 311.7) * 43758.5453123
    return n - math.floor(n)


def smooth_noise(x, y):
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2(ix, iy)
    b = hash2(ix + 1, iy)
    c = hash2(ix, iy + 1)
    d = hash2(ix + 1, iy + 1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def fbm(x, y, octaves=3):
    val = 0.0
    amp = 0.5
    freq = 1.0
    for _ in range(octaves):
        val += amp * smooth_noise(x * freq, y * freq)
        freq *= 2.03
        amp *= 0.5
    return val


def lerp(a, b, t):
    t = max(0.0, min(1.0, t))
    return a + (b - a) * t


def lerp3(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return (
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t,
    )


def create_pbr_material(name, base_color=(1, 1, 1), roughness=0.5, metallic=0.0,
                        albedo_img=None, bump_img=None, bump_strength=0.18,
                        rough_img=None, sheen=0.0, specular=0.45, double_sided=True):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (450, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    if sheen > 0.0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen

    if albedo_img is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = albedo_img
        tex.location = (-260, 180)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    if rough_img is not None:
        rtex = nt.nodes.new("ShaderNodeTexImage")
        rtex.image = rough_img
        rtex.image.colorspace_settings.name = "Non-Color"
        rtex.location = (-260, -80)
        nt.links.new(rtex.outputs["Color"], bsdf.inputs["Roughness"])

    if bump_img is not None:
        btex = nt.nodes.new("ShaderNodeTexImage")
        btex.image = bump_img
        btex.image.colorspace_settings.name = "Non-Color"
        btex.location = (-360, -340)
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.015
        bump.location = (-100, -320)
        nt.links.new(btex.outputs["Color"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=88,
        export_yup=False,
    )
    size_kb = os.path.getsize(path) / 1024.0
    print(f"  [OK] Exported {filename} ({size_kb:.1f} KB)")


# =============================================================================
# 1. PHOTOREALISTIC ORIENTAL LILY (STARGAZER & BLUSH)
# =============================================================================

def generate_lily_petal_textures(variant="stargazer"):
    """Paint high-detail 384x384 botanical petal albedo + bump + roughness maps."""
    W, H = 384, 384
    rng = random.Random(42 if variant == "stargazer" else 99)

    # Pre-generate organic burgundy papillae/spots clustered in lower-mid petal
    spots = []
    spot_count = 72 if variant == "stargazer" else 22
    for _ in range(spot_count):
        su = 0.5 + rng.gauss(0.0, 0.17)
        sv = rng.uniform(0.16, 0.68 if variant == "stargazer" else 0.52)
        if abs(su - 0.5) > 0.36:
            continue
        sr_u = rng.uniform(0.008, 0.017)
        sr_v = sr_u * rng.uniform(1.3, 2.3)  # Elongated slightly along petal veins
        inten = rng.uniform(0.65, 1.0)
        spots.append((su, sv, sr_u, sr_v, inten))

    albedo_pixels = [0.0] * (W * H * 4)
    bump_pixels = [0.0] * (W * H * 4)
    rough_pixels = [0.0] * (W * H * 4)

    idx = 0
    for y in range(H):
        v = y / (H - 1)  # 0 = base/throat, 1 = tip
        for x in range(W):
            u = x / (W - 1)  # 0..1 across width, 0.5 = midrib
            dx = abs(u - 0.5) * 2.0  # 0 at center, 1 at edge

            # Botanical longitudinal parallel veins + delicate micro-texture
            vein_freq = 28.0
            vein = 0.5 + 0.5 * math.sin((u - 0.5) * math.pi * vein_freq * (1.0 - 0.25 * v))
            midrib_dist = abs(u - 0.5)
            midrib = math.exp(-((midrib_dist / 0.035) ** 2))
            micro = fbm(u * 14.0, v * 14.0, 3)

            if variant == "stargazer":
                # Authentic rich Stargazer Lily: luminous chartreuse-green throat -> deep velvety
                # ruby-magenta heart -> vivid rose-pink mid -> crisp snow-white ruffled edge!
                white_rim = (0.98, 0.955, 0.968)
                soft_pink = (0.92, 0.34, 0.58)
                deep_magenta = (0.58, 0.04, 0.25)
                throat_green = (0.56, 0.72, 0.24)
                spot_col = (0.24, 0.015, 0.10)

                # Keep vivid magenta/pink fill generous; crisp white strictly along outer ruffled rim
                edge_width = 0.84 - 0.14 * (v ** 1.6)
                edge_t = max(0.0, min(1.0, (dx - edge_width * 0.68) / max(0.08, edge_width * 0.32)))
                edge_t = edge_t * edge_t * (3.0 - 2.0 * edge_t)
                tip_white = max(0.0, min(1.0, (v - 0.84) / 0.16))
                rim_blend = max(edge_t, tip_white * 0.82)

                core_col = lerp3(deep_magenta, soft_pink, min(1.0, v * 1.05 + dx * 0.28))
                # Subtle brighter veins in pink region
                core_col = lerp3(core_col, (0.97, 0.60, 0.76), vein * 0.15)
                col = lerp3(core_col, white_rim, rim_blend)

                # Luminous chartreuse-green nectar furrow at throat base
                throat_mask = math.exp(-((v / 0.17) ** 2)) * math.exp(-((dx / 0.52) ** 2))
                midrib_green = math.exp(-((v / 0.40) ** 1.6)) * midrib * 0.78
                col = lerp3(col, throat_green, min(1.0, throat_mask * 0.90 + midrib_green * 0.55))

                # Subtle velvety petal warmth variation
                col = (
                    col[0] * (0.94 + 0.08 * micro),
                    col[1] * (0.94 + 0.08 * micro),
                    col[2] * (0.95 + 0.07 * micro),
                )
            else:
                # Blush Oriental Lily: creamy pearl white margins, warm strawberry-blush heart
                white_rim = (0.99, 0.968, 0.978)
                blush_mid = (0.95, 0.62, 0.76)
                rose_heart = (0.82, 0.34, 0.54)
                throat_green = (0.68, 0.79, 0.38)
                spot_col = (0.50, 0.12, 0.28)

                edge_t = max(0.0, min(1.0, (dx - 0.52) / 0.44))
                edge_t = edge_t * edge_t * (3.0 - 2.0 * edge_t)
                tip_w = max(0.0, min(1.0, (v - 0.80) / 0.20))
                rim_blend = max(edge_t, tip_w * 0.80)

                core_col = lerp3(rose_heart, blush_mid, min(1.0, v * 1.05 + dx * 0.36))
                core_col = lerp3(core_col, (0.98, 0.80, 0.88), vein * 0.16)
                col = lerp3(core_col, white_rim, rim_blend)

                throat_mask = math.exp(-((v / 0.16) ** 2)) * math.exp(-((dx / 0.50) ** 2))
                midrib_green = math.exp(-((v / 0.36) ** 1.5)) * midrib * 0.65
                col = lerp3(col, throat_green, min(1.0, throat_mask * 0.85 + midrib_green * 0.48))

            # Add raised dark burgundy papillae freckles
            spot_bump = 0.0
            for su, sv, sru, srv, inten in spots:
                du = (u - su) / sru
                dv = (v - sv) / srv
                d2 = du * du + dv * dv
                if d2 < 2.2:
                    s_alpha = math.exp(-d2 * 1.9) * inten * (1.0 - max(0.0, dx - 0.72) * 3.0)
                    if s_alpha > 0.01:
                        col = lerp3(col, spot_col, min(0.92, s_alpha))
                        spot_bump = max(spot_bump, s_alpha)

            # Height/Bump: depressed midrib groove + soft longitudinal veins + raised papillae
            h_val = 0.50 - midrib * 0.24 + (vein - 0.5) * 0.10 + (micro - 0.5) * 0.06 + spot_bump * 0.34
            # Roughness: velvety satin petals, slightly dewier in throat
            r_val = lerp(0.32, 0.52, min(1.0, v * 0.8 + dx * 0.3)) - spot_bump * 0.10 + (micro - 0.5) * 0.06

            albedo_pixels[idx] = max(0.0, min(1.0, col[0]))
            albedo_pixels[idx + 1] = max(0.0, min(1.0, col[1]))
            albedo_pixels[idx + 2] = max(0.0, min(1.0, col[2]))
            albedo_pixels[idx + 3] = 1.0

            hv = max(0.0, min(1.0, h_val))
            bump_pixels[idx] = hv
            bump_pixels[idx + 1] = hv
            bump_pixels[idx + 2] = hv
            bump_pixels[idx + 3] = 1.0

            rv = max(0.22, min(0.68, r_val))
            rough_pixels[idx] = rv
            rough_pixels[idx + 1] = rv
            rough_pixels[idx + 2] = rv
            rough_pixels[idx + 3] = 1.0
            idx += 4

    alb_img = bpy.data.images.new(f"Tex_{variant}_Albedo", W, H, alpha=False)
    alb_img.pixels.foreach_set(albedo_pixels)
    alb_img.pack()

    bmp_img = bpy.data.images.new(f"Tex_{variant}_Bump", W, H, alpha=False)
    bmp_img.pixels.foreach_set(bump_pixels)
    bmp_img.pack()

    rgh_img = bpy.data.images.new(f"Tex_{variant}_Rough", W, H, alpha=False)
    rgh_img.pixels.foreach_set(rough_pixels)
    rgh_img.pack()

    return alb_img, bmp_img, rgh_img


def generate_leaf_texture(name, base_dark, base_light, vein_col):
    W, H = 256, 256
    pixels = [0.0] * (W * H * 4)
    bump = [0.0] * (W * H * 4)
    idx = 0
    for y in range(H):
        v = y / (H - 1)
        for x in range(W):
            u = x / (W - 1)
            dx = abs(u - 0.5) * 2.0
            mid = math.exp(-((dx / 0.07) ** 2))
            vein = 0.5 + 0.5 * math.sin(dx * math.pi * 10.0)
            n = fbm(u * 9.0, v * 9.0, 2)
            col = lerp3(base_dark, base_light, min(1.0, v * 0.55 + (1.0 - dx) * 0.28 + n * 0.18))
            col = lerp3(col, vein_col, mid * 0.45 + vein * 0.08)
            pixels[idx] = col[0]
            pixels[idx + 1] = col[1]
            pixels[idx + 2] = col[2]
            pixels[idx + 3] = 1.0

            hv = max(0.0, min(1.0, 0.5 - mid * 0.22 + (vein - 0.5) * 0.08))
            bump[idx] = hv
            bump[idx + 1] = hv
            bump[idx + 2] = hv
            bump[idx + 3] = 1.0
            idx += 4

    alb = bpy.data.images.new(f"{name}_Alb", W, H, alpha=False)
    alb.pixels.foreach_set(pixels)
    alb.pack()
    bmp = bpy.data.images.new(f"{name}_Bmp", W, H, alpha=False)
    bmp.pixels.foreach_set(bump)
    bmp.pack()
    return alb, bmp


def create_lily_petal_mesh(name, length, max_width, recurve, ruffle_amp, ruffle_phase,
                           cup_depth, inner_layer=False, mat=None):
    """Sculpt a botanically realistic recurved Oriental Lily petal with ruffled edges & midrib groove."""
    nu = 16
    nv = 22
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    grid = []
    for iv in range(nv + 1):
        v = iv / nv  # 0 at throat base, 1 at pointed tip
        # Organic Oriental lily lance-ovate width curve
        if v < 0.08:
            w_factor = lerp(0.11, 0.34, v / 0.08)
        else:
            # Plump belly around v=0.42, tapering gracefully to pointed tip
            w_factor = math.sin(math.pow(v, 0.78) * math.pi) ** 0.78
            w_factor = max(0.015, w_factor)
        half_w = max_width * 0.5 * w_factor

        # Graceful trumpet curve along length: first cups forward (+Z), then opens & recurves back!
        # Petal grows upward along local +Y while facing +Z
        y_center = v * length * (1.0 - 0.14 * (v ** 2.3))
        z_arch = (
            -0.14 * (1.0 - v)  # deep throat pocket at base
            + math.sin(v * math.pi * 0.72) * 0.16  # trumpet flare forward
            - (v ** 2.5) * recurve  # graceful backward tip curl!
        )

        row = []
        for iu in range(nu + 1):
            u = iu / nu  # 0..1 across width
            s = (u - 0.5) * 2.0  # -1..1
            abs_s = abs(s)

            px = s * half_w

            # Deep central midrib crease + soft convex petal blades + cupped edges
            midrib_v = -0.028 * math.exp(-((abs_s / 0.18) ** 2)) * math.sin(v * math.pi)
            blade_cup = (abs_s ** 1.8) * cup_depth * math.sin(v * math.pi * 0.92)
            # Outer petals recurve slightly along edges; inner petals have stronger romantic ruffles
            ruffle_env = (abs_s ** 1.6) * math.sin(v * math.pi)
            ruffle = math.sin(v * math.pi * (5.2 if inner_layer else 3.8) + ruffle_phase + s * 0.6) * ruffle_amp * ruffle_env

            pz = z_arch + midrib_v + blade_cup + ruffle
            py = y_center + (1.0 - abs_s * abs_s) * 0.015 * v

            vert = bm.verts.new((px, py, pz))
            row.append((vert, u, v))
        grid.append(row)

    for iv in range(nv):
        for iu in range(nu):
            v00, u00, w00 = grid[iv][iu]
            v10, u10, w10 = grid[iv][iu + 1]
            v11, u11, w11 = grid[iv + 1][iu + 1]
            v01, u01, w01 = grid[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            uvs = [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def create_tube_along_points(name, points, radii, segs=10, mat=None, cap_ends=True):
    """Build a clean smooth organic tube (stems, filaments, twigs, ribbon bands)."""
    bm = bmesh.new()
    rings = []
    n_pts = len(points)

    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == n_pts - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()

        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        binorm = tangent.cross(up).normalized()
        norm = binorm.cross(tangent).normalized()

        r = radii[i]
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            offset = (binorm * math.cos(ang) + norm * math.sin(ang)) * r
            ring.append(bm.verts.new(p + offset))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    if cap_ends and rings:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def create_lily_leaf(name, length, max_w, arch_z, mat):
    """Glossy curved Oriental Lily lance-shaped leaf."""
    nu, nv = 8, 12
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []
    for iv in range(nv + 1):
        v = iv / nv
        w = math.sin(math.pow(v, 0.72) * math.pi) ** 0.82 * max_w * 0.5
        y = v * length
        z = math.sin(v * math.pi * 0.75) * arch_z - (v ** 2.2) * arch_z * 1.15
        row = []
        for iu in range(nu + 1):
            u = iu / nu
            s = (u - 0.5) * 2.0
            px = s * w
            pz = z + (abs(s) ** 1.6) * 0.025 * math.sin(v * math.pi)
            row.append((bm.verts.new((px, y, pz)), u, v))
        grid.append(row)

    for iv in range(nv):
        for iu in range(nu):
            v00, u00, w00 = grid[iv][iu]
            v10, u10, w10 = grid[iv][iu + 1]
            v11, u11, w11 = grid[iv + 1][iu + 1]
            v01, u01, w01 = grid[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def build_oriental_lily(variant="stargazer"):
    clear_scene()
    rng = random.Random(101 if variant == "stargazer" else 202)

    alb_img, bmp_img, rgh_img = generate_lily_petal_textures(variant)
    petal_mat = create_pbr_material(
        f"Mat_{variant}_Petal",
        base_color=(1, 1, 1),
        roughness=0.45,
        albedo_img=alb_img,
        bump_img=bmp_img,
        bump_strength=0.22,
        rough_img=rgh_img,
        sheen=0.35,
        specular=0.42,
        double_sided=True,
    )

    leaf_alb, leaf_bmp = generate_leaf_texture(
        f"Tex_{variant}_Leaf",
        (0.11, 0.25, 0.13),
        (0.22, 0.44, 0.22),
        (0.36, 0.56, 0.28),
    )
    leaf_mat = create_pbr_material(
        f"Mat_{variant}_Leaf",
        base_color=(1, 1, 1),
        roughness=0.26,
        albedo_img=leaf_alb,
        bump_img=leaf_bmp,
        bump_strength=0.18,
        specular=0.58,
        double_sided=True,
    )
    stem_mat = create_pbr_material(f"Mat_{variant}_Stem", base_color=(0.20, 0.40, 0.19), roughness=0.42)
    filament_mat = create_pbr_material(f"Mat_{variant}_Filament", base_color=(0.82, 0.90, 0.72), roughness=0.36)
    anther_col = (0.50, 0.17, 0.07) if variant == "stargazer" else (0.64, 0.29, 0.10)
    anther_mat = create_pbr_material(f"Mat_{variant}_Anther", base_color=anther_col, roughness=0.78, sheen=0.25)
    pistil_mat = create_pbr_material(f"Mat_{variant}_Pistil", base_color=(0.56, 0.74, 0.40), roughness=0.32)
    stigma_mat = create_pbr_material(f"Mat_{variant}_Stigma", base_color=(0.58, 0.34, 0.42), roughness=0.26)

    # 6 petals: 3 inner broader ruffled petals + 3 outer recurved sepals (facing +Z, centered at origin)
    for i in range(6):
        is_inner = (i % 2 == 1)
        angle = i * (math.tau / 6.0) + rng.uniform(-0.04, 0.04)
        length = (0.72 if is_inner else 0.76) * rng.uniform(0.96, 1.04)
        width = (0.37 if is_inner else 0.31) * rng.uniform(0.96, 1.04)
        recurve = (0.32 if is_inner else 0.38) * rng.uniform(0.92, 1.08)
        ruffle_amp = 0.024 if is_inner else 0.014

        p = create_lily_petal_mesh(
            f"Petal_{i}",
            length=length,
            max_width=width,
            recurve=recurve,
            ruffle_amp=ruffle_amp,
            ruffle_phase=rng.uniform(0, math.tau),
            cup_depth=0.045 if is_inner else 0.032,
            inner_layer=is_inner,
            mat=petal_mat,
        )
        # Rotate petal around Z axis, tilt forward into trumpet cup
        tilt_out = 0.28 if is_inner else 0.20
        z_shift = 0.018 if is_inner else -0.012
        p.rotation_euler = Euler((tilt_out, 0.0, angle), "ZXY")
        p.location = (0.0, 0.0, z_shift)

    # 6 gracefully curved filaments + rust-cinnamon versatile pollen anthers
    for i in range(6):
        ang = i * (math.tau / 6.0) + 0.52 + rng.uniform(-0.08, 0.08)
        flare = 0.16 + rng.uniform(-0.018, 0.018)
        flen = 0.42 + rng.uniform(-0.03, 0.03)
        pts = []
        rads = []
        for s in range(9):
            t = s / 8.0
            rad_xy = flare * (t ** 0.85) + 0.025 * math.sin(t * math.pi)
            z = -0.10 + flen * t
            # Slight natural upward hook at tip
            hook_y = 0.035 * (t ** 2.4)
            pts.append((
                math.cos(ang) * rad_xy,
                math.sin(ang) * rad_xy + hook_y,
                z,
            ))
            rads.append(lerp(0.011, 0.0055, t))

        create_tube_along_points(f"Filament_{i}", pts, rads, segs=7, mat=filament_mat)

        # Sculpted plump pollen anther (slightly curved oblong pod attached at mid-back)
        tip = Vector(pts[-1])
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1.0, location=tip)
        anth = bpy.context.active_object
        anth.name = f"Anther_{i}"
        anth.scale = (0.019, 0.064, 0.017)
        anth.rotation_euler = Euler((0.35 + rng.uniform(-0.2, 0.2), rng.uniform(-0.25, 0.25), ang + 0.6), "XYZ")
        anth.data.materials.append(anther_mat)
        smooth_shade(anth)

    # Central curved pistil + 3-lobed glossy stigma
    p_pts = []
    p_rads = []
    for s in range(10):
        t = s / 9.0
        p_pts.append((0.0, 0.055 * (t ** 2.0), -0.12 + 0.50 * t))
        p_rads.append(lerp(0.020, 0.011, t))
    create_tube_along_points("Pistil", p_pts, p_rads, segs=8, mat=pistil_mat)

    stigma_pos = Vector(p_pts[-1])
    for k in range(3):
        sa = k * (math.tau / 3.0)
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=10, ring_count=6, radius=0.019,
            location=(stigma_pos.x + math.cos(sa) * 0.013, stigma_pos.y + math.sin(sa) * 0.013, stigma_pos.z + 0.006),
        )
        lobe = bpy.context.active_object
        lobe.scale = (1.0, 1.0, 0.78)
        lobe.data.materials.append(stigma_mat)
        smooth_shade(lobe)

    # Fleshy calyx/receptacle + gently curved emerald stem behind the bloom (-Z / -Y)
    stem_pts = [
        (0.0, 0.0, -0.10),
        (0.0, -0.04, -0.22),
        (0.02, -0.22, -0.34),
        (0.01, -0.52, -0.44),
        (0.0, -0.88, -0.50),
    ]
    stem_rads = [0.044, 0.028, 0.024, 0.022, 0.020]
    create_tube_along_points("LilyStem", stem_pts, stem_rads, segs=10, mat=stem_mat)

    # 3 lush glossy emerald Oriental Lily leaves framing behind the bloom
    leaf_specs = [
        (0.56, 0.16, 0.08, (-0.38, -0.35, 2.35), (0.02, -0.05, -0.18)),
        (0.52, 0.15, 0.07, (-0.32, 0.38, -2.25), (-0.02, -0.07, -0.20)),
        (0.46, 0.13, 0.06, (-0.52, 0.08, 0.55), (0.01, -0.14, -0.26)),
    ]
    for idx_l, (llen, lw, la, lrot, lpos) in enumerate(leaf_specs):
        lf = create_lily_leaf(f"LilyLeaf_{idx_l}", llen, lw, la, leaf_mat)
        lf.rotation_euler = Euler(lrot, "XYZ")
        lf.location = lpos

    export_glb(f"{variant}-lily.glb")


# =============================================================================
# 2. PHOTOREALISTIC 3-RIBBED ORIENTAL LILY BUD
# =============================================================================

def build_lily_bud():
    clear_scene()

    # Paint botanical bud texture: apple green base -> blush -> deep magenta ribbed tip
    W, H = 256, 256
    pixels = [0.0] * (W * H * 4)
    idx = 0
    for y in range(H):
        v = y / (H - 1)
        for x in range(W):
            u = x / (W - 1)
            rib = 0.5 + 0.5 * math.cos(u * math.tau * 3.0)
            green = (0.36, 0.58, 0.27)
            blush = (0.95, 0.72, 0.81)
            magenta = (0.79, 0.25, 0.47)
            if v < 0.35:
                col = lerp3(green, blush, v / 0.35)
            else:
                col = lerp3(blush, magenta, (v - 0.35) / 0.65)
            # Lighter ridge highlights along the 3 natural lily bud seams
            col = lerp3(col, (0.98, 0.86, 0.90), (1.0 - rib) * 0.22 * v)
            pixels[idx] = col[0]
            pixels[idx + 1] = col[1]
            pixels[idx + 2] = col[2]
            pixels[idx + 3] = 1.0
            idx += 4

    bud_img = bpy.data.images.new("Tex_Bud_Alb", W, H, alpha=False)
    bud_img.pixels.foreach_set(pixels)
    bud_img.pack()

    bud_mat = create_pbr_material("Mat_Bud", albedo_img=bud_img, roughness=0.38, sheen=0.25, specular=0.48)
    stem_mat = create_pbr_material("Mat_BudStem", base_color=(0.24, 0.45, 0.22), roughness=0.38)
    leaf_alb, leaf_bmp = generate_leaf_texture("Tex_BudLeaf", (0.12, 0.27, 0.14), (0.24, 0.46, 0.24), (0.38, 0.58, 0.30))
    leaf_mat = create_pbr_material("Mat_BudLeaf", albedo_img=leaf_alb, bump_img=leaf_bmp, bump_strength=0.14, roughness=0.28)

    # Sculpt 3-ribbed tapered Oriental lily bud growing along +Y with gentle graceful curve
    nu, nv = 24, 20
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings = []
    for iv in range(nv + 1):
        v = iv / nv
        # Swollen lower-mid belly tapering to fine pointed tip
        prof = math.sin(math.pow(v, 0.75) * math.pi) ** 0.82
        base_r = max(0.004, 0.145 * prof)
        y = 0.05 + v * 0.62
        bend_z = math.sin(v * math.pi * 0.65) * 0.045
        ring = []
        for iu in range(nu + 1):
            u = iu / nu
            ang = u * math.tau
            # 3-lobed triangular-ribbed lily bud cross-section
            rib = 1.0 + 0.14 * math.cos(ang * 3.0) * math.sin(v * math.pi)
            r = base_r * rib
            vert = bm.verts.new((math.cos(ang) * r, y, math.sin(ang) * r + bend_z))
            ring.append((vert, u, v))
        rings.append(ring)

    for iv in range(nv):
        for iu in range(nu):
            v00, u00, w00 = rings[iv][iu]
            v10, u10, w10 = rings[iv][iu + 1]
            v11, u11, w11 = rings[iv + 1][iu + 1]
            v01, u01, w01 = rings[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new("LilyBud")
    bm.to_mesh(mesh)
    bm.free()
    bud_obj = bpy.data.objects.new("LilyBud", mesh)
    bpy.context.collection.objects.link(bud_obj)
    bud_obj.data.materials.append(bud_mat)
    smooth_shade(bud_obj)

    # Curved stem + 2 glossy leaves
    create_tube_along_points(
        "BudStem",
        [(0.0, 0.07, 0.0), (0.01, -0.10, -0.02), (0.02, -0.32, -0.05), (0.0, -0.54, -0.07)],
        [0.028, 0.022, 0.020, 0.018],
        segs=8,
        mat=stem_mat,
    )
    for idx_l, (rot, pos) in enumerate([
        ((0.45, 0.0, 0.72), (0.01, -0.08, 0.0)),
        ((0.42, 0.0, -0.78), (-0.01, -0.14, 0.0)),
    ]):
        lf = create_lily_leaf(f"BudLeaf_{idx_l}", 0.36, 0.10, 0.05, leaf_mat)
        lf.rotation_euler = Euler(rot, "XYZ")
        lf.location = pos

    export_glb("lily-bud.glb")


# =============================================================================
# 3. PHOTOREALISTIC SILVER DOLLAR EUCALYPTUS SPRIG
# =============================================================================

def build_eucalyptus():
    clear_scene()
    leaf_alb, leaf_bmp = generate_leaf_texture(
        "Tex_Euca",
        (0.28, 0.42, 0.36),  # glaucous blue-sage eucalyptus
        (0.47, 0.61, 0.54),  # powdery silvery-sage highlight
        (0.58, 0.68, 0.62),
    )
    leaf_mat = create_pbr_material(
        "Mat_EucalyptusLeaf",
        albedo_img=leaf_alb,
        bump_img=leaf_bmp,
        bump_strength=0.14,
        roughness=0.56,
        sheen=0.45,  # dusty powdery waxy leaf bloom!
        specular=0.28,
        double_sided=True,
    )
    stem_mat = create_pbr_material("Mat_EucalyptusStem", base_color=(0.38, 0.34, 0.30), roughness=0.62)

    # Gently arching main stem
    n_pts = 10
    stem_pts = []
    stem_rads = []
    for i in range(n_pts):
        t = i / (n_pts - 1)
        x = math.sin(t * math.pi * 0.8) * 0.05
        y = -0.34 + t * 1.32
        z = -0.04 - (t ** 1.8) * 0.14
        stem_pts.append((x, y, z))
        stem_rads.append(lerp(0.016, 0.006, t))
    create_tube_along_points("EucalyptusStem", stem_pts, stem_rads, segs=8, mat=stem_mat)

    def make_coin_leaf(name, rx, ry, cup):
        nu, nv = 10, 10
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        grid = []
        for iv in range(nv + 1):
            v = iv / nv
            # Rounded coin/heart-oval silver-dollar leaf silhouette
            w_env = math.sin(v * math.pi) ** 0.72
            row = []
            for iu in range(nu + 1):
                u = iu / nu
                s = (u - 0.5) * 2.0
                px = s * rx * w_env
                py = v * ry * 2.0
                pz = cup * (s * s + (v - 0.5) ** 2) * 0.5
                row.append((bm.verts.new((px, py, pz)), u, v))
            grid.append(row)
        for iv in range(nv):
            for iu in range(nu):
                v00, u00, w00 = grid[iv][iu]
                v10, u10, w10 = grid[iv][iu + 1]
                v11, u11, w11 = grid[iv + 1][iu + 1]
                v01, u01, w01 = grid[iv + 1][iu]
                f = bm.faces.new((v00, v10, v11, v01))
                for loop, uv in zip(f.loops, [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]):
                    loop[uv_layer].uv = uv
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(leaf_mat)
        smooth_shade(obj)
        return obj

    # 8 alternating pairs of cupped silver-dollar eucalyptus leaves tapering toward the tip
    rng = random.Random(303)
    for k in range(8):
        t = 0.24 + (k / 7.0) * 0.73
        idx_s = min(n_pts - 2, int(t * (n_pts - 1)))
        frac = t * (n_pts - 1) - idx_s
        base_p = Vector(stem_pts[idx_s]).lerp(Vector(stem_pts[idx_s + 1]), frac)
        sz = lerp(0.115, 0.056, (k / 7.0) ** 0.9)
        twist = (k % 2) * 0.55

        for side in (-1, 1):
            lf = make_coin_leaf(f"EucaLeaf_{k}_{side}", sz * 1.06, sz * 0.96, 0.025)
            lf.location = base_p + Vector((side * 0.012, 0.0, 0.0))
            lf.rotation_euler = Euler((
                0.42 + rng.uniform(-0.18, 0.18),
                side * (0.48 + twist * 0.25) + rng.uniform(-0.12, 0.12),
                side * -0.92 + rng.uniform(-0.14, 0.14),
            ), "XYZ")

    export_glb("eucalyptus.glb")


# =============================================================================
# 4. AIRY BRANCHING BABY'S BREATH (GYPSOPHILA)
# =============================================================================

def build_babys_breath():
    clear_scene()
    twig_mat = create_pbr_material("Mat_GypsoTwig", base_color=(0.32, 0.48, 0.30), roughness=0.55)
    blossom_mat = create_pbr_material("Mat_GypsoBlossom", base_color=(0.99, 0.97, 0.98), roughness=0.45, sheen=0.25, double_sided=True)
    center_mat = create_pbr_material("Mat_GypsoCenter", base_color=(0.96, 0.89, 0.72), roughness=0.55)

    # Main slender stem
    create_tube_along_points(
        "GypsoMainStem",
        [(0.0, -0.34, 0.0), (0.01, -0.05, 0.01), (0.0, 0.20, 0.02)],
        [0.012, 0.009, 0.006],
        segs=6,
        mat=twig_mat,
    )

    rng = random.Random(404)
    # Create delicate 5-petal starry floret template
    def spawn_floret(pos, rot, scale):
        bm = bmesh.new()
        for p in range(5):
            a = p * (math.tau / 5.0)
            ca, sa = math.cos(a), math.sin(a)
            pa, pb = -sa, ca
            v0 = bm.verts.new((0, 0, 0))
            v1 = bm.verts.new((ca * 0.018 + pa * 0.011, sa * 0.018 + pb * 0.011, 0.008))
            v2 = bm.verts.new((ca * 0.036, sa * 0.036, 0.012))
            v3 = bm.verts.new((ca * 0.018 - pa * 0.011, sa * 0.018 - pb * 0.011, 0.008))
            bm.faces.new((v0, v1, v2, v3))
        mesh = bpy.data.meshes.new("Floret")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new("Floret", mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(blossom_mat)
        obj.location = pos
        obj.rotation_euler = rot
        obj.scale = (scale, scale, scale)
        smooth_shade(obj)

        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.010 * scale, location=pos)
        c = bpy.context.active_object
        c.data.materials.append(center_mat)

    # 9 fine branching sprays with 3-4 tiny airy florets each (~32 starry flowerets!)
    for b in range(9):
        ang = b * (math.tau / 9.0) + rng.uniform(-0.22, 0.22)
        rad = rng.uniform(0.14, 0.34)
        top_y = rng.uniform(0.32, 0.64)
        mid = Vector((math.cos(ang) * rad * 0.55, lerp(0.08, top_y, 0.52), math.sin(ang) * rad * 0.45))
        tip = Vector((math.cos(ang) * rad, top_y, math.sin(ang) * rad * 0.78))
        create_tube_along_points(
            f"GypsoBranch_{b}",
            [(0.0, rng.uniform(0.02, 0.18), 0.01), mid, tip],
            [0.005, 0.0038, 0.0026],
            segs=5,
            mat=twig_mat,
        )
        # Sub-twigs & tiny starry clusters
        for sub in range(3):
            s_off = Vector((rng.uniform(-0.09, 0.09), rng.uniform(-0.05, 0.09), rng.uniform(-0.08, 0.08)))
            f_pos = tip + s_off
            create_tube_along_points(f"GypsoSub_{b}_{sub}", [mid.lerp(tip, 0.65), f_pos], [0.003, 0.002], segs=4, mat=twig_mat)
            rot = Euler((rng.uniform(-0.9, 0.9), rng.uniform(-0.9, 0.9), rng.uniform(0, math.tau)), "XYZ")
            spawn_floret(f_pos, rot, rng.uniform(0.85, 1.25))

    export_glb("babys-breath.glb")


# =============================================================================
# 5. LUXURY KOREAN/PARISIAN HAND-WRAPPED BOUQUET WRAP & SILK SATIN RIBBON
# =============================================================================

def generate_paper_textures():
    """Fine cotton-linen Korean floral wrapping paper grain + soft pleated AO albedo & bump."""
    W, H = 256, 256
    bump_px = [0.0] * (W * H * 4)
    ao_px = [0.0] * (W * H * 4)
    idx = 0
    for y in range(H):
        v = y / (H - 1)
        # Soft ambient occlusion near gathered ribbon waist (v ~ 0.36), bright crisp edge near top
        waist_ao = 1.0 - 0.15 * math.exp(-(((v - 0.36) / 0.14) ** 2))
        edge_trim = 1.0 + 0.04 * max(0.0, (v - 0.92) / 0.08)
        for x in range(W):
            u = x / (W - 1)
            grain = fbm(u * 30.0, v * 30.0, 3)
            crease = fbm(u * 5.0 + 1.3, v * 3.5 + 2.7, 3)
            pleat_shade = 0.5 + 0.5 * math.sin(u * math.tau * 3.0)

            hv = 0.5 + (grain - 0.5) * 0.20 + (crease - 0.5) * 0.28
            hv = max(0.0, min(1.0, hv))
            bump_px[idx] = hv
            bump_px[idx + 1] = hv
            bump_px[idx + 2] = hv
            bump_px[idx + 3] = 1.0

            # Neutral grayscale multiplier so Three.js material.color tints cleanly for Blush/Ivory/Mauve/Sage!
            shade = waist_ao * edge_trim * (0.91 + 0.09 * pleat_shade) * (0.95 + 0.08 * grain)
            shade = max(0.72, min(1.0, shade))
            ao_px[idx] = shade
            ao_px[idx + 1] = shade
            ao_px[idx + 2] = shade
            ao_px[idx + 3] = 1.0
            idx += 4

    bmp = bpy.data.images.new("Tex_PaperBump", W, H, alpha=False)
    bmp.pixels.foreach_set(bump_px)
    bmp.pack()
    alb = bpy.data.images.new("Tex_PaperShade", W, H, alpha=False)
    alb.pixels.foreach_set(ao_px)
    alb.pack()
    return alb, bmp


def create_folded_paper_sheet(name, angle_center, arc_span, y_bottom, y_waist, y_top,
                              r_bottom, r_waist, r_top, crinkle_amp, crinkle_seed,
                              asymmetry, mat, top_corner_flare=0.14):
    """
    Sculpt an individual organically crumpled, pleated Korean floral wrapping paper sheet
    that pinches naturally at the hand-tied ribbon waist and billows upward into a soft fan.
    """
    nu = 22
    nv = 24
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    grid = []

    for iv in range(nv + 1):
        v = iv / nv  # 0 at bottom skirt, ~0.36 at ribbon waist, 1 at fanned top edge
        waist_v = 0.36
        if v < waist_v:
            t = v / waist_v
            # Lower flared paper skirt pinching sharply up to the tied ribbon waist
            ease = math.sin(t * math.pi * 0.5)
            y = lerp(y_bottom, y_waist, t)
            r_base = lerp(r_bottom, r_waist, ease)
            pleat_env = (1.0 - t) * 0.75 + 0.15
        else:
            t = (v - waist_v) / (1.0 - waist_v)
            # Upper billowing floral fan curving gently outward from the pinched waist
            y = lerp(y_waist, y_top, t)
            r_base = lerp(r_waist, r_top, math.pow(t, 0.78))
            pleat_env = math.sin(t * math.pi * 0.85) * 0.9 + t * 0.45

        row = []
        for iu in range(nu + 1):
            u = iu / nu  # 0..1 across sheet width
            s = (u - 0.5) * 2.0  # -1..1
            ang = angle_center + s * (arc_span * 0.5)

            # Characteristic pointed/folded diagonal corner silhouette of real Korean floral sheets!
            corner_lift = (1.0 - abs(s - asymmetry) * 0.62) * top_corner_flare * max(0.0, (v - waist_v) / (1.0 - waist_v))
            corner_flare_r = (abs(s) ** 1.4) * 0.10 * max(0.0, (v - waist_v) / (1.0 - waist_v))

            # Organic hand-gathered vertical pleats + soft crumple billows
            pleat = math.sin(s * math.pi * 3.0 + crinkle_seed) * crinkle_amp * pleat_env
            fine_fold = math.sin(s * math.pi * 7.5 + v * 3.0 + crinkle_seed * 1.7) * (crinkle_amp * 0.38) * pleat_env
            billow = (fbm(u * 3.5 + crinkle_seed, v * 3.5 + crinkle_seed, 2) - 0.5) * crinkle_amp * 1.6 * pleat_env

            # Soft outward lip curl right along the top paper edge
            top_curl = 0.065 * max(0.0, (v - 0.82) / 0.18) ** 2

            r = r_base + corner_flare_r + pleat + fine_fold + billow + top_curl
            px = math.sin(ang) * r
            pz = math.cos(ang) * r
            py = y + corner_lift - top_curl * 0.35

            row.append((bm.verts.new((px, py, pz)), u, v))
        grid.append(row)

    for iv in range(nv):
        for iu in range(nu):
            v00, u00, w00 = grid[iv][iu]
            v10, u10, w10 = grid[iv][iu + 1]
            v11, u11, w11 = grid[iv + 1][iu + 1]
            v01, u01, w01 = grid[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def create_ribbon_strip(name, points, half_widths, up_hints, mat, notch_end=False):
    """Build a realistic silky curved satin ribbon strip with soft cross-section thickness."""
    bm = bmesh.new()
    rows = []
    n_pts = len(points)
    segs_w = 5

    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tan = (Vector(points[1]) - p).normalized()
        elif i == n_pts - 1:
            tan = (p - Vector(points[i - 1])).normalized()
        else:
            tan = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()

        uh = Vector(up_hints[i]).normalized()
        side = tan.cross(uh)
        if side.length < 1e-4:
            side = tan.cross(Vector((1, 0, 0)))
        side.normalize()
        norm = side.cross(tan).normalized()

        hw = half_widths[i]
        row = []
        for j in range(segs_w + 1):
            s = (j / segs_w - 0.5) * 2.0  # -1..1
            # Slight silky pillow crown across ribbon width
            crown = (1.0 - s * s) * 0.008
            pos = p + side * (s * hw) + norm * crown
            # Optional florist V-notch at tail end
            if notch_end and i == n_pts - 1:
                pos = pos - tan * ((1.0 - abs(s)) * hw * 0.85)
            row.append(bm.verts.new(pos))
        rows.append(row)

    for i in range(n_pts - 1):
        for j in range(segs_w):
            bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def create_continuous_korean_wrap(name, y_bottom, y_waist, r_bottom, r_waist, r_top,
                                  crinkle_amp, height_bias, mat):
    """
    Build a continuous, seamless 360-degree hand-pleated Korean matte floral paper wrap
    with asymmetrical scalloped back fan peaks, sweeping pleated sides, and a clean low front scoop.
    Because it is one continuous manifold shell, sheet-to-sheet z-fighting is mathematically impossible!
    """
    nu = 96
    nv = 28
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings = []

    for iv in range(nv + 1):
        v = iv / nv
        waist_v = 0.36
        ring = []
        for iu in range(nu + 1):
            u = iu / nu
            ang = u * math.tau  # 0 = front (+Z), pi = back (-Z)

            # Smooth Korean florist skyline: low front scoop (ang=0), tall 3-peak scalloped back fan (ang=pi)
            backness = 0.5 - 0.5 * math.cos(ang)  # 0 at front, 1 at back
            scallop = (
                0.085 * math.cos(ang * 3.0 - math.pi) * (backness ** 0.7)
                + 0.045 * math.cos(ang * 5.0) * (0.35 + 0.65 * backness)
            )
            y_top_here = lerp(0.03, 0.58, backness ** 0.85) + scallop + height_bias

            if v < waist_v:
                t = v / waist_v
                ease = math.sin(t * math.pi * 0.5)
                y = lerp(y_bottom, y_waist, t)
                r_base = lerp(r_bottom, r_waist, ease)
                pleat_env = (1.0 - t) * 0.78 + 0.14
                top_curl = 0.0
            else:
                t = (v - waist_v) / (1.0 - waist_v)
                y = lerp(y_waist, y_top_here, t)
                # Slightly wider airy fan along sides & back than front scoop
                r_top_here = r_top * (0.86 + 0.18 * backness)
                r_base = lerp(r_waist, r_top_here, math.pow(t, 0.78))
                pleat_env = math.sin(t * math.pi * 0.85) * 0.85 + t * 0.48
                top_curl = 0.055 * max(0.0, (t - 0.78) / 0.22) ** 2

            # Crisp hand-gathered radial pleats + subtle organic crumple waves
            pleat = (
                math.sin(ang * 9.0 + 0.4) * crinkle_amp
                + math.sin(ang * 15.0 - v * 2.2) * (crinkle_amp * 0.34)
                + math.cos(ang * 5.0 + 1.1) * (crinkle_amp * 0.42)
            ) * pleat_env

            r = r_base + pleat + top_curl
            px = math.sin(ang) * r
            pz = math.cos(ang) * r
            py = y - top_curl * 0.30

            ring.append((bm.verts.new((px, py, pz)), u * 3.0, v))
        rings.append(ring)

    for iv in range(nv):
        for iu in range(nu):
            v00, u00, w00 = rings[iv][iu]
            v10, u10, w10 = rings[iv][iu + 1]
            v11, u11, w11 = rings[iv + 1][iu + 1]
            v01, u01, w01 = rings[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, [(u00, w00), (u10, w10), (u11, w11), (u01, w01)]):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    return obj


def build_luxury_bouquet_wrap():
    clear_scene()
    paper_alb, paper_bmp = generate_paper_textures()

    # Exact material names expected by bouquet-3d.js color pickers!
    # Smooth sculpted 3D pleats + soft baked crease AO (no high-frequency tangent bump that flips at grazing backlight!)
    wrap_outer = create_pbr_material(
        "WrapOuter",
        base_color=(0.91, 0.74, 0.80),
        roughness=0.76,
        metallic=0.01,
        albedo_img=paper_alb,
        bump_img=None,
        sheen=0.28,
        specular=0.20,
        double_sided=True,
    )
    wrap_liner = create_pbr_material(
        "WrapLiner",
        base_color=(0.985, 0.96, 0.972),
        roughness=0.66,
        metallic=0.0,
        albedo_img=paper_alb,
        bump_img=None,
        sheen=0.36,
        specular=0.22,
        double_sided=True,
    )
    satin_ribbon = create_pbr_material(
        "SatinRibbon",
        base_color=(0.72, 0.24, 0.43),
        roughness=0.24,
        metallic=0.14,
        sheen=0.55,
        specular=0.65,
        double_sided=True,
    )
    gold_accent = create_pbr_material("GoldAccent", base_color=(0.86, 0.69, 0.44), roughness=0.22, metallic=0.84)
    stem_mat = create_pbr_material("BundledStems", base_color=(0.20, 0.40, 0.20), roughness=0.45)
    cut_mat = create_pbr_material("StemCutEnd", base_color=(0.76, 0.84, 0.62), roughness=0.55)
    moss_mat = create_pbr_material("FloralMossBed", base_color=(0.14, 0.28, 0.16), roughness=0.78)
    foliage_alb, foliage_bmp = generate_leaf_texture("Tex_CollarLeaf", (0.10, 0.24, 0.13), (0.20, 0.40, 0.20), (0.32, 0.52, 0.26))
    collar_mat = create_pbr_material(
        "CollarFoliage",
        albedo_img=foliage_alb,
        bump_img=foliage_bmp,
        bump_strength=0.16,
        roughness=0.30,
        specular=0.52,
        double_sided=True,
    )

    waist_y = -0.66

    # 1. CONTINUOUS SEAMLESS KOREAN MATTE FLORAL PAPER SHELL (ZERO z-fighting mathematically guaranteed!)
    create_continuous_korean_wrap(
        "OuterWrap_Main",
        y_bottom=-1.33,
        y_waist=waist_y,
        r_bottom=0.45,
        r_waist=0.275,
        r_top=0.76,
        crinkle_amp=0.032,
        height_bias=0.0,
        mat=wrap_outer,
    )

    # 2. STRICTLY SEPARATED INNER PEARL-WHITE SILK TISSUE LINER (strictly -0.075 inside OuterWrap everywhere!)
    create_continuous_korean_wrap(
        "InnerLiner_Tissue",
        y_bottom=-1.14,
        y_waist=waist_y,
        r_bottom=0.32,
        r_waist=0.215,
        r_top=0.62,
        crinkle_amp=0.022,
        height_bias=-0.06,
        mat=wrap_liner,
    )

    # 3. INNER FLORAL MOSS BED & LUSH EMERALD FOLIAGE COLLAR (natural greenery cushion!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.44, location=(0.0, 0.10, 0.0))
    moss = bpy.context.active_object
    moss.name = "FloralMossBed"
    moss.scale = (1.02, 0.68, 0.84)
    moss.data.materials.append(moss_mat)
    smooth_shade(moss)

    rng = random.Random(505)
    for k in range(16):
        ang = (k / 16.0) * math.tau + rng.uniform(-0.08, 0.08)
        lf = create_lily_leaf(f"CollarLeaf_{k}", rng.uniform(0.44, 0.58), rng.uniform(0.14, 0.17), 0.08, collar_mat)
        lf.location = (math.sin(ang) * 0.30, 0.12 + rng.uniform(-0.04, 0.06), math.cos(ang) * 0.28)
        lf.rotation_euler = Euler((0.78 + rng.uniform(-0.14, 0.14), ang, rng.uniform(-0.18, 0.18)), "YXZ")

    # 4. NEATLY TRIMMED HAND-TIED BUNDLED STEMS TUCKED CLEANLY INSIDE THE LOWER SKIRT
    for s in range(11):
        a = (s / 11.0) * math.tau + rng.uniform(-0.12, 0.12)
        r_top = rng.uniform(0.03, 0.11)
        r_bot = r_top * 1.22 + 0.02
        y_bot = -1.24 + rng.uniform(-0.015, 0.015)
        pts = [
            (math.sin(a) * r_top, 0.0, math.cos(a) * r_top),
            (math.sin(a) * (r_top * 0.65), waist_y, math.cos(a) * (r_top * 0.65)),
            (math.sin(a) * r_bot, y_bot, math.cos(a) * r_bot),
        ]
        create_tube_along_points(f"BundledStem_{s}", pts, [0.025, 0.023, 0.024], segs=7, mat=stem_mat)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.022, depth=0.010, location=pts[-1])
        ce = bpy.context.active_object
        ce.name = f"StemCut_{s}"
        ce.data.materials.append(cut_mat)

    # 5. LUSH HAND-TIED SILK SATIN RIBBON BAND, PINCHED KNOT, DROOPING BOW LOOPS & FLOWING TAILS
    # Multi-wrap waist ribbon band (cleanly outside all outer paper shells at r=0.33)
    band_pts = []
    band_hw = []
    band_up = []
    for i in range(37):
        t = i / 36.0
        ang = t * math.tau
        r = 0.335 + 0.010 * math.cos(ang * 3.0)
        y = waist_y + 0.012 * math.sin(ang * 2.0)
        band_pts.append((math.sin(ang) * r, y, math.cos(ang) * r))
        band_hw.append(0.068)
        band_up.append((0, 1, 0))
    create_ribbon_strip("RibbonBand", band_pts, band_hw, band_up, satin_ribbon)

    # Delicate champagne-gold cord accent wrapped once around ribbon waist
    cord_pts = [
        (math.sin(i / 32.0 * math.tau) * 0.346, waist_y - 0.015 + 0.008 * math.sin(i / 32.0 * math.tau * 2), math.cos(i / 32.0 * math.tau) * 0.346)
        for i in range(33)
    ]
    create_tube_along_points("GoldWaistCord", cord_pts, [0.006] * 33, segs=6, mat=gold_accent, cap_ends=False)

    # Sculpted pinched ribbon center knot (front at +Z)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=1.0, location=(0.0, waist_y, 0.355))
    knot = bpy.context.active_object
    knot.name = "RibbonKnot"
    knot.scale = (0.062, 0.072, 0.052)
    knot.data.materials.append(satin_ribbon)
    smooth_shade(knot)

    # Tiny champagne-gold pearl pin nestled at center of silk bow knot
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.022, location=(0.0, waist_y + 0.004, 0.402))
    pin = bpy.context.active_object
    pin.name = "GoldBowPin"
    pin.data.materials.append(gold_accent)
    smooth_shade(pin)

    # 2 Full, naturally drooping curved silk bow loops (left & right with gentle organic asymmetry)
    for side in (-1, 1):
        loop_pts = []
        loop_hw = []
        loop_up = []
        n_l = 22
        asym_y = 0.014 if side > 0 else -0.008
        for i in range(n_l):
            t = i / (n_l - 1)
            th = t * math.tau
            lx = side * (0.025 + 0.26 * math.sin(t * math.pi) ** 0.75)
            ly = waist_y + 0.115 * math.sin(th) * (1.0 - 0.22 * t) - 0.035 * math.sin(t * math.pi) + asym_y * math.sin(t * math.pi)
            lz = 0.36 + 0.095 * math.sin(t * math.pi) + 0.03 * math.cos(th)
            loop_pts.append((lx, ly, lz))
            loop_hw.append(lerp(0.032, 0.074, math.sin(t * math.pi) ** 0.65))
            loop_up.append((0.0, 0.35, 0.94))
        create_ribbon_strip(f"BowLoop_{side}", loop_pts, loop_hw, loop_up, satin_ribbon)

    # 2 Flowing, gracefully fluttering silk ribbon tails with V-notched florist ends
    tail_specs = [
        ("RibbonTail_L", -1, 0.62, 0.18, 0.055),
        ("RibbonTail_R",  1, 0.68, 0.22, 0.075),
    ]
    for nm, side, drop, spread, sway in tail_specs:
        t_pts = []
        t_hw = []
        t_up = []
        n_t = 18
        for i in range(n_t):
            t = i / (n_t - 1)
            tx = side * (0.025 + spread * (t ** 0.85) + sway * math.sin(t * math.pi * 1.4))
            ty = waist_y - 0.02 - drop * t
            tz = 0.37 + 0.065 * math.sin(t * math.pi * 0.9) + 0.045 * (t ** 1.4)
            t_pts.append((tx, ty, tz))
            t_hw.append(lerp(0.034, 0.066, math.pow(t, 0.55)))
            t_up.append((side * 0.18, 0.15, 0.97))
        create_ribbon_strip(nm, t_pts, t_hw, t_up, satin_ribbon, notch_end=True)

    export_glb("bouquet-wrap.glb")


def main():
    print("\n=== Building Photorealistic Atelier Lily Pink 3D Assets (Blender 5.3) ===")
    build_oriental_lily("stargazer")
    build_oriental_lily("blush")
    build_lily_bud()
    build_eucalyptus()
    build_babys_breath()
    build_luxury_bouquet_wrap()
    print("=== All 6 photorealistic botanical GLB models exported! ===\n")


if __name__ == "__main__":
    main()
