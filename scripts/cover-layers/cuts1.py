from layers import *
from PIL import ImageFont, ImageDraw
import sys
C = {}
def cover(n):
    def d(f): C[n] = f; return f
    return d
FONT = 'C:/Windows/Fonts/'
def text(s, font, size, variation=None):
    f = ImageFont.truetype(FONT + font, size)
    if variation: f.set_variation_by_name(variation)
    b = f.getbbox(s); im = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8)); ImageDraw.Draw(im).text((4 - b[0], 4 - b[1]), s, 255, f)
    return np.array(im).astype(float) / 255
def place(m, x, y, w, h=None):
    """Put a greyscale mask on the frame with its left edge at x and top at y."""
    h = h or w * m.shape[0] / m.shape[1]
    M = np.float32([[w * K / m.shape[1], 0, x * K], [0, h * K / m.shape[0], y * K]])
    s = cv2.resize(m, (max(1, round(w * K)), max(1, round(h * K))), interpolation=cv2.INTER_AREA)
    out = np.zeros((H, W)); X, Y = round(x * K), round(y * K); out[Y:Y + s.shape[0], X:X + s.shape[1]] = s
    return out
def flat(a, color): return np.dstack([np.broadcast_to(np.array(color, float), (H, W, 3)), a * 255])

def clock(c, s, hub, r, tm, th, dial, wm, wh, marks):
    """Clean the dial once, then lift hub, minute hand and hour hand with their shadows."""
    e = max(12, 1.6 * r)
    region = (line([hub, tm], wm + e) | line([hub, (th[0] - 1, th[1] + 3)], wh + e + 5) | ell(hub[0] - 2, hub[1] + 6, r + e, r + e + 2)) & dial & ~grow(marks, 1)
    clean = harmonic(c.base, region, grow(dial, -1) & ~grow(marks, 3) & (c.base.max(2) > 165))
    dark = cv2.morphologyEx((c.base.max(2) < 165).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0
    hh = line([hub, th], wh + 5) & dark & ~grow(line([hub, tm], wm + 1), .5); mm = line([hub, tm], wm + 4) & dark & (ell(*hub, np.hypot(tm[0] - hub[0], tm[1] - hub[1]) + 1.5))
    c.peel(s + 'hub', region & ell(hub[0], hub[1], r + 1.5), fill=clean, core=ell(*hub, r), halo=.8)
    for n, m, t, w in ((s + 'min', mm, tm, wm), (s + 'hour', hh, th, wh)):
        # The hub hides the inner end of each hand, so continue it to the centre.
        inner = line([hub, (hub[0] + (t[0] - hub[0]) * .5, hub[1] + (t[1] - hub[1]) * .5)], w) & ell(*hub, r + 2.5)
        col = np.median(c.src[m & ell(*hub, r + 7) & ~ell(*hub, r + 1.5)], 0)
        img = np.where((inner & ~(m & ~ell(*hub, r + 1.5)))[..., None], col, c.src); a = soft(m | inner, .32)[..., 0]
        k, lab, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); a = a * grow(lab == 1 + st[1:, 4].argmax(), 1)
        c.items.append((n, np.dstack([img, a * 255])))
        c.items.append(('+' + n + 'Shade', flat(np.clip(cv2.GaussianBlur(a, (0, 0), 2.4 * K) * .55, 0, 1), (70, 62, 96))))
    c.base = np.where(region[..., None], clean, c.base); c.region |= region

@cover('booking-slot')
def f(c):
    for s, hub, tm, th, d in (('l', (110.5, 287.5), (107, 250), (87, 271), (108, 288.5, 43, 44.5)), ('r', (427, 287.5), (429.5, 252), (407, 273), (428, 289, 41, 42.5))):
        marks = ell(d[0], d[1], 60) & ~ell(d[0], d[1], 27, 27) & (line([(d[0] - 50, 289), (d[0] + 50, 289)], 7) | line([(d[0], 315), (d[0], 335)], 9))
        clock(c, s, hub, 6.8, tm, th, ell(*d), 6, 6, marks)
    c.peel('tick', line([(177, 288), (191, 301), (212, 274)], 21) & ell(195, 289, 28, 31), thr=60, low=10)
    c.peel('cross', (line([(498, 274), (527, 304)], 19) | line([(527, 274), (498, 304)], 19)) & ell(513, 289, 29, 31), thr=60)

