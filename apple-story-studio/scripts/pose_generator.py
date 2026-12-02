"""
Pure SVG Pose Generator for Apple Story Studio.
Generates complete, anatomically proportional monoline SVG poses (no capsule stickmen,
no floating heads):
  1. back_ots: Full hand-drawn-style back view (head, hair/cap, neck, shoulders, arms,
     hands, torso, trousers, shoes) for Option B Over-The-Shoulder shots.
  2. walk_0 .. walk_3: 4 repeatable side-profile human walk/run key-frames
     (Contact, Down, Passing, Push-Off) with unified body contours and character traits.
"""

from pathlib import Path


def _hair_back_svg(cx: float, head_cy: float, cfg: dict, name: str) -> str:
    hair = cfg.get("hairStyle", "short_parted")
    parts: list[str] = []

    if hair == "long_wavy":
        parts.append(
            f'<path d="M {cx - 58:.1f} {head_cy - 14:.1f} '
            f'C {cx - 66:.1f} {head_cy - 78:.1f}, {cx + 66:.1f} {head_cy - 78:.1f}, {cx + 58:.1f} {head_cy - 14:.1f} '
            f'C {cx + 68:.1f} {head_cy + 45:.1f}, {cx + 76:.1f} {head_cy + 115:.1f}, {cx + 64:.1f} {head_cy + 168:.1f} '
            f'Q {cx + 28:.1f} {head_cy + 186:.1f} {cx:.1f} {head_cy + 174:.1f} '
            f'Q {cx - 30:.1f} {head_cy + 188:.1f} {cx - 64:.1f} {head_cy + 168:.1f} '
            f'C {cx - 76:.1f} {head_cy + 115:.1f}, {cx - 68:.1f} {head_cy + 45:.1f}, {cx - 58:.1f} {head_cy - 14:.1f} Z" '
            f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />'
        )
        parts.append(
            f'<path d="M {cx - 28:.1f} {head_cy + 18:.1f} Q {cx - 34:.1f} {head_cy + 95:.1f} {cx - 24:.1f} {head_cy + 154:.1f} '
            f'M {cx + 22:.1f} {head_cy + 24:.1f} Q {cx + 28:.1f} {head_cy + 95:.1f} {cx + 18:.1f} {head_cy + 152:.1f}" '
            f'fill="none" stroke="#1D1D1F" stroke-width="2.6" stroke-linecap="round" />'
        )
    elif hair == "curly_afro":
        parts.append(
            f'<path d="M {cx - 64:.1f} {head_cy + 18:.1f} '
            f'C {cx - 86:.1f} {head_cy - 34:.1f}, {cx - 52:.1f} {head_cy - 92:.1f}, {cx:.1f} {head_cy - 88:.1f} '
            f'C {cx + 52:.1f} {head_cy - 92:.1f}, {cx + 86:.1f} {head_cy - 34:.1f}, {cx + 64:.1f} {head_cy + 18:.1f} '
            f'Q {cx:.1f} {head_cy + 48:.1f} {cx - 64:.1f} {head_cy + 18:.1f} Z" '
            f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />'
        )
    elif hair == "cap" or "cap" in name:
        # Back of head + ears + cap crown + back strap cutout
        parts.append(
            f'<ellipse cx="{cx - 55:.1f}" cy="{head_cy + 8:.1f}" rx="9" ry="15" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
            f'<ellipse cx="{cx + 55:.1f}" cy="{head_cy + 8:.1f}" rx="9" ry="15" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
            f'<ellipse cx="{cx:.1f}" cy="{head_cy:.1f}" rx="54" ry="62" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" />'
            f'<path d="M {cx - 54:.1f} {head_cy - 6:.1f} C {cx - 54:.1f} {head_cy - 76:.1f}, {cx + 54:.1f} {head_cy - 76:.1f}, {cx + 54:.1f} {head_cy - 6:.1f} Z" '
            f'fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />'
            f'<rect x="{cx - 24:.1f}" y="{head_cy - 18:.1f}" width="48" height="12" rx="5" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="3.2" />'
        )
    elif hair in ("bob_tie", "bob_side"):
        parts.append(
            f'<path d="M {cx - 56:.1f} {head_cy - 12:.1f} '
            f'C {cx - 62:.1f} {head_cy - 74:.1f}, {cx + 62:.1f} {head_cy - 74:.1f}, {cx + 56:.1f} {head_cy - 12:.1f} '
            f'L {cx + 54:.1f} {head_cy + 72:.1f} Q {cx:.1f} {head_cy + 84:.1f} {cx - 54:.1f} {head_cy + 72:.1f} Z" '
            f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />'
        )
    else:
        # Short hair back of head with ears and hairline
        parts.append(
            f'<ellipse cx="{cx - 55:.1f}" cy="{head_cy + 6:.1f}" rx="9" ry="15" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
            f'<ellipse cx="{cx + 55:.1f}" cy="{head_cy + 6:.1f}" rx="9" ry="15" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
            f'<ellipse cx="{cx:.1f}" cy="{head_cy:.1f}" rx="54" ry="62" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" />'
            f'<path d="M {cx - 53:.1f} {head_cy + 14:.1f} '
            f'C {cx - 58:.1f} {head_cy - 68:.1f}, {cx + 58:.1f} {head_cy - 68:.1f}, {cx + 53:.1f} {head_cy + 14:.1f} '
            f'Q {cx + 28:.1f} {head_cy + 28:.1f} {cx:.1f} {head_cy + 24:.1f} '
            f'Q {cx - 28:.1f} {head_cy + 28:.1f} {cx - 53:.1f} {head_cy + 14:.1f} Z" '
            f'fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4" stroke-linejoin="round" />'
        )
        # Subtle hair crown strokes
        parts.append(
            f'<path d="M {cx - 22:.1f} {head_cy - 44:.1f} Q {cx:.1f} {head_cy - 34:.1f} {cx + 22:.1f} {head_cy - 44:.1f}" '
            f'fill="none" stroke="#1D1D1F" stroke-width="2.6" stroke-linecap="round" />'
        )

    return "\n    ".join(parts)


