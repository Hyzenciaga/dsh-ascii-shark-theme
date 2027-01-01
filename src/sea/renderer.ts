/**
 * PORTED CODE — MIT, two copyright holders.
 *
 * Derived from https://github.com/stackedlol/ascii-sharks (Copyright (c) 2026 drewdi),
 * which added its MIT license on 2026-10-24, after this port was made. The port and
 * the additions on top of it are Copyright (c) 2026 OG Hong.
 *
 * Both are licensed under the MIT license in LICENSE at the repository root. NOTICE.md
 * maps which part of this file is whose.
 */
import { clamp, hash3, smoothstep } from "./math";
import { SHAPES, inTriangle, type SharkShape } from "./shapes";
import { SHARK_NODES, type Shark, type World } from "./world";

const ALPHA_LEVELS = 6;
const FISH_ALPHAS = [0.36, 0.5, 0.62, 0.76, 0.9];
const SKIN_RAMP = ":;t%SX8#@";
const FIN_GLYPHS = "%;tS:";
const RIDGE_GLYPHS = "@8%";
const EDGE_HEAVY = ":;";
const EDGE_LIGHT = ".',`";
const MARK_GLYPHS = "#%@";

const FLAG_BODY = 1;
const FLAG_EDGE = 2;
const FLAG_FIN = 3;
const FLAG_RIDGE = 4;
const FLAG_EYE = 5;
/** Dark skin markings: tiger bars, zebra-shark spots. */
const FLAG_MARK = 6;
/**
 * Pale markings drawn *above* the hide: the orca's eye patch and saddle.
 *
 * A separate flag rather than a negative shade, because the shading model only
 * ever darkens toward the flanks — there is no brightness a `shade` value can
 * reach that would paint white on a dark hide.
 */
const FLAG_PALE = 7;
/**
 * The orca's grey saddle, drawn as a mid-tone between the black back and the pale rim.
 *
 * Its own flag because it is its own colour. Folding it into FLAG_PALE is what made it
 * white, and white is the one thing the saddle is not — see `shapes.ts`.
 */
const FLAG_SADDLE = 8;

/** Sub-cell sample offsets for anti-aliased silhouettes. */
const SUBSAMPLES = [0.84, 0.8, 0.16, 0.2, 0.84, 0.2, 0.16, 0.8];

export interface Colors {
	water: string;
	wake: string;
	skin: string;
	ridge: string;
	eye: string;
	pale: string;
}

export const CELL = 12;
export const LINE = CELL * 1.45;
export const WIDTH = 124 * CELL;

// Pure geometry. Kept independent of the display and its pixel density so tests
// can compare the classified cells directly, without any browser or bitmap.
export class SharkRaster {
	protected readonly cw = CELL;
	protected readonly ch = LINE;
	protected readonly cols = 124;
	protected rows = 0;
	sharkFlag = new Uint8Array(0);
	sharkShade = new Float32Array(0);
	sharkKey = new Uint32Array(0);
	sharkDepth = new Float32Array(0);
	private readonly spine = new Float32Array(SHARK_NODES * 2);
	private readonly arc = new Float32Array(SHARK_NODES);
	private arcTotal = 1;
	private shape: SharkShape = SHAPES.classic;
	private sharkId = 0;
	/**
	 * The tail's own frame, refreshed once per whale per frame.
	 *
	 * The flukes cannot use the body axis: that line is the average of the whole body,
	 * so a whale whose spine is undulating would swing its flukes in a straight line
	 * and they would look bolted on. A real fluke pair rides the *last* spine segment
	 * and beats up and down; from above that beat reads as the span opening and closing
	 * slightly, plus a small lash left and right as the stock swings.
	 */
	private tailX = 0;
	private tailY = 0;
	/** Unit vector pointing aft, taken from the last spine segment. */
	private tailAx = 1;
	private tailAy = 0;
	/** Span multiplier: the flukes open on the downstroke and close on the up. */
	private tailSpan = 1;
	/**
	 * Fore-and-aft travel of the flukes, in body lengths.
	 *
	 * This is what a whale's tail beat *looks like from above*, and it is the detail
	 * that separates a whale from a fish. Fish sweep their tails side to side, so a
	 * top-down view shows a lateral swing. Whales beat up and down, so a top-down
	 * view shows the flukes pulling in and pushing out along the body axis while
	 * their apparent span opens and folds. Animating a lateral swing here — which is
	 * what the first version of this did — reads as a fish's tail on a whale's body,
	 * and as "stiff" because the motion fights the animal's shape.
	 */
	private tailBeat = 0;
	private finTipLeft = 0;
	private finTipRight = 0;
	// Scratch outputs of sampleShark(), to avoid allocating per sample.
	private hitFlag = 0;
	private hitShade = 0;
	private hitS = 0;
	private hitV = 0;
	private hitDist = 0;