@cover('coach-invitation-onboarding')
def f(c):
    marks = line([(451, 158), (451, 178)], 9)
    clock(c, '', (455.5, 245), 11.8, (514, 202), (416, 215), ell(452, 245, 79, 89), 5, 10, marks)
    # The invitation, which can dip into its envelope. Only the strip it leaves needs a background.
    card = poly((106, 97), (108, 90), (113, 86), (120, 84.5), (349, 73), (357, 74), (363, 78), (367, 86), (369, 175), (355, 192), (251, 253), (222, 254), (109, 187))
    band = grow(card, 3) & (poly((95, 60), (380, 50), (380, 100), (95, 114)) | rect(100, 60, 12, 128) | rect(363, 60, 12, 130))
    flap = poly((55, 153), (222, 14), (232, 11), (243, 14), (385, 122), (394, 142), (394, 152), (360, 160), (108, 160))
    below = poly((52, 153), (394, 141), (394, 200), (52, 200))
    P = zones(c.base, band, [flap & ~below, below, ~flap & ~below], ignore=grow(card, 2) & ~band)
    a = soft(card, .45)[..., 0]
    front = poly((52, 155), (222, 254.5), (252, 254.5), (353, 193), (400, 150), (400, 400), (52, 400))
    c.card = card
    c.items.append(('card', solve(c.base, P, card, grow(card, 3) & ~grow(front, 0), halo=3)))
    c.base = np.where((band)[..., None], P, c.base); c.region |= band

@cover('exam-operations-sla-tracker')
def f(c):
    hub, tip = (363.5, 281.5), (406, 248); dial = ell(363, 282, 57, 62)
    region = (line([hub, tip], 14) | ell(358, 290, 22, 22)) & dial
    clean = fit(c.base, region, grow(dial, -5) & ~grow(region, 3), blend=True)
    c.peel('hub', ell(358, 290, 22, 22) & ~(line([hub, tip], 9) & ~ell(*hub, 9.4)), fill=clean, core=ell(*hub, 9.2), halo=16)
    c.peel('hand', region, fill=clean, thr=50, halo=3); c.whole('hand')
    teal = (175, 170, 32)
    for i, (a, b, d, q) in enumerate((((535, 153), (540, 161), (556, 141), ((529.6, 143.3), (552.2, 145.2), (550.7, 167.9), (529, 166.3))),
                                      ((532.5, 196.5), (537.5, 204.5), (553, 185), ((527.2, 186.6), (549.7, 188.4), (548.4, 211.4), (526, 209.4))))):
        region = line([a, b, d], 9)
        box = np.zeros((H * 4, W * 4), np.uint8) if False else None
        Q = np.array(q); mid = Q.mean(0); r = 3.0
        inner = grow(poly(*(mid + (Q - mid) * (1 - r / 12))), r)          # rounded square, then its outline
        edge = np.clip(1.25 - np.abs(cv2.distanceTransform(inner.astype(np.uint8), 2, 5) - cv2.distanceTransform((~inner).astype(np.uint8), 2, 5) - .0) / K / 1.3 * 1.05, 0, 1)
        paper = smooth(c.base, region, ignore=grow(inner, 2.2) & ~grow(inner, -2.2))
        col = np.median(c.src[line([a, b, d], 1.5)], 0)
        c.peel('tick%d' % i, region, fill=paper * (1 - edge[..., None]) + col * edge[..., None], core=line([a, b, d], 4.1), halo=3)