def build_back_ots_svg_markup(vb: list[float], cfg: dict, name: str) -> str:
    """
    Complete hand-drawn-style full-body back view (Option B OTS):
    Head + hair/cap, neck/collar, full torso, sleeves + arms + hands, trousers + shoes.
    """
    vw, vh = float(vb[2]), float(vb[3])
    cx = round(vw * 0.5, 1)
    neck_y = float(cfg["neckY"])
    hip_y = float(cfg["hipY"])
    ankle_y = round(vh - 64.0, 1)
    sole_y = round(vh - 36.0, 1)
    sh_y = round(neck_y + 32.0, 1)
    head_cy = round(neck_y - 78.0, 1)
    collar = cfg.get("collarStyle", "crew")

    # Legs & Shoes (complete trousers from hip_y down to ankle_y + shoes)
    legs_svg = f"""
    <!-- Left & Right Legs (Back View) -->
    <path d="M {cx - 72:.1f} {hip_y - 8:.1f} L {cx - 76:.1f} {ankle_y:.1f} L {cx - 18:.1f} {ankle_y:.1f} L {cx - 6:.1f} {hip_y + 42:.1f} L {cx + 6:.1f} {hip_y + 42:.1f} L {cx + 18:.1f} {ankle_y:.1f} L {cx + 76:.1f} {ankle_y:.1f} L {cx + 72:.1f} {hip_y - 8:.1f} Z"
          fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />
    <path d="M {cx:.1f} {hip_y + 42:.1f} L {cx:.1f} {hip_y + 20:.1f}" stroke="#1D1D1F" stroke-width="3.2" stroke-linecap="round" />
    <!-- Shoes (Back View) -->
    <path d="M {cx - 74:.1f} {ankle_y:.1f} L {cx - 80:.1f} {sole_y - 8:.1f} Q {cx - 48:.1f} {sole_y + 4:.1f} {cx - 14:.1f} {sole_y - 8:.1f} L {cx - 20:.1f} {ankle_y:.1f} Z"
          fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />
    <path d="M {cx + 20:.1f} {ankle_y:.1f} L {cx + 14:.1f} {sole_y - 8:.1f} Q {cx + 48:.1f} {sole_y + 4:.1f} {cx + 80:.1f} {sole_y - 8:.1f} L {cx + 74:.1f} {ankle_y:.1f} Z"
          fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />"""

    # Relaxed Arms & Hands (behind/beside torso)
    arm_end_y = round(hip_y + 46.0, 1)
    arms_svg = f"""
    <!-- Left & Right Arms + Hands (Back View) -->
    <path d="M {cx - 76:.1f} {sh_y + 10:.1f} C {cx - 104:.1f} {sh_y + 45:.1f}, {cx - 108:.1f} {sh_y + 165:.1f}, {cx - 100:.1f} {arm_end_y - 26:.1f}
             L {cx - 74:.1f} {arm_end_y - 26:.1f} C {cx - 72:.1f} {sh_y + 150:.1f}, {cx - 72:.1f} {sh_y + 80:.1f}, {cx - 70:.1f} {sh_y + 30:.1f} Z"
          fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />
    <ellipse cx="{cx - 87:.1f}" cy="{arm_end_y - 10:.1f}" rx="14" ry="18" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />
    <path d="M {cx + 76:.1f} {sh_y + 10:.1f} C {cx + 104:.1f} {sh_y + 45:.1f}, {cx + 108:.1f} {sh_y + 165:.1f}, {cx + 100:.1f} {arm_end_y - 26:.1f}
             L {cx + 74:.1f} {arm_end_y - 26:.1f} C {cx + 72:.1f} {sh_y + 150:.1f}, {cx + 72:.1f} {sh_y + 80:.1f}, {cx + 70:.1f} {sh_y + 30:.1f} Z"
          fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />
    <ellipse cx="{cx + 87:.1f}" cy="{arm_end_y - 10:.1f}" rx="14" ry="18" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />"""

    # Neck + Collar + Torso (Back View)
    collar_svg = ""
    if collar == "turtleneck":
        collar_svg = (
            f'<rect x="{cx - 24:.1f}" y="{neck_y - 16:.1f}" width="48" height="36" rx="8" '
            f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.2" />'
        )
    elif collar == "jacket":
        collar_svg = (
            f'<rect x="{cx - 21:.1f}" y="{neck_y - 14:.1f}" width="42" height="32" rx="6" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
            f'<path d="M {cx - 32:.1f} {neck_y + 12:.1f} Q {cx:.1f} {neck_y + 28:.1f} {cx + 32:.1f} {neck_y + 12:.1f}" fill="none" stroke="#1D1D1F" stroke-width="3.6" stroke-linecap="round" />'
        )
    else:
        collar_svg = (
            f'<rect x="{cx - 20:.1f}" y="{neck_y - 14:.1f}" width="40" height="30" rx="6" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
        )

    torso_svg = f"""
    <!-- Torso (Back View) -->
    {collar_svg}
    <path d="M {cx - 26:.1f} {neck_y + 12:.1f}
             C {cx - 58:.1f} {neck_y + 16:.1f}, {cx - 86:.1f} {sh_y + 8:.1f}, {cx - 84:.1f} {sh_y + 36:.1f}
             L {cx - 74:.1f} {hip_y + 4:.1f}
             Q {cx:.1f} {hip_y + 14:.1f} {cx + 74:.1f} {hip_y + 4:.1f}
             L {cx + 84:.1f} {sh_y + 36:.1f}
             C {cx + 86:.1f} {sh_y + 8:.1f}, {cx + 58:.1f} {neck_y + 16:.1f}, {cx + 26:.1f} {neck_y + 12:.1f} Z"
          fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />
    <!-- Subtle Shoulder Blade & Hem Detail -->
    <path d="M {cx - 46:.1f} {sh_y + 38:.1f} Q {cx - 32:.1f} {sh_y + 72:.1f} {cx - 38:.1f} {sh_y + 106:.1f}
             M {cx + 46:.1f} {sh_y + 38:.1f} Q {cx + 32:.1f} {sh_y + 72:.1f} {cx + 38:.1f} {sh_y + 106:.1f}"
          fill="none" stroke="#1D1D1F" stroke-width="2.4" stroke-linecap="round" opacity="0.55" />"""

    hair_head_svg = _hair_back_svg(cx, head_cy, cfg, name)

    return f"""  <g id="pose-back-ots">
{legs_svg}
{arms_svg}
{torso_svg}
    <!-- Head & Hair (Back View) -->
    {hair_head_svg}
  </g>"""