	resizeGrid(rows: number) {
		this.rows = rows;
		const n = rows * this.cols;
		this.sharkFlag = new Uint8Array(n);
		this.sharkShade = new Float32Array(n);
		this.sharkKey = new Uint32Array(n);
		this.sharkDepth = new Float32Array(n);
	}
	// ── sharks ─────────────────────────────────────────────────────────

	/**
	 * Classify one point against the current shark (spine and arc already built).
	 *
	 * Body coordinates: `s` along the spine (0 snout to 1 tail), `v` across it.
	 * Writes the hit* fields and returns whether the point is on the shark at all.
	 */
	private sampleShark(px: number, py: number, L: number) {
		const { spine, arc } = this;
		const N = SHARK_NODES;
		let best = Infinity;
		let bestS = 0;
		let bestSign = 1;
		let bestNx = 0;
		let bestNy = 0;
		for (let k = 0; k < N - 1; k++) {
			const ax = spine[k * 2]!;
			const ay = spine[k * 2 + 1]!;
			const sx = spine[(k + 1) * 2]! - ax;
			const sy = spine[(k + 1) * 2 + 1]! - ay;
			const len2 = sx * sx + sy * sy || 1;
			const u = clamp(((px - ax) * sx + (py - ay) * sy) / len2, 0, 1);
			const qx = ax + sx * u;
			const qy = ay + sy * u;
			const d2 = (px - qx) ** 2 + (py - qy) ** 2;
			if (d2 < best) {
				best = d2;
				const len = Math.sqrt(len2);
				bestS = (arc[k]! + u * len) / this.arcTotal;
				bestSign = sx * (py - ay) - sy * (px - ax) >= 0 ? 1 : -1;
				bestNx = (-sy / len) * bestSign;
				bestNy = (sx / len) * bestSign;
			}
		}

		const a = Math.sqrt(best);
		const s = bestS;
		const u = s * L;
		const shape = this.shape;
		const w = shape.halfWidth(s) * L;
		this.hitDist = a;
		this.hitS = s;
		this.hitV = a * bestSign;

		// The flukes are the one part of any silhouette that cannot come from
		// `halfWidth`. That function measures out from the spine, so the tail it
		// describes is solid across the middle by construction — the opposite of a
		// fork. The two lobes are therefore tested here, in the tail's own frame:
		// origin at the tail tip, `aft` along the body away from the head, `off` across.
		if (shape.flukes !== undefined) {
			const { offset, span, reach } = shape.flukes;
			// The tail's own frame, computed once per whale per frame above. It rides the
			// last spine segment, so the flukes inherit the body wave instead of hanging
			// off a straight line while the body swims underneath them.
			const ax = this.tailAx;
			const ay = this.tailAy;
			const dx = px - this.tailX;
			const dy = py - this.tailY;
			// The pair travels fore and aft along the stock, and the lobes open and fold.
			// Deliberately *no* lateral term: a sideways lash is a fish's tail beat, and
			// putting one on a whale is what made the first version read as stiff.
			const aft = dx * ax + dy * ay - this.tailBeat;
			const off = Math.abs(-dx * ay + dy * ax);
			const spanNow = span * this.tailSpan;
			const offsetNow = offset * this.tailSpan;
			// One lobe: an ellipse centred `offset` off the axis, `reach` long and
			// `span` wide. Its inner edge begins at `offset - span`, and that is where
			// the fork comes from: the mirror lobe begins at the same distance on the
			// other side, so the pair never meet at the centreline.
			if (aft >= 0 && aft <= L * reach) {
				const c = (off - L * offsetNow) / (L * spanNow);
				const k = aft / (L * reach);
				if (c * c + k * k <= 1) {
					this.hitFlag = FLAG_FIN;
					this.hitShade = 0.3 + 0.42 * k;
					return true;
				}
			}
		}

		// A cut-out overrides every other classification: this point is water however
		// well it fits the body or a fin.
		if (shape.notch !== undefined && w > 1e-6 && shape.notch(s, a / w)) {
			this.hitFlag = 0;
			this.hitShade = 0;
			return false;
		}

		const head = shape.head;
		if (head && u < L * (head.sweep + head.depth + head.notch)) {
			// Cephalofoil: a wide wing across the snout, its tips swept back toward
			// the eyes, and on a great hammerhead a shallow notch in the middle.
			const span = L * head.span;
			const r = a / span;
			const front = L * head.sweep * r * r + L * head.notch * Math.max(0, 1 - r / 0.14);
			const depth = L * head.depth * (1 - 0.2 * r * r * r * r);
			if (r <= 1 && u >= front && u <= front + depth) {
				this.hitFlag = r > 0.84 ? FLAG_EYE : FLAG_BODY;
				this.hitShade = r > 0.84 ? 0 : 0.62 - 0.2 * r + (u < front + L * 0.012 ? 0.1 : 0);
				return true;
			}
		}

		// A side-on white shark shows a distinct dorsal blade, pale belly and
		// asymmetric crescent. Mirror it in body coordinates when swimming left.
		if (shape === SHAPES.classic) {
			const down = this.hitV * (spine[0]! >= spine[2]! ? -1 : 1) / L;
			if (a <= w) {
				const lateral = down * L / (w || 1);
				this.hitFlag = s > 0.098 && s < 0.147 && lateral > -0.55 && lateral < 0.12 ? FLAG_EYE :
					lateral > 0.55 && s < 0.64 ? FLAG_PALE : lateral < -0.68 && s < 0.54 ? FLAG_RIDGE : FLAG_BODY;
				this.hitShade = s > 0.19 && s < 0.29 ? 0.08 : 0.56 - lateral * 0.32;
				return true;
			}
			if (inTriangle(s, down, 0.23, -0.074, 0.46, -0.258, 0.49, -0.061) ||
				inTriangle(s, down, 0.26, 0.046, 0.474, 0.212, 0.43, 0.053) ||
				inTriangle(s, down, 0.56, 0.028, 0.68, 0.11, 0.65, 0.025) ||
				inTriangle(s, down, 0.82, 0, 0.926, 0, 1, -0.178) ||
				inTriangle(s, down, 0.82, 0, 0.926, 0, 0.98, 0.142)) {
				this.hitFlag = FLAG_FIN;
				this.hitShade = 0.48;
				return true;
			}
			return false;
		}

		if (a <= w) {
			const across = a / (w || 1);
			// A rounded back lit from the upper left: the spine catches the light, the
			// flank on the far side falls into shadow, and the near flank keeps a
			// little bounce. The falloff is what gives the silhouette its volume; with
			// a flat block fill there is nothing else to read as a form.
			const facing = (bestNx * -0.6 + bestNy * -0.8) * across;
			let shade = 0.66 - across * across * 0.62 + facing * 0.34;
			let flag = FLAG_BODY;
			if (s > shape.dorsal[0] && s < shape.dorsal[1] && across < 0.3) {
				// First dorsal fin, catching the light.
				flag = FLAG_RIDGE;
				shade = 1;
			} else if (s > shape.secondDorsal[0] && s < shape.secondDorsal[1] && across < 0.4) {
				shade = Math.max(shade, 0.82);
			} else if (shape.eye && s > shape.eye[0] && s < shape.eye[1] && across > 0.6) {
				flag = FLAG_EYE;
				shade = 0;
			} else if (s > shape.gills[0] && s < shape.gills[1] && across > 0.58) {
				// Five gill slits.
				if (Math.floor(((s - shape.gills[0]) / (shape.gills[1] - shape.gills[0])) * 5) % 2 === 0) shade *= 0.45;
			} else if (s < 0.05) {
				// Pale snout tip.
				shade = Math.max(shade, 0.7);
			} else if (shape === SHAPES.zebra && s > 0.08 && s < 0.55 && (across < 0.1 || Math.abs(across - 0.6) < 0.08)) {
				// Zebra sharks carry pale ridges down the back.
				shade = Math.max(shade, 0.8);
			} else if (shape.patch !== undefined && shape.patch(s, across, shape.halfWidth(s))) {
				// The pale rim: the belly colour showing over the edge of the back. This is
				// the only cell class in the renderer that paints lighter than the hide.
				flag = FLAG_PALE;
				shade = 1;
			} else if (shape.saddle !== undefined && shape.saddle(s, across, shape.halfWidth(s))) {
				// The grey swoosh behind the dorsal: lighter than the back, darker than the
				// rim. Drawn as its own flag so it cannot inherit the rim's ink.
				flag = FLAG_SADDLE;
				shade = 0.62;
			} else if (this.marked(s, a * bestSign, L, across)) {
				flag = FLAG_MARK;
			}
			this.hitFlag = flag;
			this.hitShade = shade;
			return true;
		}

		const tip = bestSign > 0 ? this.finTipRight : this.finTipLeft;

		// A species with a `paddle` gets a swept, rounded flipper; everything else
		// falls through to the triangular blade below.
		//
		// The paddle is evaluated in polar-ish terms: `t` runs 0 at the body edge to 1
		// at the tip, and at each station the flipper occupies a chord of body length
		// starting at `leading`. That is what produces a rounded tip and a swept
		// leading edge — a triangle cannot, because it has only three vertices and its
		// outer edge is a straight line by construction.
		// `a <= tip` is not a detail. Clamping `a / tip` to 1 without it turns every
		// cell anywhere along the fin's chord into "the fin tip", no matter how far
		// above or below the body it sits — which renders as a spike running off the
		// animal to the edge of the canvas.
		if (shape.paddle !== undefined && tip > 1e-6 && a > 1e-6 && a <= tip) {
			const t = a / tip;
			const { leading, chord } = shape.paddle(t);
			if (u >= L * leading && u <= L * (leading + chord)) {
				this.hitFlag = FLAG_FIN;
				// Brighter toward the tip, so the flipper separates from the body even in
				// a monochrome render.
				this.hitShade = 0.34 + 0.3 * t;
				return true;
			}
		}

		const [p0, p1, p2] = shape.pectoral;
		if (
			shape.paddle === undefined &&
			inTriangle(u, a, L * p0, 0, L * p1, 0, L * p2, tip) &&
			// Falcate (sickle) fins get a concave trailing edge.
			!(shape.falcate && inTriangle(u, a, L * p1, 0, L * (p1 + (p2 - p1) * 0.33), tip * 0.55, L * p2, tip))
		) {
			this.hitFlag = this.marked(s, a * bestSign, L, 0) ? FLAG_MARK : FLAG_FIN;
			this.hitShade = 0.38 + 0.22 * (1 - clamp(a / tip, 0, 1));
			return true;
		}
		const [v0, v1, v2, vr] = shape.pelvic;
		if (
			inTriangle(u, a, L * v0, 0, L * v1, 0, L * v2, L * vr) ||
			// Forked caudal fin.
			(shape.caudal > 0 && inTriangle(u, a, L * 0.86, 0, L * 0.95, 0, L, L * shape.caudal))
		) {
			this.hitFlag = FLAG_FIN;
			this.hitShade = 0.36;
			return true;
		}
		return false;
	}

