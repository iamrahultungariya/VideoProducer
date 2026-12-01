"""
Asset Preparation Pipeline for Apple Story Studio.
Converts raw monoline SVGs from complete_handdrawn_master_pack into
rig-ready, multi-group pure SVG definitions with white vector backing
silhouettes and a strongly-typed TypeScript registry (generatedCatalog.ts).
"""

import json
import math
import os
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

SRC_ROOT = Path(r"c:\Users\Rahul\Downloads\complete_handdrawn_master_pack\svg_vector")
OUT_SVG_DIR = Path(__file__).resolve().parent.parent / "src" / "assets" / "processed"
OUT_JSON = Path(__file__).resolve().parent.parent / "src" / "registry" / "generatedCatalog.json"
OUT_TS = Path(__file__).resolve().parent.parent / "src" / "registry" / "generatedIds.ts"


def parse_svg(path: Path):
    txt = path.read_text(encoding="utf-8")
    vb_match = re.search(r'viewBox="([^"]+)"', txt)
    vb = [float(x) for x in vb_match.group(1).split()] if vb_match else [0, 0, 500, 500]
    title_m = re.search(r"<title[^>]*>([^<]+)</title>", txt)
    title = title_m.group(1).strip() if title_m else path.stem
    d_m = re.search(r'\bd="([^"]+)"', txt)
    d = d_m.group(1) if d_m else ""
    subs = [s.strip() for s in re.split(r"(?=M\s*[-\d])", d) if s.strip()]
    return vb, title, subs


def subpath_bbox(sub: str):
    nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", sub)]
    xs, ys = nums[0::2], nums[1::2]
    if not xs or not ys:
        return (0.0, 0.0, 0.0, 0.0)
    return (min(xs), min(ys), max(xs), max(ys))


def subpath_points(sub: str):
    nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", sub)]
    return list(zip(nums[0::2], nums[1::2]))


def build_backing_path(
    subs: list[str],
    vb: list[float],
    fill_holes: bool = True,
    stroke_seal: int = 8,
    bridge_lines: list[tuple[tuple[float, float], tuple[float, float]]] | None = None,
    verify_point: tuple[float, float] | None = None,
) -> str:
    """
    Rasterize SVG subpath polygons on a downsampled mask purely at build time
    to compute a clean exterior silhouette polygon -> pure SVG vector <path>.
    """
    if not subs:
        return ""
    vx, vy, vw, vh = vb
    scale = min(1.0, 260.0 / max(vw, vh, 1.0))
    w = max(16, int(math.ceil(vw * scale)) + 12)
    h = max(16, int(math.ceil(vh * scale)) + 12)
    ox, oy = 6.0, 6.0

    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    for sub in subs:
        pts = subpath_points(sub)
        if len(pts) >= 3:
            poly = [((px - vx) * scale + ox, (py - vy) * scale + oy) for px, py in pts]
            draw.polygon(poly, fill=255)
            draw.line(poly + [poly[0]], fill=255, width=stroke_seal)

    if bridge_lines:
        for (x1, y1), (x2, y2) in bridge_lines:
            p1 = ((x1 - vx) * scale + ox, (y1 - vy) * scale + oy)
            p2 = ((x2 - vx) * scale + ox, (y2 - vy) * scale + oy)
            draw.line([p1, p2], fill=255, width=stroke_seal + 2)

    if fill_holes:
        # Flood fill exterior from (0,0) to isolate interior cavities
        padded = Image.new("L", (w + 2, h + 2), 0)
        padded.paste(img, (1, 1))
        ImageDraw.floodfill(padded, (0, 0), 128)
        px_data = padded.load()
        solid = Image.new("L", (w, h), 0)
        s_data = solid.load()
        for y in range(h):
            for x in range(w):
                if px_data[x + 1, y + 1] != 128:
                    s_data[x, y] = 255
        img = solid
    else:
        img = img.filter(ImageFilter.MinFilter(3))

    if verify_point is not None:
        vx_px = int(round((verify_point[0] - vx) * scale + ox))
        vy_px = int(round((verify_point[1] - vy) * scale + oy))
        if 0 <= vx_px < w and 0 <= vy_px < h:
            val = img.getpixel((vx_px, vy_px))
            if val != 255:
                raise RuntimeError(f"Backing hole detected at {verify_point} (pixel={val})!")

    # Extract clean horizontal scanline-simplified boundary or row-span rectangles?
    # Better: trace outer contour via 4-connected boundary walk per connected component!
    px = img.load()
    # Find boundary edges between 255 (inside) and 0 (outside)
    # Using directed grid edges for exact closed SVG polygon loops (zero raster!)
    next_edge = {}
    for y in range(h):
        for x in range(w):
            if px[x, y] == 255:
                # Top edge
                if y == 0 or px[x, y - 1] == 0:
                    next_edge.setdefault((x, y), []).append((x + 1, y))
                # Right edge
                if x == w - 1 or px[x + 1, y] == 0:
                    next_edge.setdefault((x + 1, y), []).append((x + 1, y + 1))
                # Bottom edge
                if y == h - 1 or px[x, y + 1] == 0:
                    next_edge.setdefault((x + 1, y + 1), []).append((x, y + 1))
                # Left edge
                if x == 0 or px[x - 1, y] == 0:
                    next_edge.setdefault((x, y + 1), []).append((x, y))

    loops = []
    while next_edge:
        start = next(iter(next_edge))
        curr = start
        loop = [curr]
        while True:
            nbrs = next_edge.get(curr)
            if not nbrs:
                break
            nxt = nbrs.pop(0)
            if not nbrs:
                del next_edge[curr]
            if nxt == start:
                break
            loop.append(nxt)
            curr = nxt
            if len(loop) > 20000:
                break
        if len(loop) >= 4:
            # Simplify collinear points
            simp = []
            for i in range(len(loop)):
                p_prev = loop[i - 1]
                p_curr = loop[i]
                p_next = loop[(i + 1) % len(loop)]
                dx1, dy1 = p_curr[0] - p_prev[0], p_curr[1] - p_prev[1]
                dx2, dy2 = p_next[0] - p_curr[0], p_next[1] - p_curr[1]
                if dx1 * dy2 != dy1 * dx2:
                    simp.append(p_curr)
            if len(simp) >= 4:
                loops.append(simp)

    d_parts = []
    for loop in loops:
        coords = []
        for gx, gy in loop:
            sx = round((gx - ox) / scale + vx, 1)
            sy = round((gy - oy) / scale + vy, 1)
            coords.append(f"{sx} {sy}")
        d_parts.append("M" + " L".join(coords) + " Z")
    return " ".join(d_parts)


