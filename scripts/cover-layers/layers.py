"""Cut moving objects out of the project covers and fill in what they hid.

A cover is peeled from the top down. Every peel fills a region of the picture,
then solves for the transparent sprite that puts the original back, including its
shadow or glow. Plate + sprites at rest therefore equal the untouched cover.
Coordinates are in the 600 x 400 frame used by js/covers.js.
"""
import cv2, numpy as np, json, os, hashlib
from scipy import sparse
from scipy.sparse.linalg import splu
from PIL import Image
K = 2
def remap(img, x, y, *a, **k):
    """cv2.remap, but a long list of points is not limited to 32767."""
    if x.shape[0] > 1 or x.shape[1] < 30000: return cv2.remap(img, x, y, *a, **k)
    return np.concatenate([cv2.remap(img, x[:, i:i + 30000], y[:, i:i + 30000], *a, **k) for i in range(0, x.shape[1], 30000)], 1)
W, H = 600 * K, 400 * K

def poly(*pts):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, float) * K * 16).astype(np.int32)], 255, cv2.LINE_8, 4)
    return m > 0
def rect(x, y, w, h): return poly((x, y), (x + w, y), (x + w, y + h), (x, y + h))
def ell(x, y, rx, ry=None, rot=0):
    m = np.zeros((H, W), np.uint8)
    cv2.ellipse(m, ((x * K, y * K), (2 * rx * K, 2 * (ry or rx) * K), rot), 255, -1)
    return m > 0
def line(pts, width):
    m = np.zeros((H, W), np.uint8)
    cv2.polylines(m, [np.round(np.array(pts, float) * K * 16).astype(np.int32)], False, 255, int(width * K), cv2.LINE_8, 4)
    return m > 0
def grow(m, r):
    r = int(round(r * K))
    if not r: return m
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * abs(r) + 1,) * 2)
    return (cv2.dilate if r > 0 else cv2.erode)(m.astype(np.uint8), k) > 0

def smooth(img, mask, ignore=None, grain=True, free=False):
    """Continue the surrounding shading across the hole. `ignore` marks neighbours that must not bleed in."""
    out = img.copy(); ys, xs = np.nonzero(mask)
    if not len(ys): return out
    idx = -np.ones((H, W), int); idx[ys, xs] = np.arange(len(ys))
    ign = np.zeros((H, W), bool) if ignore is None else ignore & ~mask
    n = len(ys); diag = np.zeros(n); rhs = np.zeros((n, 3)); I = []; J = []
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        y, x = ys + dy, xs + dx
        ok = (y >= 0) & (y < H) & (x >= 0) & (x < W)
        y2, x2 = np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)
        ok &= ~ign[y2, x2]
        diag += ok
        inside = ok & (idx[y2, x2] >= 0)
        I.append(np.nonzero(inside)[0]); J.append(idx[y2, x2][inside])
        b = ok & ~inside; rhs[b] += img[y2, x2][b]
    I, J = np.concatenate(I), np.concatenate(J)
    A = sparse.csc_matrix((-np.ones(len(I)), (I, J)), (n, n)) + sparse.diags(diag + 1e-6, format='csc')
    out[ys, xs] = splu(A).solve(rhs)
    if grain:
        ring = grow(mask, 5) & ~mask & ~ign
        res = img - cv2.GaussianBlur(img, (0, 0), 1.6)
        s = np.median(np.abs(res[ring])) * 1.48 if ring.any() else 0
        noise = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (H, W)), (0, 0), .8)
        out[mask] += (noise / noise.std() * min(s, 4))[mask][:, None]
    return out if free else np.clip(out, 0, 255)
def fit(img, mask, sample, deg=2, grain=True, blend=False, limit=40):
    """Fill with a gently curved surface fitted to a clean sample, so no shadow survives."""
    ys, xs = np.nonzero(sample & ~mask); ys, xs = ys[::7], xs[::7]
    b = lambda y, x: np.stack([(x / W) ** i * (y / H) ** j for i in range(deg + 1) for j in range(deg + 1 - i)], 1)
    B = b(ys, xs); V = img[ys, xs]; w = np.ones(len(ys))
    for _ in range(6):                       # robust fit: printed marks and shadows lose weight
        k = np.linalg.lstsq(B * w[:, None], V * w[:, None], rcond=None)[0]; r = np.abs(V - B @ k).max(1); w = 1 / (1 + (r / 4) ** 2)
    out = img.copy(); y, x = np.nonzero(mask); out[y, x] = b(y, x) @ k
    if blend:
        yy, xx = np.nonzero(grow(mask, 3)); surf = img.copy(); surf[yy, xx] = b(yy, xx) @ k
        e = np.clip(cv2.GaussianBlur(img - surf, (0, 0), 2 * K), -limit, limit); corr = smooth(np.where(mask[..., None], 0, e) + 1000, mask, grain=False, free=True) - 1000
        out = np.where(mask[..., None], surf + corr, img)
    if grain:
        n = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (H, W)), (0, 0), .8); out[y, x] += (n / n.std() * 1.5)[y, x][:, None]
    return np.clip(out, 0, 255)