	/** Whether a body point (s along, v across) falls on a dark marking. */
	private marked(s: number, v: number, L: number, across: number) {
		if (this.shape === SHAPES.tiger) {
			// Wavy vertical bars over the back half, fading out toward the head.
			if (s < 0.2 || s > 0.9 || across > 0.85) return false;
			const wobble = 0.35 * Math.sin((v / L) * 25 + s * 5);
			const bar = Math.sin(s * Math.PI * 2 * 9 + wobble);
			return bar > 0.65 - 0.5 * smoothstep(0.2, 0.42, s) + 0.4 * smoothstep(0.8, 0.9, s);
		}
		if (this.shape === SHAPES.zebra) {
			// Leopard spots on a jittered grid, so they ride along with the skin.
			if (s < 0.07) return false;
			const gu = (s * L) / (L * 0.06);
			const gv = v / (L * 0.045);
			const cu = Math.floor(gu);
			const cv = Math.floor(gv);
			const jx = hash3(cu, cv, this.sharkId) * 0.5 + 0.25;
			const jy = hash3(cu, cv, this.sharkId + 11) * 0.5 + 0.25;
			return (gu - cu - jx) ** 2 + (gv - cv - jy) ** 2 < 0.08;
		}
		return false;
	}

	/**
	 * Build a smooth, undulating render spine from the simulation spine, then
	 * supersample every cell in the shark's bounding box against the shape.
	 * Fully covered cells become solid skin; partial cells become edge glyphs.
	 */
	rasterizeSharks(sharks: readonly Shark[]) {
		const { sharkFlag, sharkShade, sharkKey, sharkDepth, spine, arc, cw, ch, cols, rows } = this;
		sharkFlag.fill(0);
		for (const sh of sharks) {
			const L = sh.length;
			const N = SHARK_NODES;
			const n = sh.nodes;
			const swim = clamp(sh.speed / 60, 0.4, 1.4);
			this.shape = SHAPES[sh.kind];
			this.sharkId = sh.id;

			// Travelling body wave, growing toward the tail.
			for (let k = 0; k < N; k++) {
				const s = k / (N - 1);
				const a = Math.max(0, k - 1);
				const b = Math.min(N - 1, k + 1);
				let tx = n[a * 2]! - n[b * 2]!;
				let ty = n[a * 2 + 1]! - n[b * 2 + 1]!;
				const tl = Math.hypot(tx, ty) || 1;
				tx /= tl;
				ty /= tl;
				// Amplitude grows sharply toward the tail (a whale drives with the rear
				// third and holds the head still), and the flukes inherit the same
				// `sh.phase`, so the tail beat and the body wave stay one motion. A larger
				// amplitude than the original 0.05 is deliberate: at 0.05 the last node
				// moved about a cell, which is invisible at 12px cells — the tail looked
				// rigid because it effectively was.
				const amp = L * 0.075 * (0.06 + 0.94 * Math.pow(s, 2.1)) * swim;
				const off = amp * Math.sin(sh.phase - s * 4.4);
				spine[k * 2] = n[k * 2]! - ty * off;
				spine[k * 2 + 1] = n[k * 2 + 1]! + tx * off;
			}
			arc[0] = 0;
			for (let k = 1; k < N; k++) {
				arc[k] =
					arc[k - 1]! +
					Math.hypot(spine[k * 2]! - spine[(k - 1) * 2]!, spine[k * 2 + 1]! - spine[(k - 1) * 2 + 1]!);
			}
			this.arcTotal = arc[N - 1] || 1;

			// The fluke frame, from the last spine segment rather than the body axis.
			//
			// `spine` already carries the travelling body wave, and its amplitude grows
			// toward the tail, so this segment is the liveliest part of the animal. Using
			// it means the flukes inherit that motion instead of sitting still.
			const lastX = spine[(N - 1) * 2]!;
			const lastY = spine[(N - 1) * 2 + 1]!;
			const prevX = spine[(N - 2) * 2]!;
			const prevY = spine[(N - 2) * 2 + 1]!;
			let tax = lastX - prevX;
			let tay = lastY - prevY;
			const tal = Math.hypot(tax, tay) || 1;
			this.tailX = lastX;
			this.tailY = lastY;
			this.tailAx = tax / tal;
			this.tailAy = tay / tal;
			// The beat. Both terms are driven by the same `sh.phase` the body wave uses,
			// so the flukes stay part of one motion rather than pulsing on their own
			// clock.
			//
			// `tailSpan`: the flukes are widest mid-stroke and fold edge-on at the ends
			// of it, which from above is a slow opening and closing.
			this.tailSpan = 1 + 0.19 * Math.sin(sh.phase - 4.4);
			// `tailBeat`: the pair travels fore and aft as it beats — out on the
			// downstroke, in on the recovery. A quarter-cycle behind the span, so the
			// two never peak together; a stroke that opens and travels at the same
			// instant reads as a mechanical pulse.
			this.tailBeat = L * 0.045 * Math.sin(sh.phase - 4.4 + Math.PI / 2) * swim;

			// Bank into turns: the inside fin foreshortens, the outside one spreads.
			const bank = clamp(sh.turn * 0.45, -0.35, 0.35);
			const flex = 1 + 0.06 * Math.sin(sh.phase * 0.5);
			const reachFin = this.shape.pectoral[3];
			this.finTipRight = L * reachFin * flex * (1 - bank);
			this.finTipLeft = L * reachFin * flex * (1 + bank);

			let minX = Infinity;
			let minY = Infinity;
			let maxX = -Infinity;
			let maxY = -Infinity;
			for (let k = 0; k < N; k++) {
				minX = Math.min(minX, spine[k * 2]!);
				maxX = Math.max(maxX, spine[k * 2]!);
				minY = Math.min(minY, spine[k * 2 + 1]!);
				maxY = Math.max(maxY, spine[k * 2 + 1]!);
			}
			const reach = L * 0.36;
			const c0 = Math.max(0, Math.floor((minX - reach) / cw));
			const c1 = Math.min(cols - 1, Math.floor((maxX + reach) / cw));
			const r0 = Math.max(0, Math.floor((minY - reach) / ch));
			const r1 = Math.min(rows - 1, Math.floor((maxY + reach) / ch));
			if (c0 > c1 || r0 > r1) continue;

			const skipBeyond = L * 0.32 + Math.hypot(cw, ch);
			for (let r = r0; r <= r1; r++) {
				for (let c = c0; c <= c1; c++) {
					const x = c * cw;
					const y = r * ch;
					const centerHit = this.sampleShark(x + cw / 2, y + ch / 2, L);
					if (!centerHit && this.hitDist > skipBeyond) continue;
					const flag = this.hitFlag;
					const shade = this.hitShade;
					const s = this.hitS;
					const v = this.hitV;

					let hits = centerHit ? 1 : 0;
					for (let k = 0; k < SUBSAMPLES.length; k += 2) {
						if (this.sampleShark(x + SUBSAMPLES[k]! * cw, y + SUBSAMPLES[k + 1]! * ch, L)) hits++;
					}
					if (hits === 0) continue;
					const coverage = hits / 5;

					const i = r * cols + c;
					// Body-anchored key so each glyph rides along with the skin.
					const key = (hash3(Math.round(s * 52), Math.round(v / (cw * 0.9)), sh.id) * 4294967295) >>> 0;
					sharkKey[i] = key;
					sharkDepth[i] = sh.depth;

					if (centerHit && coverage >= 0.6) {
						sharkFlag[i] = flag;
						sharkShade[i] = clamp(shade, 0, 1);
					} else {
						sharkFlag[i] = FLAG_EDGE;
						sharkShade[i] = coverage;
					}
				}
			}
		}
	}

}

