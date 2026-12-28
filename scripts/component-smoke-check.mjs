#!/usr/bin/env node
/**
 * Component smoke check — drives the built component bundle in headless Chrome
 * with real mouse and keyboard input.
 *
 *   node scripts/component-smoke-check.mjs                    # packages/melodic-components/assets
 *   node scripts/component-smoke-check.mjs path/to/bundle.js  # any other build
 *
 * Why this exists: happy-dom has no Popover API, no top layer, no layout and no
 * event retargeting for real input, so the component tests stub all of it. A
 * dropdown whose trigger never closed it, a focus trap that trapped nothing and
 * a search box that could not be typed in all shipped with every test green.
 *
 * Each check names the review item it guards (docs/REVIEW_2026-12-28.md).
 */
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, openPage } from './lib/chrome-driver.mjs';
import { serveDirectory } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(repoRoot, 'packages/melodic-components/assets');
const bundle = resolve(process.argv[2] ?? join(assets, 'melodic-components.js'));

if (!existsSync(bundle)) {
	console.error(`component-smoke-check: bundle not found (${bundle})`);
	process.exit(2);
}

const PAGE = `<!doctype html>
<html>
<head>
<meta charset="utf-8"><title>component smoke</title>
<link rel="stylesheet" href="/bundle.css">
<style>body { margin: 40px; }</style>
</head>
<body>
<script type="module">
	window.M = await import('/bundle.js');

	/** Query through a chain of shadow roots: q('ml-select', 'input'). */
	window.q = (...path) => path.reduce((scope, selector) => (scope?.shadowRoot ?? scope)?.querySelector(selector) ?? null, document);
	/** Centre of an element, for real mouse input. */
	window.at = (element) => {
		const { x, y, width, height } = element.getBoundingClientRect();
		return { x: x + width / 2, y: y + height / 2 };
	};
	window.active = () => {
		let element = document.activeElement;
		while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
		return element?.id || element?.tagName;
	};
	window.ready = true;
</script>
</body>
</html>`;

/** Name, page body and steps. `run` returns what was seen, `expected` what must be. */
const checks = [];
const check = (name, body, run, expected) => checks.push({ name, body, run, expected });

const clickOn = async (page, element) => {
	const { x, y } = await page.evaluate(`at(${element})`);
	await page.mouse.click(x, y);
	await page.settle(250);
};

for (const [tag, panel, content] of [
	['ml-dropdown', '.ml-dropdown__menu', '<ml-dropdown-item value="a">A</ml-dropdown-item>'],
	['ml-popover', '.ml-popover__content', '<p>Text</p>']
]) {
	const isOpen = `q('${tag}', '${panel}').matches(':popover-open')`;

	check(
		`O1 ${tag}: clicking the trigger opens, closes and reopens it`,
		`<${tag}><button slot="trigger" id="trigger">Open</button>${content}</${tag}>`,
		async (page) => {
			const states = [];
			for (let click = 0; click < 3; click++) {
				await clickOn(page, `q('#trigger')`);
				states.push(await page.evaluate(isOpen));
			}
			return states;
		},
		[true, false, true]
	);

	check(
		`O9 ${tag}: the last of back-to-back open()/close() calls wins`,
		`<${tag}><button slot="trigger">Open</button>${content}</${tag}>`,
		async (page) => {
			const states = [];
			for (const calls of ['c.open(); c.close();', 'c.open();', 'c.close(); c.open();']) {
				await page.evaluate(`(() => { const c = q('${tag}').component; ${calls} })()`);
				await page.settle(200);
				states.push(await page.evaluate(isOpen));
			}
			return states;
		},
		[false, true, true]
	);

	check(
		`O10 ${tag}: works after being detached and attached again`,
		`<${tag}><button slot="trigger" id="trigger">Open</button>${content}</${tag}>`,
		async (page) => {
			await page.evaluate(`(async () => {
				const el = q('${tag}');
				el.remove();
				await new Promise((done) => setTimeout(done, 20));
				document.body.append(el);
				window.events = [];
				el.addEventListener('ml:open', () => events.push('open'));
				el.addEventListener('ml:close', () => events.push('close'));
			})()`);
			await clickOn(page, `q('#trigger')`);
			const below = await page.evaluate(`q('${tag}', '${panel}').getBoundingClientRect().top > q('#trigger').getBoundingClientRect().top`);
			await clickOn(page, `q('#trigger')`);
			return [below, ...(await page.evaluate('events'))];
		},
		[true, 'open', 'close']
	);
}

