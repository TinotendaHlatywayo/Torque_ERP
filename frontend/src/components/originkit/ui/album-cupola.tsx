/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client"
import { useEffect, useRef } from "react"
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react"

/*
 * AlbumCupola — a globe of photo prints that tumbles in its frame. Tap a
 * print and the camera flies through the near wall until that print, on the
 * far side, fills the view; tap it again (or the space around it) to pull
 * back out to the globe.
 *
 * Built after a 20 s screen recording (720 × 900, 30 fps) of an agency hero:
 * a grey page card (630 × 390 in the capture) with a sphere of rounded image
 * cards at its centre. The recording's pill button is left out here.
 *
 * Measured off the frames (the page card is the reference frame, 1200 × 750):
 *   globe diameter 0.77 of the card's height, centred · cards in latitude
 *   rings facing the centre, picture on both faces · 8 prints round the
 *   equator (~40° each, ~4° gaps), rings 30° apart · inside, the neighbour
 *   panels show from ~0.55 of the half-width and the row above from 0.57 of
 *   the half-height, which a 42° lens with the camera 0.35 R in front of the
 *   centre reproduces · the hero print settles at 0.63 of the width, lifted
 *   toward the camera with a little overshoot · a 3.9 s loop: ~1.4 s tumbling
 *   outside, a dive, ~1.4 s held inside, an eased pull-back that picks the
 *   spin up again.
 *
 * Deviations from the recording, for a component:
 * - Rings away from the equator hold only as many prints as fit along their
 *   pole-side edge, so flat prints never cut into each other (the recording's
 *   sphere packs them tighter and lets them collide near the poles).
 * - Grazing prints take the Background's tint rather than the recording's
 *   white studio, so on a dark page their edges stay crisp instead of glowing.
 * - The dive is eased in and out over 0.8 s (the recording's ~0.4 s snap reads
 *   as a jump without its motion blur), and the zoom runs on log distance so
 *   it never lurches at the end.
 *
 * Interaction, added on top of the recording (it is a canned loop):
 * - Drag spins the globe with inertia. Inside, drag looks round the walls and
 *   lets go onto the nearest print; ← / → step along the row; Esc backs out;
 *   Enter dives when the component has focus.
 * - Hovered prints lift toward you, the pointer carries a soft lamp across
 *   the glossy faces, and the hero takes a sheen as it lands.
 * - The recording's loop runs on its own (Autoplay) until you interact, and
 *   picks up again a few seconds after you stop.
 *
 * How it is built:
 * - One WebGL2 canvas. Every print is the same rounded slab (both faces and a
 *   thin edge), drawn in one instanced call; positions, crops and layers are a
 *   static instance buffer, and the few prints lifted off the shell (hero,
 *   hover) go up as a small uniform array, so nothing per print is uploaded
 *   per frame however many prints there are. Each face carries an antialiased
 *   bevel line along its border, so edges read sharp on any background.
 * - Pictures live in a 1024 × 640 texture array (768 × 480 above 12
 *   pictures), painted a few per frame at mount so nothing stalls. The hero's
 *   full-resolution copy is uploaded only once the view inside has settled,
 *   never during a move.
 * - The near wall the camera flies through fades out in a second, blended
 *   pass instead of flashing across the frame.
 * - Pictures are stored stretched and cropped in the shader on their own
 *   aspect, so Y Offset re-frames live without re-uploading.
 * - Placeholder prints (no Images set) are painted procedurally on a 2D
 *   canvas; nothing photographic ships in the file.
 * - Vsync-locked 60 fps while it moves; parks when everything settles (Spin
 *   Speed 0 or inside), off screen and in hidden tabs; nothing is allocated
 *   per frame; the resolution steps down on a slow GPU and back up. Context
 *   loss rebuilds everything.
 */

// ---------------------------------------------------------------- constants

const REF_W = 1200
const REF_H = 750
const REF_ASPECT = REF_W / REF_H
const MAX_DPR = 2
const PIXEL_CAP = 2.6e6
const GLOBE_FILL = 0.77 // globe diameter, share of the frame height at Scale 100
const CARD_FILL = 0.9 // card share of its slot round the equator (the rest is gap)
const MIN_GAP = 0.03 // radii: the least gap between prints, whatever Card Width says
const CARD_ASPECT = 1.6 // print shape at Card Width / Height 100
const HOVER_LIFT = 0.07 // radii a hovered print rises at Hover Pop 5
const MAX_LAYERS = 24
const HERO_MAX = 2048 // longest side of the hero's own texture
const ART_COUNT = 12
const PAINT_BUDGET = 6 // ms of placeholder / picture painting per frame
const USER_PAUSE = 6000 // ms after the last touch before Autoplay picks up again
const MAX_LIFTS = 8 // prints lifted at once (hero, hover and those easing back), sent as uniforms

// ---------------------------------------------------------------- types

type ImageItem = string | { src?: string; srcSet?: string; alt?: string } | { image?: unknown; offsetY?: number } | { src: string; name?: string; price?: string; slug?: string }

export interface AlbumCupolaProps {
    /** Pictures on the prints; empty uses built-in placeholder prints. */
    images?: ImageItem[]
    background?: string
    /** Prints round the equator; the rings above and below follow from it. */
    cards?: number
    /** How big the globe draws in its frame (100 = the reference). */
    scale?: number
    cardWidth?: number
    cardHeight?: number
    radius?: number
    placement?: Partial<typeof DEFAULT_PLACEMENT>
    response?: Partial<typeof DEFAULT_RESPONSE>
    motion?: Partial<typeof DEFAULT_MOTION>
    advanced?: Partial<typeof DEFAULT_ADVANCED>
    style?: CSSProperties
}

// ---------------------------------------------------------------- defaults

const DEFAULT_PLACEMENT = { x: 0, y: 0, angle: 0, tilt: 0 }
const DEFAULT_RESPONSE = { drag: true, hover: 5, lamp: 5 }
const DEFAULT_MOTION = { speed: 5, autoplay: true, dwell: 1.5 }
const DEFAULT_ADVANCED = {
    lens: 42,
    insideDepth: 35,
    heroSize: 63,
    thickness: 1,
    bevel: 60,
    gloss: 50,
    fresnel: 60,
    sheen: 60,
    dive: 0.8,
    pullBack: 1.2,
    rest: 2,
}
const DEFAULTS = {
    background: "#000000",
    cards: 20,
    scale: 100,
    cardWidth: 100,
    cardHeight: 100,
    radius: 8,
}

// ---------------------------------------------------------------- helpers

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const num = (v: unknown, fb: number) => (typeof v === "number" && isFinite(v) ? v : fb)
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)
const easeInOut = (t: number) => {
    const x = clamp(t, 0, 1)
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function resolveRGB(el: HTMLElement, c: string, fb: [number, number, number]): [number, number, number] {
    const prev = el.style.color
    el.style.color = ""
    el.style.color = c
    const out = getComputedStyle(el).color
    el.style.color = prev
    const m = out.match(/[\d.]+/g)
    if (!m || m.length < 3) return fb
    return [+m[0] / 255, +m[1] / 255, +m[2] / 255]
}

/** A picture from either shape the Images array has held: a bare image, or `{ image, offsetY }`. */
function imageOf(item: unknown): string {
    if (!item) return ""
    if (typeof item === "string") return item
    if (typeof item === "object") {
        const o = item as { src?: unknown; image?: unknown }
        if (typeof o.src === "string") return o.src
        if ("image" in o) return imageOf(o.image)
    }
    return ""
}
/** Extract display name from an image item, if it has one. */
function nameOf(item: unknown): string | undefined {
    if (item && typeof item === "object") {
        const o = item as { name?: unknown }
        return typeof o.name === "string" ? o.name : undefined
    }
    return undefined
}

/** Extract price label from an image item, if it has one. */
function priceOf(item: unknown): string | undefined {
    if (item && typeof item === "object") {
        const o = item as { price?: unknown }
        return typeof o.price === "string" ? o.price : undefined
    }
    return undefined
}

/** Extract product slug from an image item, if it has one. */
function slugOf(item: unknown): string | undefined {
    if (item && typeof item === "object") {
        const o = item as { slug?: unknown }
        return typeof o.slug === "string" ? o.slug : undefined
    }
    return undefined
}

function offsetOf(item: unknown): number {
    if (item && typeof item === "object" && "offsetY" in item) return clamp(num((item as { offsetY?: unknown }).offsetY, 0), -250, 250)
    return 0
}

// quaternions as [x, y, z, w]
type Quat = Float64Array
function qMul(a: Quat, b: Quat, out: Quat) {
    const ax = a[0], ay = a[1], az = a[2], aw = a[3]
    const bx = b[0], by = b[1], bz = b[2], bw = b[3]
    out[0] = aw * bx + ax * bw + ay * bz - az * by
    out[1] = aw * by - ax * bz + ay * bw + az * bx
    out[2] = aw * bz + ax * by - ay * bx + az * bw
    out[3] = aw * bw - ax * bx - ay * by - az * bz
    return out
}
function qAxis(x: number, y: number, z: number, ang: number, out: Quat) {
    const l = Math.hypot(x, y, z) || 1
    const s = Math.sin(ang / 2) / l
    out[0] = x * s
    out[1] = y * s
    out[2] = z * s
    out[3] = Math.cos(ang / 2)
    return out
}
function qNorm(q: Quat) {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1
    for (let i = 0; i < 4; i++) q[i] /= l
}
function qSlerp(a: Quat, b: Quat, t: number, out: Quat) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
    const s = d < 0 ? -1 : 1
    d *= s
    let ka: number
    let kb: number
    if (d > 0.9995) {
        ka = 1 - t
        kb = t
    } else {
        const th = Math.acos(d)
        const sn = Math.sin(th)
        ka = Math.sin((1 - t) * th) / sn
        kb = Math.sin(t * th) / sn
    }
    for (let i = 0; i < 4; i++) out[i] = a[i] * ka + b[i] * kb * s
    qNorm(out)
    return out
}
/** Column-major 3 × 3 rotation from a quaternion. */
function qMat(q: Quat, m: Float32Array | Float64Array) {
    const x = q[0], y = q[1], z = q[2], w = q[3]
    m[0] = 1 - 2 * (y * y + z * z)
    m[1] = 2 * (x * y + z * w)
    m[2] = 2 * (x * z - y * w)
    m[3] = 2 * (x * y - z * w)
    m[4] = 1 - 2 * (x * x + z * z)
    m[5] = 2 * (y * z + x * w)
    m[6] = 2 * (x * z + y * w)
    m[7] = 2 * (y * z - x * w)
    m[8] = 1 - 2 * (x * x + y * y)
}
/** Quaternion from a column-major 3 × 3 rotation. */
function matQ(m: Float64Array, out: Quat) {
    const tr = m[0] + m[4] + m[8]
    if (tr > 0) {
        const s = Math.sqrt(tr + 1) * 2
        out[3] = s / 4
        out[0] = (m[5] - m[7]) / s
        out[1] = (m[6] - m[2]) / s
        out[2] = (m[1] - m[3]) / s
    } else if (m[0] > m[4] && m[0] > m[8]) {
        const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2
        out[3] = (m[5] - m[7]) / s
        out[0] = s / 4
        out[1] = (m[3] + m[1]) / s
        out[2] = (m[6] + m[2]) / s
    } else if (m[4] > m[8]) {
        const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2
        out[3] = (m[6] - m[2]) / s
        out[0] = (m[3] + m[1]) / s
        out[1] = s / 4
        out[2] = (m[7] + m[5]) / s
    } else {
        const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2
        out[3] = (m[1] - m[3]) / s
        out[0] = (m[6] + m[2]) / s
        out[1] = (m[7] + m[5]) / s
        out[2] = s / 4
    }
    qNorm(out)
    return out
}