export class AsciiRenderer extends SharkRaster {
	private readonly ctx: CanvasRenderingContext2D;
	private height = 0;
	private scale = 1;
	private mask?: CanvasGradient;
	private water?: CanvasGradient;
	private readonly specks: number[] = [];
	private readonly wakeBuckets: number[][] = Array.from({length: ALPHA_LEVELS}, () => []);
	private energy = new Float32Array(0);
	private energyTmp = new Float32Array(0);
	/** Cells holding a fish this frame (frame stamp); dots skip them. */
	private fishStamp = new Uint32Array(0);
	private frameId = 0;
	/** Fish cells bucketed by brightness, so each bucket is one fillStyle. */
	private readonly fishBuckets: number[][] = FISH_ALPHAS.map(() => []);

	constructor(private readonly canvas: HTMLCanvasElement, private readonly theme: Colors,
		private readonly chat: boolean, private readonly trails: boolean) {
		super();
		const ctx = canvas.getContext('2d', {alpha:true});
		if (!ctx) throw new Error('2D canvas unavailable');
		this.ctx = ctx;
	}

	/** The same cell classification, ink and glyphs as the main ocean, fit to the
	 * actual animal bounds (including hammerheads and the orca's flukes). */
	preview(shark: Shark) {
		this.resizeGrid(25);
		this.rasterizeSharks([shark]);
		const {ctx, canvas, sharkFlag, cols, cw, ch} = this;
		let left = cols, right = 0, top = this.rows, bottom = 0;
		for (let i=0; i<sharkFlag.length; i++) {
			if (!sharkFlag[i]) continue;
			const x = i%cols, y = Math.floor(i/cols);
			left = Math.min(left, x);
			right = Math.max(right, x+1);
			top = Math.min(top, y);
			bottom = Math.max(bottom, y+1);
		}
		canvas.width = 624;
		canvas.height = 240;
		const sx = (canvas.width - 30) / ((right-left)*cw);
		const sy = Math.min(sx, (canvas.height - 14) / ((bottom-top)*ch));
		ctx.setTransform(sx, 0, 0, sy, (canvas.width-(left+right)*cw*sx)/2,
			(canvas.height-(top+bottom)*ch*sy)/2);
		ctx.font = '700 17px ui-monospace, Menlo, Consolas, monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		this.drawSharks(0);
		ctx.globalAlpha = 1;
	}