def _side_head_svg(cx: float, head_cy: float, cfg: dict, name: str) -> str:
    """Clean side-profile human head (facing right) with nose, ear, eye, glasses/cap/beard."""
    hair = cfg.get("hairStyle", "short_parted")
    parts: list[str] = []

    # Head contour with subtle nose bridge & chin
    parts.append(
        f'<path d="M {cx - 44:.1f} {head_cy - 10:.1f} '
        f'C {cx - 46:.1f} {head_cy - 68:.1f}, {cx + 46:.1f} {head_cy - 68:.1f}, {cx + 50:.1f} {head_cy - 14:.1f} '
        f'L {cx + 59:.1f} {head_cy + 10:.1f} L {cx + 48:.1f} {head_cy + 16:.1f} '
        f'C {cx + 48:.1f} {head_cy + 48:.1f}, {cx + 22:.1f} {head_cy + 62:.1f}, {cx - 6:.1f} {head_cy + 58:.1f} '
        f'C {cx - 34:.1f} {head_cy + 54:.1f}, {cx - 42:.1f} {head_cy + 24:.1f}, {cx - 44:.1f} {head_cy - 10:.1f} Z" '
        f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />'
    )
    # Ear
    parts.append(
        f'<ellipse cx="{cx - 24:.1f}" cy="{head_cy + 8:.1f}" rx="8" ry="13" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="3.6" />'
    )
    # Eye + brow
    if not cfg.get("hasSunglasses"):
        parts.append(
            f'<circle cx="{cx + 28:.1f}" cy="{head_cy - 6:.1f}" r="4.2" fill="#1D1D1F" />'
            f'<path d="M {cx + 18:.1f} {head_cy - 18:.1f} Q {cx + 28:.1f} {head_cy - 22:.1f} {cx + 38:.1f} {head_cy - 16:.1f}" '
            f'fill="none" stroke="#1D1D1F" stroke-width="3" stroke-linecap="round" />'
        )
    if cfg.get("hasGlasses"):
        parts.append(
            f'<rect x="{cx + 15:.1f}" y="{head_cy - 16:.1f}" width="26" height="19" rx="5" fill="none" stroke="#1D1D1F" stroke-width="3.2" />'
            f'<line x1="{cx - 18:.1f}" y1="{head_cy - 5:.1f}" x2="{cx + 15:.1f}" y2="{head_cy - 7:.1f}" stroke="#1D1D1F" stroke-width="2.8" />'
        )
    if cfg.get("hasBeard"):
        parts.append(
            f'<path d="M {cx + 2:.1f} {head_cy + 22:.1f} '
            f'Q {cx + 24:.1f} {head_cy + 62:.1f} {cx + 46:.1f} {head_cy + 28:.1f} '
            f'Q {cx + 26:.1f} {head_cy + 44:.1f} {cx + 2:.1f} {head_cy + 22:.1f} Z" '
            f'fill="#EFEFF4" stroke="#1D1D1F" stroke-width="3.4" stroke-linejoin="round" />'
        )

    # Hair / Cap
    if hair == "cap" or "cap" in name:
        parts.append(
            f'<path d="M {cx - 48:.1f} {head_cy - 18:.1f} '
            f'C {cx - 46:.1f} {head_cy - 74:.1f}, {cx + 48:.1f} {head_cy - 74:.1f}, {cx + 48:.1f} {head_cy - 18:.1f} '
            f'L {cx + 82:.1f} {head_cy - 14:.1f} Q {cx + 66:.1f} {head_cy - 24:.1f} {cx + 44:.1f} {head_cy - 22:.1f} '
            f'Z" fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />'
        )
    elif hair == "long_wavy":
        parts.append(
            f'<path d="M {cx - 48:.1f} {head_cy - 10:.1f} '
            f'C {cx - 54:.1f} {head_cy - 72:.1f}, {cx + 46:.1f} {head_cy - 72:.1f}, {cx + 46:.1f} {head_cy - 24:.1f} '
            f'Q {cx + 12:.1f} {head_cy - 34:.1f} {cx - 22:.1f} {head_cy - 12:.1f} '
            f'C {cx - 42:.1f} {head_cy + 45:.1f}, {cx - 56:.1f} {head_cy + 110:.1f}, {cx - 44:.1f} {head_cy + 155:.1f} '
            f'Q {cx - 64:.1f} {head_cy + 120:.1f} {cx - 48:.1f} {head_cy - 10:.1f} Z" '
            f'fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />'
        )
    else:
        parts.append(
            f'<path d="M {cx - 46:.1f} {head_cy - 8:.1f} '
            f'C {cx - 52:.1f} {head_cy - 72:.1f}, {cx + 46:.1f} {head_cy - 72:.1f}, {cx + 48:.1f} {head_cy - 22:.1f} '
            f'Q {cx + 18:.1f} {head_cy - 36:.1f} {cx - 12:.1f} {head_cy - 20:.1f} '
            f'Q {cx - 34:.1f} {head_cy - 10:.1f} {cx - 46:.1f} {head_cy - 8:.1f} Z" '
            f'fill="#EFEFF4" stroke="#1D1D1F" stroke-width="4" stroke-linejoin="round" />'
        )

    return "\n    ".join(parts)