// ---------------------------------------------------------------- layout

type Layout = {
    n: number
    dir: Float32Array // centre direction per card (unit, globe space)
    up: Float32Array // card up (toward north) per card
    ring: Int32Array // ring index per card
    ringStart: Int32Array
    ringCount: Int32Array
    lat: Float32Array
    w: number // card chord width, radii
    h: number
}

/**
 * Rings of flat prints from the equator out, each placed so its prints clear
 * the ring below, and holding only as many prints as fit along its pole-side
 * edge (where a ring is narrowest). A last print caps a pole only if it fits.
 */
function buildLayout(cols: number, cw: number, ch: number): Layout {
    const slot = (2 * Math.PI) / cols
    const aw = slot * CARD_FILL * (cw / 100)
    const ah = ((slot * CARD_FILL) / CARD_ASPECT) * (ch / 100)
    const w = 2 * Math.sin(aw / 2)
    const h = 2 * Math.sin(ah / 2)
    const g = Math.max(MIN_GAP, 2 * Math.sin((slot * (1 - CARD_FILL)) / 2))
    const rEdge = Math.sqrt(1 + (h * h) / 4) // centre of a print's edge, from the globe's centre
    const rCorner = Math.sqrt(1 + (h * h) / 4 + (w * w) / 4)
    // highest latitude the print centred at φ reaches (its top edge's centre)
    const top = (la: number) => Math.asin(clamp((Math.sin(la) + (Math.cos(la) * h) / 2) / rEdge, -1, 1))
    // lowest latitude it reaches (its bottom corners dip below the edge's centre)
    const bottom = (la: number) => {
        const y = Math.sin(la) - (Math.cos(la) * h) / 2
        return Math.asin(clamp(y / (y >= 0 ? rCorner : rEdge), -1, 1))
    }
    const fit = (la: number) => {
        const rho = Math.cos(la) - (Math.sin(la) * h) / 2 // pole-side edge, from the axis
        if (rho <= 1e-3) return 0
        return Math.floor((2 * Math.PI) / (2 * Math.atan((w / 2 + g / 2) / rho)) + 1e-6)
    }
    const lats = [0]
    const counts = [Math.max(1, fit(0))]
    for (;;) {
        const prev = lats[lats.length - 1]
        const need = top(prev) + g
        let la = prev + ah * 0.5
        while (la < Math.PI / 2 && bottom(la) < need) la += 0.002
        const n = la < Math.PI / 2 ? fit(la) : 0
        if (n >= 2) {
            lats.push(la)
            counts.push(n)
            continue
        }
        // a single print on the pole, if its corners clear the last ring
        if (Math.asin(1 / rCorner) >= need) {
            lats.push(Math.PI / 2)
            counts.push(1)
        }
        break
    }
    // mirror into the southern hemisphere
    const all: number[] = []
    const cnt: number[] = []
    for (let k = lats.length - 1; k > 0; k--) {
        all.push(-lats[k])
        cnt.push(counts[k])
    }
    for (let k = 0; k < lats.length; k++) {
        all.push(lats[k])
        cnt.push(counts[k])
    }
    const n = cnt.reduce((a, b) => a + b, 0)
    const dir = new Float32Array(n * 3)
    const up = new Float32Array(n * 3)
    const ring = new Int32Array(n)
    const ringStart = new Int32Array(all.length)
    const ringCount = new Int32Array(all.length)
    const lat = new Float32Array(n)
    let i = 0
    all.forEach((la, r) => {
        ringStart[r] = i
        ringCount[r] = cnt[r]
        // alternate rings sit half a slot round, like bricks
        const off = (r % 2) * (Math.PI / cnt[r])
        for (let j = 0; j < cnt[r]; j++, i++) {
            const lo = off + (j * 2 * Math.PI) / cnt[r]
            const cl = Math.cos(la)
            const sl = Math.sin(la)
            dir[i * 3] = cl * Math.sin(lo)
            dir[i * 3 + 1] = sl
            dir[i * 3 + 2] = cl * Math.cos(lo)
            up[i * 3] = -sl * Math.sin(lo)
            up[i * 3 + 1] = cl
            up[i * 3 + 2] = -sl * Math.cos(lo)
            ring[i] = r
            lat[i] = la
        }
    })
    return { n, dir, up, ring, ringStart, ringCount, lat, w, h }
}

/** Corner subdivisions the slab can draw at: subsets of one 6-segment outline. */
const SLAB_LODS = [1, 2, 3, 6]

/**
 * One rounded slab in card space: x across, y up, z out of the globe, indexed
 * so shared corners are transformed once. Per vertex: position (3), normal
 * (3), face (0 outer, 1 inner, 2 edge). Every triangle winds counter-clockwise
 * seen from outside its face, so back-face culling drops the hidden face of
 * each print.
 *
 * The indices hold one range per entry of SLAB_LODS, each using every n-th
 * point of the corner arcs: hundreds of small prints draw their few-pixel
 * corners with 1–3 segments, and only what is large on screen gets all 6.
 */
function buildSlab(w: number, h: number, r: number, t: number): { verts: Float32Array; idx: Uint16Array; lods: number[] } {
    const SEG = 6
    const rr = Math.min(r, w / 2, h / 2)
    const pts: number[] = []
    const cs = [
        [w / 2 - rr, h / 2 - rr, 0],
        [-(w / 2 - rr), h / 2 - rr, Math.PI / 2],
        [-(w / 2 - rr), -(h / 2 - rr), Math.PI],
        [w / 2 - rr, -(h / 2 - rr), (3 * Math.PI) / 2],
    ]
    for (const [cx, cy, a0] of cs) {
        for (let s = 0; s <= SEG; s++) {
            const a = a0 + (s / SEG) * (Math.PI / 2)
            pts.push(cx + rr * Math.cos(a), cy + rr * Math.sin(a), Math.cos(a), Math.sin(a))
        }
    }
    const m = pts.length / 4
    const z = t / 2
    const v: number[] = []
    const put = (x: number, y: number, zz: number, nx: number, ny: number, nz: number, f: number) => {
        v.push(x, y, zz, nx, ny, nz, f)
        return v.length / 7 - 1
    }
    // caps: a centre and the outline each; then the edge, two per outline point
    const fc = put(0, 0, z, 0, 0, 1, 0)
    for (let k = 0; k < m; k++) put(pts[k * 4], pts[k * 4 + 1], z, 0, 0, 1, 0)
    const bc = put(0, 0, -z, 0, 0, -1, 1)
    for (let k = 0; k < m; k++) put(pts[k * 4], pts[k * 4 + 1], -z, 0, 0, -1, 1)
    const e = v.length / 7
    for (let k = 0; k < m; k++) {
        put(pts[k * 4], pts[k * 4 + 1], z, pts[k * 4 + 2], pts[k * 4 + 3], 0, 2)
        put(pts[k * 4], pts[k * 4 + 1], -z, pts[k * 4 + 2], pts[k * 4 + 3], 0, 2)
    }
    const ix: number[] = []
    const lods: number[] = [] // start, count per LOD
    for (const seg of SLAB_LODS) {
        const P: number[] = []
        for (let c = 0; c < 4; c++) for (let s = 0; s <= SEG; s += SEG / seg) P.push(c * (SEG + 1) + s)
        const start = ix.length
        for (let j = 0; j < P.length; j++) {
            const k = P[j]
            const k1 = P[(j + 1) % P.length]
            ix.push(fc, fc + 1 + k, fc + 1 + k1)
            ix.push(bc, bc + 1 + k1, bc + 1 + k)
            if (t > 0) {
                const a = e + k * 2
                const b = e + k1 * 2
                ix.push(a, a + 1, b, b, a + 1, b + 1)
            }
        }
        lods.push(start, ix.length - start)
    }
    return { verts: new Float32Array(v), idx: new Uint16Array(ix), lods }
}

// ---------------------------------------------------------------- placeholder prints