	resize(height: number, scale: number) {
		const {ctx, theme, cols, canvas} = this;
		this.height = height;
		this.scale = scale;
		canvas.width = Math.round(WIDTH * scale);
		canvas.height = Math.max(1, Math.round(height * scale));
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ctx.font = '600 15px ui-monospace, Menlo, Consolas, monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const radius = Math.max(WIDTH, height) * 0.58;
		const mask = this.mask = ctx.createRadialGradient(WIDTH/2, height/2, 0, WIDTH/2, height/2, radius);
		mask.addColorStop(0, '#000');
		// Keep the reading area quiet without cutting out individual lines.
		mask.addColorStop(this.chat ? 0.16 : 0.12, '#000');
		mask.addColorStop(this.chat ? 0.48 : 0.40, '#0000');
		const water = this.water = ctx.createLinearGradient(0, 0, 0, height);
		water.addColorStop(0, theme.water + '18');
		water.addColorStop(0.39, theme.water + '04');
		water.addColorStop(1, theme.skin + '12');
		const rows = Math.ceil(height / LINE);
		if (rows === this.rows) return;
		this.resizeGrid(rows);
		const n = rows * cols;
		this.energy = new Float32Array(n);
		this.energyTmp = new Float32Array(n);
		this.fishStamp = new Uint32Array(n);

		this.specks.length = 0;
		for (let i = 0; i < n; i++) {
			if (hash3(i, 21, 27) < 0.035) this.specks.push(i);
		}
	}