def make_sub_bbox_center(sub: str):
    x1, y1, x2, y2 = subpath_bbox(sub)
    return ((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1)


def translate_subpath(sub: str, dx: float, dy: float) -> str:
    """Shift all (x, y) coordinates in a path d-string by (dx, dy)."""
    tokens = re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", sub)
    out = []
    idx = 0
    for tok in tokens:
        if tok.isalpha():
            out.append(tok)
            idx = 0
        else:
            val = float(tok)
            shifted = val + (dx if idx % 2 == 0 else dy)
            out.append(f"{shifted:.1f}")
            idx += 1
    return " ".join(out)


def write_svg_file(rel_path: str, vb: list[float], title: str, inner_markup: str):
    p = OUT_SVG_DIR / rel_path
    p.parent.mkdir(parents=True, exist_ok=True)
    vx, vy, vw, vh = vb
    svg = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx:g} {vy:g} {vw:g} {vh:g}" '
        f'width="{vw:g}" height="{vh:g}">\n'
        f"  <title>{title}</title>\n"
        f"{inner_markup}\n"
        f"</svg>\n"
    )
    p.write_text(svg, encoding="utf-8")


# Verified subpath metadata for the 8 characters
CHARACTER_RIGS = {
    "character_01_turtleneck_man": {
        "label": "Turtleneck Man",
        "eyes": [19, 20],
        "mouth": [16],
        "armLeft": [13, 14],
        "armRight": [15],
        "shoulderLeft": [125.0, 268.0],
        "shoulderRight": [265.0, 268.0],
        "bridgeLines": [
            ((118.0, 250.0), (158.0, 238.0)),
            ((118.0, 250.0), (100.0, 345.0)),
            ((100.0, 345.0), (102.0, 588.0)),
            ((232.0, 238.0), (268.0, 250.0)),
            ((268.0, 250.0), (288.0, 588.0)),
            ((102.0, 588.0), (288.0, 588.0)),
        ],
        "hasSunglasses": False,
        "neckY": 238,
        "waistY": 620,
        "hipY": 620,
        "legLeftX": 133.0,
        "legRightX": 265.0,
        "hipCenterX": 199.0,
    },
    "character_02_long_wavy_woman": {
        "label": "Long Wavy Woman",
        "eyes": [11, 12],
        "mouth": [10],
        "armLeft": [8],
        "armRight": [9, 20],
        "shoulderLeft": [82.0, 310.0],
        "shoulderRight": [255.0, 275.0],
        "hasSunglasses": False,
        "neckY": 245,
        "waistY": 610,
        "hipY": 625,
        "legLeftX": 115.0,
        "legRightX": 240.0,
        "hipCenterX": 177.5,
    },
    "character_03_cap_glasses": {
        "label": "Cap & Glasses",
        "eyes": [22, 23],
        "mouth": [19],
        "hasSunglasses": False,
        "neckY": 238,
        "waistY": 620,
        "hipY": 650,
        "legLeftX": 118.0,
        "legRightX": 240.0,
        "hipCenterX": 179.0,
    },
    "character_04_choker_woman": {
        "label": "Choker Woman",
        "eyes": [15, 16],
        "mouth": [14],
        "armLeft": [5, 6, 9],
        "armRight": [10, 11],
        "shoulderLeft": [96.0, 320.0],
        "shoulderRight": [295.0, 320.0],
        "hasSunglasses": False,
        "neckY": 250,
        "waistY": 615,
        "hipY": 630,
        "legLeftX": 135.0,
        "legRightX": 250.0,
        "hipCenterX": 192.5,
    },
    "character_05_black_turtleneck_glasses": {
        "label": "Turtleneck Glasses",
        "eyes": [16, 17],
        "mouth": [7],
        "armLeft": [10, 11],
        "armRight": [12],
        "shoulderLeft": [92.0, 360.0],
        "shoulderRight": [245.0, 290.0],
        "hasSunglasses": False,
        "neckY": 225,
        "waistY": 595,
        "hipY": 610,
        "legLeftX": 115.0,
        "legRightX": 230.0,
        "hipCenterX": 173.0,
    },
    "character_06_bearded_glasses_man": {
        "label": "Bearded Glasses Man",
        "eyes": [15, 16],
        "mouth": [8],
        "armLeft": [23],
        "armRight": [24],
        "shoulderLeft": [88.0, 398.0],
        "shoulderRight": [285.0, 384.0],
        "hasSunglasses": False,
        "neckY": 245,
        "waistY": 620,
        "hipY": 620,
        "legLeftX": 112.0,
        "legRightX": 267.0,
        "hipCenterX": 189.0,
    },
    "character_07_bob_side_woman": {
        "label": "Bob Hair Woman",
        "eyes": [16, 17],
        "mouth": [10],
        "armLeft": [6, 14],
        "armRight": [0, 8],
        "shoulderLeft": [98.0, 335.0],
        "shoulderRight": [250.0, 335.0],
        "hasSunglasses": False,
        "neckY": 242,
        "waistY": 605,
        "hipY": 620,
        "legLeftX": 116.0,
        "legRightX": 206.0,
        "hipCenterX": 161.0,
    },
    "character_08_curly_sunglasses": {
        "label": "Curly Sunglasses",
        "eyes": [],
        "mouth": [10],
        "armLeft": [4],
        "armRight": [6, 7, 9],
        "shoulderLeft": [72.0, 350.0],
        "shoulderRight": [285.0, 350.0],
        "hasSunglasses": True,
        "neckY": 245,
        "waistY": 615,
        "hipY": 630,
        "legLeftX": 108.0,
        "legRightX": 241.0,
        "hipCenterX": 174.5,
    },
}