def _draw_side_leg(
    hip_x: float,
    hip_y: float,
    knee_x: float,
    knee_y: float,
    ankle_x: float,
    ankle_y: float,
    foot_angle: float,
    fill: str,
) -> str:
    """Clean trouser leg + shoe with proper thigh/shin taper and sole."""
    # Compute perpendicular vectors for trouser width
    import math

    def _seg_poly(x1, y1, x2, y2, w1, w2):
        dx, dy = x2 - x1, y2 - y1
        ln = max(1.0, math.hypot(dx, dy))
        nx, ny = -dy / ln, dx / ln
        return (
            f"M {x1 + nx * w1:.1f} {y1 + ny * w1:.1f} "
            f"L {x2 + nx * w2:.1f} {y2 + ny * w2:.1f} "
            f"L {x2 - nx * w2:.1f} {y2 - ny * w2:.1f} "
            f"L {x1 - nx * w1:.1f} {y1 - ny * w1:.1f} Z"
        )

    thigh = _seg_poly(hip_x, hip_y, knee_x, knee_y, 25, 20)
    shin = _seg_poly(knee_x, knee_y, ankle_x, ankle_y, 19, 14)

    # Shoe oriented by foot_angle
    rad = math.radians(foot_angle)
    ca, sa = math.cos(rad), math.sin(rad)

    def rot(lx, ly):
        return ankle_x + lx * ca - ly * sa, ankle_y + lx * sa + ly * ca

    p1 = rot(-14, 0)
    p2 = rot(-14, 24)
    p3 = rot(44, 24)
    p4 = rot(46, 12)
    p5 = rot(16, 0)
    shoe = (
        f"M {p1[0]:.1f} {p1[1]:.1f} L {p2[0]:.1f} {p2[1]:.1f} "
        f"L {p3[0]:.1f} {p3[1]:.1f} Q {p4[0]:.1f} {p4[1]:.1f} {p5[0]:.1f} {p5[1]:.1f} Z"
    )
    return (
        f'<path d="{shoe}" fill="{fill}" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />\n'
        f'    <path d="{thigh}" fill="{fill}" stroke="#1D1D1F" stroke-width="4.4" stroke-linejoin="round" />\n'
        f'    <path d="{shin}" fill="{fill}" stroke="#1D1D1F" stroke-width="4.4" stroke-linejoin="round" />\n'
        f'    <circle cx="{knee_x:.1f}" cy="{knee_y:.1f}" r="18" fill="{fill}" />'
    )