check(
	'O2 ml-popover: Tab stays inside the open popover',
	`<ml-popover><button slot="trigger" id="trigger">Open</button>
		<button id="first">1</button><button id="last">2</button><button id="roving" tabindex="-1">3</button>
	</ml-popover><button id="outside">Outside</button>`,
	async (page) => {
		await clickOn(page, `q('#trigger')`);
		const focus = [await page.evaluate('active()')];
		for (let tab = 0; tab < 3; tab++) {
			await page.keyboard.press('Tab');
			focus.push(await page.evaluate('active()'));
		}
		return focus;
	},
	['first', 'last', 'first', 'last']
);

for (const side of ['left', 'right']) {
	check(
		`O3/O12 ml-app-shell: the ${side} mobile sidebar opens and takes focus`,
		`<ml-app-shell sidebar-position="${side}" style="position:fixed;inset:0"><nav slot="sidebar"><a id="link" href="#x">Link</a></nav><main>Main</main></ml-app-shell>`,
		async (page) => {
			await page.setViewport(500, 700);
			await page.settle(400);
			// Closed: the links must not be reachable by Tab.
			const reachable = await page.evaluate(`(q('#link').focus(), active() === 'link')`);
			await clickOn(page, `q('ml-app-shell', '.ml-app-shell__menu-btn')`);
			await page.settle(300);
			return page.evaluate(`(() => {
				const box = q('ml-app-shell', '.ml-app-shell__sidebar').getBoundingClientRect();
				return { reachableWhenClosed: ${reachable}, onScreen: box.left >= 0 && box.right <= innerWidth, focus: active() };
			})()`);
		},
		{ reachableWhenClosed: false, onScreen: true, focus: 'link' }
	);
}

check(
	'O4 ml-tooltip: sits next to its trigger inside a dialog',
	`<ml-dialog><p>Text</p><ml-tooltip content="Tip" placement="top"><button id="trigger">Hover</button></ml-tooltip></ml-dialog>`,
	async (page) => {
		await page.evaluate(`q('ml-dialog').component.open()`);
		await page.settle(500);
		const { x, y } = await page.evaluate(`at(q('#trigger'))`);
		await page.mouse.move(x, y);
		await page.settle(600);
		return page.evaluate(`(() => {
			const tip = q('ml-tooltip', '.ml-tooltip__content').getBoundingClientRect();
			const trigger = q('#trigger').getBoundingClientRect();
			return Math.abs(tip.left + tip.width / 2 - trigger.left - trigger.width / 2) < 2 && Math.abs(trigger.top - tip.bottom - 8) < 2;
		})()`);
	},
	true
);

check(
	'O5 ml-dropdown: an open menu follows scrolling inside ml-app-shell',
	`<ml-app-shell style="position:fixed;inset:0"><div style="height:200px"></div>
		<ml-dropdown><button slot="trigger" id="trigger">Open</button><ml-dropdown-item value="a">A</ml-dropdown-item></ml-dropdown>
		<div style="height:3000px"></div></ml-app-shell>`,
	async (page) => {
		await clickOn(page, `q('#trigger')`);
		const gap = `q('ml-dropdown', '.ml-dropdown__menu').getBoundingClientRect().top - q('#trigger').getBoundingClientRect().top`;
		const before = await page.evaluate(gap);
		await page.evaluate(`void (q('ml-app-shell', '.ml-app-shell__content').scrollTop = 100)`);
		await page.settle(200);
		return Math.abs((await page.evaluate(gap)) - before) < 1;
	},
	true
);