def _capsule_ring(x1: float, y1: float, x2: float, y2: float, r1: float, r2: float) -> str:
    """Closed tapered capsule path from (x1,y1,r1) to (x2,y2,r2)."""
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy) or 1.0
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    p1x, p1y = x1 + nx * r1, y1 + ny * r1
    p2x, p2y = x2 + nx * r2, y2 + ny * r2
    p3x, p3y = x2 - nx * r2, y2 - ny * r2
    p4x, p4y = x1 - nx * r1, y1 - ny * r1
    return (
        f"M {p1x:.1f} {p1y:.1f} "
        f"L {p2x:.1f} {p2y:.1f} "
        f"A {r2:.1f} {r2:.1f} 0 0 1 {p3x:.1f} {p3y:.1f} "
        f"L {p4x:.1f} {p4y:.1f} "
        f"A {r1:.1f} {r1:.1f} 0 0 1 {p1x:.1f} {p1y:.1f} Z"
    )


def _capsule_evenodd(x1: float, y1: float, x2: float, y2: float, r1: float, r2: float, sw: float = 5.0):
    """Returns (backing_d, ink_outline_d) for a closed monoline capsule."""
    backing = _capsule_ring(x1, y1, x2, y2, r1, r2)
    outer = _capsule_ring(x1, y1, x2, y2, r1 + sw * 0.5, r2 + sw * 0.5)
    inner_r1 = max(2.0, r1 - sw * 0.5)
    inner_r2 = max(2.0, r2 - sw * 0.5)
    # Reverse winding for evenodd cutout
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy) or 1.0
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    q1x, q1y = x1 - nx * inner_r1, y1 - ny * inner_r1
    q2x, q2y = x2 - nx * inner_r2, y2 - ny * inner_r2
    q3x, q3y = x2 + nx * inner_r2, y2 + ny * inner_r2
    q4x, q4y = x1 + nx * inner_r1, y1 + ny * inner_r1
    inner = (
        f"M {q1x:.1f} {q1y:.1f} "
        f"L {q2x:.1f} {q2y:.1f} "
        f"A {inner_r2:.1f} {inner_r2:.1f} 0 0 0 {q3x:.1f} {q3y:.1f} "
        f"L {q4x:.1f} {q4y:.1f} "
        f"A {inner_r1:.1f} {inner_r1:.1f} 0 0 0 {q1x:.1f} {q1y:.1f} Z"
    )
    return backing, f"{outer} {inner}"


def _oval_evenodd(cx: float, cy: float, rx: float, ry: float, sw: float = 5.0):
    """Returns (backing_d, ink_outline_d) for a closed monoline ellipse."""
    def _ell(x, y, a, b, cw=True):
        sweep = 1 if cw else 0
        return (
            f"M {x - a:.1f} {y:.1f} "
            f"A {a:.1f} {b:.1f} 0 1 {sweep} {x + a:.1f} {y:.1f} "
            f"A {a:.1f} {b:.1f} 0 1 {sweep} {x - a:.1f} {y:.1f} Z"
        )
    backing = _ell(cx, cy, rx, ry, True)
    outer = _ell(cx, cy, rx + sw * 0.5, ry + sw * 0.5, True)
    inner = _ell(cx, cy, max(2.0, rx - sw * 0.5), max(2.0, ry - sw * 0.5), False)
    return backing, f"{outer} {inner}"