def _draw_side_arm(
    sh_x: float,
    sh_y: float,
    el_x: float,
    el_y: float,
    wr_x: float,
    wr_y: float,
    fill: str,
) -> str:
    """Clean sleeve + forearm + hand with proper elbow overlap."""
    import math

    def _seg_poly(x1, y1, x2, y2, w1, w2):
        dx, dy = x2 - x1, y2 - y1
        ln = max(1.0, math.hypot(dx, dy))
        nx, ny = -dy / ln, dx / ln
        return (
            f"M {x1 + nx * w1:.1f} {y1 + ny * w1:.1f} "
            f"L {x2 + nx * w2:.1f} {y2 + ny * w2:.1f} "
            f"L {x2 - nx * w2:.1f} {y2 - ny * w2:.1f} "
            f"L {x1 - nx * w1:.1f} {y1 - ny * w1:.1f} Z"
        )

    uarm = _seg_poly(sh_x, sh_y, el_x, el_y, 17, 14)
    farm = _seg_poly(el_x, el_y, wr_x, wr_y, 13, 10)
    dx, dy = wr_x - el_x, wr_y - el_y
    ln = max(1.0, math.hypot(dx, dy))
    hx, hy = wr_x + (dx / ln) * 14, wr_y + (dy / ln) * 14
    return (
        f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="12" ry="10" fill="{fill}" stroke="#1D1D1F" stroke-width="3.8" />\n'
        f'    <path d="{uarm}" fill="{fill}" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />\n'
        f'    <path d="{farm}" fill="{fill}" stroke="#1D1D1F" stroke-width="4.2" stroke-linejoin="round" />\n'
        f'    <circle cx="{el_x:.1f}" cy="{el_y:.1f}" r="12" fill="{fill}" />'
    )


