"""Steven Ji | Offline scan geometry, in millimetres. Python 3, standard library only.

The first generator adapts the alternating passes from my original square.py.
The clipping function is from my later AI-assisted hatch_grid.py planner.
The examples below export coordinates only and have no hardware interface.

Run python scan_geometry.py to print counts for a 10 mm square.
Run python scan_geometry.py --csv 45 > square.csv to export the lines at 45 degrees.
"""
import argparse
import csv
import math
import sys

MIN_VECTOR_MM = 0.05


def raster(side=30.0, pitch=0.4):
    """A square raster centred at the origin, alternating left and right."""
    if side <= 0 or pitch <= 0:
        raise ValueError("Expected positive dimensions")
    rows = math.floor(side / pitch + 1e-9) + 1
    left, right = -side/2, side/2
    for i in range(rows):
        y = i * pitch - side / 2
        yield left, y, right, y
        left, right = right, left


def hatch_lines_in_square(cx, cy, size, hatch, angle_deg):
    """Zig-zag hatch at angle_deg, clipped to the axis-aligned square
    [cx +/- size/2] x [cy +/- size/2]. Returns [(x1, y1, x2, y2), ...] mm."""
    a = size / 2.0
    th = math.radians(angle_deg)
    ux, uy = math.cos(th), math.sin(th)          # along the hatch line
    nx, ny = -uy, ux                             # hatch-spacing direction
    d_max = a * (abs(nx) + abs(ny))
    n = int(math.floor(2.0 * d_max / hatch + 1e-9)) + 1
    d0 = -(n - 1) * hatch / 2.0

    lines, forward, eps = [], True, 1e-9
    for i in range(n):
        d = d0 + i * hatch
        px, py = d * nx, d * ny
        t_lo, t_hi = -math.inf, math.inf
        inside = True
        for p, u in ((px, ux), (py, uy)):
            if abs(u) < 1e-12:
                if abs(p) > a + eps:
                    inside = False
                    break
            else:
                t1, t2 = (-a - p) / u, (a - p) / u
                if t1 > t2:
                    t1, t2 = t2, t1
                t_lo, t_hi = max(t_lo, t1), min(t_hi, t2)
        if not inside or (t_hi - t_lo) < MIN_VECTOR_MM:
            continue
        x1, y1 = cx + px + t_lo * ux, cy + py + t_lo * uy
        x2, y2 = cx + px + t_hi * ux, cy + py + t_hi * uy
        lines.append((x1, y1, x2, y2) if forward else (x2, y2, x1, y1))
        forward = not forward
    return lines


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Preview a 10 mm square at 70 µm spacing.")
    parser.add_argument("--csv", type=float, metavar="ANGLE", help="print vectors as CSV")
    angle = parser.parse_args().csv
    if angle is None:
        for a in (0, 15, 30, 45, 67, 90):
            lines = hatch_lines_in_square(0.0, 0.0, 10.0, 0.070, a)
            print(f"{a:2}°   {len(lines)} vectors")
    else:
        if not math.isfinite(angle):
            parser.error("Enter a finite angle in degrees.")
        out = csv.writer(sys.stdout, lineterminator="\n")
        out.writerow(("x1_mm", "y1_mm", "x2_mm", "y2_mm"))
        out.writerows(hatch_lines_in_square(0.0, 0.0, 10.0, 0.070, angle))