def build_side_walk_rig(vb, cfg, name: str):
    """Builds a side-profile articulated 2-bone FK walk/run rig matching character proportions."""
    vw, vh = float(vb[2]), float(vb[3])
    cx = round(vw * 0.5, 1)
    neck_y = float(cfg["neckY"])
    waist_y = float(cfg["waistY"])
    hip_y = float(cfg["hipY"])
    ankle_y = round(vh - 42.0, 1)
    knee_y = round(hip_y + (ankle_y - hip_y) * 0.48, 1)
    sh_y = round(neck_y + 38.0, 1)
    elbow_y = round(sh_y + (hip_y - sh_y) * 0.48, 1)
    wrist_y = round(elbow_y + (hip_y - sh_y) * 0.44, 1)

    hip_p = [cx, hip_y]
    sh_p = [cx - 4.0, sh_y]
    neck_p = [cx, neck_y]
    waist_p = [cx, waist_y]
    knee_p = [cx, knee_y]
    elbow_p = [cx - 4.0, elbow_y]

    # Torso (side-profile capsule from shoulder to hip)
    torso_b, torso_i = _capsule_evenodd(cx - 2.0, neck_y + 18.0, cx, hip_y + 10.0, 44.0, 40.0, 5.5)

    # Head (side-profile oval + facing eye/nose/glasses detail)
    head_cy = round(neck_y - 78.0, 1)
    head_b, head_i = _oval_evenodd(cx + 6.0, head_cy, 54.0, 66.0, 5.5)
    # Add side-profile eye + mouth line
    eye_x = cx + 36.0
    eye_y = head_cy - 6.0
    head_i += f" M {eye_x - 4:.1f} {eye_y:.1f} A 4.5 5.5 0 1 1 {eye_x + 4:.1f} {eye_y:.1f} A 4.5 5.5 0 1 1 {eye_x - 4:.1f} {eye_y:.1f} Z"
    if cfg.get("hasSunglasses"):
        head_i += f" M {cx + 12:.1f} {eye_y - 10:.1f} L {cx + 58:.1f} {eye_y - 10:.1f} L {cx + 54:.1f} {eye_y + 10:.1f} L {cx + 16:.1f} {eye_y + 10:.1f} Z"
    if "cap" in name:
        head_i += f" M {cx - 38:.1f} {head_cy - 36:.1f} Q {cx + 10:.1f} {head_cy - 68:.1f} {cx + 76:.1f} {head_cy - 32:.1f} L {cx + 42:.1f} {head_cy - 28:.1f} Z"

    # Thighs & Shins + Side-Profile Shoes
    thigh_b, thigh_i = _capsule_evenodd(cx, hip_y, cx, knee_y, 32.0, 24.0, 5.5)
    shin_leg_b, shin_leg_i = _capsule_evenodd(cx, knee_y, cx, ankle_y, 23.0, 16.0, 5.5)
    shoe_b, shoe_i = _capsule_evenodd(cx - 8.0, ankle_y + 12.0, cx + 44.0, ankle_y + 16.0, 17.0, 13.0, 5.0)
    shin_b = f"{shin_leg_b} {shoe_b}"
    shin_i = f"{shin_leg_i} {shoe_i}"

    # Upper Arms & Forearms + Hands
    uarm_b, uarm_i = _capsule_evenodd(sh_p[0], sh_y, elbow_p[0], elbow_y, 20.0, 15.0, 5.0)
    farm_b, farm_i = _capsule_evenodd(elbow_p[0], elbow_y, elbow_p[0] + 6.0, wrist_y, 14.5, 11.5, 5.0)
    hand_b, hand_i = _oval_evenodd(elbow_p[0] + 8.0, wrist_y + 12.0, 13.0, 16.0, 4.5)
    forearm_b = f"{farm_b} {hand_b}"
    forearm_i = f"{farm_i} {hand_i}"

    return {
        "viewBox": [0.0, 0.0, vw, vh],
        "hipPivot": hip_p,
        "kneeY": knee_y,
        "shoulderPivot": sh_p,
        "elbowY": elbow_y,
        "neckPivot": neck_p,
        "waistPivot": waist_p,
        "torso": {"path": torso_i, "backingPath": torso_b, "pivot": waist_p},
        "head": {"path": head_i, "backingPath": head_b, "pivot": neck_p},
        "thighFront": {"path": thigh_i, "backingPath": thigh_b, "pivot": hip_p},
        "shinFront": {"path": shin_i, "backingPath": shin_b, "pivot": knee_p},
        "thighBack": {"path": thigh_i, "backingPath": thigh_b, "pivot": hip_p},
        "shinBack": {"path": shin_i, "backingPath": shin_b, "pivot": knee_p},
        "upperArmFront": {"path": uarm_i, "backingPath": uarm_b, "pivot": sh_p},
        "forearmFront": {"path": forearm_i, "backingPath": forearm_b, "pivot": elbow_p},
        "upperArmBack": {"path": uarm_i, "backingPath": uarm_b, "pivot": sh_p},
        "forearmBack": {"path": forearm_i, "backingPath": forearm_b, "pivot": elbow_p},
    }