@cover('department-score-submissions')
def f(c):
    mouth = poly((482, 164), (487, 158), (498, 152), (520, 146), (538, 144), (548, 147), (549, 152), (541, 158), (522, 166), (505, 169), (488, 169))
    ball = ell(515.5, 159, 14, 14.2)
    P = zones(c.base, ball, [mouth & poly((490, 140), (550, 140), (550, 154), (524, 164.5), (500, 167.5), (480, 168)), ~mouth])
    P = telea(c.base, ball & ~poly((495, 140), (550, 140), (550, 152), (521, 162), (495, 165)), 3) * 1.0
    P = np.where((ball & poly((495, 140), (550, 140), (550, 153), (521, 163.2), (495, 166.2)))[..., None], smooth(c.base, ball & poly((495, 140), (550, 140), (550, 153), (521, 163.2), (495, 166.2)), ignore=~mouth), P)
    yy, xx = np.mgrid[0:H, 0:W] / K; u = np.clip((xx - 500) / 31, 0, 1)[..., None]
    for pts, w, pa, pb in (([(496, 170.3), (504, 170.3), (512, 169.6), (522, 167.6), (533, 164)], 3.6, (497, 170.6), (534, 163.9)), ([(496, 168.7), (504, 168.6), (512, 167.7), (522, 165.6), (533, 161.8)], 1.3, (497, 168.8), (534, 161.6))):
        ca, cb = (np.median(c.src[ell(*q, 1.2)], 0) for q in (pa, pb)); P = np.where(ball[..., None], over(P, ca * (1 - u) + cb * u, line(pts, w), .35), P)
    c.peel('ball', ball, fill=np.where(ball[..., None], P, c.base), core=ell(515.3, 158.8, 11.5, 11.7), halo=2)
    strap = poly((440, 50), (488, 46), (497, 58), (502.5, 66), (504.3, 74), (503, 81), (499, 83), (495, 80), (495, 74), (489, 64), (478, 62), (468, 75), (440, 130))
    bell = poly((491, 101), (497, 88), (509, 88), (512, 98), (529, 104), (537, 122), (543, 135), (555, 145), (554, 153), (541, 163), (520, 171.5), (495, 173.5), (480, 170), (477, 161), (481, 149), (479, 127), (483, 110))
    ring = ell(500.6, 87, 17, 18)
    region = (grow(bell, 3) | ring) & ~strap
    c.peel('bell', region, thr=34, ignore=grow(strap, 1), halo=1.5, edge=.45)
    c.items.append(('strap', np.dstack([c.src, soft(strap & (rect(484, 55, 30, 30)), .3)[..., 0] * 255]))); c.items[-1] = ('+strap', c.items[-1][1])
    t = line([(366, 173), (381, 187), (409, 150)], 36) & poly((335, 140), (425, 126), (425, 215), (335, 215))
    page = poly((262, 158), (421, 141), (421, 214), (262, 214)) & ~grow(t, 1)
    c.peel('tick', t, fill=lambda i, m: clone(i, m, 83.5, -7.5, 4), core=None, thr=60, halo=5); c.whole('tick')

@cover('systems-support-troubleshooting')
def f(c):
    region = grow(poly((224, 169), (263, 169), (265, 203), (223, 203)), 3) | line([(231, 174), (231, 162), (236, 153), (243, 150), (250, 153), (255, 162), (255, 174)], 12) | poly((231, 174), (231, 160), (243, 150), (255, 160), (255, 174))
    # The shoulder behind the lock mirrors the one on the left.
    sh = ell(198.6, 193, 43.5, 46) & rect(140, 100, 120, 92.4)
    P = zones(c.base, region, [sh, ~sh])
    c.peel('body', grow(poly((224, 169.4), (263, 169.4), (265, 203), (223, 203)), 2.4) & rect(200, 169, 100, 60), fill=P, core=None, thr=45, halo=3)
    c.items[-1][1][..., 3][ell(243.6, 182.6, 3.5) | poly((242.2, 184), (245, 184), (246, 194.5), (241.6, 194.5))] = 0
    c.peel('shackle', region & rect(200, 140, 100, 29), fill=P, thr=45, halo=2)
    c.peel('rest', region, fill=P, core=np.zeros((H, W), bool), halo=1); c.items.pop()
    c.peel('tick', line([(498, 181), (505, 188.5), (516.5, 174.5)], 12), thr=50)

@cover('routing-vpn-basics-lab')
def f(c):
    paths = {'a': [(222, 119.2), (232, 116.8), (241.5, 114.7), (252, 113), (262, 111.8)], 'b': [(336, 110.8), (347, 112), (357, 114), (367, 116.4), (378, 120)],
             'e': [(252, 133.6), (263, 131.6), (273, 130.4), (283, 129.8), (294, 129.6)], 'g': [(337, 131.5), (347, 132.6), (357, 134.4), (367, 136.6), (378, 139.6)]}
    for n, (x, y, r) in dict(a=(241.5, 115, -6), b=(356.5, 113.5, 7), e=(273, 131.5, -3), g=(357, 134.7, 6)).items():
        box = cv2.boxPoints(((x, y), (28, 21), r)); core = cv2.boxPoints(((x, y), (18.6, 13.4), r))
        def fill(img, m, path=paths[n]):
            out = smooth(img, m, ignore=line(path, 7), grain=False)
            P = np.array(path); u = np.linspace(0, 4, 400); pts = np.stack([np.interp(u, range(5), P[:, i]) for i in (0, 1)], 1)
            yy, xx = np.nonzero(m); d = np.stack([xx / K, yy / K], 1); D = np.linalg.norm(d[:, None] - pts[None], axis=2); j = D.argmin(1)
            r = D.min(1) * np.sign(d[:, 1] - pts[j, 1]); off = np.arange(-9, 9.1, .25); prof = []
            for q in (path[0], path[-1]):
                col = [cv2.getRectSubPix(img.astype(np.float32), (1, 1), (float(q[0] * K), float((q[1] + o) * K)))[0, 0] for o in off]; prof.append(np.array(col))
            # Centre each cross-section on its brightest point so the glowing line joins up.
            n4 = np.abs(off) < 5; wt = [(lambda v: ((v - v.min()) / np.ptp(v)) ** 4)(p[n4].max(1)) for p in prof]; pk = [(off[n4] * w).sum() / w.sum() for w in wt]
            t = np.clip((d[:, 0] - path[0][0]) / (path[-1][0] - path[0][0]), 0, 1); r2 = r + 0
            for ch in range(3):
                u2 = r - pk[0] * (1 - t) - pk[1] * t; l = np.interp(u2 + pk[0], off, prof[0][:, ch]); rr = np.interp(u2 + pk[1], off, prof[1][:, ch])
                w = np.clip((5 - np.abs(u2)) / 2, 0, 1); out[yy, xx, ch] = out[yy, xx, ch] * (1 - w) + (l * (1 - t) + rr * t) * w
            return out
        c.peel(n, poly(*box), fill=fill, core=poly(*core), halo=3.5)
    c.peel('shackle', line([(296, 84), (296, 76), (300, 69), (307, 66.5), (313, 69), (318, 76), (318, 84)], 9) & rect(280, 55, 60, 26.2), thr=36, halo=3, ignore=rect(280, 81, 60, 30))