function rng(seed: number) {
    let s = seed >>> 0
    return () => {
        s = (s + 0x6d2b79f5) >>> 0
        let t = s
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

/**
 * Studio-style placeholder prints in the recording's palette — chrome, molten
 * orange, neon green, violet, black, peach — painted at any size from the same
 * seed, so the hero's full-resolution copy matches its thumbnail.
 */
function paintArt(c: CanvasRenderingContext2D, k: number, W: number, H: number) {
    const R = rng(1013 + k * 7919)
    const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
        const g = c.createLinearGradient(x0 * W, y0 * H, x1 * W, y1 * H)
        for (const [o, col] of stops) g.addColorStop(o, col)
        return g
    }
    const glow = (x: number, y: number, r: number, col: string, a = 1) => {
        const g = c.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * W)
        g.addColorStop(0, col)
        g.addColorStop(1, "rgba(0,0,0,0)")
        c.globalAlpha = a
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        c.globalAlpha = 1
    }
    const rrect = (x: number, y: number, w: number, h: number, r: number) => {
        c.beginPath()
        c.roundRect(x * W, y * H, w * W, h * H, r * W)
    }
    c.save()
    c.globalCompositeOperation = "source-over"
    switch (k % ART_COUNT) {
        case 0: {
            // ember: molten light curling out of the dark
            c.fillStyle = lin(0, 0, 1, 1, [[0, "#1d120c"], [1, "#2c1a10"]])
            c.fillRect(0, 0, W, H)
            c.globalCompositeOperation = "lighter"
            glow(0.55, 0.55, 0.32, "rgba(255,110,30,0.9)")
            glow(0.5, 0.6, 0.12, "rgba(255,210,120,0.9)")
            for (let i = 0; i < 26; i++) {
                c.strokeStyle = `rgba(255,${120 + R() * 90 | 0},${40 + R() * 40 | 0},${0.15 + R() * 0.35})`
                c.lineWidth = (0.002 + R() * 0.01) * W
                c.beginPath()
                const x = 0.5 + (R() - 0.5) * 0.3
                c.moveTo(x * W, 0.62 * H)
                c.bezierCurveTo((x + (R() - 0.5) * 0.5) * W, (0.4 - R() * 0.3) * H, (x + (R() - 0.5) * 0.6) * W, (0.3 - R() * 0.2) * H, (x + (R() - 0.5) * 0.8) * W, R() * 0.2 * H)
                c.stroke()
            }
            break
        }
        case 1: {
            // chrome coupe on a studio sweep, tail light burning
            c.fillStyle = lin(0, 0, 0, 1, [[0, "#ececee"], [0.62, "#d9dadd"], [1, "#c3c4c8"]])
            c.fillRect(0, 0, W, H)
            glow(0.5, 0.8, 0.45, "rgba(0,0,0,0.18)")
            rrect(0.12, 0.42, 0.76, 0.22, 0.1)
            c.fillStyle = lin(0, 0.42, 0, 0.64, [[0, "#ffffff"], [0.3, "#c9ccd2"], [0.55, "#6f747c"], [0.75, "#e3e6ea"], [1, "#4a4e55"]])
            c.fill()
            rrect(0.3, 0.35, 0.36, 0.12, 0.06)
            c.fillStyle = lin(0, 0.35, 0, 0.47, [[0, "#3a3e45"], [1, "#16181c"]])
            c.fill()
            c.fillStyle = "#141518"
            for (const x of [0.27, 0.72]) {
                c.beginPath()
                c.arc(x * W, 0.64 * H, 0.055 * W, 0, Math.PI * 2)
                c.fill()
            }
            c.globalCompositeOperation = "lighter"
            glow(0.86, 0.5, 0.08, "rgba(255,90,20,0.95)")
            rrect(0.78, 0.48, 0.1, 0.025, 0.012)
            c.fillStyle = "rgba(255,170,90,0.95)"
            c.fill()
            break
        }
        case 2: {
            // neon green behind a dark figure
            c.fillStyle = lin(0, 0, 1, 1, [[0, "#2a2d2c"], [1, "#3f4342"]])
            c.fillRect(0, 0, W, H)
            c.globalCompositeOperation = "lighter"
            glow(0.62, 0.62, 0.38, "rgba(44,245,154,0.85)")
            glow(0.7, 0.7, 0.14, "rgba(190,255,220,0.8)")
            c.globalCompositeOperation = "source-over"
            const g = c.createRadialGradient(0.42 * W, 0.5 * H, 0.05 * W, 0.42 * W, 0.5 * H, 0.24 * W)
            g.addColorStop(0, "rgba(14,16,15,1)")
            g.addColorStop(0.8, "rgba(14,16,15,0.95)")
            g.addColorStop(1, "rgba(14,16,15,0)")
            c.fillStyle = g
            c.fillRect(0, 0, W, H)
            break
        }
        case 3: {
            // violet light bar over silver, speaker grille
            c.fillStyle = lin(0, 0, 1, 1, [[0, "#e2e4e9"], [1, "#b6b9c1"]])
            c.fillRect(0, 0, W, H)
            c.save()
            c.translate(0.45 * W, 0.42 * H)
            c.rotate(-0.32)
            c.globalCompositeOperation = "lighter"
            c.shadowColor = "rgba(123,92,255,0.9)"
            c.shadowBlur = 0.06 * W
            c.fillStyle = "rgba(123,92,255,0.85)"
            c.fillRect(-0.4 * W, -0.035 * H, 0.8 * W, 0.07 * H)
            c.shadowBlur = 0
            c.fillStyle = "rgba(235,228,255,0.9)"
            c.fillRect(-0.38 * W, -0.008 * H, 0.76 * W, 0.016 * H)
            c.restore()
            for (let i = 0; i < 3; i++) {
                const x = (0.62 + i * 0.1) * W
                const y = 0.72 * H
                c.fillStyle = lin(0, 0.66, 0, 0.78, [[0, "#9a9ea6"], [1, "#2c2f34"]])
                c.beginPath()
                c.arc(x, y, 0.04 * W, 0, Math.PI * 2)
                c.fill()
                c.fillStyle = "#1a1c20"
                c.beginPath()
                c.arc(x, y, 0.028 * W, 0, Math.PI * 2)
                c.fill()
            }
            break
        }
        case 4: {
            // black slab with a raking highlight
            c.fillStyle = "#0e0e10"
            c.fillRect(0, 0, W, H)
            c.fillStyle = lin(0, 0, 1, 1, [[0.2, "rgba(255,255,255,0)"], [0.48, "rgba(255,255,255,0.12)"], [0.52, "rgba(255,255,255,0.02)"], [0.8, "rgba(255,255,255,0)"]])
            c.fillRect(0, 0, W, H)
            c.strokeStyle = "rgba(255,255,255,0.55)"
            c.lineWidth = 0.003 * W
            c.beginPath()
            c.moveTo(0.18 * W, 0.86 * H)
            c.lineTo(0.86 * W, 0.18 * H)
            c.stroke()
            break
        }
        case 5: {
            // peach portrait light
            c.fillStyle = lin(0, 0, 1, 0, [[0, "#f3dccd"], [1, "#d8b19d"]])
            c.fillRect(0, 0, W, H)
            const g = c.createRadialGradient(0.46 * W, 0.46 * H, 0.02 * W, 0.46 * W, 0.5 * H, 0.26 * W)
            g.addColorStop(0, "rgba(176,128,108,0.75)")
            g.addColorStop(1, "rgba(176,128,108,0)")
            c.fillStyle = g
            c.fillRect(0, 0, W, H)
            glow(0.38, 0.36, 0.12, "rgba(255,248,240,0.7)")
            break
        }
        case 6: {
            // smoke wisps
            c.fillStyle = "#141414"
            c.fillRect(0, 0, W, H)
            glow(0.3, 0.7, 0.3, "rgba(150,70,40,0.35)")
            for (let i = 0; i < 60; i++) {
                c.strokeStyle = `rgba(235,230,225,${0.02 + R() * 0.07})`
                c.lineWidth = (0.003 + R() * 0.02) * W
                c.beginPath()
                const y = 0.3 + R() * 0.5
                c.moveTo(0.1 * W, y * H)
                c.bezierCurveTo((0.3 + R() * 0.2) * W, (y - 0.3 * R()) * H, (0.5 + R() * 0.2) * W, (y + 0.3 * R()) * H, (0.8 + R() * 0.2) * W, (y - 0.2 + 0.4 * R()) * H)
                c.stroke()
            }
            break
        }
        case 7: {
            // white controller with glowing orange keys
            c.fillStyle = lin(0, 0, 0, 1, [[0, "#f5f5f3"], [1, "#e1e1df"]])
            c.fillRect(0, 0, W, H)
            glow(0.5, 0.75, 0.4, "rgba(0,0,0,0.12)")
            rrect(0.14, 0.3, 0.72, 0.4, 0.04)
            c.fillStyle = lin(0, 0.3, 0, 0.7, [[0, "#f0f0ee"], [1, "#c9c9c7"]])
            c.fill()
            for (let r = 0; r < 3; r++)
                for (let q = 0; q < 5; q++) {
                    rrect(0.4 + q * 0.085, 0.36 + r * 0.105, 0.065, 0.08, 0.015)
                    c.fillStyle = lin(0, 0.36 + r * 0.105, 0, 0.44 + r * 0.105, [[0, "#ffb26a"], [1, "#ff7a1a"]])
                    c.fill()
                }
            c.globalCompositeOperation = "lighter"
            glow(0.6, 0.47, 0.22, "rgba(255,120,30,0.35)")
            c.globalCompositeOperation = "source-over"
            rrect(0.2, 0.4, 0.14, 0.2, 0.03)
            c.fillStyle = "#3a3c40"
            c.fill()
            break
        }
        case 8: {
            // teal mist with fine currents
            c.fillStyle = lin(0, 0, 1, 1, [[0, "#2b625d"], [0.6, "#6fa79c"], [1, "#b5dbd0"]])
            c.fillRect(0, 0, W, H)
            for (let i = 0; i < 40; i++) {
                c.strokeStyle = `rgba(255,255,255,${0.04 + R() * 0.12})`
                c.lineWidth = 0.0025 * W
                c.beginPath()
                const y = R()
                c.moveTo(0, y * H)
                c.bezierCurveTo(0.3 * W, (y + (R() - 0.5) * 0.3) * H, 0.7 * W, (y + (R() - 0.5) * 0.3) * H, W, (y + (R() - 0.5) * 0.2) * H)
                c.stroke()
            }
            glow(0.36, 0.55, 0.2, "rgba(20,40,38,0.75)")
            break
        }
        case 9: {
            // chrome orb in a white studio
            c.fillStyle = lin(0, 0, 0, 1, [[0, "#f4f4f4"], [0.65, "#e6e6e6"], [1, "#d2d2d2"]])
            c.fillRect(0, 0, W, H)
            c.save()
            c.scale(1, 0.25)
            glow(0.52, 0.8 * 4, 0.2, "rgba(0,0,0,0.35)")
            c.restore()
            const g = c.createRadialGradient(0.46 * W, 0.36 * H, 0.01 * W, 0.5 * W, 0.48 * H, 0.17 * W)
            g.addColorStop(0, "#ffffff")
            g.addColorStop(0.35, "#b9bcc2")
            g.addColorStop(0.7, "#4b4f57")
            g.addColorStop(0.9, "#9aa0a8")
            g.addColorStop(1, "#d8dbe0")
            c.fillStyle = g
            c.beginPath()
            c.arc(0.5 * W, 0.48 * H, 0.17 * W, 0, Math.PI * 2)
            c.fill()
            break
        }
        case 10: {
            // concentric hairlines and an orange point
            c.fillStyle = lin(0, 0, 1, 1, [[0, "#ebebeb"], [1, "#d6d6d6"]])
            c.fillRect(0, 0, W, H)
            c.strokeStyle = "rgba(60,60,60,0.35)"
            c.lineWidth = 0.002 * W
            for (let i = 1; i < 14; i++) {
                c.beginPath()
                c.arc(0.6 * W, 0.5 * H, i * 0.035 * W, 0, Math.PI * 2)
                c.stroke()
            }
            c.globalCompositeOperation = "lighter"
            glow(0.6, 0.5, 0.06, "rgba(255,120,30,0.9)")
            break
        }
        default: {
            // dusk horizon
            c.fillStyle = lin(0, 0, 0, 1, [[0, "#2a2048"], [0.55, "#b9533b"], [0.75, "#f0a45b"], [1, "#f6d5a4"]])
            c.fillRect(0, 0, W, H)
            c.globalCompositeOperation = "lighter"
            glow(0.62, 0.66, 0.16, "rgba(255,220,170,0.9)")
            c.globalCompositeOperation = "source-over"
            c.fillStyle = "#1b1426"
            c.beginPath()
            c.moveTo(0, H)
            for (let i = 0; i <= 10; i++) c.lineTo((i / 10) * W, (0.74 + Math.sin(i * 1.7 + 1) * 0.04 + R() * 0.03) * H)
            c.lineTo(W, H)
            c.fill()
        }
    }
    c.restore()
}