def process_characters(catalog):
    char_dir = SRC_ROOT / "characters"
    for name, cfg in CHARACTER_RIGS.items():
        path = char_dir / f"{name}.svg"
        vb, title, subs = parse_svg(path)
        eye_idxs = set(cfg["eyes"])
        mouth_idxs = set(cfg["mouth"])
        arm_l_idxs = set(cfg.get("armLeft", []))
        arm_r_idxs = set(cfg.get("armRight", []))
        excluded = eye_idxs | mouth_idxs | arm_l_idxs | arm_r_idxs

        body_subs = [s for i, s in enumerate(subs) if i not in excluded]
        eye_subs = [subs[i] for i in cfg["eyes"] if i < len(subs)]
        mouth_subs = [subs[i] for i in cfg["mouth"] if i < len(subs)]
        arm_l_subs = [subs[i] for i in cfg.get("armLeft", []) if i < len(subs)]
        arm_r_subs = [subs[i] for i in cfg.get("armRight", []) if i < len(subs)]

        # Compute face coordinates
        if len(eye_subs) == 2:
            e1 = make_sub_bbox_center(eye_subs[0])
            e2 = make_sub_bbox_center(eye_subs[1])
            eye_left, eye_right = (e1, e2) if e1[0] < e2[0] else (e2, e1)
        elif cfg["hasSunglasses"]:
            # Subpath #15 is sunglasses
            sx1, sy1, sx2, sy2 = subpath_bbox(subs[15])
            cy = (sy1 + sy2) / 2
            eye_left = (sx1 + (sx2 - sx1) * 0.28, cy, 12, 10)
            eye_right = (sx1 + (sx2 - sx1) * 0.72, cy, 12, 10)
        else:
            eye_left = (vb[2] * 0.43, 140, 8, 8)
            eye_right = (vb[2] * 0.57, 140, 8, 8)

        if mouth_subs:
            mx, my, mw, mh = make_sub_bbox_center(mouth_subs[0])
        else:
            mx, my, mw, mh = (vb[2] * 0.5, 180, 14, 5)

        # Always include neck/collar/torso-side bridge lines so floodfill never leaks through open neck/sleeve seams
        default_bridges = [
            ((cfg["hipCenterX"] - 42, cfg["neckY"] + 8), (cfg["hipCenterX"] + 42, cfg["neckY"] + 8)),
            ((cfg["hipCenterX"] - 60, cfg["neckY"] + 16), (cfg["hipCenterX"] - 78, cfg["hipY"])),
            ((cfg["hipCenterX"] + 60, cfg["neckY"] + 16), (cfg["hipCenterX"] + 78, cfg["hipY"])),
            ((cfg["hipCenterX"] - 78, cfg["hipY"]), (cfg["hipCenterX"] + 78, cfg["hipY"])),
        ]
        bridges = cfg.get("bridgeLines", default_bridges)
        torso_center = (cfg["hipCenterX"], (cfg["neckY"] + cfg["hipY"]) * 0.52)

        backing_d = build_backing_path(
            body_subs + eye_subs + mouth_subs,
            vb,
            fill_holes=True,
            stroke_seal=8,
            bridge_lines=bridges,
            verify_point=torso_center,
        )
        arm_l_backing_d = build_backing_path(arm_l_subs, vb, fill_holes=True, stroke_seal=5) if arm_l_subs else ""
        arm_r_backing_d = build_backing_path(arm_r_subs, vb, fill_holes=True, stroke_seal=5) if arm_r_subs else ""
        body_d = " ".join(body_subs)
        eyes_d = " ".join(eye_subs)
        mouth_d = " ".join(mouth_subs)
        arm_l_d = " ".join(arm_l_subs)
        arm_r_d = " ".join(arm_r_subs)

        inner = (
            f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
            f'  <g id="part-body" fill="#000000" fill-rule="evenodd">\n'
            f'    <path d="{body_d}" />\n'
            f'  </g>\n'
            f'  <g id="part-eyes" fill="#000000" fill-rule="evenodd">\n'
            f'    <path d="{eyes_d}" />\n'
            f'  </g>\n'
            f'  <g id="part-mouth" fill="#000000" fill-rule="evenodd">\n'
            f'    <path d="{mouth_d}" />\n'
            f'  </g>'
        )
        write_svg_file(f"characters/{name}.svg", vb, title, inner)

        catalog["characters"][name] = {
            "id": name,
            "label": cfg["label"],
            "viewBox": vb,
            "backingPath": backing_d,
            "bodyPath": body_d,
            "eyesPath": eyes_d,
            "mouthPath": mouth_d,
            "armLeftPath": arm_l_d,
            "armLeftBackingPath": arm_l_backing_d,
            "armRightPath": arm_r_d,
            "armRightBackingPath": arm_r_backing_d,
            "shoulderLeft": cfg.get("shoulderLeft"),
            "shoulderRight": cfg.get("shoulderRight"),
            "elbowLeft": [cfg["shoulderLeft"][0] - 28.0, cfg["shoulderLeft"][1] + 195.0] if cfg.get("shoulderLeft") else None,
            "elbowRight": [cfg["shoulderRight"][0] + 28.0, cfg["shoulderRight"][1] + 195.0] if cfg.get("shoulderRight") else None,
            "eyeLeft": [round(eye_left[0], 1), round(eye_left[1], 1)],
            "eyeRight": [round(eye_right[0], 1), round(eye_right[1], 1)],
            "mouthCenter": [round(mx, 1), round(my, 1)],
            "mouthWidth": round(max(mw, 12.0), 1),
            "neckY": cfg["neckY"],
            "waistY": cfg["waistY"],
            "hipY": cfg["hipY"],
            "kneeY": round(cfg["hipY"] + (vb[3] - 60 - cfg["hipY"]) * 0.48, 1),
            "hipCenterX": cfg["hipCenterX"],
            "legLeftPivot": [cfg["legLeftX"], cfg["hipY"]],
            "legRightPivot": [cfg["legRightX"], cfg["hipY"]],
            "hasSunglasses": cfg["hasSunglasses"],
            "walkRig": build_side_walk_rig(vb, cfg, name),
        }


