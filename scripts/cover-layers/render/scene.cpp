// Small path tracer for the student records cover. Usage: scene out width spp screen.rgb sheet.rgb [nosheets]
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <string>
#include <thread>
#include <atomic>
#include <algorithm>
typedef float F;
struct V { F x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, F s) { return {a.x * s, a.y * s, a.z * s}; }
static V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static F len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { return a * (1 / len(a)); }
static V mix(V a, V b, F t) { return a * (1 - t) + b * t; }
static F cl(F x, F a = 0, F b = 1) { return x < a ? a : x > b ? b : x; }
struct M { V a, b, c; V to(V p) const { return {dot(a, p), dot(b, p), dot(c, p)}; } V from(V p) const { return a * p.x + b * p.y + c * p.z; } };
static M rot(F yaw, F pitch, F roll = 0) { // columns are local axes in world space
    F cy = cosf(yaw), sy = sinf(yaw), cp = cosf(pitch), sp = sinf(pitch), cr = cosf(roll), sr = sinf(roll);
    auto R = [&](V v) { v = {cr * v.x - sr * v.y, sr * v.x + cr * v.y, v.z}; v = {v.x, cp * v.y - sp * v.z, sp * v.y + cp * v.z}; return V{cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z}; };
    return {R({1, 0, 0}), R({0, 1, 0}), R({0, 0, 1})};
}
struct Rng { uint64_t s; F f() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) * (1.f / 16777216.f); } };
enum Mat { FLOOR, NAVY, DARK, SCREEN, PAPER, ACRYL, GLOW, ORANGE, WHITE, BLUE, STACK, CORAL, GREY };
struct Obj { int type; M m; V c, h; F r; Mat mat; int id; F R; V p[4]; V cut, cuth; }; // 0 box, 1 disc (axis z), 2 curve, 3 box with a box cut out
static std::vector<Obj> S;
static F sdbox(V p, V h, F r) { V q{fabsf(p.x) - h.x + r, fabsf(p.y) - h.y + r, fabsf(p.z) - h.z + r}; V o{std::max(q.x, 0.f), std::max(q.y, 0.f), std::max(q.z, 0.f)}; return len(o) + std::min(std::max(q.x, std::max(q.y, q.z)), 0.f) - r; }
static std::vector<V> curve;
static F reachS = 1, headS = 1; // the head is smaller while it lies on the stand, and opens as it turns the corner
static F ease(F x) { x = std::min(1.f, std::max(0.f, x)); return x * x * (3 - 2 * x); } static std::vector<F> along; static V tipP, tipT;
static const F BH = .42f, BT = .15f; // half height and half thickness of the arrow's band
static F tri(F x, F y, F L, F h) { // arrow head: base at x = 0, tip at x = L
    F n = hypotf(h, L), side = (x * h + fabsf(y) * L - L * h) / n, base = -x; return std::max(side, base); }
