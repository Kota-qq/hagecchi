"""B カプセルの成長(節目の変化)と進化後の姿を描き、一覧の HTML を作る。"""
import math, random
from characters import INK, S, capsule
BROWN, BLOND = "#5b4438", "#ffd95e"
CX, CY, R = 100, 120, 41

def at(t, r): return CX + r * math.sin(t), CY - r * math.cos(t)
def p(xy): return f"{xy[0]:.1f} {xy[1]:.1f}"

def strand(t, l, lean, color, w=5):
    a, m, e = at(t, R - 1), at(t, R + l * .6), at(t + lean, R + l)
    d = f'M{p(a)} Q{p(m)} {p(e)}'
    line = f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round"/>'
    return line if color == BROWN else f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+5}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>'

def hair(n, color=BROWN):
    """(体の後ろの髪, 前髪) を返す。20本までは1本ずつ、それより多いと毛束のかたまりになる。"""
    rnd = random.Random(11)
    if n <= 20:
        sp = 0 if n == 1 else .2 + n * .06
        return "".join(strand(0 if n == 1 else -sp + 2 * sp * i / (n - 1), 26 * rnd.uniform(.85, 1.15), .28 if i * 2 >= n - 1 else -.28, color) for i in range(n)), ""
    g = min(1, n / 365); L = 17 + 53 * g ** .8; sp = 1.05 + 1.2 * g ** .7; k = round(7 + 12 * g)
    step = 2 * sp / k
    d = f"M{p(at(-sp, R - 12))} L{p(at(-sp, R + L * .35))}"; inner = ""
    for i in range(k):
        t0 = -sp + step * i; mid = t0 + step / 2; side = 1 if mid >= 0 else -1
        tip_t = mid + side * step * rnd.uniform(.3, .95) + rnd.uniform(-.5, .5) * step * g
        tip_r = R + L * rnd.uniform(1 - .22 * g, 1.08 + .24 * g)
        d += f" Q{p(at(t0 + step * .15, R + L * .95))} {p(at(tip_t, tip_r))} Q{p(at(t0 + step * .9, R + L * .8))} {p(at(t0 + step, R + L * rnd.uniform(.5, .66)))}"
        inner += f'<path d="M{p(at(mid, R + L * .12))} Q{p(at(mid, R + L * .4))} {p(at(mid + side * step * .3, R + L * .58))}" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity=".55"/>'
    d += f" L{p(at(sp, R - 12))}Z"
    stray = "".join(strand(rnd.uniform(-sp * .9, sp * .9), L * rnd.uniform(1.1, 1.35), rnd.uniform(-.35, .35), BROWN, 3) for _ in range(round(2 + 12 * g)))
    back = f'{stray}<path d="{d}" fill="{color}" {S}/>{inner}'
    drop = 5 + 7 * g
    b = f"M61 {104+drop*.4:.1f} Q64 77 100 76 Q136 77 139 {104+drop*.4:.1f}"
    xs = [139, 124, 110, 95, 80, 61]; ys = [104, 90, 87, 87, 90, 104]
    for i in range(5):
        x = (xs[i] + xs[i + 1]) / 2 - 3; y = max(ys[i], ys[i + 1]) - (6 if i in (0, 4) else 0) + drop * (.7 if i in (0, 4) else 1)
        end = (xs[i + 1], ys[i + 1] if i < 4 else 104 + drop * .4)
        b += f" Q{xs[i]-3} {y-3:.1f} {x:.1f} {y:.1f} Q{xs[i+1]+3} {y-5:.1f} {p(end)}"
    return back, f'<path d="{b}Z" fill="{color}" {S}/>'

def bedhead():
    """髪のかたまりの後ろから、束が2つはねる。"""
    return (f'<path d="M104 84 Q108 48 134 34 Q128 46 133 54 Q124 62 126 88Z" fill="{BROWN}" {S}/>'
            f'<path d="M116 88 Q126 58 158 56 Q148 64 150 72 Q138 76 136 96Z" fill="{BROWN}" {S}/>')

def bird(x, y, s=1):
    return (f'<g transform="translate({x} {y}) scale({s})"><path d="M-15 14 Q-19 -16 0 -17 Q19 -16 15 14Z" fill="#7cc4ec" {S}/>'
            f'<circle cx="-6" cy="-3" r="2.6" fill="{INK}"/><circle cx="7" cy="-3" r="2.6" fill="{INK}"/><path d="M-4 2 L5 2 L.5 8Z" fill="#ffb03a" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/></g>')

def nest(y, inside):
    twigs = "".join(f'<path d="M{x} {y+dy} l{dx} {ddy}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>' for x, dy, dx, ddy in ((76, 7, 15, 5), (97, 5, 14, 7), (114, 13, 13, -7), (84, 16, 13, -4), (67, 1, -8, -5), (133, 1, 8, -6)))
    return f'{inside}<path d="M64 {y} Q100 {y+9} 136 {y} Q134 {y+25} 100 {y+25} Q66 {y+25} 64 {y}Z" fill="#c98f4e" {S}/>{twigs}'

def eggs(y): return "".join(f'<ellipse cx="{x}" cy="{y}" rx="9" ry="12" fill="#fffdf5" {S}/>' for x in (88, 110))

def crown(y): return f'<g transform="translate(0 {y})"><path d="M76 84 L70 54 L87 67 L100 46 L113 67 L130 54 L124 84 Q100 76 76 84Z" fill="#ffc53d" {S}/><circle cx="100" cy="70" r="4.5" fill="#e4675f" stroke="{INK}" stroke-width="2.5"/></g>'

def cell(label, sub, n, mood, extra="", king=False):
    color = BLOND if king else BROWN
    back, front = hair(n, color)
    if n == 30:
        back, extra = extra + back, ""
    body = capsule(mood).replace("#6fc3b2", "#9a7fd8") if king else capsule(mood)
    if king and n == 1:
        d = "M100 47 Q99 28 116 20"
        back, extra = "", f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{BLOND}" stroke-width="5" stroke-linecap="round"/>' + extra
    return f'<figure><svg viewBox="-40 -30 280 250"><g filter="url(#w)">{back}{body}{front}{extra}</g></svg><figcaption>{label}<small>{sub}</small></figcaption></figure>'

if __name__ == "__main__":
    cells = [cell("1本", "はじまり", 1, "normal"), cell("7本", "ちょろちょろ", 7, "normal"),
        cell("30本", "寝ぐせがつく", 30, "normal", bedhead()), cell("100本", "鳥が巣を作る", 100, "normal", nest(40, eggs(35))),
        cell("200本", "ひながかえる", 200, "happy", nest(28, bird(86, 17, .85) + bird(114, 17, .85))), cell("365本", "超ぼさぼさ", 365, "happy", nest(8, bird(80, -3, .85) + bird(120, -3, .85) + bird(100, -8))),
        cell("進化! 2周目 1本", "金髪の王様", 1, "happy", crown(0), True), cell("2周目 365本", "金髪ぼさぼさ", 365, "happy", crown(-6), True)]
    open("growth.html", "w").write(f'''<!doctype html><meta charset="utf-8"><style>
body{{margin:0;padding:28px;width:1144px;background:#fffdf8;color:{INK};font-family:"Noto Sans CJK JP",sans-serif}}
main{{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}}figure{{margin:0;text-align:center;background:#f3efe4;border-radius:18px;padding:8px 8px 14px}}
figcaption{{font-weight:700;font-size:21px}}small{{display:block;font-size:16px;font-weight:400}}svg{{width:100%;display:block}}</style>
<svg width="0" height="0" style="position:absolute"><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg><main>{"".join(cells)}</main>''')