def process_vehicles(catalog):
    # 1. Compact car: rear wheel cx=166.2 cy=290 r=64; front wheel cx=655 cy=288 r=64
    car_path = SRC_ROOT / "vehicles" / "vehicle_01_compact_car.svg"
    vb, title, subs = parse_svg(car_path)
    rear, front, chassis = [], [], []
    for s in subs:
        cx, cy, w, h = make_sub_bbox_center(s)
        if w < 140 and h < 140 and math.hypot(cx - 166.2, cy - 290.0) < 40:
            rear.append(s)
        elif w < 140 and h < 140 and math.hypot(cx - 655.0, cy - 288.0) < 40:
            front.append(s)
        else:
            chassis.append(s)

    backing_d = build_backing_path(subs, vb, fill_holes=True)
    inner = (
        f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
        f'  <g id="part-chassis" fill="#000000" fill-rule="evenodd"><path d="{" ".join(chassis)}" /></g>\n'
        f'  <g id="wheel-rear" fill="#000000" fill-rule="evenodd"><path d="{" ".join(rear)}" /></g>\n'
        f'  <g id="wheel-front" fill="#000000" fill-rule="evenodd"><path d="{" ".join(front)}" /></g>'
    )
    write_svg_file("vehicles/vehicle_01_compact_car.svg", vb, title, inner)
    catalog["vehicles"]["vehicle_01_compact_car"] = {
        "id": "vehicle_01_compact_car",
        "label": "Compact City Car",
        "viewBox": vb,
        "backingPath": backing_d,
        "chassisPath": " ".join(chassis),
        "wheelRearPath": " ".join(rear),
        "wheelFrontPath": " ".join(front),
        "wheelRearCenter": [166.2, 290.0],
        "wheelFrontCenter": [655.0, 288.0],
        "wheelRadius": 61.0,
    }

    # 2. Bicycle: split inner wheel spokes inside rear (195, 385) and front (703, 382)
    bike_path = SRC_ROOT / "vehicles" / "vehicle_02_bicycle.svg"
    vb, title, subs = parse_svg(bike_path)
    rear, front, chassis = [], [], []
    for i, s in enumerate(subs):
        x1, y1, x2, y2 = subpath_bbox(s)
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        w, h = x2 - x1, y2 - y1
        # Exclude main outer frame subpaths #39 and #47
        if i in (39, 47):
            chassis.append(s)
        elif w < 295 and h < 280 and math.hypot(cx - 202.0, cy - 385.0) < 125 and y1 > 200:
            rear.append(s)
        elif w < 295 and h < 280 and math.hypot(cx - 703.0, cy - 382.0) < 125 and y1 > 220:
            front.append(s)
        else:
            chassis.append(s)

    backing_d = build_backing_path(subs, vb, fill_holes=False)
    inner = (
        f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
        f'  <g id="part-chassis" fill="#000000" fill-rule="evenodd"><path d="{" ".join(chassis)}" /></g>\n'
        f'  <g id="wheel-rear" fill="#000000" fill-rule="evenodd"><path d="{" ".join(rear)}" /></g>\n'
        f'  <g id="wheel-front" fill="#000000" fill-rule="evenodd"><path d="{" ".join(front)}" /></g>'
    )
    write_svg_file("vehicles/vehicle_02_bicycle.svg", vb, title, inner)
    catalog["vehicles"]["vehicle_02_bicycle"] = {
        "id": "vehicle_02_bicycle",
        "label": "City Bicycle",
        "viewBox": vb,
        "backingPath": backing_d,
        "chassisPath": " ".join(chassis),
        "wheelRearPath": " ".join(rear),
        "wheelFrontPath": " ".join(front),
        "wheelRearCenter": [202.0, 385.0],
        "wheelFrontCenter": [703.0, 382.0],
        "wheelRadius": 135.0,
    }

    # 3. Scooter: ONLY inner hub/rim subpaths (#1 rear, #6 front) rotate; fenders (#0, #5) stay in chassis!
    scooter_path = SRC_ROOT / "vehicles" / "vehicle_03_scooter.svg"
    vb, title, subs = parse_svg(scooter_path)
    rear_idxs = {1}
    front_idxs = {6}
    rear = [subs[i] for i in rear_idxs if i < len(subs)]
    front = [subs[i] for i in front_idxs if i < len(subs)]
    chassis = [s for i, s in enumerate(subs) if i not in rear_idxs and i not in front_idxs]

    backing_d = build_backing_path(subs, vb, fill_holes=True, stroke_seal=8)
    inner = (
        f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
        f'  <g id="part-chassis" fill="#000000" fill-rule="evenodd"><path d="{" ".join(chassis)}" /></g>\n'
        f'  <g id="wheel-rear" fill="#000000" fill-rule="evenodd"><path d="{" ".join(rear)}" /></g>\n'
        f'  <g id="wheel-front" fill="#000000" fill-rule="evenodd"><path d="{" ".join(front)}" /></g>'
    )
    write_svg_file("vehicles/vehicle_03_scooter.svg", vb, title, inner)
    catalog["vehicles"]["vehicle_03_scooter"] = {
        "id": "vehicle_03_scooter",
        "label": "Kick Scooter",
        "viewBox": vb,
        "backingPath": backing_d,
        "chassisPath": " ".join(chassis),
        "wheelRearPath": " ".join(rear),
        "wheelFrontPath": " ".join(front),
        "wheelRearCenter": [107.0, 340.0],
        "wheelFrontCenter": [491.0, 338.0],
        "wheelRadius": 58.0,
    }