static F sdarrow(V p) {
    const F k = .07f; F band = 1e9;
    for (size_t i = 0; i + 1 < curve.size() && along[i] < reachS; i++) {
        V a = curve[i], b = curve[i + 1] - a; F l = std::min(1.f, (reachS - along[i]) / (along[i + 1] - along[i])); b = b * l;
        F bb = b.x * b.x + b.z * b.z, free = ((p.x - a.x) * b.x + (p.z - a.z) * b.z) / bb, h = cl(free), e = .22f / sqrtf(bb), hy = cl(free, -e, 1 + e), dx = p.x - a.x - b.x * h, dz = p.z - a.z - b.z * h;
        F qx = hypotf(dx, dz) - BT + k, qy = fabsf(p.y - a.y - b.y * hy) * .93f - BH + k;
        band = std::min(band, hypotf(std::max(qx, 0.f), std::max(qy, 0.f)) + std::min(std::max(qx, qy), 0.f) - k);
    }
    V t = tipT, w = norm(cross(t, {0, 1, 0})), u = cross(w, t), q = p - tipP; const F r = .105f;
    F f = tri(dot(q, t) + .02f - r * .6f, dot(q, u), (1.27f - 2 * r) * headS, (1.02f - 1.3f * r) * headS), g = fabsf(dot(q, w)) - BT - .015f + r;
    F head = hypotf(std::max(f, 0.f), std::max(g, 0.f)) + std::min(std::max(f, g), 0.f) - r;
    return std::min(band, head) * .85f;
}
// The arrow's distance field, sampled on a grid: exact close to the surface, interpolated elsewhere.
static const int GX = 400, GY = 285, GZ = 300; static const F GS = .0132f; static std::vector<F> grid;
static F arrowAt(V p) {
    F x = (p.x + 1.7f) / GS, y = (p.y + .2f) / GS, z = (p.z + .2f) / GS;
    if (x < 0 || y < 0 || z < 0 || x >= GX - 1 || y >= GY - 1 || z >= GZ - 1) {
        F dx = std::max(std::max(-1.7f - p.x, p.x - 3.57f), 0.f), dy = std::max(std::max(-.2f - p.y, p.y - 3.54f), 0.f), dz = std::max(std::max(-.2f - p.z, p.z - 3.74f), 0.f);
        return sqrtf(dx * dx + dy * dy + dz * dz) + .04f; }
    int a = x, b = y, c = z; x -= a; y -= b; z -= c; const F *g = &grid[(c * GY + b) * GX + a]; auto m = [](F p, F q, F t) { return p + (q - p) * t; };
    auto face = [&](const F *q) { return m(m(q[0], q[1], x), m(q[GX], q[GX + 1], x), y); }; F d = m(face(g), face(g + GX * GY), z);
    return d;
}
static F sd(const Obj &o, V p) {
    if (o.type == 4) return arrowAt(p);
    if (o.type == 2) { F d = 1e9; for (size_t i = 0; i + 1 < curve.size(); i++) { V a = p - curve[i], b = curve[i + 1] - curve[i]; F h = cl(dot(a, b) / dot(b, b)); d = std::min(d, len(a - b * h)); } return d - o.r; }
    V q = o.m.to(p - o.c);
    if (o.type == 1) { F dx = hypotf(q.x, q.y) - o.h.x + o.r, dy = fabsf(q.z) - o.h.z + o.r; return std::min(std::max(dx, dy), 0.f) + hypotf(std::max(dx, 0.f), std::max(dy, 0.f)) - o.r; }
    F d = sdbox(q, o.h, o.r);
    if (o.type == 3) { F e = -sdbox(q - o.cut, o.cuth, .05f), k = .03f, h = std::max(k - fabsf(d - e), 0.f) / k; d = std::max(d, e) + h * h * k * .25f; }
    return d;
}
// Floor sweeping up into the backdrop.
static const F WALL = -6.5, BEND = 4;
static bool catcher = false;
static F sdfloor(V p) { if (catcher) return std::min(p.y, p.z + .05f); F y = p.y, z = p.z - WALL; if (z > BEND || y > BEND) return std::min(y, z); return BEND - hypotf(BEND - y, BEND - z); }
struct Cand { int i; F a, b; };
static int gather(V o, V d, Cand *c) { int n = 0; for (int i = 0; i < (int)S.size(); i++) { V q = S[i].c - o; F b = dot(q, d), k = dot(q, q) - b * b, R = S[i].R; if (k > R * R) continue; F s = sqrtf(R * R - k); if (b + s < 0) continue; c[n++] = {i, b - s, b + s}; } return n; }
static F hit(V o, V d, F far, int &id, int skip = -1, bool shadow = false, int inside = -1) {
    Cand c[64]; int n = gather(o, d, c); F t = .002f;
    for (int k = 0; k < 220 && t < far; k++) {
        V p = o + d * t; F m = shadow ? 1e9f : sdfloor(p); id = -1;
        for (int i = 0; i < n; i++) { if (c[i].i == skip || t > c[i].b) continue; if (shadow && S[c[i].i].mat == ACRYL) continue; if (t < c[i].a) { F g = c[i].a - t + .001f; if (g < m) { m = g; id = c[i].i; } continue; } F v = sd(S[c[i].i], p); if (c[i].i == inside) v = fabsf(v); if (v < m) { m = v; id = c[i].i; } }
        if (m < .0006f) return t; t += std::max(m * .95f, .0006f);
    }
    return -1;
}
static V normal(int id, V p) { auto f = [&](V q) { return id < 0 ? sdfloor(q) : sd(S[id], q); }; const F e = .0015f; return norm({f({p.x + e, p.y, p.z}) - f({p.x - e, p.y, p.z}), f({p.x, p.y + e, p.z}) - f({p.x, p.y - e, p.z}), f({p.x, p.y, p.z + e}) - f({p.x, p.y, p.z - e})}); }
struct Tex { int w, h; std::vector<F> d; V at(F u, F v) const { F x = cl(u) * (w - 1), y = cl(v) * (h - 1); int i = std::min((int)x, w - 2), j = std::min((int)y, h - 2); x -= i; y -= j; auto g = [&](int a, int b) { const F *q = &d[(b * w + a) * 3]; return V{q[0], q[1], q[2]}; }; return mix(mix(g(i, j), g(i + 1, j), x), mix(g(i, j + 1), g(i + 1, j + 1), x), y); } };
static Tex load(const char *f) { FILE *h = fopen(f, "rb"); int s[2]; if (!h || fread(s, 4, 2, h) != 2) exit(2); Tex t{s[0], s[1], {}}; t.d.resize(s[0] * s[1] * 3); if (fread(t.d.data(), 4, t.d.size(), h) != t.d.size()) exit(3); fclose(h); return t; }
static Tex screen, sheet;
static F hash(int x, int y) { uint32_t h = x * 374761393u + y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.f; }
static F noise(F x, F y) { int i = floorf(x), j = floorf(y); x -= i; y -= j; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); return (hash(i, j) * (1 - x) + hash(i + 1, j) * x) * (1 - y) + (hash(i, j + 1) * (1 - x) + hash(i + 1, j + 1) * x) * y; }
static V basis(V n, V l) { V u = norm(fabsf(n.y) < .9f ? cross({0, 1, 0}, n) : cross({1, 0, 0}, n)), v = cross(n, u); return u * l.x + v * l.y + n * l.z; }
static V cosdir(V n, Rng &r) { F a = 6.2831853f * r.f(), b = r.f(), s = sqrtf(b); return basis(n, {s * cosf(a), s * sinf(a), sqrtf(1 - b)}); }
static V ggx(V n, F al, Rng &r) { F a = 6.2831853f * r.f(), b = r.f(), c = sqrtf((1 - b) / (1 + (al * al - 1) * b)), s = sqrtf(std::max(0.f, 1 - c * c)); return basis(n, {s * cosf(a), s * sinf(a), c}); }
// Two soft boxes: a warm key above left and a pink rim from the right.
struct Light { V c, n; F r; V e; };
static Light L[2];
static V sky(V d) {
    V c = mix({.32f, .32f, .55f}, {.60f, .62f, .92f}, cl(d.y * .5f + .5f)) * (catcher ? .26f : .50f);
    F strip = expf(-powf((d.x + .55f) / .16f, 2)) * cl(d.y * 2 + .3f), side = expf(-powf((d.x - .8f) / .14f, 2)) * cl(d.z + .8f);
    return c + V{2.0f, 1.9f, 2.4f} * strip + V{1.9f, .9f, 1.7f} * side;
}
static V trace(V o, V d, Rng &r, int *first) {
    V T{1, 1, 1}, C{0, 0, 0}; bool spec = true;
    for (int b = 0; b < (catcher ? 4 : 7); b++) {
        int id; F t = hit(o, d, 60, id);
        for (int i = 0; i < 2; i++) { F q = dot(d, L[i].n); if (q < 0) { F s = dot(L[i].c - o, L[i].n) / q; if (s > .01f && (t < 0 || s < t) && len(o + d * s - L[i].c) < L[i].r) { if (spec && b) C = C + T * L[i].e * .8f; if (b) return C; } } }
        if (t < 0) { return C + T * sky(d); }
        V p = o + d * t, n = normal(id, p); if (dot(n, d) > 0) n = n * -1;
        if (b == 0 && first) *first = id < 0 ? 0 : S[id].id;
        V alb{.5f, .5f, .5f}, f0{.04f, .04f, .04f}, em{0, 0, 0}; F al = .3f; Mat m = id < 0 ? catcher ? GREY : FLOOR : S[id].mat;
        V q = id < 0 ? p : S[id].m.to(p - S[id].c), ln = id < 0 ? n : S[id].m.to(n); V h = id < 0 ? V{1, 1, 1} : S[id].h;
        if (m == FLOOR) { F g = .97f + .06f * noise(p.x * 45, p.z * 45 + p.y * 45); alb = V{.31f, .32f, .68f} * g; al = .45f; f0 = {.03f, .03f, .035f}; }
        else if (m == NAVY) { F g = noise(q.x * 3 + 9, q.y * 150 + q.z * 150); alb = {.008f, .010f, .115f}; f0 = {.07f, .11f, .62f}; al = .19f + .10f * g; V w{0, (g - .5f) * .05f, 0}; n = norm(n + S[id].m.from(w)); }
        else if (m == DARK) { alb = {.012f, .012f, .06f}; al = .3f; }
        else if (m == SCREEN) { alb = {.02f, .02f, .05f}; al = .12f; f0 = {.035f, .035f, .035f}; if (ln.z > .8f) { V c = screen.at(q.x / h.x * .5f + .5f, .5f - q.y / h.y * .5f); em = c * .80f; alb = c * .22f; } }
        else if (m == PAPER) { alb = {.92f, .85f, .66f}; al = .6f; if (fabsf(ln.z) > .7f) { F u = q.x / h.x * .5f + .5f, v = .5f - q.y / h.y * .5f; if (ln.z > 0) alb = sheet.at(u, v); F g = .96f + .06f * noise(q.x * 60, q.y * 60); alb = alb * g; } }
        else if (m == STACK) { F g = noise(q.x * 1.2f + 40 * (fabsf(ln.x) > .5f), q.y * 95); alb = fabsf(ln.y) > .7f ? V{.86f, .80f, .72f} : V{.84f, .76f, .65f} * (.55f + .5f * g); al = .7f; }
        else if (m == GLOW) { em = V{.0f, .62f, .60f} * (.45f + .8f * powf(fabsf(dot(n, d)), 2.5f)); alb = {.02f, .42f, .45f}; al = .1f; }
        else if (m == ORANGE) { alb = {.95f, .27f, .05f}; al = .22f; }
        else if (m == CORAL) { F g = noise(p.x * 21 + p.z * 14, p.y * 21) + noise(p.x * 40 - p.z * 27, p.y * 40 + 7); alb = V{.97f, .15f, .075f} * (.94f + .06f * g) * (.86f + .16f * cl(.35f - n.x) + .05f * p.y); em = V{.42f, .22f, .16f} * powf(cl(n.y), 1.5f) + V{.05f, .02f, .015f} * cl(-n.x); al = .36f; f0 = {.075f, .05f, .05f}; n = norm(n + V{g - 1, noise(p.y * 40, p.x * 40) - .5f, 0} * .06f); }
        else if (m == BLUE) { F g = .95f + .08f * noise(p.x * 40, p.y * 40); alb = V{.022f, .045f, .42f} * g; al = .4f; }
        else if (m == GREY) { alb = {.42f, .42f, .50f}; al = .9f; f0 = {.0f, .0f, .0f}; }
        else if (m == WHITE) { alb = {.82f, .80f, .84f}; al = .3f; }
        if (m == ACRYL) {
            F c = fabsf(dot(n, d)), fr = .04f + .96f * powf(1 - c, 5); bool edge = fabsf(ln.z) < .75f;
            if (edge) { C = C + T * V{.05f, .85f, .85f} * .75f; T = T * V{.25f, .7f, .72f}; }
            if (r.f() < fr) { d = norm(d - n * (2 * dot(n, d))); o = p + n * .003f; spec = false; continue; }
            T = T * V{.30f, .80f, .84f}; C = C + T * V{.0f, .045f, .05f};
            int e2; F s = hit(p + d * .004f, d, 9, e2, -1, false, id); // through the plate
            if (s > 0 && e2 == id) { o = p + d * (s + .008f); } else o = p + d * .02f; continue;
        }
        C = C + T * em;
        F c = cl(-dot(n, d)); V fr = f0 + (V{1, 1, 1} - f0) * powf(1 - c, 5) * (1 - al * .6f);
        F ps = cl((fr.x + fr.y + fr.z) / 3 * 1.4f, .06f, .9f);
        for (int i = 0; i < 2; i++) { // both soft boxes, diffuse and glossy
            F a = 6.2831853f * r.f(), s = sqrtf(r.f()) * L[i].r; V lp = L[i].c + basis(L[i].n, {s * cosf(a), s * sinf(a), 0}); V w = lp - p; F D = len(w); w = w * (1 / D); F cn = dot(n, w), cm = -dot(L[i].n, w);
            if (cn <= 0 || cm <= 0) continue; int e; if (hit(p + n * .003f, w, D, e, -1, true) > 0) continue;
            C = C + T * alb * L[i].e * (cn * cm * L[i].r * L[i].r / (D * D));
        }
        if (r.f() < ps) { V hv = ggx(n, al * al, r); V nd = d - hv * (2 * dot(d, hv)); if (dot(nd, n) <= 0) return C; T = T * fr * (1 / ps); d = norm(nd); spec = true; }
        else { T = T * alb * (V{1, 1, 1} - fr) * (1 / (1 - ps)); d = cosdir(n, r); spec = false; }
        o = p + n * .003f;
        if (b > 2) { F k = cl(std::max(T.x, std::max(T.y, T.z)), .05f, .95f); if (r.f() > k) break; T = T * (1 / k); }
    }
    return C;
}
static void add(int type, V c, V h, F r, Mat m, M o = rot(0, 0), int id = 100) { Obj q{type, o, c, h, r, m, id, 0, {}, {}, {}}; q.R = len(h) + .02f; S.push_back(q); }
int main(int argc, char **v) {
    int W = atoi(v[2]), H = W * 2 / 3, N = atoi(v[3]); screen = load(v[4]); sheet = load(v[5]); bool bare = argc > 6;
    V eye{0, 4.0f, 15.5f}, look{.02f, 2.13f, 0}; F tn = tanf(.2175f); V base[3]; V sq[2]; M mm = rot(-.30f, -.03f); V mc{2.12f, 2.95f, -.2f}; auto at = [](M m, V c, V p) { return c + m.from(p); };
    const char *arrow = getenv("ARROW"); // how far the arrow reaches along its path, 0 to 1
    if (arrow) {
        eye = {0, 3.45f, 22}; look = {0, 2.02f, 0}; tn = .174f; catcher = true;
        V P[] = {{4.2f, .45f, 2.0f}, {2.75f, .45f, 2.45f}, {.9f, .47f, 2.75f}, {-.75f, .72f, 2.25f}, {-1.02f, 1.36f, 1.55f}, {.15f, 1.98f, 1.12f}, {1.68f, 2.27f, 1.05f}, {3.4f, 2.40f, 1.05f}};
        for (int k = 1; k < 6; k++) for (int i = 0; i < 14; i++) { F t = i / 14.f; V a = P[k - 1], b = P[k], c = P[k + 1], d = P[k + 2]; curve.push_back((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * (t * t) + (b * 3 - a - c * 3 + d) * (t * t * t)) * .5f); }
        curve.push_back(P[6]); along.push_back(0); for (size_t i = 1; i < curve.size(); i++) along.push_back(along.back() + len(curve[i] - curve[i - 1])); for (F &a : along) a /= along.back() ;
        reachS = atof(arrow); headS = .50f + .50f * ease((reachS - .34f) / .36f); size_t i = 0; while (i + 2 < curve.size() && along[i + 1] < reachS) i++; F h = (reachS - along[i]) / (along[i + 1] - along[i]); tipP = mix(curve[i], curve[i + 1], h);
        auto tang = [&](size_t j) { return norm(curve[std::min(j + 1, curve.size() - 1)] - curve[j ? j - 1 : 0]); }; tipT = norm(mix(tang(i), tang(i + 1), h));
        if (!bare) { Obj q{4, rot(0, 0), {.9f, 1.3f, 1.7f}, {}, 0, CORAL, 1, 3.2f, {}, {}, {}}; S.push_back(q); }
    } else {
    // Monitor
    add(3, mc, {2.5f, 1.62f, .17f}, .13f, NAVY, mm); S.back().cut = {0, .07f, .17f}; S.back().cuth = {2.28f, 1.36f, .07f};
    add(0, at(mm, mc, {0, .07f, .085f}), {2.27f, 1.35f, .02f}, .01f, SCREEN, mm);
    M sm = rot(-.30f, .20f); add(0, at(mm, mc, {0, -1.95f, -.28f}), {.52f, .85f, .09f}, .08f, NAVY, sm);
    M fm = rot(-.30f, 0); add(0, {mc.x + .02f, .09f, -.1f}, {1.15f, .09f, .72f}, .08f, NAVY, fm);
    // Scanner with a feed slot
    M sc = rot(.20f, 0); V s{-2.55f, .62f, .55f}; F top = .56f;
    add(3, s, {1.62f, top, .95f}, .17f, NAVY, sc); S.back().cut = {0, top, -.16f}; S.back().cuth = {1.28f, .42f, .40f};
    add(0, at(sc, s, {0, -.60f, 0}), {1.45f, .06f, .80f}, .05f, DARK, sc);
    add(0, at(sc, s, {-.18f, -.06f, .95f}), {1.05f, .055f, .03f}, .028f, GLOW, sc);
    add(1, at(sc, s, {1.22f, -.06f, .95f}), {.13f, .13f, .05f}, .03f, ORANGE, sc);
    const F lean = -.20f; M sh = rot(.20f, lean);
    add(0, at(sc, s, {0, 1.55f, -.80f}), {1.24f, 1.52f, .045f}, .04f, ACRYL, sh);
    for (int i = 0; i < 3; i++) { V k = at(sc, s, {-.05f + .05f * i, 0, .10f - .17f * i}); base[i] = k; if (!bare) add(0, k + sh.from({0, 1.28f + .20f * i, 0}), {1.06f, 1.42f, .006f}, .005f, PAPER, sh, 1 + i); }
    add(1, {-3.1f, 2.35f, -3.3f}, {2.55f, 2.55f, .10f}, .05f, BLUE); add(1, {4.9f, 4.3f, -4.0f}, {2.2f, 2.2f, .08f}, .04f, ACRYL);
    // Light pipe from the scanner to the monitor
    V a = at(sc, s, {1.60f, -.30f, .25f}), b = at(sc, s, {2.35f, -.42f, .75f}), c{.35f, .10f, 1.75f}, d{1.35f, .10f, .55f};
    for (int i = 0; i <= 28; i++) { F t = i / 28.f, u = 1 - t; curve.push_back(a * (u * u * u) + b * (3 * u * u * t) + c * (3 * u * t * t) + d * (t * t * t)); }
    for (V &p : curve) p.y = std::max(p.y, .10f);
    { Obj q{2, rot(0, 0), (a + d) * .5f, {}, .085f, GLOW, 100, 2.4f, {}, {}, {}}; S.push_back(q); }
    sq[0] = at(sc, s, {-1.23f, -.06f, .98f}); sq[1] = at(sc, s, {.87f, -.06f, .98f}); }
    V ld = norm(V{.35f, -.75f, -.55f}); L[0] = {{-4.6f, 9.5f, 6.8f}, ld, 2.3f, {8.0f, 7.2f, 5.9f}}; L[1] = {{9.f, 5.f, 3.5f}, norm(V{-.85f, -.35f, -.35f}), 1.8f, {2.2f, 1.3f, 2.6f}};
    if (arrow) { L[0].e = V{17.f, 14.5f, 12.f}; L[1].e = V{5.f, 3.f, 3.f}; }
    V fw = norm(look - eye), rt = norm(cross(fw, {0, 1, 0})), up = cross(rt, fw); 
    auto proj = [&](V p) { V q = p - eye; F z = dot(q, fw); printf("%.2f,%.2f ", (dot(q, rt) / z / tn / 1.5f + 1) * 300, (1 - dot(q, up) / z / tn) * 200); };
    if (!strcmp(v[1], "-")) {
        printf("screen "); for (V k : {V{-1, 1, 1}, V{1, 1, 1}, V{1, -1, 1}, V{-1, -1, 1}}) proj(at(mm, mc, {k.x * 2.27f, .07f + k.y * 1.35f, .105f}));
        for (int i = 0; i < 3; i++) { printf("\nsheet%d ", i); for (F yy : {2.70f + .20f * i, (F)(.56f / cosf(.20f))}) for (F xx : {-1.06f, 1.06f}) proj(base[i] + rot(.20f, -.20f).from({xx, yy, 0})); }
        printf("\ncable "); for (size_t i = 0; i < curve.size(); i += 2) proj(curve[i]);
        printf("\nstrip "); proj(sq[0]); proj(sq[1]); printf("\n"); return 0; }
    int T = std::max(1, (int)std::thread::hardware_concurrency() - 6);
    if (arrow && !bare) { grid.resize(GX * GY * GZ); std::vector<std::thread> w; for (int k = 0; k < T; k++) w.emplace_back([=] { for (int c = k; c < GZ; c += T) for (int b = 0; b < GY; b++) for (int a = 0; a < GX; a++) grid[(c * GY + b) * GX + a] = sdarrow({a * GS - 1.7f, b * GS - .2f, c * GS - .2f}); }); for (auto &t : w) t.join(); }
    F cr[4] = {0, 0, 1, 1}; if (getenv("CROP")) sscanf(getenv("CROP"), "%f,%f,%f,%f", cr, cr + 1, cr + 2, cr + 3);
    std::vector<F> out(W * H * 6); std::atomic<int> row{0}; std::vector<std::thread> th;
    for (int k = 0; k < T; k++) th.emplace_back([&] { for (int y; (y = row++) < H;) for (int x = 0; x < W; x++) { if (x < cr[0] * W || x > cr[2] * W || y < cr[1] * H || y > cr[3] * H) continue;
        Rng r{(uint64_t)(y * W + x + 1) * 0x9E3779B97F4A7C15ull | 1}; for (int i = 0; i < 6; i++) r.f(); V c{0, 0, 0}; F ids[3] = {0, 0, 0};
        for (int i = 0; i < N; i++) { F g = r.f() + r.f() - .5f, e = r.f() + r.f() - .5f; V d = norm(fw + rt * (((x + g) / W * 2 - 1) * tn * 1.5f) + up * ((1 - (y + e) / H * 2) * tn)); int f = 0; V q = trace(eye, d, r, &f); F mx = std::max(q.x, std::max(q.y, q.z)); if (mx > 6) q = q * (6 / mx); if (q.x == q.x && q.y == q.y && q.z == q.z) c = c + q; if (f >= 1 && f <= 3) ids[f - 1]++; }
        F *o = &out[(y * W + x) * 6]; o[0] = c.x / N; o[1] = c.y / N; o[2] = c.z / N; for (int i = 0; i < 3; i++) o[3 + i] = ids[i] / N; } });
    for (auto &t : th) t.join();
    FILE *f = fopen(v[1], "wb"); int sz[2] = {W, H}; fwrite(sz, 4, 2, f); fwrite(out.data(), 4, out.size(), f); fclose(f);
}