for (const tag of ['ml-dialog', 'ml-drawer']) {
	const isOpen = `q('${tag}', 'dialog').open`;

	check(
		`O6 ${tag}: a drag from the content to the backdrop keeps it open, a backdrop click closes it`,
		`<${tag}><input id="field" value="some text"></${tag}>`,
		async (page) => {
			await page.evaluate(`q('${tag}').component.open()`);
			await page.settle(500);
			await page.mouse.drag(await page.evaluate(`at(q('#field'))`), { x: 10, y: 10 });
			await page.settle(500);
			const afterDrag = await page.evaluate(isOpen);
			await page.mouse.click(10, 10);
			await page.settle(500);
			return [afterDrag, await page.evaluate(isOpen)];
		},
		[true, false]
	);

	check(
		`O10 ${tag}: opens after being moved while open, and after being attached again`,
		`<${tag}><p>Text</p></${tag}><section></section>`,
		async (page) =>
			page.evaluate(`(async () => {
				const wait = (ms) => new Promise((done) => setTimeout(done, ms));
				const el = q('${tag}');
				const states = [];
				el.component.open();
				await wait(400);
				document.querySelector('section').append(el);
				await wait(50);
				states.push(${isOpen});
				el.component.open();
				await wait(400);
				states.push(q('${tag}', 'dialog').matches(':modal'));
				el.remove();
				await wait(50);
				document.body.append(el);
				el.component.open();
				await wait(400);
				states.push(q('${tag}', 'dialog').matches(':modal'));
				return states;
			})()`),
		[false, true, true]
	);
}

const DEFINE_DIALOG = `
	class SmokeDialog { onDialogRefSet(ref) { window.ref = ref; } }
	M.MelodicComponent({ selector: 'smoke-dialog', template: () => M.html\`<ml-dialog><input></ml-dialog>\` })(SmokeDialog);
	window.service = M.Injector.get(M.DialogService);
	SmokeDialog.selector ??= 'smoke-dialog';
`;

check(
	'O7 DialogService: disableClose survives repeated Escape',
	'',
	async (page) => {
		await page.evaluate(`{ ${DEFINE_DIALOG} service.open(SmokeDialog, { disableClose: true }); }`);
		await page.settle(400);
		const states = [];
		for (let escape = 0; escape < 4; escape++) {
			await page.keyboard.press('Escape');
			await page.settle(100);
			states.push(await page.evaluate(`!!q('smoke-dialog', 'ml-dialog', 'dialog')?.open`));
		}
		return states;
	},
	[true, true, true, true]
);

check(
	'O8 DialogService: close() then open() stays mounted and reports one close',
	'',
	async (page) =>
		page.evaluate(`(async () => {
			${DEFINE_DIALOG}
			window.results = [];
			service.open(SmokeDialog).afterClosed((result) => results.push(result));
			ref.close('A');
			ref.open();
			await new Promise((done) => setTimeout(done, 300));
			return [results, document.querySelectorAll('smoke-dialog').length, q('smoke-dialog', 'ml-dialog', 'dialog').open];
		})()`),
	[['A'], 1, true]
);

check(
	'O16 ml-card: a clickable card is reached with Tab and activated with Enter',
	`<ml-card clickable>Card</ml-card>`,
	async (page) => {
		await page.evaluate(`{ window.clicks = 0; q('ml-card').addEventListener('ml:click', () => clicks++); }`);
		await page.keyboard.press('Tab');
		await page.keyboard.press('Enter');
		return page.evaluate('clicks');
	},
	1
);