// ---------------------------------------------------------------- shaders

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in float aFace;
layout(location=3) in vec3 iDir;
layout(location=4) in vec3 iUp;
layout(location=5) in vec4 iCrop;
layout(location=6) in float iLayer;
uniform mat3 uR;
uniform float uDist;
uniform mat4 uProj;
uniform mat2 uPostM;
uniform vec2 uPostT;
uniform vec2 uCard;
uniform vec2 uLift[8]; // (print, lift) for the few prints off the shell; the rest sit on it
uniform int uPass;
uniform int uHeroId;
uniform int uSel; // 0: every print · 1: all but the hero · 2: the hero alone
out vec3 vPos;
out vec3 vN;
out vec2 vUv;
out vec2 vLoc;
out vec2 vCardP;
flat out float vFace;
flat out float vLayer;
flat out int vId;
void main() {
    vec3 n = iDir;
    vec3 up = iUp;
    vec3 rt = cross(up, n);
    float lift = 0.0;
    for (int k = 0; k < 8; k++) if (int(uLift[k].x) == gl_InstanceID) lift += uLift[k].y;
    vec3 g = n * (1.0 + lift) + rt * aPos.x + up * aPos.y + n * aPos.z;
    vec3 v = uR * g;
    v.z -= uDist;
    vN = uR * (rt * aNrm.x + up * aNrm.y + n * aNrm.z);
    vPos = v;
    // the inner face reads unmirrored from inside, the outer from outside
    float u = aPos.x / uCard.x;
    u = (aFace > 0.5 && aFace < 1.5) ? 0.5 - u : 0.5 + u;
    vec2 loc = vec2(u, 0.5 - aPos.y / uCard.y);
    vLoc = loc;
    vCardP = aPos.xy;
    vUv = iCrop.xy + loc * iCrop.zw;
    vFace = aFace;
    vLayer = iLayer;
    vId = gl_InstanceID;
    vec4 c = uProj * vec4(v, 1.0);
    c.xy = uPostM * c.xy + uPostT * c.w;
    bool hero = gl_InstanceID == uHeroId;
    if ((uSel == 1 && hero) || (uSel == 2 && !hero)) c = vec4(0.0, 0.0, 2.0, 1.0);
    // the blended near-wall pass only rasterises prints that can be near the camera;
    // the rest are dropped here rather than shaded and discarded pixel by pixel
    if (uPass == 1) {
        vec3 cc = uR * (n * (1.0 + lift));
        cc.z -= uDist;
        if (gl_InstanceID == uHeroId || length(cc) > 0.8 + 0.5 * length(uCard)) c = vec4(0.0, 0.0, 2.0, 1.0);
    }
    gl_Position = c;
}`

const FS = `#version 300 es
precision highp float;
precision highp int; // uPass / uHeroId are shared with the vertex stage; precisions must match
precision highp sampler2DArray;
in vec3 vPos;
in vec3 vN;
in vec2 vUv;
in vec2 vLoc;
in vec2 vCardP;
flat in float vFace;
flat in float vLayer;
flat in int vId;
uniform sampler2DArray uTex;
uniform sampler2D uHero;
uniform int uHeroId;
uniform float uHeroReady;
uniform int uPass;   // 0: solid prints · 1: the near wall, blended
uniform vec2 uCard;
uniform vec2 uEdge;  // corner radius (card units), bevel strength
uniform vec3 uEnv;   // the Background, which grazing prints reflect
uniform vec4 uLook;  // gloss, grazing tint, sheen position, sheen amount
uniform vec4 uLamp;  // view-space position, strength
uniform float uFar;  // dimming of the far wall's inner faces, seen from outside
out vec4 o;
void main() {
    // the near wall the camera flies through fades out (whole prints, never the hero)
    float near = vId == uHeroId ? 1.0 : smoothstep(0.25, 0.8, length(vPos));
    if (uPass == 0) {
        if (near < 0.999) discard;
    } else if (near >= 0.999 || near < 0.004) discard;
    vec3 N = normalize(vN);
    vec3 V = normalize(-vPos);
    bool back = dot(N, V) < 0.0;
    if (back) N = -N;
    vec3 col;
    bool hero = vId == uHeroId;
    if (vFace > 1.5) {
        // the print's thin edge
        col = vec3(0.6, 0.6, 0.62) * (0.7 + 0.3 * max(N.y, 0.0));
    } else {
        col = (hero && uHeroReady > 0.5) ? texture(uHero, vUv).rgb : texture(uTex, vec3(vUv, vLayer)).rgb;
        // a 1.5 px bevel along the border, antialiased in screen space, so edges stay sharp on any ground
        vec2 q = abs(vCardP) - (uCard * 0.5 - uEdge.x);
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uEdge.x;
        float px = max(fwidth(d), 1e-6);
        float rim = 1.0 - smoothstep(px * 0.6, px * 1.9, -d);
        col = mix(col, min(col * 1.2 + 0.14, vec3(1.0)), rim * uEdge.y);
        // from outside, the far wall seen through the gaps sits back a step
        if (vFace > 0.5 && !hero) col *= 1.0 - uFar;
    }
    // studio key from above-left; prints stay close to their own colour
    col *= 0.9 + 0.12 * max(dot(N, normalize(vec3(-0.25, 0.85, 0.45))), 0.0);
    // grazing prints reflect their surroundings: the Background, lifted a little
    float f = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    col = mix(col, mix(uEnv, vec3(1.0), 0.3), f * uLook.y);
    // a softbox overhead, seen in the gloss
    vec3 Rf = reflect(-V, N);
    col += smoothstep(0.8, 0.97, dot(Rf, normalize(vec3(0.0, 0.9, 0.43)))) * uLook.x * 0.16;
    // the pointer's lamp
    if (uLamp.w > 0.001) {
        vec3 L = uLamp.xyz - vPos;
        float d2 = dot(L, L);
        L *= inversesqrt(d2);
        float sp = pow(max(dot(N, normalize(L + V)), 0.0), 70.0);
        col += uLamp.w * (sp * 0.32 + 0.05 * max(dot(N, L), 0.0)) / (1.0 + d2 * 2.5);
    }
    // the hero's landing sheen
    if (hero && vFace > 0.5 && vFace < 1.5 && uLook.w > 0.0) {
        float s = vLoc.x * 0.8 + vLoc.y * 0.45 - uLook.z;
        col += exp(-s * s * 80.0) * uLook.w;
    }
    col = min(col, vec3(1.0));
    o = uPass == 0 ? vec4(col, 1.0) : vec4(col * near, near);
}`

// ---------------------------------------------------------------- component

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 750
 */
export default function AlbumCupola(props: AlbumCupolaProps) {
    const {
        images = [{"image":{"alt":"","src":"https://images.unsplash.com/photo-1611938766054-6b4f25b06f2e?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1653656120465-ae4eaa59ed33?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1684255403360-70cf261e0689?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1647724065002-1bacc096d006?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1622023585351-06eebdec74b2?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1613698809174-93715bc96879?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1744840875266-a68f253017f6?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1631563129221-6e4a469f22d3?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"offsetY":0}],
        background = DEFAULTS.background,
        cards = DEFAULTS.cards,
        scale = DEFAULTS.scale,
        cardWidth = DEFAULTS.cardWidth,
        cardHeight = DEFAULTS.cardHeight,
        radius = DEFAULTS.radius,
        placement,
        response,
        motion,
        advanced,
        style,
    } = props
    const pl = { ...DEFAULT_PLACEMENT, ...placement }
    const rs = { ...DEFAULT_RESPONSE, ...response }
    const mo = { ...DEFAULT_MOTION, ...motion }
    const adv = { ...DEFAULT_ADVANCED, ...advanced }

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const wakeRef = useRef<() => void>(() => {})
    const cmdRef = useRef<(c: "toggle" | "out" | "left" | "right") => void>(() => {})
    const globeOverlayRef = useRef<HTMLDivElement>(null)
    const globeOverlayTitleRef = useRef<HTMLDivElement>(null)
    const globeOverlayPriceRef = useRef<HTMLDivElement>(null)
    const globeOverlayLinkRef = useRef<HTMLAnchorElement>(null)
    const lastOverlayHeroRef = useRef(-1)

    // Keys built at render, so the frame compares strings instead of rebuilding them.
    const items = (images || []).filter((it) => imageOf(it)).slice(0, MAX_LAYERS)
    const itemsRef = useRef(items)
    itemsRef.current = items

    // Sequential dive queue: map each image index to the layer index that displays it.
    const diveQueue: number[] = []
    if (items.length > 0) {
        for (let n = 0; n < items.length; n++) {
            for (let i = 0; i < items.length; i++) {
                if ((i * 7 + 3) % items.length === n) {
                    diveQueue.push(i)
                    break
                }
            }
        }
    }
    const diveQueueRef = useRef(diveQueue)
    diveQueueRef.current = diveQueue
    let diveQueuePos = 0
    const srcs = items.map(imageOf)
    const srcKey = srcs.join("\n")
    const offKey = items.map(offsetOf).join(",")
    const offs = items.map(offsetOf)
    const geoKey = `${Math.round(clamp(cards, 6, 24))}|${clamp(cardWidth, 40, 130)}|${clamp(cardHeight, 40, 160)}`
    const live = useRef({ srcs, srcKey, offs, offKey, geoKey, background, pl, rs, mo, adv, scale, radius })
    live.current = { srcs, srcKey, offs, offKey, geoKey, background, pl, rs, mo, adv, scale, radius }

    // Any prop change wakes a parked loop for one look.
    useEffect(() => {
        wakeRef.current()
    })

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        if (!root || !canvas) return
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        let alive = true

        // ---- globe state
        const q = new Float64Array([0, 0, 0, 1]) as Quat
        qAxis(1, 0.2, 0, -0.35, q)
        const qFrom = new Float64Array(4) as Quat
        const qTo = new Float64Array(4) as Quat
        const qTmp = new Float64Array(4) as Quat
        const qD = new Float64Array(4) as Quat
        const mR = new Float64Array(9) // globe rotation
        const mV = new Float32Array(9) // tilt · globe, uploaded
        const mB = new Float64Array(9)
        let orientOn = false
        let oT0 = 0
        let oDur = 1
        let clock = 0
        // camera: 0 outside, 1 inside
        let camE = 0
        let camFrom = 0
        let camTo = 0
        let camT0 = 0
        let camDur = 1
        let mode = 0 // 0 out, 1 diving, 2 in, 3 pulling back
        let hero = -1
        let sheenT0 = -10
        const recent: number[] = []
        let modeWall = performance.now()
        let userWall = -1e9
        const dragVel = new Float64Array(3) // rad/s about view axes

        // ---- layout + per-card state
        let L: Layout = buildLayout(8, 100, 100)
        let hx = new Float32Array(L.n) // hero lift spring
        let hv = new Float32Array(L.n)
        let ha = new Float32Array(L.n) // hover
        let lift = new Float32Array(L.n)
        let geoApplied = ""
        let slabR = NaN
        let slabT = NaN
        let cropDirty = true
        let cropOff = ""
        let slabLods: number[] = []
        let edgeR = 0

        // ---- pointer
        let hasPtr = false
        let cx = 0
        let cy = 0
        let ptrDirty = false
        let pu = 0.5
        let pv = 0.5
        let rectH = 1
        let hover = -1
        let down = false
        let dragging = false
        let downX = 0
        let downY = 0
        let lastX = 0
        let lastY = 0
        let lastMoveT = 0
        let downT = 0
        let cursor = ""
        const lampP = new Float64Array(3)
        let lampA = 0
        let lampSeen = false

        // ---- WebGL
        const gl = canvas.getContext("webgl2", {
            alpha: true,
            antialias: true,
            depth: true,
            stencil: false,
            premultipliedAlpha: true,
            preserveDrawingBuffer: false,
            powerPreference: "low-power",
        })
        if (!gl) return
        let prog: WebGLProgram | null = null
        let vao: WebGLVertexArrayObject | null = null
        let vboSlab: WebGLBuffer | null = null
        let iboSlab: WebGLBuffer | null = null
        let vboInst: WebGLBuffer | null = null
        let texArr: WebGLTexture | null = null
        let texHero: WebGLTexture | null = null
        let layers = 0
        let LW = 1024
        let LH = 640
        let lost = false
        const U: Record<string, WebGLUniformLocation | null> = {}
        const aniso = gl.getExtension("EXT_texture_filter_anisotropic")
        const layerSrc: string[] = [] // what each layer holds
        const wantKey: string[] = [] // what each layer should hold
        let layersDirty = true
        let srcApplied: string | null = null
        let heroTexKey = "" // the layer key the hero texture holds
        const scratch = document.createElement("canvas")
        // CPU-backed: uploading from it is a copy, not a stalling read-back from the GPU
        const sctx = scratch.getContext("2d", { willReadFrequently: true })
        const heroCanvas = document.createElement("canvas")
        let envKey = ""
        const env = new Float32Array(3)
        const postM = new Float32Array(4)
        const liftU = new Float32Array(MAX_LIFTS * 2)

        type Loaded = { img: HTMLImageElement | HTMLCanvasElement | null; aspect: number; ready: boolean; failed: boolean }
        const loaded = new Map<string, Loaded>()
        const load = (src: string): Loaded => {
            let e = loaded.get(src)
            if (e) return e
            const entry: Loaded = { img: null, aspect: CARD_ASPECT, ready: false, failed: false }
            loaded.set(src, entry)
            const img = new Image()
            img.crossOrigin = "anonymous"
            img.decoding = "async"
            img.onload = () => {
                if (!alive) return
                const w = img.naturalWidth || 1024
                const h = img.naturalHeight || 640
                entry.aspect = w / h
                // big photos are cut down once, so the hero never holds more than 2048 px
                const k = Math.min(1, HERO_MAX / Math.max(w, h))
                if (k < 1) {
                    const c = document.createElement("canvas")
                    c.width = Math.max(1, Math.round(w * k))
                    c.height = Math.max(1, Math.round(h * k))
                    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height)
                    entry.img = c
                } else entry.img = img
                entry.ready = true
                layersDirty = true
                cropDirty = true
                wake()
            }
            img.onerror = () => {
                entry.failed = true
            }
            img.src = src
            return entry
        }

        const build = () => {
            const sh = (type: number, src: string) => {
                const s = gl.createShader(type)
                if (!s) return null
                gl.shaderSource(s, src)
                gl.compileShader(s)
                if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
                    console.warn("AlbumCupola shader:", gl.getShaderInfoLog(s))
                    return null
                }
                return s
            }
            const vs = sh(gl.VERTEX_SHADER, VS)
            const fs = sh(gl.FRAGMENT_SHADER, FS)
            if (!vs || !fs) return false
            const p = gl.createProgram()
            if (!p) return false
            gl.attachShader(p, vs)
            gl.attachShader(p, fs)
            gl.linkProgram(p)
            if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
                console.warn("AlbumCupola link:", gl.getProgramInfoLog(p))
                return false
            }
            prog = p
            for (const n of ["uR", "uDist", "uProj", "uPostM", "uPostT", "uCard", "uTex", "uHero", "uHeroId", "uHeroReady", "uPass", "uEdge", "uEnv", "uLook", "uLamp", "uFar", "uLift", "uSel"])
                U[n] = gl.getUniformLocation(p, n)
            gl.useProgram(p)
            gl.uniform1i(U.uTex, 0)
            gl.uniform1i(U.uHero, 1)
            vao = gl.createVertexArray()
            vboSlab = gl.createBuffer()
            iboSlab = gl.createBuffer()
            vboInst = gl.createBuffer()
            gl.bindVertexArray(vao)
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iboSlab)
            gl.bindBuffer(gl.ARRAY_BUFFER, vboSlab)
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0)
            gl.enableVertexAttribArray(1)
            gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12)
            gl.enableVertexAttribArray(2)
            gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24)
            gl.bindBuffer(gl.ARRAY_BUFFER, vboInst)
            // dir 3 · up 3 · crop 4 · layer 1
            for (const [loc, n, o] of [[3, 3, 0], [4, 3, 12], [5, 4, 24], [6, 1, 40]]) {
                gl.enableVertexAttribArray(loc)
                gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 44, o)
                gl.vertexAttribDivisor(loc, 1)
            }
            gl.bindVertexArray(null)
            texHero = gl.createTexture()
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, texHero)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
            texArr = null
            layers = 0
            layerSrc.length = 0
            layersDirty = true
            srcApplied = null
            heroTexKey = ""
            geoApplied = ""
            slabR = NaN
            cropDirty = true
            envKey = ""
            return true
        }
        if (!build()) return

        // ---- pictures: one array layer each, stretched; the shader crops on the picture's aspect
        const artFor = (k: number) => k % ART_COUNT
        const layerOf = (i: number) => (i * 7 + 3) % Math.max(1, layers)
        /** Allocate the array when the picture count changes; work out what each layer should hold. */
        const planLayers = () => {
            const p = live.current
            const want = p.srcs.length ? p.srcs.length : ART_COUNT
            if (want !== layers || !texArr) {
                if (texArr) gl.deleteTexture(texArr)
                // ≤ 12 pictures get 1024 × 640 layers; more share a ~48 MB budget at 768 × 480
                LW = want <= 12 ? 1024 : 768
                LH = Math.round(LW / CARD_ASPECT)
                scratch.width = LW
                scratch.height = LH
                texArr = gl.createTexture()
                gl.activeTexture(gl.TEXTURE0)
                gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr)
                gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(LW)) + 1, gl.RGBA8, LW, LH, want)
                gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
                gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
                gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
                gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
                if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
                layers = want
                layerSrc.length = 0
                heroTexKey = ""
                cropDirty = true
            }
            const srcChanged = srcApplied !== p.srcKey
            if (srcChanged) {
                // Force a full repaint so labels/images never mix across rotations.
                for (let k = 0; k < layerSrc.length; k++) layerSrc[k] = ""
                heroTexKey = ""
                cropDirty = true
                diveQueuePos = 0
            }
            wantKey.length = layers
            for (let k = 0; k < layers; k++) {
                const src = p.srcs[k] || ""
                const e = src ? load(src) : null
                wantKey[k] = e && e.ready && e.img && !e.failed ? src : "art" + artFor(k)
            }
            layersDirty = false
            srcApplied = p.srcKey
        }
        /** Paint what is out of date, a few layers per frame, so mounting never stalls a frame. */
        let painting = false
        const paintLayers = () => {
            painting = false
            if (!sctx || !texArr) return
            const t0 = performance.now()
            let changed = false
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr)
            for (let k = 0; k < layers; k++) {
                if (layerSrc[k] === wantKey[k]) continue
                if (changed && performance.now() - t0 > PAINT_BUDGET) {
                    painting = true
                    break
                }
                const key = wantKey[k]
                const e = key.startsWith("art") ? null : loaded.get(key)
                if (e && e.img) sctx.drawImage(e.img, 0, 0, LW, LH)
                else paintArt(sctx, artFor(k), LW, LH)
                try {
                    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, LW, LH, 1, gl.RGBA, gl.UNSIGNED_BYTE, scratch)
                } catch {
                    // a picture the browser will not upload (cross-origin): paint the placeholder instead
                    paintArt(sctx, artFor(k), LW, LH)
                    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, LW, LH, 1, gl.RGBA, gl.UNSIGNED_BYTE, scratch)
                    if (e) e.failed = true
                    wantKey[k] = "art" + artFor(k)
                }
                layerSrc[k] = wantKey[k]
                changed = true
            }
            if (changed) gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
        }

        /** The hero's own full-resolution texture, uploaded only while the view is still. */
        const heroTexReady = () => hero >= 0 && heroTexKey !== "" && heroTexKey === layerSrc[layerOf(hero)] + "#" + layerOf(hero)
        const uploadHero = () => {
            if (hero < 0 || !texHero) return false
            const k = layerOf(hero)
            const key = layerSrc[k]
            if (!key || heroTexReady()) return false
            let srcEl: HTMLImageElement | HTMLCanvasElement | null = null
            if (key.startsWith("art")) {
                const W = 1600
                const H = 1000
                if (heroCanvas.width !== W) heroCanvas.width = W
                if (heroCanvas.height !== H) heroCanvas.height = H
                const c = heroCanvas.getContext("2d", { willReadFrequently: true })
                if (c) {
                    paintArt(c, artFor(k), W, H)
                    srcEl = heroCanvas
                }
            } else srcEl = loaded.get(key)?.img ?? null
            if (!srcEl) return false
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, texHero)
            try {
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcEl)
                gl.generateMipmap(gl.TEXTURE_2D)
                heroTexKey = key + "#" + k
                return true
            } catch {
                return false
            }
        }

        // ---- geometry: layout, slab and the static instance buffer, rebuilt only on what feeds them
        const syncGeometry = () => {
            const p = live.current
            if (p.geoKey !== geoApplied) {
                geoApplied = p.geoKey
                const [cols, cw, ch] = p.geoKey.split("|").map(Number)
                L = buildLayout(cols, cw, ch)
                hx = new Float32Array(L.n)
                hv = new Float32Array(L.n)
                ha = new Float32Array(L.n)
                lift = new Float32Array(L.n)
                if (hero >= L.n) hero = -1
                hover = -1
                slabR = NaN
                cropDirty = true
            }
            const r = (clamp(p.radius, 0, 50) / 100) * Math.min(L.w, L.h)
            const t = (clamp(p.adv.thickness, 0, 8) / 100) * L.w
            if (r !== slabR || t !== slabT) {
                slabR = r
                slabT = t
                edgeR = Math.min(r, L.w / 2, L.h / 2)
                const slab = buildSlab(L.w, L.h, r, t)
                slabLods = slab.lods
                gl.bindBuffer(gl.ARRAY_BUFFER, vboSlab)
                gl.bufferData(gl.ARRAY_BUFFER, slab.verts, gl.STATIC_DRAW)
                // the index buffer belongs to the VAO
                gl.bindVertexArray(vao)
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, slab.idx, gl.STATIC_DRAW)
                gl.bindVertexArray(null)
            }
            if (cropDirty || cropOff !== p.offKey) {
                cropDirty = false
                cropOff = p.offKey
                const ca = L.w / L.h
                const inst = new Float32Array(L.n * 11)
                for (let i = 0; i < L.n; i++) {
                    const k = layerOf(i)
                    const key = wantKey[k] || ""
                    const ia = key && !key.startsWith("art") ? loaded.get(key)?.aspect ?? CARD_ASPECT : CARD_ASPECT
                    const off = p.offs[k] || 0
                    let u0 = 0
                    let v0 = 0
                    let su = 1
                    let sv = 1
                    // cover the card on the picture's own aspect; Y Offset picks the band
                    if (ia > ca) {
                        su = ca / ia
                        u0 = (1 - su) / 2
                    } else {
                        sv = ia / ca
                        v0 = (1 - sv) * clamp(0.5 - (off / 250) * 0.5, 0, 1)
                    }
                    const o = i * 11
                    inst[o] = L.dir[i * 3]
                    inst[o + 1] = L.dir[i * 3 + 1]
                    inst[o + 2] = L.dir[i * 3 + 2]
                    inst[o + 3] = L.up[i * 3]
                    inst[o + 4] = L.up[i * 3 + 1]
                    inst[o + 5] = L.up[i * 3 + 2]
                    inst[o + 6] = u0
                    inst[o + 7] = v0
                    inst[o + 8] = su
                    inst[o + 9] = sv
                    inst[o + 10] = k
                }
                gl.bindBuffer(gl.ARRAY_BUFFER, vboInst)
                gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW)
            }
        }

        // ---- size
        let W = 0
        let H = 0
        let shown = 1
        let qual = 1
        let wantResize = true
        const applySize = () => {
            const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
            let bs = Math.min(MAX_DPR, dpr * clamp(shown, 1, 2)) * qual
            bs = Math.min(bs, Math.sqrt(PIXEL_CAP / Math.max(1, W * H)))
            const bw = Math.max(1, Math.round(W * bs))
            const bh = Math.max(1, Math.round(H * bs))
            if (canvas.width !== bw) canvas.width = bw
            if (canvas.height !== bh) canvas.height = bh
            wantResize = false
        }
        const ro = new ResizeObserver((es) => {
            const r = es[0].contentRect
            W = r.width
            H = r.height
            const b = root.getBoundingClientRect()
            const s = W > 0 ? b.width / W : 1
            if (Math.abs(s - shown) > shown * 0.05) shown = s
            wantResize = true
            wake()
        })
        ro.observe(root)

        // ---- camera + the frame → view map, shared by drawing and picking
        const proj = new Float32Array(16)
        const post = new Float64Array(6) // m00 m10 m01 m11 tx ty
        let tanH = Math.tan((21 * Math.PI) / 180)
        let dist = 3.5
        let dIn = 0.35
        let zoomNow = 1
        const frameMaps = () => {
            const p = live.current
            const asp = W > 0 && H > 0 ? W / H : REF_ASPECT
            const fov = (clamp(p.adv.lens, 20, 80) * Math.PI) / 180
            tanH = Math.tan(fov / 2)
            const dOut = 1 / Math.sin(Math.atan(GLOBE_FILL * tanH))
            dIn = clamp(p.adv.insideDepth, 2, 80) / 100
            // log distance: the zoom runs at an even rate instead of lurching at the end
            dist = dOut * Math.pow(dIn / dOut, camE)
            const near = 0.02
            const far = dOut + 3
            proj.fill(0)
            proj[0] = 1 / (tanH * asp)
            proj[5] = 1 / tanH
            proj[10] = -(far + near) / (far - near)
            proj[11] = -1
            proj[14] = (-2 * far * near) / (far - near)
            const fit = Math.min(1, asp / REF_ASPECT)
            const sc = clamp(p.scale, 30, 125) / 100
            const zoom = (sc + (1 - sc) * camE) * fit
            zoomNow = zoom
            const a = (-p.pl.angle * Math.PI) / 180
            const c = Math.cos(a) * zoom
            const s = Math.sin(a) * zoom
            post[0] = c
            post[1] = asp * s
            post[2] = -s / asp
            post[3] = c
            post[4] = (2 * p.pl.x) / 100
            post[5] = (-2 * p.pl.y) / 100
            // view rotation = tilt (about the view's x) · globe
            qMat(q, mR)
            const tl = (-clamp(p.pl.tilt, -90, 90) * Math.PI) / 180
            const ct = Math.cos(tl)
            const st = Math.sin(tl)
            for (let col = 0; col < 3; col++) {
                const x = mR[col * 3]
                const y = mR[col * 3 + 1]
                const z = mR[col * 3 + 2]
                mV[col * 3] = x
                mV[col * 3 + 1] = y * ct - z * st
                mV[col * 3 + 2] = y * st + z * ct
            }
        }
        // frame share → view-space ray direction (not normalised), through the inverse frame map
        const ray = new Float64Array(3)
        const rayAt = (u: number, v: number) => {
            const asp = W > 0 && H > 0 ? W / H : REF_ASPECT
            const nx = u * 2 - 1 - post[4]
            const ny = 1 - v * 2 - post[5]
            const det = post[0] * post[3] - post[2] * post[1]
            const qx = (post[3] * nx - post[2] * ny) / det
            const qy = (-post[1] * nx + post[0] * ny) / det
            ray[0] = qx * tanH * asp
            ray[1] = qy * tanH
            ray[2] = -1
        }
        const viewDir = (i: number, out: Float64Array) => {
            const x = L.dir[i * 3]
            const y = L.dir[i * 3 + 1]
            const z = L.dir[i * 3 + 2]
            out[0] = mV[0] * x + mV[3] * y + mV[6] * z
            out[1] = mV[1] * x + mV[4] * y + mV[7] * z
            out[2] = mV[2] * x + mV[5] * y + mV[8] * z
        }
        const tA = new Float64Array(3)
        const tB = new Float64Array(3)
        const tC = new Float64Array(3)
        /** The print under the pointer: nearest hit of its plane inside its rectangle. */
        const pick = (u: number, v: number) => {
            rayAt(u, v)
            let best = -1
            let bestT = 1e9
            for (let i = 0; i < L.n; i++) {
                viewDir(i, tA)
                const ux = L.up[i * 3]
                const uy = L.up[i * 3 + 1]
                const uz = L.up[i * 3 + 2]
                tB[0] = mV[0] * ux + mV[3] * uy + mV[6] * uz
                tB[1] = mV[1] * ux + mV[4] * uy + mV[7] * uz
                tB[2] = mV[2] * ux + mV[5] * uy + mV[8] * uz
                // right = up × n
                tC[0] = tB[1] * tA[2] - tB[2] * tA[1]
                tC[1] = tB[2] * tA[0] - tB[0] * tA[2]
                tC[2] = tB[0] * tA[1] - tB[1] * tA[0]
                const r = 1 + lift[i]
                const px = tA[0] * r
                const py = tA[1] * r
                const pz = tA[2] * r - dist
                const den = ray[0] * tA[0] + ray[1] * tA[1] + ray[2] * tA[2]
                if (Math.abs(den) < 1e-6) continue
                const t = (px * tA[0] + py * tA[1] + pz * tA[2]) / den
                if (t <= 0.02 || t >= bestT) continue
                // the near wall, faded out, does not catch the pointer
                if (i !== hero && t * Math.hypot(ray[0], ray[1], ray[2]) < 0.6) continue
                const hx0 = ray[0] * t - px
                const hy0 = ray[1] * t - py
                const hz0 = ray[2] * t - pz
                if (Math.abs(hx0 * tC[0] + hy0 * tC[1] + hz0 * tC[2]) > L.w / 2) continue
                if (Math.abs(hx0 * tB[0] + hy0 * tB[1] + hz0 * tB[2]) > L.h / 2) continue
                best = i
                bestT = t
            }
            return best
        }

        /** The orientation that puts print i on the far wall, upright, facing the camera. */
        const targetOf = (i: number, out: Quat) => {
            const nx = L.dir[i * 3], ny = L.dir[i * 3 + 1], nz = L.dir[i * 3 + 2]
            const ux = L.up[i * 3], uy = L.up[i * 3 + 1], uz = L.up[i * 3 + 2]
            const rx = uy * nz - uz * ny, ry = uz * nx - ux * nz, rz = ux * ny - uy * nx
            // M = T · Bᵀ, with B = [right up n] and T sending them to (-x, +y, -z)
            mB[0] = -rx
            mB[3] = -ry
            mB[6] = -rz
            mB[1] = ux
            mB[4] = uy
            mB[7] = uz
            mB[2] = -nx
            mB[5] = -ny
            mB[8] = -nz
            matQ(mB, out)
        }
        /** The print nearest the far wall's centre, skipping recent heroes and the polar caps. */
        const pickBack = (skipRecent: boolean) => {
            let best = -1
            let bz = -2
            for (let i = 0; i < items.length; i++) {
                if (skipRecent && recent.includes(i)) continue
                viewDir(i, tA)
                if (-tA[2] > bz) {
                    bz = -tA[2]
                    best = i
                }
            }
            return best
        }

        const setMode = (m: number) => {
            mode = m
            modeWall = performance.now()
        }
        const chooseHero = (i: number) => {
            hero = i
            recent.push(i)
            if (recent.length > 5) recent.shift()
        }
        const startOrient = (i: number, dur: number) => {
            qFrom.set(q)
            targetOf(i, qTo)
            oT0 = clock
            oDur = Math.max(0.05, dur)
            orientOn = true
        }
        const dive = (i: number) => {
            if (i < 0) return
            const p = live.current
            const fast = mq.matches
            const D = fast ? 0.25 : clamp(p.adv.dive, 0.15, 3)
            chooseHero(i)
            // the globe turns the print round first; the camera follows a beat later
            startOrient(i, D)
            camFrom = camE
            camTo = 1
            camT0 = clock + (fast ? 0 : D * 0.15)
            camDur = fast ? D : D * 0.85
            dragVel.fill(0)
            setMode(1)
            wake()
        }
        const pullBack = () => {
            if (mode === 0 || mode === 3) return
            const p = live.current
            orientOn = false
            camFrom = camE
            camTo = 0
            camT0 = clock + (mq.matches ? 0 : 0.12)
            camDur = mq.matches ? 0.25 : clamp(p.adv.pullBack, 0.2, 4)
            setMode(3)
            wake()
        }
        const snapTo = (i: number) => {
            if (i < 0) return
            chooseHero(i)
            startOrient(i, mq.matches ? 0.2 : 0.6)
            wake()
        }
        const touch = () => {
            userWall = performance.now()
        }
        cmdRef.current = (c) => {
            touch()
            if (c === "toggle") {
                if (mode === 0 || mode === 3) dive(pickBack(true))
                else pullBack()
            } else if (c === "out") pullBack()
            else if (mode === 2 && hero >= 0) {
                const r = L.ring[hero]
                const pos = hero - L.ringStart[r]
                const n = L.ringCount[r]
                // increasing longitude runs to the left as seen from inside
                snapTo(L.ringStart[r] + ((pos + (c === "left" ? 1 : -1) + n) % n))
            }
        }

        // ---- pointer: handlers only record; the frame maps it
        const onMove = (e: PointerEvent) => {
            cx = e.clientX
            cy = e.clientY
            hasPtr = true
            ptrDirty = true
            if (down) {
                const dx = cx - lastX
                const dy = cy - lastY
                lastX = cx
                lastY = cy
                if (!dragging && Math.hypot(cx - downX, cy - downY) > 6) dragging = live.current.rs.drag && (mode === 0 || mode === 2)
                if (dragging) {
                    if (mode === 2) orientOn = false
                    const k = (Math.PI * 1.1) / Math.max(1, rectH)
                    const ax = dy * k
                    const ay = dx * k
                    const ang = Math.hypot(ax, ay)
                    if (ang > 0) {
                        qAxis(ax, ay, 0, ang, qD)
                        qMul(qD, q, qTmp)
                        q.set(qTmp)
                        qNorm(q)
                    }
                    const now = performance.now()
                    const dts = Math.max(0.008, (now - lastMoveT) / 1000)
                    lastMoveT = now
                    dragVel[0] = dragVel[0] * 0.5 + (ax / dts) * 0.5
                    dragVel[1] = dragVel[1] * 0.5 + (ay / dts) * 0.5
                    touch()
                }
            }
            wake()
        }
        const onLeave = (e: PointerEvent) => {
            if (e.pointerType === "touch" && down) return
            hasPtr = false
            wake()
        }
        const onDown = (e: PointerEvent) => {
            if (e.button > 0) return
            down = true
            dragging = false
            downX = lastX = cx = e.clientX
            downY = lastY = cy = e.clientY
            downT = lastMoveT = performance.now()
            hasPtr = true
            ptrDirty = true
            rectH = root.getBoundingClientRect().height
            dragVel.fill(0)
            touch()
            wake()
        }
        const onUp = (e: PointerEvent) => {
            if (!down) return
            down = false
            const wasDrag = dragging
            dragging = false
            if (e.type === "pointercancel") return
            if (e.pointerType === "touch") hasPtr = false
            touch()
            if (wasDrag) {
                // inertia outside; inside, let go onto the nearest print
                if (performance.now() - lastMoveT > 80) dragVel.fill(0)
                if (mode === 2) {
                    dragVel.fill(0)
                    snapTo(pickBack(false))
                }
            } else if (performance.now() - downT < 500) {
                const r = root.getBoundingClientRect()
                const i = pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
                if (mode === 0 || mode === 3) dive(i)
                else if (mode === 2) {
                    // stay on the current zoomed photo; a new selection waits for the globe
                    pullBack()
                }
            }
            wake()
        }
        const onScroll = () => {
            if (hasPtr) ptrDirty = true
        }
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerenter", onMove)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)
        window.addEventListener("scroll", onScroll, { passive: true, capture: true })

        const mapPointer = () => {
            ptrDirty = false
            const r = root.getBoundingClientRect()
            rectH = r.height
            pu = (cx - r.left) / Math.max(1, r.width)
            pv = (cy - r.top) / Math.max(1, r.height)
        }

        let onScreen = true
        let tabVisible = !document.hidden
        const io = new IntersectionObserver((es) => {
            onScreen = es[es.length - 1].isIntersecting
            wake()
        })
        io.observe(root)
        const onVis = () => {
            tabVisible = !document.hidden
            wake()
        }
        document.addEventListener("visibilitychange", onVis)
        const onLost = (e: Event) => {
            e.preventDefault()
            lost = true
        }
        const onRestore = () => {
            lost = false
            if (build()) {
                wantResize = true
                wake()
            }
        }
        canvas.addEventListener("webglcontextlost", onLost)
        canvas.addEventListener("webglcontextrestored", onRestore)
        mq.addEventListener?.("change", wake)

        // ---- per-frame motion
        let springAcc = 0
        let moving = false
        let timer = 0
        const step = (dt: number) => {
            const p = live.current
            const reduced = mq.matches
            clock += dt
            const now = performance.now()

            // camera, eased in and out
            const camP = camDur > 0 ? clamp((clock - camT0) / camDur, 0, 1) : 1
            camE = camFrom + (camTo - camFrom) * easeInOut(camP)
            if (mode === 1 && camP >= 1 && !orientOn) {
                setMode(2)
                sheenT0 = clock
                syncGlobeOverlay()
            }
            if (mode === 3 && camP >= 1) {
                setMode(0)
                hero = -1
                syncGlobeOverlay()
            }

            // orientation: a tween owns it while one runs; otherwise spin + drag inertia
            if (orientOn) {
                const t = clamp((clock - oT0) / oDur, 0, 1)
                qSlerp(qFrom, qTo, mode === 1 ? easeInOut(t) : easeOut(t), q)
                if (t >= 1) orientOn = false
            } else if (!dragging) {
                const rate = reduced ? 0 : (clamp(p.mo.speed, 0, 10) * 9 * Math.PI) / 180
                const sp = rate * (1 - camE) * (mode === 2 ? 0 : 1)
                // the spin axis wanders slowly, so the globe tumbles as in the recording
                const ax = 0.35 * Math.sin(clock * 0.21)
                const az = 0.25 * Math.cos(clock * 0.17)
                const al = Math.hypot(ax, 1, az)
                const wx = (ax / al) * sp + dragVel[0]
                const wy = (1 / al) * sp + dragVel[1]
                const wz = (az / al) * sp + dragVel[2]
                const ang = Math.hypot(wx, wy, wz) * dt
                if (ang > 1e-7) {
                    qAxis(wx, wy, wz, ang, qD)
                    qMul(qD, q, qTmp)
                    q.set(qTmp)
                    qNorm(q)
                }
                const decay = Math.exp(-dt * 2.6)
                for (let k = 0; k < 3; k++) dragVel[k] = Math.abs(dragVel[k] * decay) < 1e-3 ? 0 : dragVel[k] * decay
            }

            // Autoplay: the recording's loop, until someone interacts
            if (p.mo.autoplay && !reduced && !down && now - userWall > USER_PAUSE) {
                const waited = now - Math.max(modeWall, userWall + USER_PAUSE - 1000)
                if (mode === 0 && waited > clamp(p.adv.rest, 0, 20) * 1000) {
                    const queue = diveQueueRef.current
                    if (queue.length > 0) {
                        if (diveQueuePos >= queue.length) diveQueuePos = 0
                        const next = queue[diveQueuePos]
                        diveQueuePos++
                        dive(next)
                    }
                }
                else if (mode === 2 && !orientOn && waited > clamp(p.mo.dwell, 0, 20) * 1000) pullBack()
            }

            frameMaps()

            // hover, under the pointer, picked once per frame
            const inRoot = hasPtr && !down && pu >= 0 && pu <= 1 && pv >= 0 && pv <= 1
            const h = inRoot && (mode === 0 || mode === 2) ? pick(pu, pv) : -1
            hover = h
            const want = h >= 0 ? "pointer" : p.rs.drag ? (dragging ? "grabbing" : "grab") : "default"
            if (want !== cursor) {
                cursor = want
                root.style.cursor = want
            }

            // springs: hero lift (a touch under-damped, as the recording settles) and hover (≈100 ms)
            const kh = 1 - Math.exp(-dt / 0.05)
            const camProg = camDur > 0 ? (clock - camT0) / camDur : 1
            springAcc = Math.min(springAcc + dt, 0.1)
            const SUB = 1 / 240
            const w0 = 12
            const z0 = 0.68
            let busy = false
            const nSub = Math.floor(springAcc / SUB)
            springAcc -= nSub * SUB
            const heroFrac = clamp(p.adv.heroSize, 20, 100) / 100
            const heroLift = clamp(dIn + 1 - L.w / 2 / (heroFrac * tanH * REF_ASPECT), 0, dIn + 0.85)
            const hoverLift = HOVER_LIFT * (clamp(p.rs.hover, 0, 10) / 5)
            for (let i = 0; i < L.n; i++) {
                const tgt = i === hero && !dragging && (mode === 2 || (mode === 1 && camProg > 0.7)) ? 1 : 0
                let x = hx[i]
                let v = hv[i]
                if (x !== tgt || v !== 0) {
                    if (reduced) {
                        x = tgt
                        v = 0
                    } else
                        for (let s = 0; s < nSub; s++) {
                            v += (w0 * w0 * (tgt - x) - 2 * z0 * w0 * v) * SUB
                            x += v * SUB
                        }
                    if (Math.abs(x - tgt) < 1e-4 && Math.abs(v) < 1e-3) {
                        x = tgt
                        v = 0
                    } else busy = true
                    hx[i] = x
                    hv[i] = v
                }
                const ht = i === hover ? 1 : 0
                if (ha[i] !== ht) {
                    ha[i] += (ht - ha[i]) * (reduced ? 1 : kh)
                    if (Math.abs(ha[i] - ht) < 1e-3) ha[i] = ht
                    else busy = true
                }
                lift[i] = ha[i] * hoverLift * (mode >= 1 ? -0.6 : 1) - hx[i] * heroLift
            }

            // lamp: follows the pointer in ≈80 ms, a little in front of the globe
            const lampOn = inRoot && p.rs.lamp > 0 && !reduced
            if (lampOn) {
                rayAt(pu, pv)
                const ld = clamp(dist - 1.25, 0.35, 3)
                const l = Math.hypot(ray[0], ray[1], ray[2])
                const tx = (ray[0] / l) * ld
                const ty = (ray[1] / l) * ld
                const tz = (ray[2] / l) * ld
                const kl = lampSeen ? 1 - Math.exp(-dt / 0.04) : 1
                lampP[0] += (tx - lampP[0]) * kl
                lampP[1] += (ty - lampP[1]) * kl
                lampP[2] += (tz - lampP[2]) * kl
                lampSeen = true
                if (Math.abs(tx - lampP[0]) + Math.abs(ty - lampP[1]) + Math.abs(tz - lampP[2]) > 1e-3) busy = true
            }
            const lt = lampOn ? clamp(p.rs.lamp, 0, 10) / 5 : 0
            if (lampA !== lt) {
                lampA += (lt - lampA) * (1 - Math.exp(-dt / 0.12))
                if (Math.abs(lampA - lt) < 2e-3) lampA = lt
                else busy = true
            }
            if (lampA === 0) lampSeen = false

            const spinning = !reduced && p.mo.speed > 0 && camE < 1 && mode !== 2
            const drifting = dragVel[0] !== 0 || dragVel[1] !== 0 || dragVel[2] !== 0
            const sheening = clock - sheenT0 < 1.1 && p.adv.sheen > 0 && !reduced
            moving = spinning || drifting || orientOn || mode === 1 || mode === 3 || busy || sheening || dragging || painting
        }

        const draw = () => {
            const p = live.current
            if (wantResize) applySize()
            if (layersDirty || srcApplied !== p.srcKey) planLayers()
            paintLayers()
            syncGeometry()
            if (p.background !== envKey) {
                envKey = p.background
                env.set(resolveRGB(root, p.background, [0, 0, 0]))
            }
            // Lifted prints go up as a few uniforms. Re-uploading a per-print buffer every
            // frame made the driver wait on the GPU still reading it, and that wait grew
            // with the print count.
            let nl = 0
            if (hero >= 0 && lift[hero] !== 0) {
                liftU[0] = hero
                liftU[1] = lift[hero]
                nl = 1
            }
            for (let i = 0; i < L.n; i++) {
                if (i === hero || lift[i] === 0) continue
                if (nl === MAX_LIFTS) {
                    // a fast sweep across many small prints: the oldest easing ones land at once
                    ha[i] = hx[i] = hv[i] = lift[i] = 0
                    continue
                }
                liftU[nl * 2] = i
                liftU[nl * 2 + 1] = lift[i]
                nl++
            }
            for (let k = nl; k < MAX_LIFTS; k++) {
                liftU[k * 2] = -1
                liftU[k * 2 + 1] = 0
            }
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.clearColor(0, 0, 0, 0)
            gl.clearDepth(1)
            gl.enable(gl.DEPTH_TEST)
            // each slab's faces wind counter-clockwise seen from outside them, so the hidden
            // face of every print (the outer one from inside the globe) is never shaded
            gl.enable(gl.CULL_FACE)
            gl.cullFace(gl.BACK)
            gl.depthMask(true)
            gl.disable(gl.BLEND)
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            gl.useProgram(prog)
            gl.uniformMatrix3fv(U.uR, false, mV)
            gl.uniform1f(U.uDist, dist)
            gl.uniformMatrix4fv(U.uProj, false, proj)
            postM[0] = post[0]
            postM[1] = post[1]
            postM[2] = post[2]
            postM[3] = post[3]
            gl.uniformMatrix2fv(U.uPostM, false, postM)
            gl.uniform2f(U.uPostT, post[4], post[5])
            gl.uniform2f(U.uCard, L.w, L.h)
            gl.uniform2f(U.uEdge, edgeR, clamp(p.adv.bevel, 0, 200) / 100)
            gl.uniform3fv(U.uEnv, env)
            gl.uniform1f(U.uFar, 0.3 * (1 - camE))
            gl.uniform2fv(U.uLift, liftU)
            gl.uniform1i(U.uHeroId, hero)
            gl.uniform1f(U.uHeroReady, heroTexReady() ? 1 : 0)
            const st = clock - sheenT0
            const sheenAmt = st < 1.1 && !mq.matches ? (p.adv.sheen / 100) * 0.32 * Math.sin(Math.PI * clamp(st / 1.1, 0, 1)) : 0
            gl.uniform4f(U.uLook, p.adv.gloss / 50, p.adv.fresnel / 100, -0.4 + (st / 1.1) * 2.1, sheenAmt)
            gl.uniform4f(U.uLamp, lampP[0], lampP[1], lampP[2], lampA)
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, texHero)
            gl.bindVertexArray(vao)
            gl.uniform1i(U.uPass, 0)
            // corner detail from the corners' size on screen (≤ 0.5 px off the true arc);
            // the hero, often frame-filling, always draws all of it
            const focal = canvas.height / 2 / tanH * zoomNow
            const rPx = (edgeR * focal) / Math.max(1, dist - 1.1)
            let lod = SLAB_LODS.length - 1
            for (let k = 0; k < SLAB_LODS.length; k++)
                if (rPx * (1 - Math.cos(Math.PI / (4 * SLAB_LODS[k]))) <= 0.5) {
                    lod = k
                    break
                }
            const fine = SLAB_LODS.length - 1
            // the hero first: it stands in front of the wall, so depth rejects what it hides
            if (hero >= 0) {
                gl.uniform1i(U.uSel, 2)
                gl.drawElementsInstanced(gl.TRIANGLES, slabLods[fine * 2 + 1], gl.UNSIGNED_SHORT, slabLods[fine * 2] * 2, L.n)
            }
            gl.uniform1i(U.uSel, hero >= 0 ? (mode === 2 ? 2 : 1) : 0)
            gl.drawElementsInstanced(gl.TRIANGLES, slabLods[lod * 2 + 1], gl.UNSIGNED_SHORT, slabLods[lod * 2] * 2, L.n)
            // the near wall, fading as the camera flies through it: only in transit (at rest
            // inside it is behind the camera)
            if (dist < 2.1 && dist > dIn + 0.01) {
                gl.enable(gl.BLEND)
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
                gl.depthMask(false)
                gl.uniform1i(U.uPass, 1)
                gl.uniform1i(U.uSel, mode === 2 ? 2 : 1)
                gl.drawElementsInstanced(gl.TRIANGLES, slabLods[fine * 2 + 1], gl.UNSIGNED_SHORT, slabLods[fine * 2] * 2, L.n)
                gl.depthMask(true)
                gl.disable(gl.BLEND)
            }
            gl.bindVertexArray(null)
        }

        // ---- loop: vsync-locked 60 fps while anything moves, parked otherwise
        let raf = 0
        let lastTick = -1
        let lastDraw = -1
        const gaps = new Float64Array(9)
        const sorted = new Float64Array(9)
        let gi = 0
        let gn = 0
        let every = 1
        let tick = 0
        let slowFor = 0
        let fastFor = 0
        let lastSrcKey = ''
        const syncGlobeOverlay = () => {
            if (rootRef.current) {
                rootRef.current.dataset.globeMode = String(mode)
                rootRef.current.dataset.globeHero = String(hero)
            }
            const currentSrcKey = live.current.srcKey
            const srcChanged = currentSrcKey !== lastSrcKey
            if (srcChanged) lastSrcKey = currentSrcKey
            const overlayActive = mode === 2 && hero >= 0
            if (overlayActive) {
                if (lastOverlayHeroRef.current !== hero || srcChanged) {
                    lastOverlayHeroRef.current = hero
                    const currentItems = itemsRef.current
                    const layerIdx = layerOf(hero)
                    const it = layerIdx >= 0 && layerIdx < currentItems.length ? currentItems[layerIdx] : undefined
                    if (globeOverlayRef.current) globeOverlayRef.current.style.display = it ? "block" : "none"
                    if (it) {
                        if (globeOverlayTitleRef.current) globeOverlayTitleRef.current.textContent = nameOf(it) || ""
                        if (globeOverlayPriceRef.current) globeOverlayPriceRef.current.textContent = priceOf(it) || ""
                        const slug = slugOf(it)
                        if (globeOverlayLinkRef.current) globeOverlayLinkRef.current.href = slug ? `/shop/${slug}` : '/shop'
                    }
                }
            } else if (lastOverlayHeroRef.current !== -1) {
                lastOverlayHeroRef.current = -1
                if (globeOverlayRef.current) globeOverlayRef.current.style.display = "none"
            }
        }
        const frame = (now: number) => {
            raf = 0
            if (!onScreen || !tabVisible || lost) {
                lastTick = -1
                lastDraw = -1
                return
            }
            if (lastTick >= 0) {
                gaps[gi] = now - lastTick
                gi = (gi + 1) % 9
                gn = Math.min(9, gn + 1)
            }
            lastTick = now
            if (gn >= 5) {
                for (let i = 0; i < gn; i++) sorted[i] = gaps[i]
                const period = sorted.subarray(0, gn).sort()[gn >> 1]
                const x = 16.7 / Math.max(1, period)
                if (x < every - 0.1 || x >= every + 1.1) every = Math.max(1, Math.floor(x + 0.1))
            }
            if (++tick < every) {
                raf = requestAnimationFrame(frame)
                return
            }
            tick = 0
            const dt = lastDraw < 0 ? 1 / 60 : Math.min(0.1, (now - lastDraw) / 1000)
            // A weak GPU drawing late steps the buffer down (floor 0.6) and wins it back.
            if (lastDraw >= 0 && !painting) {
                const late = now - lastDraw > clamp(every * 16.7, 16, 33.4) * 1.45
                slowFor = late ? slowFor + dt : 0
                fastFor = late ? 0 : fastFor + dt
                if (slowFor > 0.6 && qual > 0.61) {
                    qual = Math.max(0.6, qual - 0.2)
                    slowFor = 0
                    fastFor = 0
                    wantResize = true
                } else if (fastFor > 3 && qual < 1) {
                    qual = Math.min(1, qual + 0.2)
                    fastFor = -6
                    wantResize = true
                }
            }
            lastDraw = now
            if (ptrDirty) mapPointer()
            step(dt)
            syncGlobeOverlay()
            draw()
            if (moving) raf = requestAnimationFrame(frame)
            else {
                lastTick = -1
                lastDraw = -1
                let redraw = false
                if (qual < 1) {
                    qual = 1
                    wantResize = true
                    redraw = true
                }
                // still inside: now the hero's full-resolution copy can go up without costing a move
                if (mode === 2 && uploadHero()) redraw = true
                if (redraw) draw()
                // parked inside (or with Spin Speed 0): wake when Autoplay's next move is due
                const p = live.current
                if (p.mo.autoplay && !mq.matches && (mode === 0 || mode === 2)) {
                    const nowW = performance.now()
                    const wait = (mode === 0 ? p.adv.rest : p.mo.dwell) * 1000
                    const due = Math.max(modeWall + wait, userWall + USER_PAUSE) - nowW
                    clearTimeout(timer)
                    timer = window.setTimeout(wake, Math.max(16, due + 20))
                }
            }
        }
        function wake() {
            if (raf === 0) raf = requestAnimationFrame(frame)
        }
        wakeRef.current = wake
        wake()

        return () => {
            alive = false
            cancelAnimationFrame(raf)
            clearTimeout(timer)
            raf = -1
            wakeRef.current = () => {}
            cmdRef.current = () => {}
            ro.disconnect()
            io.disconnect()
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerenter", onMove)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            window.removeEventListener("scroll", onScroll, { capture: true })
            document.removeEventListener("visibilitychange", onVis)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestore)
            mq.removeEventListener?.("change", wake)
        }
    }, [])

    const onKey = (e: ReactKeyboardEvent) => {
        if (e.key === "Escape") cmdRef.current("out")
        else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            cmdRef.current("toggle")
        } else if (e.key === "ArrowLeft") cmdRef.current("left")
        else if (e.key === "ArrowRight") cmdRef.current("right")
    }

    return (
        <div
            ref={rootRef}
            role="button"
            tabIndex={0}
            aria-label="Photo globe: press Enter to fly in or out"
            onKeyDown={onKey}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                ...style,
                background,
                overflow: "hidden",
                userSelect: "none",
                WebkitUserSelect: "none",
                touchAction: "pan-y",
                outline: "none",
                WebkitTapHighlightColor: "transparent",
            }}
        >
            <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
            <div
                ref={globeOverlayRef}
                data-testid="globe-hero-overlay"
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                style={{
                    position: "absolute",
                    bottom: "24px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "rgba(10, 32, 24, 0.95)",
                    border: "1px solid rgba(217, 242, 107, 0.4)",
                    borderRadius: "16px",
                    padding: "12px 22px",
                    color: "#fff",
                    zIndex: 35,
                    backdropFilter: "blur(12px)",
                    textAlign: "center",
                    cursor: "default",
                    boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
                    pointerEvents: "auto",
                    display: "none",
                }}
            >
                <div ref={globeOverlayTitleRef} data-testid="globe-hero-title" style={{ fontFamily: '"Barlow Condensed", sans-serif', fontSize: "20px", fontWeight: 700, letterSpacing: "0.02em" }}></div>
                <div ref={globeOverlayPriceRef} data-testid="globe-hero-price" style={{ color: "#d9f26b", fontWeight: 700, fontSize: "14px", marginTop: "2px" }}></div>
                <div style={{ marginTop: "6px" }}>
                    <a ref={globeOverlayLinkRef} data-testid="globe-hero-shop-link" href="/shop" style={{ color: "#d9f26b", fontWeight: 700, fontSize: "13px", textDecoration: "underline" }}>View in shop ↗</a>
                </div>
            </div>
        </div>
    )
}

// Control order arranged in the builder.
