from cuts1 import *

@cover('support-ticket-workflow')
def f(c):
    face = ell(501, 271, 57, 76, 4)
    t = [(462, 278), (487, 303), (540, 238)]
    c.peel('tick', line(t, 46) & face, thr=70, halo=13)
    env = poly((-5, -5), (82, -5), (100, 6), (211, 69), (215, 75), (214, 83), (168, 201), (163, 200), (-5, 116))
    r = grow(env, 2.5)
    tray = poly((60, 214), (121, 182.5), (183, 161.5), (232, 143), (232, 230), (60, 230))
    P = zones(c.base, r, [tray, ~tray], ignore=poly((180, 163), (240, 160), (240, 240), (170, 240)))
    rim = [(100, 192.6), (122, 182.4), (150, 171.4), (184, 160.6)]
    cols = [np.median(c.src[line(q, 2)], 0) for q in ([(100, 193), (118, 184.4)], [(186, 160), (200, 155)])]
    x = np.clip((np.mgrid[0:H, 0:W][1] / K - 110) / 80, 0, 1)[..., None]
    P = over(P, cols[0] * (1 - x) + cols[1] * x, line(rim, 3.4) & r, .5)
    c.peel('mail', r, fill=np.where(r[..., None], P, c.base), core=env, halo=1.5, edge=.45)

@cover('student-records-scanner')
def f(c):
    # This cover is drawn by render/scene.cpp, so its clean plate and the sheet's outline are exact.
    import pics
    P = cv2.resize(cv2.imread('new/plate.png'), (W, H), interpolation=cv2.INTER_AREA).astype(float)
    ids = cv2.resize(pics.load('render/full.bin')[..., 3:], (W, H), interpolation=cv2.INTER_AREA)
    for i in range(5):
        c.peel('tick%d' % i, grow(poly(*pics.cell(i, 4)), -1.2), fill=P, thr=60, halo=3)
    for i in range(5):
        a, b = pics.cell(i, 0), pics.cell(i, 3); c.peel('row%d' % i, grow(poly(a[0], b[1], b[2], a[3]), -1.2), fill=P, thr=60, halo=3)
    c.items.append(('+sheet', np.dstack([c.src, ids[..., 0] * 255])))
    pile = grow(ids.sum(2) > .01, 9) & rect(60, 95, 165, 175); c.patch(P, pile)

@cover('staff-laptop-deployment')
def f(c):
    a = poly((234, 127), (238, 122), (264, 122), (268, 127), (267, 171), (284, 171), (288, 176), (286, 181), (252, 218), (248, 221), (243, 219), (208, 180), (208, 174), (212, 171), (233, 170))
    g = grow(a, 9) & rect(180, 90, 130, 137); c.peel('arrow', g, fill=fit(c.base, g, (ell(250, 140, 48, 50) | rect(160, 150, 160, 72)) & ~grow(g, 1), blend=True), thr=70, halo=6)
    b = poly((459, 123), (468, 123), (467, 135), (472, 136), (461, 148), (453, 136), (459, 135))
    c.peel('arrow2', grow(b, 3.5), thr=60, halo=3)
    g = line([(398, 279), (419, 301), (461, 256)], 46) & ell(425, 280, 50, 55); c.peel('tick', g, thr=70, halo=9); c.whole('tick')

@cover('admissions-data-quality-audit')
def f(c):
    t = poly((236, 250), (271, 294), (268, 301), (213, 306), (209, 301), (231, 254))
    g = grow(t, 6)
    P = fit(c.base, g, poly((172, 254), (298, 238), (305, 300), (180, 314)) & ~grow(g, 1)); c.peel('alert', g, fill=P, core=t & (cv2.GaussianBlur(np.abs(c.base - P).max(2), (0, 0), .7) > 40) | ell(238, 268, 6, 13) | ell(240, 292, 6), halo=5)
    c.peel('tick', line([(383, 273.5), (392, 286.5), (424, 259)], 25), thr=50, halo=5)