def extract_sheet_item(subs: list[str], indices: list[int], pad: float = 16.0):
    picked = [subs[i] for i in indices if i < len(subs)]
    boxes = [subpath_bbox(s) for s in picked]
    minx = min(b[0] for b in boxes) - pad
    miny = min(b[1] for b in boxes) - pad
    maxx = max(b[2] for b in boxes) + pad
    maxy = max(b[3] for b in boxes) + pad
    shifted = [translate_subpath(s, -minx, -miny) for s in picked]
    vb = [0.0, 0.0, round(maxx - minx, 1), round(maxy - miny, 1)]
    return vb, shifted


def process_sheets_and_dog(catalog):
    # Clouds & Sun sheet
    cs_path = SRC_ROOT / "nature" / "nature_01_clouds_sun.svg"
    _, _, subs = parse_svg(cs_path)

    # Cloud 1 (#16, #17), Cloud 2 (#21, #22), Cloud 3 (#19, #20), Sun (#0..#15)
    clouds = [
        ("cloud_01", "Fluffy Cloud 1", [16, 17]),
        ("cloud_02", "Fluffy Cloud 2", [21, 22]),
        ("cloud_03", "Small Cloud 3", [19, 20]),
    ]
    for cid, label, idxs in clouds:
        vb, shifted = extract_sheet_item(subs, idxs)
        backing_d = build_backing_path(shifted, vb, fill_holes=True)
        path_d = " ".join(shifted)
        write_svg_file(
            f"nature/{cid}.svg",
            vb,
            label,
            f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
            f'  <g id="part-linework" fill="#000000" fill-rule="evenodd"><path d="{path_d}" /></g>',
        )
        catalog["nature"][cid] = {
            "id": cid,
            "label": label,
            "viewBox": vb,
            "backingPath": backing_d,
            "path": path_d,
        }

    # Sun (#0..#15, with #11 = sun core, rest = rays)
    sun_idxs = list(range(0, 16))
    vb, shifted = extract_sheet_item(subs, sun_idxs)
    # Index 11 in sun_idxs is still index 11 in shifted
    sun_core = shifted[11]
    sun_rays = " ".join(s for i, s in enumerate(shifted) if i != 11)
    backing_d = build_backing_path([sun_core], vb, fill_holes=True)
    cx1, cy1, cx2, cy2 = subpath_bbox(sun_core)
    sun_center = [round((cx1 + cx2) / 2, 1), round((cy1 + cy2) / 2, 1)]
    write_svg_file(
        "nature/sun_01.svg",
        vb,
        "Hand-drawn Sun",
        f'  <path id="part-backing" d="{backing_d}" fill="#FFF9E6" />\n'
        f'  <g id="sun-core" fill="#000000" fill-rule="evenodd"><path d="{sun_core}" /></g>\n'
        f'  <g id="sun-rays" fill="#000000" fill-rule="evenodd"><path d="{sun_rays}" /></g>',
    )
    catalog["nature"]["sun_01"] = {
        "id": "sun_01",
        "label": "Hand-drawn Sun",
        "viewBox": vb,
        "backingPath": backing_d,
        "corePath": sun_core,
        "raysPath": sun_rays,
        "center": sun_center,
    }

    # FX Bubbles & Icons sheet
    fx_path = SRC_ROOT / "fx" / "fx_01_bubbles_icons.svg"
    _, _, fsubs = parse_svg(fx_path)
    fx_groups = [
        ("fx_bubble_speech", "Speech Bubble", [15]),
        ("fx_bubble_thought", "Thought Bubble", [11, 12, 13, 14, 16, 17]),
        ("fx_loop_arrow", "Hand-drawn Loop Arrow", [6, 7]),
        ("fx_sparkles", "Sparkles Cluster", [0, 1, 4, 5, 9, 10]),
        ("fx_music_notes", "Music Notes", [2, 3, 8]),
    ]
    for fid, label, idxs in fx_groups:
        vb, shifted = extract_sheet_item(fsubs, idxs)
        backing_d = build_backing_path(shifted, vb, fill_holes=True)
        path_d = " ".join(shifted)
        write_svg_file(
            f"fx/{fid}.svg",
            vb,
            label,
            f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
            f'  <g id="part-linework" fill="#000000" fill-rule="evenodd"><path d="{path_d}" /></g>',
        )
        catalog["fx"][fid] = {
            "id": fid,
            "label": label,
            "viewBox": vb,
            "backingPath": backing_d,
            "path": path_d,
        }

    # Pet Dog: tail idxs {11, 12, 15, 16, 17}
    dog_path = SRC_ROOT / "nature" / "nature_02_pet_dog.svg"
    vb, title, dsubs = parse_svg(dog_path)
    tail_idxs = {11, 12, 15, 16, 17}
    tail_subs = [dsubs[i] for i in tail_idxs if i < len(dsubs)]
    body_subs = [s for i, s in enumerate(dsubs) if i not in tail_idxs]
    backing_d = build_backing_path(dsubs, vb, fill_holes=True)
    write_svg_file(
        "nature/nature_02_pet_dog.svg",
        vb,
        title,
        f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
        f'  <g id="part-body" fill="#000000" fill-rule="evenodd"><path d="{" ".join(body_subs)}" /></g>\n'
        f'  <g id="part-tail" fill="#000000" fill-rule="evenodd"><path d="{" ".join(tail_subs)}" /></g>',
    )
    catalog["nature"]["nature_02_pet_dog"] = {
        "id": "nature_02_pet_dog",
        "label": "Pet Dog",
        "viewBox": vb,
        "backingPath": backing_d,
        "bodyPath": " ".join(body_subs),
        "tailPath": " ".join(tail_subs),
        "tailPivot": [342.0, 145.0],
    }