def telea(img, mask, r=4):
    return cv2.inpaint(np.round(img).astype(np.uint8), mask.astype(np.uint8) * 255, r * K, cv2.INPAINT_TELEA).astype(float)
def solve(before, after, core, region, halo=6, edge=.35, low=5):
    """Sprite that turns `after` back into `before`: opaque core, least-opaque fringe for shadow and glow."""
    core = core & region
    a = cv2.GaussianBlur(core.astype(float), (0, 0), edge * K)
    a = np.where(core, np.clip(a * 2 - .5, .5, 1), 0)
    dif = before - after
    need = np.where(dif > 0, dif / np.maximum(255 - after, 1), -dif / np.maximum(after, 1)).max(2)
    mag = cv2.GaussianBlur(np.abs(dif).max(2), (0, 0), 1.2)
    dist = cv2.distanceTransform((~core).astype(np.uint8), cv2.DIST_L2, 5) / K if core.any() else np.zeros((H, W))
    need = need * np.clip((mag - low / 2) / (low / 2), 0, 1) * (np.clip((halo - dist) / (halo * .4), 0, 1) if halo < 999 else 1)
    a = np.clip(np.maximum(a, need), 0, 1) * region
    F = np.where(a[..., None] > .004, after + dif / np.maximum(a, .004)[..., None], before)
    return np.dstack([np.clip(F, 0, 255), a * 255])
def zones(img, mask, parts, ignore=None, **kw):
    """Fill a hole that crosses several surfaces, one surface at a time."""
    out = img.copy(); left = mask.copy()
    for z in parts:
        z = z & left; left = left & ~z
        out = np.where(z[..., None], smooth(img, z, ignore=~parts_near(parts, z) | (np.zeros((H, W), bool) if ignore is None else ignore), **kw), out)
    return np.where(left[..., None], smooth(out, left, ignore=ignore, **kw), out) if left.any() else out
def parts_near(parts, z):
    for p in parts:
        if (p & z).any() and (z & ~p).sum() == 0: return p
    return z
def clone(img, mask, dx, dy, search=3, M=None, ref=None, ignore=None, plain=None):
    """Copy a repeating pattern from (dx, dy) away, then match its shading to the hole's edge."""
    ref = img if ref is None else ref
    ring = grow(mask, 3) & ~mask; best = None
    if ignore is not None: ring &= ~ignore
    for ey in np.arange(-search, search + .1, .5):
        for ex in np.arange(-search, search + .1, .5):
            m = np.float32([[1, 0, (dx + ex) * K], [0, 1, (dy + ey) * K]]) if M is None else M + np.float32([[0, 0, ex * K], [0, 0, ey * K]])
            ys, xs = np.nonzero(ring); ys, xs = ys[::5], xs[::5]
            u = np.linalg.inv(np.vstack([m, [0, 0, 1]]))
            sx = u[0, 0] * xs + u[0, 1] * ys + u[0, 2]; sy = u[1, 0] * xs + u[1, 1] * ys + u[1, 2]
            s = remap(ref.astype(np.float32), sx.astype(np.float32)[None], sy.astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]
            d = s - img[ys, xs]; e = np.abs(d - np.median(d, 0)).mean()
            if best is None or e < best[0]: best = (e, m)
    s = shift(ref, 0, 0, best[1])
    if plain is not None:                    # one gentle shading correction, untouched by shadows at the edge
        f = fit(cv2.GaussianBlur(img, (0, 0), 1) - cv2.GaussianBlur(s, (0, 0), 1) + 128, mask, plain, 1, grain=False) - 128
        return img * (1 - (a := np.clip(cv2.distanceTransform(mask.astype(np.uint8), 2, 5) / (2.5 * K), 0, 1)[..., None])) + np.clip(s + f, 0, 255) * a
    return np.where(mask[..., None], np.clip(s + smooth(img - s + 1000, mask, ignore=ignore, grain=False, free=True) - 1000, 0, 255), img)