	render(world: World, dt: number) {
		const {ctx, scale, canvas, theme, height} = this;
		if (!this.rows || !this.mask || !this.water) return;
		this.rasterizeSharks(world.sharks);
		this.markFish(world);
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ctx.fillStyle = this.water;
		ctx.fillRect(0, 0, WIDTH, height);
		ctx.fillStyle = theme.water;
		for (const i of this.specks) {
			const phase = world.time * 0.54 + i;
			ctx.globalAlpha = 0.14 + 0.08 * Math.sin(phase);
			ctx.fillRect((i % this.cols + 0.48) * CELL + Math.sin(phase * 0.5) * 3,
				Math.floor(i / this.cols) * LINE + 7, i % 8 ? 1.65 : 5, 1.65);
		}
		if (this.trails) {
			if (dt > 0) {
				this.depositWake(world);
				this.diffuse(dt);
			}
			this.drawWake();
		}
		this.drawFish();
		this.drawSharks(world.time);
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'destination-out';
		ctx.fillStyle = this.mask;
		ctx.fillRect(0, 0, WIDTH, height);
		ctx.globalCompositeOperation = 'source-over';
	}
	private cellIndex(x: number, y: number) {
		const c = Math.floor(x / this.cw);
		const r = Math.floor(y / this.ch);
		if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
		return r * this.cols + c;
	}