def process_static_props(catalog):
    groups = {
        "buildings": ["building_01_cafe_storefront", "building_02_apartment_block", "building_03_city_tower"],
        "houses": ["house_01_cozy_cottage", "house_02_two_story_home", "house_03_modern_house"],
        "trees": ["tree_01_round_leafy", "tree_02_pine_evergreen", "tree_03_urban_street_tree"],
        "street_props": ["prop_01_streetlamp", "prop_02_park_bench", "prop_03_cafe_table"],
        "indoor": ["indoor_01_laptop_desk", "indoor_02_cozy_sofa"],
        "nature": ["nature_03_potted_plant"],
    }
    for cat, names in groups.items():
        for name in names:
            path = SRC_ROOT / cat / f"{name}.svg"
            vb, title, subs = parse_svg(path)
            fill_holes = name not in ("prop_01_streetlamp", "prop_02_park_bench", "prop_03_cafe_table")
            bridges = None
            verify_pt = None
            if cat in ("buildings", "houses"):
                # Seal bottom foundation edge so doorways/ground gaps never leak floodfill into walls
                bridges = [((vb[2] * 0.14, vb[3] * 0.90), (vb[2] * 0.86, vb[3] * 0.90))]
                verify_pt = (vb[2] * 0.5, vb[3] * 0.52)
            elif name == "indoor_02_cozy_sofa":
                verify_pt = (vb[2] * 0.5, vb[3] * 0.55)
            backing_d = build_backing_path(
                subs,
                vb,
                fill_holes=fill_holes,
                stroke_seal=8,
                bridge_lines=bridges,
                verify_point=verify_pt,
            )
            path_d = " ".join(subs)
            write_svg_file(
                f"{cat}/{name}.svg",
                vb,
                title,
                f'  <path id="part-backing" d="{backing_d}" fill="#FFFFFF" />\n'
                f'  <g id="part-linework" fill="#000000" fill-rule="evenodd"><path d="{path_d}" /></g>',
            )
            bucket = "world" if cat in ("buildings", "houses", "trees", "street_props", "indoor") else "nature"
            catalog[bucket][name] = {
                "id": name,
                "category": cat,
                "label": title,
                "viewBox": vb,
                "backingPath": backing_d,
                "path": path_d,
            }


def main():
    catalog = {
        "characters": {},
        "vehicles": {},
        "nature": {},
        "fx": {},
        "world": {},
    }
    process_characters(catalog)
    process_vehicles(catalog)
    process_sheets_and_dog(catalog)
    process_static_props(catalog)

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(catalog), encoding="utf-8")

    def union(keys):
        return " | ".join(f'"{k}"' for k in keys)

    ts_content = (
        "// AUTO-GENERATED BY scripts/prep_assets.py — DO NOT EDIT BY HAND\n\n"
        f"export type CharacterId = {union(catalog['characters'].keys())};\n"
        f"export type VehicleId = {union(catalog['vehicles'].keys())};\n"
        f"export type NatureId = {union(catalog['nature'].keys())};\n"
        f"export type FxId = {union(catalog['fx'].keys())};\n"
        f"export type WorldPropId = {union(catalog['world'].keys())};\n"
    )
    OUT_TS.write_text(ts_content, encoding="utf-8")

    counts = {k: len(v) for k, v in catalog.items()}
    print("Asset prep complete:", counts)
    print("Generated JSON:", OUT_JSON)


if __name__ == "__main__":
    main()