def build_walk_frames_svg(vb: list[float], cfg: dict, name: str) -> list[dict]:
    """
    4-frame repeatable human side-profile walk/run key-frames (Contact, Down, Passing, Push-Off).
    No capsule stickmen — clean connected human contours with rear-limb depth shading.
    """
    vw, vh = float(vb[2]), float(vb[3])
    cx = round(vw * 0.5, 1)
    neck_y = float(cfg["neckY"])
    hip_y = float(cfg["hipY"])
    sh_y = round(neck_y + 38.0, 1)
    collar = cfg.get("collarStyle", "crew")

    # 4 classic Richard Williams walk poses (offsets from neutral cx, hip_y, ankle_y=vh-64)
    ankle_base = round(vh - 64.0, 1)
    # Each pose: (body_dy, lean_deg, front_knee, front_ankle, front_foot_ang, back_knee, back_ankle, back_foot_ang, f_elbow, f_wrist, b_elbow, b_wrist)
    poses = [
        # Frame 0: Contact (front leg extended forward, back leg extended back)
        (4, 5.0, (cx + 46, hip_y + 188), (cx + 84, ankle_base - 4), -14, (cx - 26, hip_y + 188), (cx - 76, ankle_base - 8), 22, (cx - 18, sh_y + 148), (cx + 18, sh_y + 240), (cx + 22, sh_y + 142), (cx + 68, sh_y + 216)),
        # Frame 1: Down / Recoil (weight drops, front knee bends, back heel lifts)
        (14, 6.0, (cx + 24, hip_y + 194), (cx + 28, ankle_base), 0, (cx - 32, hip_y + 192), (cx - 64, ankle_base - 18), 30, (cx - 8, sh_y + 150), (cx + 32, sh_y + 236), (cx + 12, sh_y + 148), (cx + 46, sh_y + 224)),
        # Frame 2: Passing (front leg straight under body, back knee lifted forward)
        (-8, 4.0, (cx - 2, hip_y + 190), (cx - 6, ankle_base), 0, (cx + 38, hip_y + 166), (cx - 12, ankle_base - 48), 28, (cx + 8, sh_y + 148), (cx + 48, sh_y + 230), (cx - 14, sh_y + 152), (cx + 12, sh_y + 242)),
        # Frame 3: Push-Off / High-Point (back leg swings forward, front leg pushes off behind)
        (-4, 6.5, (cx - 18, hip_y + 192), (cx - 62, ankle_base - 12), 26, (cx + 44, hip_y + 178), (cx + 76, ankle_base - 14), -10, (cx + 22, sh_y + 142), (cx + 68, sh_y + 216), (cx - 18, sh_y + 148), (cx + 16, sh_y + 240)),
    ]

    frames: list[dict] = []
    for idx, p in enumerate(poses):
        (
            bdy,
            lean,
            (fkx, fky),
            (fax, fay),
            ff_ang,
            (bkx, bky),
            (bax, bay),
            bf_ang,
            (fex, fey),
            (fwx, fwy),
            (bex, bey),
            (bwx, bwy),
        ) = p

        head_cy = round(neck_y - 78.0, 1)
        back_leg = _draw_side_leg(cx, hip_y, bkx, bky, bax, bay, bf_ang, "#EFEFF4")
        back_arm = _draw_side_arm(cx - 2, sh_y, bex, bey, bwx, bwy, "#EFEFF4")
        front_leg = _draw_side_leg(cx, hip_y, fkx, fky, fax, fay, ff_ang, "#FFFFFF")
        front_arm = _draw_side_arm(cx - 4, sh_y, fex, fey, fwx, fwy, "#FFFFFF")

        collar_part = ""
        if collar == "turtleneck":
            collar_part = f'<rect x="{cx - 18:.1f}" y="{neck_y - 16:.1f}" width="36" height="36" rx="7" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'
        else:
            collar_part = f'<rect x="{cx - 16:.1f}" y="{neck_y - 14:.1f}" width="32" height="30" rx="6" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4" />'

        torso_part = f"""
    {collar_part}
    <path d="M {cx - 34:.1f} {neck_y + 14:.1f}
             Q {cx:.1f} {neck_y + 4:.1f} {cx + 34:.1f} {neck_y + 16:.1f}
             L {cx + 38:.1f} {hip_y + 8:.1f}
             Q {cx:.1f} {hip_y + 16:.1f} {cx - 38:.1f} {hip_y + 8:.1f} Z"
          fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4.5" stroke-linejoin="round" />"""

        head_part = _side_head_svg(cx + 6, head_cy, cfg, name)
        mouth_anchor = [round(cx + 46.0, 1), round(head_cy + 28.0 + bdy, 1)]
        eye_anchor = [round(cx + 34.0, 1), round(head_cy - 6.0 + bdy, 1)]

        markup = f"""  <g id="walk-frame-{idx}" transform="translate(0 {bdy}) rotate({lean:.1f} {cx:.1f} {hip_y:.1f})">
    {back_arm}
    {back_leg}
    {front_leg}
    {torso_part}
    {head_part}
    {front_arm}
  </g>"""
        frames.append(
            {
                "index": idx,
                "markup": markup,
                "mouthAnchor": mouth_anchor,
                "eyeAnchor": eye_anchor,
            }
        )
    return frames


def write_pose_svg_files(out_dir: Path, name: str, vb: list[float], title: str, back_markup: str, walk_frames: list[dict]):
    pose_dir = out_dir / "poses" / name
    pose_dir.mkdir(parents=True, exist_ok=True)
    vw, vh = int(vb[2]), int(vb[3])

    def _wrap(t: str, inner: str) -> str:
        return (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{vw}" height="{vh}" viewBox="{vb[0]} {vb[1]} {vw} {vh}">\n'
            f'  <title>{t}</title>\n'
            f"{inner}\n"
            "</svg>\n"
        )

    (pose_dir / "back_ots.svg").write_text(_wrap(f"{title} - Back OTS", back_markup), encoding="utf-8")
    for wf in walk_frames:
        (pose_dir / f"walk_{wf['index']}.svg").write_text(
            _wrap(f"{title} - Walk {wf['index']}", wf["markup"]),
            encoding="utf-8",
        )
