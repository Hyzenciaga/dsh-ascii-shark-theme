import { World, type SharkKind } from './world';
import { clamp } from './math';
import { AsciiRenderer, CELL, LINE, WIDTH, type Colors } from './renderer';
export type {SharkKind} from './world';

export const colors = {
	mist: {
		light: {water:'#81969e', wake:'#678e99', skin:'#455b65', ridge:'#aecbd0', eye:'#203740', pale:'#eef5f6'},
		dark: {water:'#91a8af', wake:'#93bcc6', skin:'#acbec6', ridge:'#c0dce0', eye:'#22353c', pale:'#edf5f6'},
	},
	lagoon: {
		light: {water:'#269d99', wake:'#008786', skin:'#135475', ridge:'#78d4ca', eye:'#082e46', pale:'#e8fcfb'},
		dark: {water:'#4ceaca', wake:'#74edd4', skin:'#77c6e8', ridge:'#a2fff0', eye:'#09263b', pale:'#efffff'},
	},
	indigo: {
		light: {water:'#6277db', wake:'#7665c9', skin:'#373c88', ridge:'#aaaeff', eye:'#211949', pale:'#f4f2ff'},
		dark: {water:'#7f97fc', wake:'#ae9dec', skin:'#97aeef', ridge:'#cfc1ff', eye:'#191b46', pale:'#f5f3ff'},
	},
	amber: {
		light: {water:'#d18d3b', wake:'#c7612a', skin:'#854329', ridge:'#ffc377', eye:'#472316', pale:'#fff7dc'},
		dark: {water:'#fbab42', wake:'#f79563', skin:'#f1b376', ridge:'#ffd989', eye:'#412423', pale:'#fff9ed'},
	},
} satisfies Record<string, Record<'light'|'dark', Colors>>;

export interface SeaOptions {
	dark: boolean;
	chat: boolean;
	palette: keyof typeof colors;
	kinds: readonly SharkKind[];
	count: number;
	density: number;
	random: boolean;
	trails: boolean;
}

export function roster({kinds, count, random}: Pick<SeaOptions, 'kinds'|'count'|'random'>) {
	const pool: readonly SharkKind[] = kinds.length ? kinds : ['classic'];
	return Array.from({length: clamp(Math.round(count), 1, 5)}, (_, i) => ({
		kind: pool[random ? Math.floor(Math.random() * pool.length) : i % pool.length]!,
		size: 1 - i * 0.1,
	}));
}

// 105 schooling fish at 100% on a 16:9 canvas. Cap very tall split panes.
export function population(rows: number, density: number) {
	return Math.min(360, Math.round(rows * (WIDTH/CELL) * 105 / 6076 * clamp(density, 0, 150) / 100));
}

export function drawPreview(canvas: HTMLCanvasElement, kind: SharkKind, palette: SeaOptions['palette'], dark: boolean) {
	const world = new World([{kind, size: 1}], 0);
	world.resize(WIDTH, 25 * LINE, CELL, LINE);
	const shark = world.sharks[0]!;
	shark.heading = Math.PI;
	shark.phase = 4.65;
	for (let i = 0; i < shark.nodes.length; i += 2) {
		shark.nodes[i] = WIDTH/2 + (i/(shark.nodes.length-2) - 0.5) * shark.length;
		shark.nodes[i+1] = world.height/2;
	}
	const renderer = new AsciiRenderer(canvas, colors[palette][dark ? 'dark' : 'light'], false, false);
	renderer.preview(shark);
}

// Logical coordinates decouple world physics and cell coverage from screen pixels.
export function createSea(canvas: HTMLCanvasElement, opts: SeaOptions) {
	const world = new World(roster(opts), 0);
	const theme = colors[opts.palette][opts.dark ? 'dark' : 'light'];
	const renderer = new AsciiRenderer(canvas, theme, opts.chat, opts.trails);
	const step = 1 / 60;
	let carry = 0;
	return {
		resize(w: number, h: number, dpr: number) {
			if (!(w > 0 && h > 0)) return;
			const height = WIDTH * h / w;
			// Limit fill rate on Retina and 4K. CSS controls display size.
			const scale = Math.min(w * Math.min(2, dpr) / WIDTH, Math.sqrt(4_000_000 / (WIDTH * height)));
			renderer.resize(height, scale);
			world.resize(WIDTH, height, CELL, LINE);
			world.setPopulation(population(Math.ceil(height/LINE), opts.density));
			world.clear = {x:WIDTH/2, y:height/2, width:WIDTH*(opts.chat ? 0.62 : 0.38), height:height*(opts.chat ? 0.71 : 0.24)};
		},
		setSharkSize(percent: number) { world.setSharkSize(percent); },
		frame(dtSeconds: number) {
			if (!world.width) return;
			carry = Math.min(4 * step, carry + Math.max(0, dtSeconds));
			let elapsed = 0;
			while (carry >= step) {
				world.step(step);
				carry -= step;
				elapsed += step;
			}
			renderer.render(world, elapsed);
		},
	};
}