def slant(img, mask, s0, s1, y0, y1, fit=0):
    """Join both sides of a hole along lines whose slope runs from s0 (at y0) to s1 (at y1)."""
    f = img.astype(np.float32); yy, xx = np.nonzero(mask)
    def run(a, b, pick=slice(None)):
        y, x = yy[pick].astype(float), xx[pick].astype(float)
        s = a + (b - a) * np.clip((y / K - y0) / (y1 - y0), 0, 1); res = []
        for d in (-1, 1):
            px, py = x.copy(), y.copy(); live = np.ones(len(x), bool)
            for _ in range(700):
                px[live] += d; py[live] += d * s[live]
                xi, yi = np.clip(np.round(px).astype(int), 0, W - 1), np.clip(np.round(py).astype(int), 0, H - 1)
                live &= mask[yi, xi] & (px > 0) & (px < W - 1)
                if not live.any(): break
            px += d * 3; py += d * 3 * s
            res.append((np.hypot(px - x, py - y), remap(f, px.astype(np.float32)[None], py.astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]))
        return res
    if fit:
        c = []
        for a in np.arange(s0 - fit, s0 + fit + .001, .01):
            for b in np.arange(s1 - fit, s1 + fit + .001, .01):
                (_, L), (_, R) = run(a, b, slice(None, None, 97)); c.append((np.abs(L - R).mean(), a, b))
        _, s0, s1 = min(c); print('slope', round(s0, 3), round(s1, 3))
    (dl, L), (dr, R) = run(s0, s1); t = (dl / (dl + dr))[:, None]
    out = img.copy(); out[yy, xx] = L * (1 - t) + R * t
    return out
def shift(img, dx, dy, M=None):
    M = np.float32([[1, 0, dx * K], [0, 1, dy * K]]) if M is None else M
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def soft(m, s=.6): return cv2.GaussianBlur(m.astype(float), (0, 0), s * K)[..., None]
def over(base, img, mask, s=.5):
    a = soft(mask, s); return base * (1 - a) + img * a
def bgr(h): return np.array([int(h[i:i + 2], 16) for i in (4, 2, 0)], float)