@cover('directory-lab')
def f(c):
    for i, y in enumerate((71, 103.5, 135.5, 167.5)):
        r = ell(344.5, y, 9)
        base = slant(c.base, r, 0, 0, 0, 400); d = ell(344.5, y, 4.6)
        c.peel('led%d' % i, r, fill=over(base, np.full((H, W, 3), (62, 78, 34), float), d, .5), core=d, halo=8)
    c.peel('tick0', line([(146.5, 266), (154.3, 273), (170, 256.5)], 19), thr=60, halo=5, low=9)
    c.peel('tick1', line([(499.5, 266), (507.3, 273), (523, 256.5)], 19), thr=60, halo=5, low=9)

@cover('exam-identity-check')
def f(c):
    face = ell(513, 92, 47.5, 52.5); g = line([(485, 95), (504, 118), (544, 71)], 50) & face; c.peel('tick', g, fill=fit(c.base, g, face & ~grow(g, 1), 2, blend=True, limit=16), thr=70, halo=11); c.whole('tick')
    band = rect(45, 185.5, 272, 17); core = rect(76, 189, 216, 10)
    P = c.base.copy()
    # Ridges: join above and below, following each ridge as it leans.
    A = P.astype(np.float32); y0, y1 = 185 * K, 203 * K; best = np.zeros(W)
    for x in range(60 * K, 316 * K):
        e = []
        for s in range(-26, 27, 2):
            i = np.clip(np.arange(x - 6 + s // 2, x + 7 + s // 2), 0, W - 1); j = np.clip(np.arange(x - 6 - s // 2, x + 7 - s // 2), 0, W - 1)
            e.append((np.abs(A[y0 - 5, i] - A[y1 + 5, j]).mean() + abs(s) * .25, s))
        best[x] = min(e)[1]
    best = cv2.GaussianBlur(cv2.medianBlur(best.astype(np.float32)[None], 5), (0, 0), 6)[0]
    yy, xx = np.nonzero(band); t = (yy - y0) / (y1 - y0); s = best[xx]
    up = remap(A, (xx + s * t).astype(np.float32)[None], np.full((1, len(xx)), y0 - 4, np.float32), cv2.INTER_LINEAR)[0]
    dn = remap(A, (xx - s * (1 - t)).astype(np.float32)[None], np.full((1, len(xx)), y1 + 4, np.float32), cv2.INTER_LINEAR)[0]
    P[yy, xx] = up * (1 - t)[:, None] + dn * t[:, None]
    # The beam also tints the ridges around it: bring each row back to the colour of the rows beyond.
    print_ = rect(84, 100, 198, 200); rows = np.arange(164 * K, 226 * K); mean = lambda y: P[y, 84 * K:282 * K].mean(0)
    lo, hi = np.mean([mean(y) for y in range(158 * K, 164 * K)], 0), np.mean([mean(y) for y in range(226 * K, 232 * K)], 0)
    fade = np.clip(np.minimum(np.arange(W) / K - 74, 288 - np.arange(W) / K) / 8, 0, 1)[:, None]
    for y in rows:
        t = (y / K - 164) / 62; gain = (lo * (1 - t) + hi * t) / mean(y); P[y] = P[y] * (1 + (gain - 1) * fade)
    P = np.clip(P, 0, 255); band = rect(45, 164, 272, 62) & ~poly((292, 100), (400, 100), (400, 300), (289, 300)) | rect(280, 185.5, 37, 17)
    g = np.exp(-((np.mgrid[0:H, 0:W][0] / K - 194) / 11) ** 2) * np.clip(1 - np.abs(np.mgrid[0:H, 0:W][1] / K - 182) / 135, 0, 1)
    c.peel('beam', band, fill=P, core=np.zeros((H, W), bool), halo=999)
    Y, X = np.mgrid[0:H, 0:W] / K; u = np.clip(1 - np.abs(X - 182) / 127, 0, 1); d = np.abs(Y - 194)
    a = np.clip(1.15 * np.exp(-(d / (2.6 * np.sqrt(u) + .1)) ** 2) + .42 * np.exp(-d / 6.5), 0, 1) * np.clip(u * 4, 0, 1)
    w = np.exp(-(d / 2.2) ** 2)[..., None]
    c.items.append(('+ray', np.dstack([np.array((150, 255, 60.)) * (1 - w) + np.array((225, 255, 215.)) * w, a * 255 * (np.abs(d) < 26)])))

@cover('academic-results-analytics-dashboard')
def f(c):
    cell = grow(poly((314, 128), (418, 108), (429, 205), (330, 220)), -3)
    r = ell(378, 169, 38, 45) & cell
    P = smooth(c.base, r)
    zero = ell(373.5, 166.5, 25.5, 33.5, -4) & ~ell(373.5, 166.5, 9.5, 19, -4)
    c.peel('0', r, fill=P, thr=75, halo=16, low=7)
    for n in range(1, 10):
        m = text(str(n), 'bahnschrift.ttf', 480, 'Bold')
        h = 65; w = h * m.shape[1] / m.shape[0] * 1.1
        big = place(m, 373.5 - w / 2, 166.5 - h / 2, w, h)
        big = cv2.GaussianBlur(big, (0, 0), 2.4); big = np.clip((big - .5) * 3.2 + .5, 0, 1)      # soften the corners like the moulded zero
        M = cv2.getRotationMatrix2D((373.5 * K, 166.5 * K), 3.5, 1); big = cv2.warpAffine(big, M, (W, H))
        side = np.maximum.reduce([cv2.warpAffine(big, np.float32([[1, 0, -.35 * i], [0, 1, .5 * i]]), (W, H)) for i in range(6)])
        sh = cv2.GaussianBlur(cv2.warpAffine(big, np.float32([[1, 0, 11], [0, 1, 9]]), (W, H)), (0, 0), 7) * .5 + cv2.GaussianBlur(cv2.warpAffine(big, np.float32([[1, 0, 3], [0, 1, 4]]), (W, H)), (0, 0), 2.5) * .3
        lit = np.clip(.5 + (cv2.GaussianBlur(big, (0, 0), 4) - cv2.warpAffine(cv2.GaussianBlur(big, (0, 0), 4), np.float32([[1, 0, 2], [0, 1, -3]]), (W, H))) * 1.2, 0, 1)[..., None]
        face = np.array((226, 228, 232.)) * (1 - lit) + np.array((246, 245, 246.)) * lit
        a = 1 - (1 - side) * (1 - np.clip(sh, 0, .8)); q = side[..., None]; b = big[..., None]
        col = face * b + np.array((176, 172, 160.)) * (1 - b); col = col * q + np.array((112, 92, 0.)) * (1 - q)
        c.items.append(('+%d' % n, np.dstack([col, a * 255])))

def unarrow(c):
    """Paint the old arrow out of the original picture."""
    arrow = poly((214, 238), (217, 233), (286, 179), (293, 178), (298, 182), (298, 210), (318, 209), (345, 215), (368, 227), (385, 246), (392, 262), (392, 298), (386, 314), (366, 330), (335, 342), (300, 348), (265, 349), (215, 348), (212, 300), (225, 299), (297, 298.5), (330, 294), (346, 288), (354, 281), (345, 270), (325, 261), (298, 258), (297, 288), (291, 292), (285, 291), (217, 243))
    r = grow(arrow, 3)
    glass = r & rect(0, 297.5, 600, 60)
    up = r & ~glass; B = c.base
    q = up & rect(190, 150, 91, 60); B = clone(B, q, 0, 57, 2, ignore=r)
    q = up & rect(190, 210, 91, 66); B = clone(B, q, 0, 56.5, 2, ignore=r)
    q = up & rect(323, 150, 80, 125); B = clone(B, q, 0, 56, 2, ignore=r)
    left = up & ~rect(190, 150, 91, 126) & ~rect(323, 150, 80, 125)
    win = poly((190, 270), (281, 270), (281, 283), (272, 296), (262, 299), (190, 302)); win2 = poly((323, 270), (400, 270), (400, 302), (340, 300), (326, 292))
    B = zones(B, left, [win, win2, rect(281, 100, 25, 166), rect(306, 100, 17, 166), rect(270, 266, 70, 34)])
    # Glass stand: carry its bands across from either side, sagging with the front curve.
    yy, xx = np.nonzero(glass); x = xx / K; L, R = 208, 398; t = np.clip((x - L) / (R - L), 0, 1)
    sag = 5.5 * 4 * t * (1 - t); f32 = B.astype(np.float32); pick = lambda X: remap(cv2.GaussianBlur(f32, (0, 0), 1), np.full((1, len(x)), X * K, np.float32), np.clip(yy - sag * K, 296 * K, H - 1).astype(np.float32)[None], cv2.INTER_LINEAR)[0]
    B = B.copy(); B[yy, xx] = pick(L) * (1 - t[:, None]) + pick(R) * t[:, None]
    c.base = B

@cover('systems-implementation-change-check')
def f(c):
    import pics
    P = cv2.resize(cv2.imread('new/clear.png'), (W, H), interpolation=cv2.INTER_AREA).astype(float)
    r = rect(200, 116, 288, 250)
    for i in range(24):
        im, a, sh = pics.cut(f'render/fr/{i}.bin', 'render/abare.bin', 7); sh = pics.fade(sh, W) * .8; sh = np.where(sh < .02, 0, sh)
        t = a + (1 - a) * sh; c.items.append(('+f%d' % i, np.dstack([im * (a / np.maximum(t, 1e-3))[..., None], t * 255])))
    c.patch(P, r); c.src0 = c.src; c.src = np.where(r[..., None], P, c.src)
    cell = rect(458, 154, 80, 71) & ~rect(400, 154, 63.5, 71)
    tiles = rect(458, 150, 12, 5)
    blank = smooth(c.base, grow(rect(467, 163, 60, 53), 7) & rect(463.5, 159.5, 80, 60.5))
    region = grow(rect(467, 163, 60, 53), 7) & rect(463.5, 159.5, 80, 60.5)
    ref = c.src; tile = np.where(region[..., None], blank, c.base)
    navy = shift(ref, 0, 58); sb = shift(np.where((rect(465, 104, 65, 54))[..., None], smooth(ref, rect(465.5, 104.5, 63.5, 54.5)), ref), 0, 58)
    m = rect(465.5, 162.5, 63.5, 54.5)
    core = (cv2.GaussianBlur(np.abs(navy - sb).max(2), (0, 0), .7) > 70) & m
    c.items.append(('+navy', solve(np.where(m[..., None], navy, blank), np.where(m[..., None], sb, blank), core, m, halo=3)))
    c.peel('amber', region, fill=blank, core=grow(rect(471, 167.5, 53, 45), 2.4), halo=8, low=6)

@cover('technical-documentation-end-user-training')
def f(c):
    for i, t in enumerate(([(106, 196), (113.5, 203), (126.5, 188)], [(113.5, 249.5), (121.5, 256), (135, 241)], [(122, 305.5), (131, 313), (144.5, 297.5)])):
        c.peel('tick%d' % i, line(t, 9), thr=45, halo=3)
    cur = poly((441, 231), (446, 233), (468, 246), (467, 249), (459, 251), (466, 257), (465, 260), (459, 263), (456, 262), (450, 256), (447, 261), (444, 260))
    r = grow(cur, 1.5)
    page = poly((380, 200), (461, 205), (471, 243), (469, 245.5), (380, 258))
    c.peel('cursor', r, fill=zones(c.base, r, [page, ~page], ignore=poly((380, 232), (440, 228), (443, 243), (384, 250))), core=poly((441.3, 232.5), (444, 232), (468, 246.6), (467, 250), (458.6, 251.6), (465, 257), (464, 260), (459, 262), (451, 255), (447.5, 260), (444.4, 259)), halo=1)
    b = poly((396, 237), (399, 235), (436, 230.6), (440, 232), (442, 239), (440, 242), (401, 247), (398, 245.6))
    c.peel('button', grow(b, 2), thr=60, halo=1.5, close=2, ignore=~page)

@cover('operational-readiness-checks')
def f(c):
    pad = poly((258, 213), (337, 221), (307, 270), (228, 263))
    f0 = poly((255, 236), (272, 224), (290, 222), (309, 226), (311, 238), (306, 250), (292, 261), (262, 260), (256, 250))
    c.peel('print', grow(f0, 2.5) & pad, thr=30, halo=1.5, close=0)
    led = line([(302.5, 182.4), (329, 185.4)], 7.6)
    g = grow(led, 6); dull = over(smooth(c.base, g), np.full((H, W, 3), (18, 46, 22), float), led, .5)
    c.peel('led', g, fill=dull, core=led, halo=6)
    c.peel('tick', line([(431, 83), (445.5, 100), (488, 61.5)], 20), thr=60, halo=2)

@cover('vlan-ip-addressing-lab')
def f(c):
    cable = poly((352, 189), (358, 187), (367, 187), (366, 181), (372, 179.5), (389, 178), (402, 183), (418, 194), (423, 198), (422, 203), (432, 212), (443, 230), (446, 241), (444, 250), (455, 268), (470, 295), (481, 320), (488, 345), (488, 362), (483, 382), (472, 401), (398, 401), (420, 389), (436, 375), (446, 358), (450, 340), (446, 318), (436, 292), (424, 270), (415, 258), (408, 258), (396, 249), (383, 239), (379, 237), (372, 236.5), (366, 231), (359, 222))
    for i, (x, y) in enumerate(((168.5, 182.5), (236, 177), (310, 171), (375.5, 165.7), (448.6, 159.6), (505.8, 154.5), (560.6, 149.2), (169.5, 257.6), (236.5, 251.5), (449, 232.3), (506.3, 226.2), (560.6, 220))):
        L = grow(rect(x - 5, y - 4, 10, 8), 1.5)
        c.peel('led%d' % i, grow(L, 1.5), fill=over(smooth(c.base, grow(L, 1.5)), np.full((H, W, 3), (40, 52, 26), float), rect(x - 4.6, y - 3.6, 9.2, 7.2), .4), thr=60, halo=3)
    r = grow(cable, 3.5); B = smooth(c.base, r, ignore=grow(rect(0, 160, 600, 145), 1))
    # Board: join the dark band between the rows, then rebuild the ports the plug and cable cover.
    hi = r & rect(0, 160, 600, 142); B = np.where(hi[..., None], slant(c.base, hi, -.06, -.1, 170, 300), B)
    S = c.src
    def port(img, src, dst, only):
        M = cv2.getAffineTransform(np.float32(src) * K, np.float32(dst) * K); return over(img, shift(S, 0, 0, M), only & r, .6)
    grey = [(418, 171), (479, 166), (420, 213)]
    lo = [(418, 243.5), (479, 235), (420, 290.5)]
    B = port(B, [(358, 262), (411, 254), (358, 300)], [(358, 262), (411, 254), (358, 300)], poly((0, 0), (1, 0), (0, 1)))
    B = port(B, [(480, 235), (541, 228.5), (482, 283)], lo, poly((418, 243), (481, 234), (481, 285), (420, 291)))
    B = port(B, [(480, 235), (541, 228.5), (482, 283)], [(352, 251.5), (414, 243.5), (354, 300)], poly((368, 249), (414.5, 243.4), (414.5, 292), (368, 299)))
    B = port(B, grey, grey, poly((0, 0), (1, 0), (0, 1)))
    frame = poly((344, 178), (347, 174), (411, 168), (415, 171), (416, 226), (412, 229), (349, 235), (345, 232))
    ora = fit(c.src, frame, line([(350, 179), (408, 172.5)], 5) | line([(348.5, 184), (349, 212)], 4) | line([(411.5, 176), (411.5, 190)], 3), 1)
    B = over(B, ora, frame & r, .5)
    hole = grow(cable, -1.2) & poly((354, 185), (364, 184), (364, 179), (402, 175), (402, 180), (407, 179.6), (408, 221), (355, 226.5))
    B = port(B, [(428, 183), (473, 178), (429, 212)], [(354, 185), (407, 179.6), (355, 226)], hole)
    B = over(c.base, B, grow(cable, -.6), .3)
    c.peel('cable', r, fill=B, core=grow(cable, -1), halo=0.01, edge=.6)

@cover('valid-alternatives')
def f(c):
    c.peel('tick', line([(421, 280), (426.7, 285.6), (438, 273.4)], 7), thr=50, halo=2)
    r = rect(408, 184, 92, 64); c.peel('42', r, thr=50, halo=2)
    # Matching figures, in the typeface of the original.
    fnt = ImageFont.truetype(FONT + 'DejaVuSansMono-Bold.ttf', 600); asc = fnt.getbbox('4')
    ys, xs = np.nonzero(c.items[-1][1][..., 3] > 128); top, bot = ys.min() / K, (ys.max() + 1) / K; x0, x1 = xs.min() / K, (xs.max() + 1) / K
    b = fnt.getbbox('42'); k = (x1 - x0) / (b[2] - b[0]); ky = (bot - top) / (fnt.getbbox('4')[3] - fnt.getbbox('4')[1])
    adv = fnt.getlength('0') * k; col = np.median(c.src[ys, xs], 0); print('digits', k, ky, adv, x0, top)
    for n in range(10):
        im = Image.new('L', (int(fnt.getlength('0')) + 8, asc[3] - asc[1] + 40)); ImageDraw.Draw(im).text((0, 20 - asc[1]), str(n), 255, fnt)
        m = np.array(im) / 255.
        a = place(m, x0 - b[0] * k, top - 20 * k, im.width * k, im.height * ky); c.items.append(('+%d' % n, flat(a, col)))
    c.meta = {'adv': adv}

@cover('portfolio-release-checks')
def f(c):
    c.peel('tick', line([(515, 324), (526, 335.5), (547.5, 311.5)], 34) & ell(528, 323, 29, 32), thr=70, halo=8); c.whole('tick')
    tag = poly((465, 65.5), (484, 65.5), (507.5, 84.5), (509.3, 90), (509.3, 167), (502, 174), (443, 174), (436, 167), (436, 92), (438.5, 87))
    ring = line([(461, 42), (467, 38.6), (473, 39.6), (478.5, 47), (480.6, 58), (479.5, 70), (475.5, 80)], 7.5)
    r = grow(tag, 3.5); S = c.src.astype(np.float32); Y, X = (np.mgrid[0:H, 0:W] / K).astype(np.float32); B = c.base
    col = lambda y: remap(S, X * K, np.full((H, W), y * K, np.float32), cv2.INTER_LINEAR).astype(float)
    rowc = lambda x: remap(S, np.full((H, W), x * K, np.float32), Y * K, cv2.INTER_LINEAR).astype(float)
    B = smooth(B, r, ignore=rect(0, 0, 492, 400) | grow(r, 3) & rect(0, 40, 496, 200))
    B = np.where((r & rect(458, 86, 34, 100))[..., None], col(180), B)
    B = np.where((r & rect(0, 103.5, 460, 85))[..., None], smooth(c.base, r & rect(0, 103.5, 460, 72), ignore=~rect(300, 104.5, 160, 84.5)), B)
    B = np.where((r & rect(0, 88.5, 477, 15.5))[..., None], rowc(430), B)
    top = r & rect(0, 43, 491.5, 46) & ~(rect(484, 40, 10, 8)); B = np.where(top[..., None], rowc(452), B)
    edge = r & rect(484, 50, 7.5, 40); B = np.where(edge[..., None], col(180), B)
    # The ring stays on the frame. The tag turns behind it, so give it back the surface the ring hides.
    c.items.append(('+ring', np.dstack([c.src, soft(ring & r & ~ell(466, 52, 8, 9), .35)[..., 0] * 255])))
    own = c.src.copy(); hid = grow(ring, 1) & tag; own = np.where(hid[..., None], smooth(own, hid, ignore=~grow(tag, -1.2) | ell(475, 81, 8.5, 8.5)), own)
    keep = c.base; c.items.append(('tag', np.dstack([own, soft(grow(tag, -.7), .3)[..., 0] * 255]))); c.base = np.where(r[..., None], B, keep); c.region |= r
    del col, rowc

@cover('secured-system-internet-enabled-host-devices')
def f(c):
    c.peel('tick', line([(285, 231.5), (299.5, 246), (327, 216.5)], 17), thr=45, halo=4)
    row = cv2.GaussianBlur(c.base, (0, 0), 1.2)[int(189 * K)].min(1); xs = []
    for x0, x1 in ((174, 274), (333, 410)):
        x = x0 * K
        while x < x1 * K:
            if row[x] == row[x - 7:x + 8].max() and row[x] > 150: xs.append(x / K); x += 12
            x += 1
    print('dots', xs)
    y = np.clip((np.mgrid[0:H, 0:W][0] / K - 182.5) / 13, 0, 1)[..., None]; S = cv2.GaussianBlur(c.base, (0, 0), .8); up, dn = S[int(182 * K)][None], S[int(196 * K)][None]
    rows = up * (1 - y) + dn * y
    for i, x in enumerate(xs): c.peel('dot%d' % i, rect(x - 5.2, 182.5, 10.4, 13), fill=rows, core=ell(x, 189, 2.2), halo=4, low=8)
    c.peel('lamp', ell(475.5, 146, 11, 12), thr=70, halo=6)
    for i, y in enumerate((183, 194.5, 206)): c.peel('bar%d' % i, line([(470, y), (480.5, y - .3)], 12) & rect(455, y - 5.7, 40, 11.4), thr=60, halo=6)

@cover('Cisco-network-switches')
def f(c):
    hsv = cv2.cvtColor(c.src.astype(np.uint8), cv2.COLOR_BGR2HSV); yel = cv2.inRange(hsv, (14, 110, 110), (34, 255, 255)) > 0
    g = c.src.max(2); n = 0
    def leds(y, x0, x1):
        nonlocal n
        strip = cv2.GaussianBlur(c.src, (0, 0), 1.5)[int((y - 2) * K):int((y + 3) * K), x0 * K:x1 * K].max(2).max(0); x = 3
        while x < len(strip) - 3:
            if strip[x] == strip[max(0, x - 8):x + 9].max() and strip[x] > strip[max(0, x - 9):x + 10].min() + 40 and strip[x] > 165:
                p = x0 + x / K; r = ell(p, y + .4, 3.6, 4.2)
                if not (yel & ell(p, y, 3)).any() or True: c.peel('led%d' % n, r, fill=smooth(c.base, r, grain=False) * .85, thr=40, halo=3, low=8); n += 1
                x += 9
            x += 1
    leds(217, 318, 372); leds(217, 388, 480); leds(158.5, 435, 478); print('leds', n)
    path = [(367, 163), (375, 185), (383, 215), (393, 250), (403, 285), (413, 318), (424, 355), (441, 401)]
    r = line(path, 17) & rect(0, 160, 600, 240)
    core = grow(yel & line(path, 14) | line([(412.5, 312), (424, 352)], 9), .6)
    core = cv2.morphologyEx(core.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) > 0
    c.peel('cable', r, fill=slant(c.base, r, 0, 0, 0, 400), core=core, halo=2, edge=.5)

@cover('Anchor-Platform-Documentation')
def f(c):
    pill = rect(38.5, 320.5, 113.5, 15.5)
    for i, y in enumerate((328, 342.8, 357.7)):
        r = rect(41, y - 5, 80, 10.4); c.peel('item%d' % i, r, thr=40, halo=2, edge=.3, low=4)
    c.peel('pill', grow(pill, 1.2), core=grow(pill, -.4), halo=2, low=3)
    r = rect(176, 293.5, 11, 10); col = c.src[r].reshape(-1, 3); col = col[col.sum(1).argsort()[-12:]].mean(0); c.peel('n1', r, thr=40, halo=2)
    r = rect(171, 310, 325, 22); c.peel('head1', r, thr=60, halo=2); ys, xs = np.nonzero(c.items[-1][1][..., 3] > 128); print('head', xs.min() / K, xs.max() / K, ys.min() / K, ys.max() / K)
    soften = lambda a: cv2.resize(cv2.resize(a, (680, 480), interpolation=cv2.INTER_AREA), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    f1 = ImageFont.truetype(FONT + 'DejaVuSans-Bold.ttf', 300); kx = (xs.max() - xs.min()) / K / f1.getlength('What The Anchor Coach platform is'); ky = kx * 1200 / 680 / (800 / 480)
    ky = kx * (800 / 480) / (1200 / 680)
    def put(name, s, x, base, kx, ky, col):
        im = Image.new('L', (int(f1.getlength(s)) + 20, 420)); ImageDraw.Draw(im).text((0, 300), s, 255, f1, anchor='ls')
        c.items.append((name, flat(soften(place(np.array(im) / 255., x, base - 300 * ky, im.width * kx, 420 * ky)), col)))
    base = 326.6
    put('+head2', 'Platform map', 172.6, base, kx, ky, (12, 8, 8)); put('+head3', 'Role-based manuals', 172.6, base, kx, ky, (12, 8, 8))
    k2 = 8.6 / f1.getlength('01'); put('+n2', '02', 177, 301.4, k2, k2, col); put('+n3', '03', 177, 301.4, k2, k2, col)
    c.peel('copy', rect(170, 335, 390, 52), thr=60, halo=2, low=4)

@cover('operational-reporting-automation-pipeline')
def f(c):
    A = np.float32([(387, 121), (451, 74.5), (514, 91.5), (455, 141.5)]); B = np.float32([(196.5, 216.5), (279.5, 157.5), (353, 178), (270, 242)]); D = np.float32([(69.5, 306), (159, 224), (234, 249), (155, 334.5)])
    q = lambda P, g=0: grow(poly(*P), g)
    leg = poly((331, 240), (331, 150), (326, 136), (312, 127), (292, 126), (292, 100), (330, 84), (352, 89), (372, 102), (386, 122), (386, 218), (354, 244))
    base = c.base
    r3 = q(D, 7) & ~poly((156, 340), (240, 262), (260, 262), (200, 360))
    P = slant(base, r3, .36, .27, 330, 230, .06)
    c.peel('doc', r3, fill=P, core=q(D, -.4), halo=.9, edge=.5); c.items.append(('+shade', flat(np.clip(cv2.GaussianBlur(q(D, -1).astype(float), (0, 0), 3 * K) * .5, 0, 1), (92, 78, 20))))
    r1 = q(A, 6) ; P = slant(c.base, r1 & ~leg, .27, .27, 130, 80, .06); c.peel('docA', r1 & ~leg, fill=P, core=q(A, .3), halo=5)
    r2 = q(B, 6); inn = r2 & ~leg
    P = slant(c.base, inn, .27, .27, 235, 160, .06)
    P = np.where((r2 & leg)[..., None], smooth(c.base, r2 & leg, ignore=~leg), P)
    beam = line([(222, 185.5), (322, 222.5)], 7) & r2
    M = cv2.getPerspectiveTransform(D * K, B * K); clean = cv2.warpPerspective(c.src, M, (W, H), flags=cv2.INTER_CUBIC)
    sheet = q(B, -.6) & ~leg; clean = over(c.base, clean, sheet, .4)
    # Only the light itself: the printed marks of the two sheets never line up exactly, so smooth them away.
    ys, xs = np.nonzero(grow(sheet, -3)); ys, xs = ys[::5], xs[::5]; base3 = lambda y, x: np.stack([(x / W) ** i * (y / H) ** j for i in range(5) for j in range(5 - i)], 1)
    M3, V = base3(ys, xs), (c.base - clean)[ys, xs]; w = np.ones(len(ys))
    for _ in range(12): k = np.linalg.lstsq(M3 * w[:, None], V * w[:, None], rcond=None)[0]; w = 1 / (1 + (np.abs(V - M3 @ k).max(1) / 10) ** 2)
    d = np.zeros((H, W, 3)); yy, xx = np.nonzero(sheet); d[yy, xx] = base3(yy, xx) @ k; f = soft(grow(sheet, -4), 4); lit = np.clip(clean + d * f, 0, 255)
    white = np.full((H, W, 3), (236, 232, 228), float); im = solve(np.clip(white + d * f, 0, 255), white, np.zeros((H, W), bool), r2 & ~leg, halo=999, low=6); before = c.base
    c.peel('docB', r2, fill=P, core=q(B, .3) & ~leg, halo=5); c.items.append(('+beam', im))
    # The glass leg stands in front of the belt; keep a copy to lay over a passing sheet.
    c.items.append(('+leg', np.dstack([c.src, soft(leg, .4)[..., 0] * 255 * .82])))