check(
	'O17 ml-popover: Escape closes a manual popover with text-only content',
	`<ml-popover manual><button slot="trigger" id="trigger">Open</button><p>Text</p></ml-popover>`,
	async (page) => {
		await clickOn(page, `q('#trigger')`);
		await page.keyboard.press('Escape');
		await page.settle(200);
		return page.evaluate(`q('ml-popover', '.ml-popover__content').matches(':popover-open')`);
	},
	false
);

check(
	'O18 ml-dialog: closing it closes a popover slotted into it',
	`<ml-dialog><ml-popover manual><button slot="trigger">Open</button><p>Text</p></ml-popover></ml-dialog>`,
	async (page) =>
		page.evaluate(`(async () => {
			const wait = () => new Promise((done) => setTimeout(done, 200));
			q('ml-dialog').component.open();
			q('ml-popover').component.open();
			await wait();
			q('ml-dialog').component.close();
			await wait();
			return q('ml-popover', '.ml-popover__content').matches(':popover-open');
		})()`),
	false
);

check(
	'O19 ml-container: does not overflow its parent',
	`<div style="width:300px"><ml-container>Text</ml-container></div>`,
	async (page) => page.evaluate(`q('ml-container', '.ml-container').getBoundingClientRect().width`),
	300
);

check(
	'O21 ml-tooltip: a wide tooltip is centred when it first shows',
	`<div style="padding:100px 300px"><ml-tooltip content="${'A long tooltip text '.repeat(6)}"><button id="trigger">Hover</button></ml-tooltip></div>`,
	async (page) => {
		const { x, y } = await page.evaluate(`at(q('#trigger'))`);
		await page.mouse.move(x, y);
		await page.settle(600);
		return page.evaluate(`Math.abs(at(q('ml-tooltip', '.ml-tooltip__content')).x - at(q('#trigger')).x) < 2`);
	},
	true
);

check(
	'F1 ml-select: the multi-select search box can be typed in',
	`<ml-select multiple label="Fruit"></ml-select>`,
	async (page) => {
		await page.evaluate(`void (q('ml-select').options = ['Apple', 'Banana', 'Cherry'].map((label) => ({ value: label, label })))`);
		await page.settle(100);
		await clickOn(page, `q('ml-select', '.ml-select__search')`);
		await page.keyboard.type('ban');
		await page.settle(200);
		return page.evaluate(`[q('ml-select', '.ml-select__search').value, q('ml-select').shadowRoot.querySelectorAll('[role="option"]').length]`);
	},
	['ban', 1]
);

check(
	'F2 ml-button: a disabled or loading button does not fire click',
	`<ml-button id="disabled" disabled>Disabled</ml-button><ml-button id="loading" loading>Loading</ml-button><ml-button id="enabled">Enabled</ml-button>`,
	async (page) => {
		await page.evaluate(`{ window.clicks = []; document.querySelectorAll('ml-button').forEach((b) => b.addEventListener('click', () => clicks.push(b.id))); }`);
		for (const id of ['disabled', 'loading', 'enabled']) await clickOn(page, `q('#${id}')`);
		return page.evaluate('clicks');
	},
	['enabled']
);

check(
	'D1 ml-table: virtual rows stay visible when the rows shrink while scrolled',
	`<div style="height:400px"><ml-table virtual></ml-table></div>`,
	async (page) => {
		await page.evaluate(`{
			const table = q('ml-table');
			const rows = Array.from({ length: 10000 }, (_, id) => ({ id, name: 'Row ' + id }));
			table.columns = [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }];
			table.rows = rows;
			window.shrink = () => { table.rows = rows.slice(0, 100); };
		}`);
		await page.settle(300);
		await page.evaluate(`void (q('ml-table', '.ml-table__wrapper').scrollTop = 1e7)`);
		await page.settle(300);
		await page.evaluate('shrink()');
		await page.settle(300);
		return page.evaluate(`(() => {
			const view = q('ml-table', '.ml-table__wrapper').getBoundingClientRect();
			return [...q('ml-table').shadowRoot.querySelectorAll('tbody tr:not(.ml-table__spacer)')].some((row) => {
				const box = row.getBoundingClientRect();
				return box.height > 0 && box.bottom > view.top && box.top < view.bottom;
			});
		})()`);
	},
	true
);