class Cover:
    def __init__(self, name):
        self.name = name; self.file = f'src/{name}-web.webp'
        raw = cv2.imread(self.file)
        self.src = np.clip(cv2.resize(raw, (W, H), interpolation=cv2.INTER_CUBIC if raw.shape[1] < W else cv2.INTER_AREA).astype(float), 0, 255)
        self.base = self.src.copy(); self.items = []; self.region = np.zeros((H, W), bool)
    def peel(self, name, region, fill=smooth, core=None, thr=30, close=1, edge=.35, halo=6, low=5, **kw):
        """fill: function, or a finished picture. core: mask of the solid part, else found by colour difference."""
        before = self.base
        after = fill(before, region, **kw) if callable(fill) else np.where(region[..., None], fill, before)
        if core is None:
            d = np.abs(before - after).max(2) * region
            c = (cv2.GaussianBlur(d, (0, 0), .7) > thr).astype(np.uint8)
            if close: c = cv2.morphologyEx(c, cv2.MORPH_CLOSE, np.ones((2 * close + 1,) * 2, np.uint8))
            core = c > 0
        self.items.append((name, solve(before, after, core, region, halo, edge, low)))
        self.base = after; self.region |= region
        return self
    def add(self, name, rgba, dx=0, dy=0):
        """An extra sprite that is not in the resting picture, such as another digit."""
        self.items.append((name, rgba)); return self
    def patch(self, img, mask):
        self.base = np.where(mask[..., None], img, self.base); self.region |= mask; return self
    def whole(self, name, least=60):
        """Keep the main piece of a sprite and drop loose scraps around it."""
        im = next(im for n, im in self.items if n.lstrip('+') == name)
        n, lab, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > least).astype(np.uint8)); k = 1 + st[1:, 4].argmax()
        near = grow(lab == k, 1); im[..., 3] *= near; return self
    def settle(self):
        """Whatever no sprite carries (wide soft shadows, mostly) becomes one 'rest' layer that fades away."""
        t = np.ones((H, W, 1)); col = np.zeros((H, W, 3))
        for name, im in self.items:           # front to back
            if name.startswith('+'): continue
            a = im[..., 3:] / 255; col += t * a * im[..., :3]; t = t * (1 - a)
        want = np.where(t > .12, np.clip((self.src - col) / np.maximum(t, .12), 0, 255), self.base)
        rest = solve(want, self.base, np.zeros((H, W), bool), self.region & (t[..., 0] > .12), halo=999, low=4)
        if (rest[..., 3] > 6).sum() > 20: self.items.append(('rest', rest))
    def save(self, q=88):
        self.settle()
        boxes = []
        m = grow(self.region, 1.5)
        n, lab = cv2.connectedComponents(grow(m, 6).astype(np.uint8))
        for i in range(1, n):
            a = soft((lab == i) & m, .6)[..., 0] * 255
            boxes.append(('plate', np.dstack([self.base, a])))
        boxes += self.items
        crops = []
        for name, im in boxes:
            ys, xs = np.nonzero(im[..., 3] > 1)
            if not len(ys): print('EMPTY', self.name, name); continue
            x0, x1 = max(0, xs.min() - 1) // 2 * 2, min(W, xs.max() + 2); y0, y1 = max(0, ys.min() - 1) // 2 * 2, min(H, ys.max() + 2)
            crops.append([name, x0, y0, im[y0:y1, x0:x1]])
        order = sorted(range(len(crops)), key=lambda i: -crops[i][3].shape[0])
        AW = max(c[3].shape[1] for c in crops) + 4; AW = max(1000, AW * 2 if len(crops) > 20 and AW > 502 else AW); x = y = 2; row = 0; pos = {}
        for i in order:
            h, w = crops[i][3].shape[:2]
            if x + w + 2 > AW: x = 2; y += row + 4; row = 0
            pos[i] = (x, y); x += w + 4; row = max(row, h)
        AH = y + row + 2; atlas = np.zeros((AH, AW, 4), np.uint8); meta = {'plate': []}
        for i, (name, x0, y0, im) in enumerate(crops):
            u, v = pos[i]; h, w = im.shape[:2]; atlas[v:v + h, u:u + w] = np.round(np.clip(im, 0, 255))
            e = [u, v, w, h, x0 / K, y0 / K]
            meta['plate'].append(e) if name == 'plate' else meta.__setitem__(name.lstrip('+'), e)
        os.makedirs('out', exist_ok=True)
        Image.fromarray(atlas[..., [2, 1, 0, 3]]).save(f'out/{self.name}.webp', quality=q, method=6, alpha_quality=95)
        json.dump(meta, open(f'out/{self.name}.json', 'w'))
        # Debug sheet: rest reconstruction error, plate, sprites on magenta.
        rec = self.base.copy()
        for name, im in reversed(self.items):
            if name.startswith('+'): continue
            a = im[..., 3:] / 255; rec = rec * (1 - a) + im[..., :3] * a
        err = np.abs(rec - self.src).max()
        mag = np.full((H, W, 3), (200, 60, 200), float)
        for name, im in reversed(self.items):
            a = im[..., 3:] / 255; mag = mag * (1 - a) + im[..., :3] * a
        ys, xs = np.nonzero(grow(self.region, 8)); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        sheet = [self.src[s], self.base[s], mag[s]]
        sheet = np.hstack(sheet) if sheet[0].shape[0] > sheet[0].shape[1] * .75 else np.vstack(sheet) if sheet[0].shape[1] > 700 else np.hstack(sheet)
        cv2.imwrite(f'dbg/{self.name}.jpg', np.clip(sheet, 0, 255).astype(np.uint8), [1, 90])
        print(f'{self.name:52s} err {err:5.1f}  {os.path.getsize(f"out/{self.name}.webp") // 1024} KB  {AW}x{AH}')

def harmonic(img, region, valid):
    """Fill region smoothly from the valid pixels around it, with no seam at the edge."""
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import splu
    v = (valid & ~region).astype(float); g = lambda x: cv2.GaussianBlur(x, (0, 0), 1.5 * K)
    calm = g(img * v[..., None]).reshape(img.shape) / np.maximum(g(v), 1e-6)[..., None]
    n = region.sum(); idx = np.full(region.shape, -1); idx[region] = np.arange(n); ys, xs = np.nonzero(region)
    rows, cols, deg, rhs = [], [], np.full(n, 1e-6), np.zeros((n, img.shape[2]))
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        y, x = np.clip(ys + dy, 0, region.shape[0] - 1), np.clip(xs + dx, 0, region.shape[1] - 1); j = idx[y, x]
        free, edge = j >= 0, (j < 0) & (v[y, x] > 0)
        rows.append(np.nonzero(free)[0]); cols.append(j[free]); deg += free | edge
        rhs[edge] += calm[y[edge], x[edge]]
    r, c = np.concatenate(rows), np.concatenate(cols)
    out = img.copy(); out[region] = splu((diags(deg) - coo_matrix((np.ones(len(r)), (r, c)), (n, n))).tocsc()).solve(rhs)
    return out
