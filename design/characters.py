"""ハゲっちのキャラ案を SVG で描き、一覧の HTML を作る。"""
import math, random
INK = "#2b2622"
S = f'stroke="{INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"'

def hairs(n, cx, cy, rx, ry, spread, length, seed):
    rnd = random.Random(seed); out = []
    for i in range(n):
        t = 0 if n == 1 else -spread + 2 * spread * i / (n - 1)
        x, y = cx + rx * math.sin(t), cy - ry * math.cos(t)
        l = length * rnd.uniform(.85, 1.15)
        nx, ny = math.sin(t), -math.cos(t)
        bend = (1 if t >= 0 else -1) * l * .45
        mx, my = x + nx * l * .6, y + ny * l * .6
        ex, ey = x + nx * l + bend, y + ny * l + abs(bend) * .25
        out.append(f'<path d="M{x:.1f} {y:.1f} Q{mx:.1f} {my:.1f} {ex:.1f} {ey:.1f}" fill="none" {S}/>')
    return "".join(out)

def face(mood, y, gap):
    a, b = 100 - gap, 100 + gap
    cheek = "".join(f'<ellipse cx="{x}" cy="{y+13}" rx="8" ry="5.5" fill="#f49a94" opacity=".75"/>' for x in (a - 9, b + 9))
    if mood == "happy":
        eyes = "".join(f'<path d="M{x-7} {y+3} Q{x} {y-9} {x+7} {y+3}" fill="none" {S}/>' for x in (a, b))
        mouth = f'<path d="M90 {y+11} H110 Q108 {y+27} 100 {y+27} Q92 {y+27} 90 {y+11}Z" fill="#e4675f" {S}/>'
    elif mood == "sad":
        eyes = (f'<path d="M{a-7} {y-6} L{a+6} {y} L{a-7} {y+6}" fill="none" {S}/>'
                f'<path d="M{b+7} {y-6} L{b-6} {y} L{b+7} {y+6}" fill="none" {S}/>')
        mouth = f'<path d="M88 {y+21} Q92 {y+13} 96 {y+19} T104 {y+19} T112 {y+18}" fill="none" {S}/>'
        cheek += "".join(f'<path d="M{x} {y+9} q-7 12 0 15 q7 -3 0 -15Z" fill="#8fd0f0" stroke="{INK}" stroke-width="2.5"/>' for x in (a - 13, b + 13))
    else:
        eyes = "".join(f'<ellipse cx="{x}" cy="{y}" rx="4.5" ry="6" fill="{INK}"/>' for x in (a, b))
        mouth = f'<path d="M94 {y+13} Q100 {y+19} 106 {y+13}" fill="none" {S}/>'
    return cheek + eyes + mouth

def arms(mood, lx, rx, y, fill):
    d = -20 if mood == "happy" else 14
    return (f'<path d="M{lx+4} {y} q-20 {d*.3} -19 {d} q8 7 21 2" fill="{fill}" {S}/>'
            f'<path d="M{rx-4} {y} q20 {d*.3} 19 {d} q-8 7 -21 2" fill="{fill}" {S}/>')

def feet(y, fill):
    return "".join(f'<ellipse cx="{x}" cy="{y}" rx="12" ry="8" fill="{fill}" {S}/>' for x in (82, 118))

def egg(mood):
    c = "#ffe8c4"
    return feet(196, c) + arms(mood, 48, 152, 150, c) + f'<path d="M100 78 C138 78 156 118 154 150 C152 182 130 196 100 196 C70 196 48 182 46 150 C44 118 62 78 100 78Z" fill="{c}" {S}/>' + face(mood, 137, 22)

def capsule(mood):
    return (feet(200, "#6fc3b2") + arms(mood, 58, 142, 154, "#6fc3b2")
        + '<path d="M58 142 V120 A42 42 0 0 1 142 120 V142Z" fill="#fff6e3"/><path d="M58 142 H142 V157 A42 42 0 0 1 58 157Z" fill="#6fc3b2"/>'
        + f'<rect x="58" y="78" width="84" height="121" rx="42" fill="none" {S}/><path d="M58 145 H142" {S}/>' + face(mood, 112, 18))

def bulb(mood):
    c = "#f9bfa9"
    return (feet(200, c) + arms(mood, 78, 122, 172, c) + f'<path d="M78 156 V186 Q78 199 100 199 Q122 199 122 186 V156Z" fill="{c}" {S}/>'
        + f'<path d="M100 80 C142 80 164 104 162 130 C160 156 132 164 100 164 C68 164 40 156 38 130 C36 104 58 80 100 80Z" fill="{c}" {S}/>' + face(mood, 126, 27))

CHARS = [("A たまご", egg, (100, 128, 50, 50)), ("B カプセル", capsule, (100, 120, 42, 42)), ("C 毛根", bulb, (100, 126, 58, 46))]
STATES = [("はじめ(1本)", 1, "normal"), ("1週間(7本)", 7, "normal"), ("1か月(30本)", 30, "normal"), ("飲んだ! +1本", 8, "happy"), ("忘れた… −3本", 4, "sad")]

def svg(draw, scalp, n, mood):
    spread = 0 if n == 1 else min(1.15, .22 + n * .07)
    fallen = ""
    if mood == "sad":
        fallen = "".join(f'<path d="M{x} {y} q9 -7 15 3" fill="none" {S}/>' for x, y in ((12, 96), (172, 82), (176, 128)))
    if mood == "happy":
        fallen = "".join(f'<path d="M{x} {y-8} L{x+3} {y-3} L{x+8} {y} L{x+3} {y+3} L{x} {y+8} L{x-3} {y+3} L{x-8} {y} L{x-3} {y-3}Z" fill="#ffc94a" stroke="{INK}" stroke-width="3"/>' for x, y in ((26, 82), (174, 74)))
    return f'<svg viewBox="0 30 200 185"><g filter="url(#w)">{hairs(n, *scalp, spread, 27, n)}{draw(mood)}{fallen}</g></svg>'

rows = "".join(f'<h2>{name}</h2>' + "".join(f'<figure>{svg(d, s, n, m)}<figcaption>{label}</figcaption></figure>' for label, n, m in STATES) for name, d, s in CHARS)
open("characters.html", "w").write(f'''<!doctype html><meta charset="utf-8"><style>
body{{margin:0;padding:28px;width:1144px;background:#fffdf8;color:{INK};font-family:"Noto Sans CJK JP","Noto Sans JP","Yu Gothic","Meiryo",sans-serif}}
main{{display:grid;grid-template-columns:repeat(5,1fr);gap:6px 14px}}h2{{grid-column:1/-1;margin:12px 0 0;font-size:26px}}
figure{{margin:0;text-align:center;background:#f3efe4;border-radius:18px;padding:8px 8px 14px}}figcaption{{font-weight:700;font-size:19px}}svg{{width:100%;display:block}}</style>
<svg width="0" height="0" style="position:absolute"><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter></svg><main>{rows}</main>''')