@cover('payment-reconciliation')
def f(c):
    paper = poly((250, 160), (253.5, 168), (263, 226), (420, 226), (398, 160))
    a1 = poly((209, 183), (231, 181), (231, 171), (240, 171), (257.5, 196), (237, 222), (230, 220), (230, 209), (210, 212)); a2 = poly((402, 186), (422, 184), (422, 171), (430, 170), (450.5, 196), (430, 222), (422, 220), (422, 209), (402, 212))
    pl = poly((251.6, 160), (261, 235), (406, 235), (394, 160))
    c.peel('arrow1', grow(a1, 1.5) & ~grow(pl, 1.5), thr=34, ignore=grow(pl, 2.5) | rect(190, 150, 18, 80), halo=3)
    c.peel('arrow2', grow(a2, 1.5) & ~grow(pl, 1.5), thr=34, ignore=grow(pl, 2.5), halo=3); c.whole('arrow1'); c.whole('arrow2')
    cr = ell(351, 197, 38, 31) & rect(318.5, 150, 90, 90) & ~line([(270, 235.6), (395, 220.6)], 6)
    P = fit(c.base, cr, poly((262, 162), (390, 156), (400, 232), (268, 246)) & ~grow(cr, 2), blend=True, limit=12); coin = ell(354.2, 192.5, 27, 18.5) | ell(354.2, 196.5, 27, 18.5)
    c.peel('coin', cr, fill=P, core=coin, halo=1.2, edge=.45)
    sh = flat(cv2.GaussianBlur((ell(351.5, 201, 28, 17) & cr).astype(float), (0, 0), 3.2 * K) * .5, (58, 66, 98))
    c.items.append(('shade', sh))
    face = ell(536, 238, 39, 41); t = [(515, 243.5), (531, 258), (558, 226)]
    c.peel('tick', line(t, 24) & face, thr=70, halo=6); c.whole('tick')

@cover('dns-dhcp-services-lab')
def f(c):
    up = [(306, 160), (326, 143.5), (335, 141.5), (346, 147), (351, 157), (347, 168), (326, 188), (312, 194), (302, 191), (295, 185)]
    lo = [(300, 202), (283, 216), (270, 218), (256, 212), (252, 204), (255, 194), (277, 173), (293, 168.5), (305, 172), (312, 178)]
    region = line(up, 24) | line(lo, 24); P = smooth(c.base, region)
    nl = line(lo, 13)
    c.peel('up', line(up, 24) & ~nl, fill=P, thr=90, halo=1.2, low=10); c.whole('up', 90)
    c.peel('lo', region, fill=P, thr=90, halo=1.2, low=10); c.whole('lo', 90)
    c.peel('tick', line([(83, 215), (100, 231), (126, 198)], 30) & rect(60, 187, 85, 60), thr=40, halo=11)
    c.peel('ask', (line([(490, 203), (492, 194), (502, 192), (515, 197), (516, 209), (503, 219), (501, 236)], 27) & ~ell(502, 157, 29)) & rect(470, 170, 80, 70), thr=45, halo=9, ignore=ell(502, 157, 30))