/** Computed style inside a component, with transitions off so it is the final value. */
const styleOf = (page, path, property) => page.evaluate(`(() => {
	const element = q(${path.map((part) => JSON.stringify(part)).join(', ')});
	element.style.transition = 'none';
	return getComputedStyle(element)[${JSON.stringify(property)}];
})()`);

// Each token has to beat the variant or size class that sets the same property.
for (const [name, body, path, property, expected] of [
	['component token over a variant', '<ml-button variant="secondary" style="--ml-button-bg: rgb(1, 2, 3)">B</ml-button>', ['ml-button', '.ml-button'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['variant token', '<div style="--ml-button-secondary-bg: rgb(1, 2, 3)"><ml-button variant="secondary">B</ml-button></div>', ['ml-button', '.ml-button'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['component token over a variant token', '<div style="--ml-button-secondary-bg: red"><ml-button variant="secondary" style="--ml-button-bg: rgb(1, 2, 3)">B</ml-button></div>', ['ml-button', '.ml-button'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['inherited size token', '<div style="--ml-button-height: 61px"><ml-button size="sm">B</ml-button></div>', ['ml-button', '.ml-button'], 'height', '61px'],
	['badge variant', '<ml-badge variant="secondary" style="--ml-badge-secondary-bg: rgb(1, 2, 3)">B</ml-badge>', ['ml-badge', '.ml-badge'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['badge short name', '<ml-badge variant="success" style="--ml-badge-color: rgb(1, 2, 3)">B</ml-badge>', ['ml-badge', '.ml-badge'], 'color', 'rgb(1, 2, 3)'],
	['alert', '<ml-alert variant="error" style="--ml-alert-bg: rgb(1, 2, 3)">B</ml-alert>', ['ml-alert', '.ml-alert'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['card shadow', '<ml-card variant="elevated" style="--ml-card-shadow: none">B</ml-card>', ['ml-card', '.ml-card'], 'boxShadow', 'none'],
	['input size', '<ml-input size="lg" style="--ml-input-font-size: 31px"></ml-input>', ['ml-input', '.ml-input__field'], 'fontSize', '31px'],
	['textarea size', '<ml-textarea size="lg" style="--ml-textarea-font-size: 31px"></ml-textarea>', ['ml-textarea', '.ml-textarea__field'], 'fontSize', '31px'],
	['circle progress', '<ml-progress shape="circle" variant="success" value="40" style="--ml-progress-circle-success-fill-color: rgb(1, 2, 3)"></ml-progress>', ['ml-progress', '.ml-progress-circle__fill'], 'stroke', 'rgb(1, 2, 3)'],
	['half-circle progress', '<ml-progress shape="half-circle" value="40" style="--ml-progress-half-fill-color: rgb(1, 2, 3)"></ml-progress>', ['ml-progress', '.ml-progress-half__fill'], 'stroke', 'rgb(1, 2, 3)'],
	['spinner color', '<ml-spinner style="--ml-spinner-color: rgb(1, 2, 3)"></ml-spinner>', ['ml-spinner', '.spinner__indicator'], 'stroke', 'rgb(1, 2, 3)'],
	['icon size', '<ml-icon icon="house" size="lg" style="--ml-icon-size: 61px"></ml-icon>', ['ml-icon', 'i'], 'fontSize', '61px'],
	['checked toggle offset', '<ml-toggle size="lg" checked style="--ml-toggle-thumb-translate: 61px"></ml-toggle>', ['ml-toggle', '.ml-toggle__thumb'], 'transform', 'matrix(1, 0, 0, 1, 61, 0)'],
	['sans stat value', '<ml-stat-card value="1" value-font="sans" style="--ml-stat-card-value-sans-weight: 300"></ml-stat-card>', ['ml-stat-card', '[part="value"]'], 'fontWeight', '300'],
	['sidebar item badge', '<ml-sidebar-item label="A" badge="3" badge-color="error" style="--ml-sidebar-item-badge-error-bg: rgb(1, 2, 3)"></ml-sidebar-item>', ['ml-sidebar-item', '.ml-sidebar-item__badge'], 'backgroundColor', 'rgb(1, 2, 3)'],
	['form-field size', '<ml-form-field size="lg" label="L" style="--ml-form-field-input-font-size: 31px"><input id="slotted"></ml-form-field>', ['#slotted'], 'fontSize', '31px'],
	['slim sidebar stays collapsed', '<ml-sidebar variant="slim" style="--ml-sidebar-width: 300px"></ml-sidebar>', ['ml-sidebar', '.ml-sidebar'], 'width', '64px'],
	['::part()', '<style>ml-button::part(base) { letter-spacing: 7px }</style><ml-button>B</ml-button>', ['ml-button', '.ml-button'], 'letterSpacing', '7px']
]) {
	check(`Style override: ${name}`, body, (page) => styleOf(page, path, property), expected);
}

check(
	'Style override: melodic-styles rules win for components created before and after they load',
	'<ml-button id="before">B</ml-button>',
	async (page) => {
		await page.evaluate(`(async () => {
			document.head.insertAdjacentHTML('beforeend', '<style melodic-styles>.ml-button { text-align: right }</style>');
			await M.refreshGlobalStyles();
			document.body.insertAdjacentHTML('beforeend', '<ml-button id="after">B</ml-button>');
		})()`);
		await page.settle(100);
		return [await styleOf(page, ['#before', '.ml-button'], 'textAlign'), await styleOf(page, ['#after', '.ml-button'], 'textAlign')];
	},
	['right', 'right']
);

const site = mkdtempSync(join(tmpdir(), 'melodic-component-smoke-'));
writeFileSync(join(site, 'index.html'), PAGE);
copyFileSync(bundle, join(site, 'bundle.js'));
const css = [join(dirname(bundle), 'melodic-components.css'), join(assets, 'melodic-components.css')].find(existsSync);
if (css) copyFileSync(css, join(site, 'bundle.css'));

let failures = 0;
let server;
let chrome;

try {
	server = await serveDirectory(site);
	chrome = await launchChrome();

	for (const { name, body, run, expected } of checks) {
		// A page each: an open dialog or a stuck popover must not leak into the next check.
		const page = await openPage(chrome.wsUrl, `${server.origin}/`, { settleMs: 50 });
		let detail = '';
		try {
			await page.emulateFocus();
			await page.setViewport(1000, 700);
			if (!(await page.evaluate('window.ready === true'))) throw new Error(`bundle did not load: ${page.pageErrors.join(' | ')}`);
			await page.evaluate(`document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(body)})`);
			await page.settle(150);

			const actual = await run(page);
			if (JSON.stringify(actual) !== JSON.stringify(expected)) {
				detail = `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`;
			} else if (page.pageErrors.length > 0) {
				detail = `uncaught: ${page.pageErrors[0]}`;
			}
		} catch (error) {
			detail = error.message;
		} finally {
			await page.close();
		}

		if (detail) failures++;
		console.log(`${detail ? 'FAIL' : 'ok  '} ${name}${detail ? ` — ${detail.split('\n')[0].slice(0, 220)}` : ''}`);
	}
} finally {
	chrome?.close();
	server?.close();
	rmSync(site, { recursive: true, force: true });
}

console.log(`\n${checks.length - failures}/${checks.length} checks passed (${bundle})`);
process.exit(failures > 0 ? 1 : 0);