	private depositWake(world: World) {
		const { energy } = this;
		for (const f of world.fish) {
			if (!f.alive) continue;
			const i = this.cellIndex(f.x, f.y);
			if (i >= 0) energy[i] = Math.min(1.6, energy[i]! + 0.033 + f.alarm * 0.04);
		}
		for (const sh of world.sharks) {
			// The tail sweeps the most water.
			for (let k = SHARK_NODES - 6; k < SHARK_NODES; k++) {
				const i = this.cellIndex(sh.nodes[k * 2]!, sh.nodes[k * 2 + 1]!);
				if (i >= 0) energy[i] = Math.min(1.6, energy[i]! + 0.05 + sh.speed * 0.0012);
			}
		}
	}

	/** Blur + decay so wakes spread out like ripples and fade. */
	private diffuse(dt: number) {
		const { cols, rows, energy, energyTmp: tmp } = this;
		const decay = Math.exp(-dt * 1.5);
		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++) {
				const i = r * cols + c;
				const l = c > 0 ? energy[i - 1]! : energy[i]!;
				const rt = c < cols - 1 ? energy[i + 1]! : energy[i]!;
				const u = r > 0 ? energy[i - cols]! : energy[i]!;
				const d = r < rows - 1 ? energy[i + cols]! : energy[i]!;
				tmp[i] = (energy[i]! * 4 + l + rt + u + d) * 0.125 * decay;
			}
		}
		this.energy = tmp;
		this.energyTmp = energy;
	}

	private drawSharks(time: number) {
		const {ctx, cols, cw, ch, sharkFlag, sharkShade, sharkKey, theme} = this;
		for (let i = 0; i < sharkFlag.length; i++) {
			const flag = sharkFlag[i]!;
			if (!flag) continue;
			const x = i % cols * cw, y = Math.floor(i / cols) * ch;
			const key = sharkKey[i]! >>> 8;
			const shade = sharkShade[i]!;
			const dim = (this.chat ? 0.78 : 0.95) * this.sharkDepth[i]!;
			const highlight = flag === FLAG_RIDGE || flag === FLAG_PALE || flag === FLAG_EYE;
			const ink = flag === FLAG_RIDGE ? theme.ridge : flag === FLAG_PALE ? theme.pale :
				flag === FLAG_EYE ? theme.eye : flag === FLAG_SADDLE ? theme.water : theme.skin;
			let glyph: string;
			if (flag === FLAG_EDGE) {
				const ramp = shade >= 0.4 ? EDGE_HEAVY : EDGE_LIGHT;
				glyph = ramp[key % ramp.length]!;
				ctx.globalAlpha = dim * (0.45 + 0.64 * shade);
			} else {
				if (flag !== FLAG_FIN) {
					ctx.globalAlpha = highlight ? 1 : (0.30 + shade * 0.1) * (this.chat ? 0.82 : 1) * this.sharkDepth[i]!;
					ctx.fillStyle = ink;
					ctx.fillRect(x+0.25, y+0.25, cw-0.5, ch-0.5);
				}
				const ramp = flag === FLAG_EYE ? 'o' : flag === FLAG_PALE ? '.' : flag === FLAG_RIDGE ? RIDGE_GLYPHS :
					flag === FLAG_FIN ? FIN_GLYPHS : flag === FLAG_MARK ? MARK_GLYPHS : null;
				glyph = ramp ? ramp[key % ramp.length]! : SKIN_RAMP[Math.floor((1 - shade) * 8.99)]!;
				ctx.globalAlpha = highlight ? 1 : dim;
			}
			ctx.fillStyle = highlight ? (flag === FLAG_EYE ? theme.pale : theme.eye) :
				shade > 0.45 && Math.sin(shade * 7 + time * 1.6) > 0.9 ? theme.wake : ink;
			ctx.fillText(glyph, x + cw/2, y + ch/2 + 0.7);
		}
	}
	// ── fish and wakes ───────────────────────────────────────────────

	/**
	 * Snap each fish to a cell and bucket it by brightness: far fish are dim,
	 * near fish brighter, and turning or panicking fish glint. Nearer fish claim a
	 * cell first when two land in the same one.
	 */
	private markFish(world: World) {
		const { fishStamp, fishBuckets, sharkFlag } = this;
		const frame = ++this.frameId;
		for (const bucket of fishBuckets) bucket.length = 0;
		for (let pass = 0; pass < 2; pass++) {
			for (const f of world.fish) {
				if (!f.alive || (f.depth > 0.78 ? 0 : 1) !== pass) continue;
				const i = this.cellIndex(f.x, f.y);
				if (i < 0 || fishStamp[i] === frame || sharkFlag[i]) continue;
				fishStamp[i] = frame;
				const glint = clamp(Math.abs(f.turn) / 3.5, 0, 1);
				const v = 0.3 + (0.4 * (f.depth - 0.55)) / 0.45 + 0.3 * Math.max(glint, f.alarm);
				fishBuckets[clamp(Math.floor(v * FISH_ALPHAS.length), 0, FISH_ALPHAS.length - 1)]!.push(i);
			}
		}
	}

	private drawFish() {
		const { ctx, cw, ch, cols, fishBuckets } = this;
		for (let b = 0; b < fishBuckets.length; b++) {
			const bucket = fishBuckets[b]!;
			if (!bucket.length) continue;
			ctx.fillStyle = this.theme.skin;
			ctx.globalAlpha = FISH_ALPHAS[b]! * (this.chat ? 0.58 : 0.8);
			for (const i of bucket) {
				ctx.fillText("-", (i % cols) * cw + cw / 2, ((i / cols) | 0) * ch + ch / 2 + 1);
			}
		}
	}

	private drawWake() {
		const {ctx, energy, fishStamp, frameId, sharkFlag, wakeBuckets, cols} = this;
		for (const bucket of wakeBuckets) bucket.length = 0;
		for (let i = 0; i < energy.length; i++) {
			const e = energy[i]!;
			if (e < 0.045 || sharkFlag[i] || fishStamp[i] === frameId) continue;
			wakeBuckets[Math.min(ALPHA_LEVELS - 1, Math.floor(e * 10))]!.push(i);
		}
		ctx.fillStyle = this.theme.wake;
		for (let b = 0; b < ALPHA_LEVELS; b++) {
			ctx.globalAlpha = (b+1) * (this.chat ? 0.065 : 0.105);
			for (const i of wakeBuckets[b]!) {
				ctx.fillRect((i % cols + 0.42) * CELL, (Math.floor(i / cols) + 0.45) * LINE, 2.2, 2.2);
			}
		}
	}
}
