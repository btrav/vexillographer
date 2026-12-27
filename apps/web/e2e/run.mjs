/**
 * End-to-end check of the production build, served with the headers of public/_headers.
 * Run `npm run build` first, then `npm run e2e`. Options: a word to match test names against.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { launch, serve } from './serve.mjs';

const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const DESKTOP = { viewport: { width: 1440, height: 960 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const OPENING = 'Very close to Romania and Chad.';

const { url, close } = await serve();
const browser = await launch();
const tests = [];
const test = (name, options, body) => tests.push({ name, options, body });

const button = (page, name) => page.getByRole('button', { name, exact: true });
const verdict = (page) => page.locator('section[aria-label="Verdict"] [aria-live]');
const canvas = (page) => page.locator('#flag svg[role="img"]').first();
/** The flag's shapes and colors, without the selection mark. */
const drawing = (page) => page.locator('#flag [data-layer]').evaluateAll((ps) => ps.map((p) => `${p.dataset.layer} ${p.getAttribute('fill')} ${p.getAttribute('d')}`).join('\n'));
const more = (page) => button(page, 'More layouts (27)');
const isOpen = async (page) => (await more(page).getAttribute('aria-expanded')) === 'true';
/** The layout cards on show: the basic ones, then the rest when they are open. */
const layouts = (page) => page.getByRole('toolbar', { name: /^(Basic|More) layouts$/ }).getByRole('button');
/** The card of one layout, opening the rest of the list if it is there. */
const layout = async (page, name) => {
  const card = layouts(page).filter({ has: page.getByText(name, { exact: true }) });
  if (!(await card.count())) await more(page).click();
  return card;
};
const open = async (page, address = url) => {
  await page.goto(address);
  // The words for the flag arrive on their own, like the comparison.
  await page.locator('#flag svg[aria-label*=": "]').waitFor();
  await verdict(page).filter({ hasNotText: 'Comparing' }).waitFor();
};

test('opens on a flag that is taken, and follows a change of color', DESKTOP, async (page) => {
  await open(page);
  assert.equal(await verdict(page).textContent(), OPENING);
  await page.getByText('They have already discussed this.').waitFor();
  assert.match(await canvas(page).getAttribute('aria-label'), /vertical triband.*blue, yellow and red/i);
  await page.locator('[data-layer="field.1"]').click();
  await page.getByText('Middle stripe is yellow').waitFor();
  await page.getByRole('toolbar', { name: /^Color of/ }).getByRole('button', { name: 'White' }).click();
  await verdict(page).filter({ hasText: 'France' }).waitFor();
  assert.match(await canvas(page).getAttribute('aria-label'), /blue, white and red/);
});

test('draws all 39 layouts, and keeps the chosen one in sight', DESKTOP, async (page) => {
  await open(page);
  assert.equal(await layouts(page).count(), 12);
  await more(page).click();
  const count = await layouts(page).count();
  assert.equal(count, 39);
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    const card = layouts(page).nth(i);
    if ((await card.getAttribute('aria-pressed')) !== 'true') await card.click();
    assert.equal(await card.getAttribute('aria-pressed'), 'true');
    const shapes = await drawing(page);
    assert.ok(shapes.length > 20, `layout ${i} is empty`);
    seen.add(shapes);
    const box = await canvas(page).boundingBox();
    assert.ok(box.width > 300 && box.height > 200);
    const words = await page.locator('section[aria-labelledby="in-words"]').textContent();
    assert.doesNotMatch(words, /undefined|NaN|\[object/);
    const inView = await card.evaluate((el) => {
      const a = el.getBoundingClientRect();
      const b = el.closest('[role="toolbar"]').parentElement.getBoundingClientRect();
      const x = (a.left + a.right) / 2;
      // Nothing may cover its ends either: the button for more layouts sticks to the bottom.
      return a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && [a.top + 4, a.bottom - 4].every((y) => el.contains(document.elementFromPoint(x, y)));
    });
    assert.ok(inView, `layout ${i} is out of sight`);
  }
  assert.equal(seen.size, 39);
});

test('keeps the list of more layouts as it was left, and opens it for a flag that needs it', DESKTOP, async (page) => {
  await open(page);
  assert.equal(await isOpen(page), false);
  assert.ok(await more(page).isVisible());
  await more(page).focus();
  await page.keyboard.press('Enter');
  assert.equal(await layouts(page).count(), 39);
  await page.reload();
  await open(page);
  assert.equal(await isOpen(page), true);
  await more(page).click();
  assert.equal(await layouts(page).count(), 12);
  // Undo brings back a flag with a layout from the closed list.
  await (await layout(page, 'Pile')).click();
  await (await layout(page, 'Saltire')).click();
  await more(page).click();
  assert.equal(await isOpen(page), false);
  await button(page, 'Undo').click();
  assert.equal(await isOpen(page), true);
  assert.equal(await (await layout(page, 'Pile')).getAttribute('aria-pressed'), 'true');
});

test('opens a link to a wavy flag with its card on show', DESKTOP, async (page) => {
  await open(page, `${url}#1.I8pSWJQhohLZO2hBBEyMsCDSUQoHKQIKArMAuMAyMK-trQUA`);
  assert.equal(await isOpen(page), true);
  const card = await layout(page, 'Wavy stripes');
  assert.equal(await card.getAttribute('aria-pressed'), 'true');
  assert.ok(await card.isVisible());
  // Opened by the flag, not by the visitor, so it is not remembered.
  assert.equal(await page.evaluate(() => localStorage.getItem('vexillographer:more-layouts')), null);
});

test('shows every view', DESKTOP, async (page) => {
  await open(page);
  await button(page, 'Waving').click();
  const scene = page.locator('#flag [role="img"]');
  const slider = page.getByRole('slider', { name: 'Wind' });
  assert.equal(await scene.getAttribute('aria-label'), 'Your flag on a pole, waving in a moderate breeze');
  await page.locator('#flag canvas[data-engine^="three.js"]').waitFor({ state: 'visible' });
  await button(page, 'Pause').click();
  assert.equal(await page.getByText('cannot show the 3D version').count(), 0);
  await slider.fill('1');
  await page.getByText('Smoke drifts. A flag mostly hangs. This one is trying.').waitFor();
  await slider.press('ArrowRight');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Force 2 of 10, light breeze');
  await button(page, 'See the other side').click();
  await page.getByText('From behind, the design is mirrored.').waitFor();
  assert.equal(await scene.getAttribute('aria-label'), 'Your flag on a pole, still, in a light breeze, seen from behind');
  await button(page, 'No wind').click();
  await page.getByText('Hanging limp').waitFor();
  await page.getByRole('img', { name: 'Your flag as it looks from 50, 100 and 200 meters' }).waitFor();
  const inked = () =>
    page.locator('#flag canvas[role="img"]').evaluate((c) => {
      const copy = Object.assign(document.createElement('canvas'), { width: 100, height: 100 }).getContext('2d', { willReadFrequently: true });
      copy.drawImage(c, 0, 0, 100, 100);
      const { data } = copy.getImageData(0, 0, 100, 100);
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i]) n++;
      return n / (data.length / 4);
    });
  await assert.doesNotReject(async () => {
    for (let i = 0; i < 40 && (await inked()) < 0.1; i++) await page.waitForTimeout(100);
    assert.ok((await inked()) >= 0.1, 'the hanging flag is empty');
  });
  // The wind is as it was left.
  await button(page, 'Waving').click();
  assert.equal(await slider.inputValue(), '2');
  await button(page, 'See the front').waitFor();
  await button(page, 'Play').waitFor();
  await button(page, 'Measurements').click();
  await page.getByText('Measured in flag units').waitFor();
  assert.ok((await page.locator('#flag svg text').count()) >= 4);
  await button(page, 'Flat').click();
  assert.ok(await drawing(page));
});

const background = (page, name) => page.getByRole('radio', { name: `${name} background`, exact: true });
/** The average color of what is painted behind the flag. Transparent for the plain wall. */
const painted = (page) =>
  page.locator('#flag [data-background] > canvas').first().evaluate((c) => {
    const copy = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    copy.drawImage(c, 0, 0, 1, 1);
    return [...copy.getImageData(0, 0, 1, 1).data];
  });
test('puts the flag in front of six backgrounds, by keyboard, and remembers the choice', DESKTOP, async (page) => {
  const heavy = [];
  page.on('request', (r) => /three|waveScene/.test(r.url()) && heavy.push(r.url()));
  await open(page);
  const shareCard = async () => {
    await button(page, 'Share').click();
    const picture = page.getByRole('dialog').getByRole('img');
    await picture.waitFor();
    const bytes = await picture.getAttribute('src');
    await page.keyboard.press('Escape');
    return bytes;
  };
  const [card, address] = [await shareCard(), page.url()];
  await button(page, 'No wind').click();
  const group = page.getByRole('radiogroup', { name: 'Background' });
  assert.deepEqual(await group.getByRole('radio').evaluateAll((all) => all.map((r) => r.value)), ['gray', 'overcast', 'blue-sky', 'trees', 'dusk', 'building']);
  assert.ok(await background(page, 'Gray').isChecked());
  assert.ok((await painted(page))[3] < 10, 'the plain wall is painted over');
  // One stop for Tab, then arrows, which also choose.
  await background(page, 'Gray').focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await background(page, 'Overcast').isChecked());
  await page.getByText('A white field has little edge against a white sky. The cloud was not consulted.').waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await group.evaluate((g) => g.contains(document.activeElement)), false);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await page.getByText('Light blue fields fade into a clear sky.').waitFor();
  const [r, , b, a] = await painted(page);
  assert.ok(b > r && a === 255, 'the sky is not blue');
  await background(page, 'Dusk').focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await background(page, 'Building').isChecked());
  await page.getByText('Gray and tan fields blend into masonry. The building has seniority.').waitFor();
  const stone = await painted(page);
  assert.ok(stone[0] > stone[2] && stone[3] === 255, 'the building is not of warm stone');
  await background(page, 'Blue sky').check({ force: true });
  assert.deepEqual(heavy, [], 'a flag without wind needs no 3D library');
  assert.equal(await button(page, 'Undo').isEnabled(), false);
  assert.equal(page.url(), address);
  // Shared by both views, and kept on this device.
  await button(page, 'Waving').click();
  assert.ok(await background(page, 'Blue sky').isChecked());
  await background(page, 'Dusk').click({ force: true });
  await page.reload();
  await open(page, page.url());
  await button(page, 'No wind').click();
  assert.ok(await background(page, 'Dusk').isChecked());
  await button(page, 'Voice: Dry').click();
  assert.equal(await page.getByText('It is late.').count(), 0);
  await page.getByText('Navy, black and dark green sink into the evening.').waitFor();
  await button(page, 'Voice: Plain').click();
  assert.ok((await shareCard()) === card, 'the share card changed with the background');
});

test('puts evening light on the flag only at dusk, only on request, and says so', DESKTOP, async (page) => {
  const heavy = [];
  page.on('request', (r) => /three|waveScene/.test(r.url()) && heavy.push(r.url()));
  await open(page);
  const light = page.getByRole('checkbox', { name: 'Evening light on the flag' });
  const notice = page.getByText('Colors shifted by evening light. Not for color matching.');
  const scene = page.locator('#flag [data-background]').first();
  const shareCard = async () => {
    await button(page, 'Share').click();
    const picture = page.getByRole('dialog').getByRole('img');
    await picture.waitFor();
    const bytes = await picture.getAttribute('src');
    await page.keyboard.press('Escape');
    return bytes;
  };
  const card = await shareCard();
  /** Everything outside the scene and the Dusk thumbnail that shows the flag or its colors. */
  const others = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('figure svg path, [data-background] svg path, [aria-label^="Color of"] button')]
        .filter((el) => !el.closest('[data-background="dusk"]'))
        .map((el) => el.getAttribute('fill') ?? el.getAttribute('style'))
        .join(),
    );
  const far = () => page.locator('[data-meters="50"] svg path').evaluateAll((all) => all.map((p) => p.getAttribute('fill')).join());
  const settled = async () => {
    await page.waitForTimeout(300);
    return scene.screenshot();
  };
  await button(page, 'No wind').click();
  for (const name of ['Gray', 'Overcast', 'Blue sky', 'Trees', 'Building']) {
    await background(page, name).check({ force: true });
    assert.equal(await light.count(), 0, name);
  }
  await background(page, 'Dusk').check({ force: true });
  assert.equal(await light.isChecked(), false);
  assert.equal(await notice.count(), 0);
  const [neutral, colors, rest] = [await settled(), await far(), await others()];
  await light.check();
  await notice.waitFor();
  assert.equal(await page.getByRole('status').filter({ hasText: 'Colors shifted' }).count(), 1);
  assert.notEqual(await far(), colors, 'the far flags are not lit');
  assert.ok(!neutral.equals(await settled()));
  assert.equal(await others(), rest, 'the light reached beyond the scene');
  assert.equal(page.url(), url);
  assert.ok((await shareCard()) === card, 'the share card changed with the light');
  // One press back, and the focus is not lost with the button.
  await button(page, 'Back to neutral light').focus();
  await page.keyboard.press('Enter');
  assert.equal(await light.isChecked(), false);
  assert.ok(await light.evaluate((el) => el === document.activeElement));
  assert.equal(await notice.count(), 0);
  await page.getByText('The flag is in neutral light again.').waitFor({ state: 'attached' });
  assert.ok(neutral.equals(await settled()), 'neutral light is not as it was');
  assert.deepEqual(heavy, [], 'a flag without wind needs no 3D library');

  // The same in 3D.
  await button(page, 'Waving').click();
  await page.locator('#flag canvas[data-engine^="three.js"]').waitFor({ state: 'visible' });
  await button(page, 'Pause').click();
  const flying = await settled();
  await light.check();
  await notice.waitFor();
  assert.ok(!flying.equals(await settled()), 'the waving flag is not lit');
  await button(page, 'Back to neutral light').click();
  assert.ok(flying.equals(await settled()));
  // Another background ends it, and so does the end of the visit.
  await light.check();
  await background(page, 'Trees').check({ force: true });
  assert.equal(await notice.count(), 0);
  await background(page, 'Dusk').check({ force: true });
  assert.equal(await light.isChecked(), false);
  await light.check();
  await page.reload();
  await open(page, page.url());
  await button(page, 'Waving').click();
  assert.ok(await background(page, 'Dusk').isChecked());
  assert.equal(await light.isChecked(), false);
});

test('compares with regions and cities too, or with one kind of flag', DESKTOP, async (page) => {
  await open(page);
  const panel = page.locator('#tab-panel');
  // They come after the first verdict, which does not change for nothing.
  await panel.getByText(/^Compared with \d+ national and territorial, \d+ regional and \d+ city flags\./).waitFor();
  assert.equal(await verdict(page).textContent(), OPENING);
  await (await layout(page, 'Bicolor')).click();
  await page.locator('[data-layer="field.0"]').click();
  const color = (name) => page.getByRole('toolbar', { name: /^Color of/ }).getByRole('button', { name });
  await color('Red').click();
  await page.locator('[data-layer="field.1"]').click();
  await color('White').click();
  await verdict(page).filter({ hasText: /^Very close to Indonesia, Monaco and \d+ others\.$/ }).waitFor();
  await panel.getByText(/^About all \d+ flags$/).first().click();
  await panel.getByText(/^Hesse \(Germany\)/).first().waitFor();

  await panel.getByLabel('Compare with').selectOption({ label: 'Countries and territories' });
  await verdict(page).filter({ hasText: /^Very close to Indonesia and Monaco\.$/ }).waitFor();
  await page.reload();
  await open(page);
  assert.equal(await panel.getByLabel('Compare with').inputValue(), 'national');
  await panel.getByLabel('Compare with').selectOption({ label: 'Cities' });
  await panel.getByText(/^Compared with \d+ city flags\./).waitFor();
  assert.doesNotMatch(await verdict(page).textContent(), /Indonesia/);
});

test('goes on without the regional flags when they do not arrive', DESKTOP, async (page) => {
  await page.route(/assets\/regional-/, (route) => route.fulfill({ status: 404, body: '' }));
  await open(page);
  assert.equal(await verdict(page).textContent(), OPENING);
  await page.getByText('The regional and city flags could not be loaded.').waitFor();
  // A random flag then goes by the flags that are there.
  await button(page, 'Surprise me').click();
  await page.locator('#status').filter({ hasText: 'random flag' }).waitFor();
  return { expectErrors: true };
});

test('explains a word of the blazon', DESKTOP, async (page) => {
  await open(page);
  await button(page, 'Azure').click();
  await page.getByText('The heraldic name for blue, in any shade.').waitFor();
});

test('a tip adds fimbriation, which can be hidden, shown and undone', DESKTOP, async (page) => {
  await open(page);
  await (await layout(page, 'Saltire')).click();
  const parts = page.getByRole('toolbar', { name: /^Parts/ });
  await parts.getByRole('button', { name: /^Saltire/ }).click();
  await button(page, 'Red').click();
  await page.getByRole('tab', { name: 'Tips' }).click();
  await page.getByText('Flags are rarely inspected up close.').waitFor();
  await page.getByRole('button', { name: /^Add fimbriation/ }).click();
  assert.match(await drawing(page), /saltire\.fimbriation #FFFFFF/);
  await button(page, 'Hide').click();
  assert.doesNotMatch(await drawing(page), /^saltire/m);
  await parts.getByRole('button', { name: /^Saltire \(hidden\)/ }).waitFor();
  await button(page, 'Show').click();
  assert.match(await drawing(page), /^saltire /m);
  await button(page, 'Undo').click();
  assert.doesNotMatch(await drawing(page), /^saltire/m);
});

test('marks the colors that keep light next to dark, and allows the others', DESKTOP, async (page) => {
  await open(page);
  const chart = page.getByRole('toolbar', { name: /^Color of/ });
  const marked = () => chart.getByRole('button', { description: 'Keeps light next to dark' }).evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
  // The hoist stripe lies beside yellow.
  assert.equal((await marked()).length, 9);
  assert.ok(!(await marked()).includes('Light blue'));
  await page.getByRole('toolbar', { name: /^Parts/ }).getByRole('button', { name: /^Middle stripe/ }).click();
  assert.deepEqual(await marked(), ['White', 'Yellow', 'Light blue']);
  await chart.getByRole('button', { name: 'Black' }).click();
  assert.match(await drawing(page), /field\.1 #111111/);
  await page.getByRole('tab', { name: 'Tips' }).click();
  await page.getByText(/The hoist stripe \(blue\) touches the middle stripe \(black\)/).waitFor();
});

test('surprise, mashup, voice, undo and redo', DESKTOP, async (page) => {
  await open(page);
  const strip = page.locator('#status');
  const start = await drawing(page);
  await button(page, 'Surprise me').click();
  // The first one may wait for the flags it must not match.
  await strip.filter({ hasText: 'random flag' }).waitFor();
  assert.equal(await strip.textContent(), 'Here is a random flag. Change anything you like. Nobody asked for it.');
  const random = await drawing(page);
  assert.notEqual(random, start);

  await button(page, 'Mashup').click();
  const dialog = page.getByRole('dialog');
  const names = await dialog.getByLabel('Colors from').locator('option').allTextContents();
  assert.ok(names.length > 200 && names.length < 300);
  assert.ok(!names.includes('Saudi Arabia'));
  await dialog.getByLabel('Layout from').selectOption({ label: 'Sweden' });
  await dialog.getByLabel('Colors from').selectOption({ label: 'Jamaica' });
  await button(dialog, 'Use this flag').click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(await strip.textContent(), 'Layout borrowed from Sweden. Colors borrowed from Jamaica. They still have theirs.');
  await button(page, 'Voice: Dry').click();
  assert.equal(await strip.textContent(), 'Layout borrowed from Sweden. Colors borrowed from Jamaica.');
  assert.equal(await page.locator('section[aria-label="Verdict"] p').count(), 1);
  const mixed = await drawing(page);

  await button(page, 'Undo').click();
  assert.equal(await drawing(page), random);
  await page.keyboard.press('Control+z');
  assert.equal(await drawing(page), start);
  await button(page, 'Redo').click();
  await button(page, 'Redo').click();
  assert.equal(await drawing(page), mixed);
  // The address follows a moment after the last edit.
  await page.waitForTimeout(500);
  await page.reload();
  await button(page, 'Voice: Plain').waitFor();
  assert.equal(await drawing(page), mixed);
});

test('a copied link opens the same flag elsewhere', DESKTOP, async (page, context) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await (await layout(page, 'Pall')).click();
  await page.getByLabel('Flag name').fill('Tea & <toast>');
  await button(page, 'Share').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('img').waitFor();
  await button(dialog, 'Copy link').click();
  await dialog.getByText('Link copied.').waitFor();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const [picture] = await Promise.all([page.waitForEvent('download'), button(dialog, 'Download picture').click()]);
  assert.equal((await readFile(await picture.path())).subarray(1, 4).toString(), 'PNG');
  await button(dialog, 'Close').click();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Share');

  const other = await context.newPage();
  await open(other, link);
  await other.getByText('Someone sent you this flag.').waitFor();
  assert.equal(await other.getByLabel('Flag name').inputValue(), 'Tea & <toast>');
  assert.equal(await drawing(other), await drawing(page));
  await button(other, 'Make your own').click();
  await other.getByText('Someone sent you this flag.').waitFor({ state: 'detached' });
  await verdict(other).filter({ hasText: OPENING }).waitFor();

  // Pasting a link over the address of an open tab changes only the fragment.
  await other.evaluate((hash) => (window.location.hash = hash), new URL(link).hash);
  await other.getByText('Someone sent you this flag.').waitFor();
  assert.equal(await drawing(other), await drawing(page));
});

test('a damaged link says so and offers a new flag', DESKTOP, async (page) => {
  await page.goto(`${url}#1.I0opJBI`);
  await page.getByRole('heading', { name: 'This link does not hold a complete flag' }).waitFor();
  await button(page, 'Start a new flag').click();
  await verdict(page).filter({ hasText: OPENING }).waitFor();
});

test('refuses an unfit name', DESKTOP, async (page) => {
  await open(page);
  await page.getByLabel('Flag name').fill('white power');
  await page.getByText('That name cannot be used on a flag.').waitFor();
  assert.doesNotMatch(await canvas(page).getAttribute('aria-label'), /power/);
  await button(page, 'Share').click();
  assert.doesNotMatch(await page.getByRole('dialog').getByRole('img').getAttribute('alt'), /power/);
});

test('makes no card and no jokes for a blocked design', DESKTOP, async (page) => {
  await open(page, `${url}#1.I8o8Z2dQZKFEHGHvEJNwgTThhAvLl7A8gtUkQukWAA`);
  assert.equal(await page.locator('section[aria-label="Verdict"] p').count(), 1);
  await button(page, 'Share').click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  assert.equal(await dialog.getByRole('img').count(), 0);
  assert.equal(await button(dialog, 'Download picture').count(), 0);
});

test('exports SVG and PNG', DESKTOP, async (page) => {
  await open(page);
  await page.getByLabel('Flag name').fill('My flag');
  const save = async (name) => {
    await button(page, 'Export').click();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
    return { name: file.suggestedFilename(), data: await readFile(await file.path()) };
  };
  const svg = await save(/^SVG/);
  assert.equal(svg.name, 'my-flag.svg');
  const root = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    return { error: doc.querySelector('parsererror')?.textContent, name: doc.documentElement.localName, paths: doc.querySelectorAll('path').length };
  }, svg.data.toString());
  assert.deepEqual(root, { error: undefined, name: 'svg', paths: 3 });
  const png = await save(/^PNG, small/);
  assert.equal(png.data.readUInt32BE(16), 900);
  assert.equal(png.data.readUInt32BE(20), 600);
});

test('previews color blindness on the canvas and nowhere else', DESKTOP, async (page) => {
  await open(page);
  await page.getByLabel('Color vision preview').selectOption('deuteranopia');
  assert.equal(await page.locator('#flag g[filter="url(#color-vision)"]').count(), 1);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Export').click().then(() => page.getByRole('button', { name: /^SVG/ }).click()),
  ]);
  const svg = (await readFile(await file.path())).toString();
  assert.doesNotMatch(svg, /filter/);
  assert.match(svg, /#0039A6/);
});

test('shows a note once, and stops when asked to', DESKTOP, async (page) => {
  await open(page);
  await (await layout(page, 'Chevron')).click();
  const note = page.locator('[data-card="recognize"]');
  await note.waitFor();
  await button(note, 'Got it').click();
  await note.waitFor({ state: 'detached' });
  await page.waitForTimeout(6100);
  await (await layout(page, 'Pile')).click();
  await page.locator('[data-card="diagonals"]').waitFor();
  await page.getByRole('button', { name: /show tips like this/ }).click();
  await page.waitForTimeout(6100);
  await (await layout(page, 'Saltire')).click();
  assert.equal(await page.locator('[data-card]').count(), 0);
  await button(page, 'Show short notes on flag terms').waitFor();
});

test('keeps a note off the flag at every width', DESKTOP, async (page) => {
  await open(page);
  await (await layout(page, 'Chevron')).click();
  const note = page.locator('[data-card]');
  await note.waitFor();
  for (const [width, height] of [[1440, 900], [1200, 800], [1199, 800], [1000, 700], [861, 700], [860, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    const [a, b] = [await note.boundingBox(), await page.locator('#flag').boundingBox()];
    const apart = a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;
    assert.ok(apart, `the note covers the flag at ${width}x${height}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `the page scrolls sideways at ${width}`);
    const cut = await page.locator('[aria-label="View"]').evaluate((e) => e.scrollWidth - e.clientWidth);
    assert.ok(cut <= 0, `the views are cut off by ${cut} at ${width}`);
    if (width <= 1199) assert.ok(a.y + a.height <= height, `the note is out of sight at ${width}`);
  }
});

test('says so when a part of the page does not arrive', DESKTOP, async (page) => {
  await page.route(/assets\/(compare|MeasurementsView|ShareThisFlag)-/, (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto(url);
  await verdict(page).filter({ hasText: 'The real flags could not be loaded.' }).waitFor();
  await button(page, 'Measurements').click();
  await page.locator('#flag').getByText('This part could not be loaded.').waitFor();
  await button(page, 'Flat').click();
  await button(page, 'Share').click();
  await page.locator('#status').filter({ hasText: 'This part could not be loaded.' }).waitFor();
  assert.ok(await drawing(page));
  return { expectErrors: true };
});

test('works by keyboard alone, with focus always visible', DESKTOP, async (page) => {
  await open(page);
  const stops = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { name: el.getAttribute('aria-label') ?? el.textContent.slice(0, 40), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, seen: r.width > 0 && r.bottom > 0 && r.top < innerHeight };
    });
    if (!stop) break;
    assert.ok(stop.ring && stop.seen, `focus does not show on "${stop.name}"`);
    stops.push(stop.name);
  }
  assert.equal(stops[0], 'Skip to the flag');
  assert.ok(stops.some((s) => s.startsWith('Report an error')), stops.join(' | '));

  await more(page).click();
  await layouts(page).nth(12).focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  assert.equal(await (await layout(page, 'Gyronny')).getAttribute('aria-pressed'), 'true');
  await page.getByRole('tab', { name: 'Similar flags' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('tab', { name: 'Tips' }).getAttribute('aria-selected'), 'true');
});

/** The first stop of Tab in each part of the page, in the order Tab reaches them. */
const tabOrder = async (page) => {
  const seen = [];
  for (let i = 0; i < 70; i++) {
    await page.keyboard.press('Tab');
    const place = await page.evaluate(() => {
      const el = document.activeElement;
      if (el === document.body) return null;
      const at = (selector) => Boolean(el.closest(selector));
      return at('header') ? 'header'
        : at('[aria-labelledby="step-layout"]') ? 'layout'
        : at('[aria-label="View"]') ? 'views'
        : at('[aria-label="Label"]') ? 'label'
        : at('[aria-labelledby="step-part"]') ? 'part'
        : at('[aria-labelledby="step-color"]') ? 'color'
        : at('[aria-labelledby="in-words"]') ? 'words'
        : at('[aria-label="Verdict"]') ? 'verdict'
        : at('[aria-label="More about this flag"]') ? 'similar'
        : 'other';
    });
    if (!place) break;
    if (place !== 'other' && !seen.includes(place)) seen.push(place);
  }
  return seen;
};
test('goes through the steps, then the result, with Tab', DESKTOP, async (page) => {
  await open(page);
  assert.deepEqual(await tabOrder(page), ['header', 'layout', 'views', 'label', 'part', 'color', 'words', 'verdict', 'similar']);
  // Between a phone and three columns the page reads downward.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.reload();
  await open(page);
  assert.deepEqual(await tabOrder(page), ['header', 'layout', 'views', 'label', 'verdict', 'part', 'color', 'words', 'similar']);
});

test('names the flag on its label', DESKTOP, async (page) => {
  await open(page);
  const label = page.locator('section[aria-label="Label"]');
  await label.getByText('Vertical triband, 2:3').waitFor();
  await label.getByText('Blue, yellow and red on screen').waitFor();
  await label.getByText('Lent by the person at the keyboard.').waitFor();
  const name = label.getByLabel('Flag name');
  await name.fill('Two\nlines');
  assert.equal(await name.inputValue(), 'Two lines');
  await name.press('Enter');
  assert.equal(await name.inputValue(), 'Two lines');
  assert.match(await canvas(page).getAttribute('aria-label'), /^Two lines: /);
  await button(page, 'Voice: Dry').click();
  assert.equal(await label.getByText('Lent by').count(), 0);
  await button(page, 'Waving').click();
  assert.ok(await name.isVisible());
});

test('has every control on a phone', PHONE, async (page) => {
  await open(page);
  const label = page.locator('section[aria-label="Label"]');
  await label.getByLabel('Flag name').fill('Pocket');
  await label.getByLabel('Common ratios').selectOption('1:2');
  assert.equal(await label.getByLabel('Length', { exact: true }).inputValue(), '2');
  await button(page, 'Undo').click();
  assert.equal(await label.getByLabel('Length', { exact: true }).inputValue(), '3');
  await button(page, 'Redo').click();
  await page.getByLabel('Color vision preview').selectOption('tritanopia');
  await page.getByText('Seen as: Blue-blind (tritanopia)').waitFor();
  for (const name of ['Lock', 'Add a charge (a symbol)', 'Show color codes and heraldic name']) assert.ok(await button(page, name).isVisible(), name);
  assert.ok(await page.getByText('Size and place', { exact: true }).isVisible());
  // The flag stays in sight while its colors are chosen.
  await page.locator('#step-color').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 300));
  const box = await page.locator('#flag').boundingBox();
  assert.ok(box.y >= -1 && box.y < 5, `the flag is at ${box.y}`);
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 740 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `the page scrolls sideways at ${width}`);
  }
  for (const view of ['Waving', 'No wind']) {
    await button(page, view).click();
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 740 });
      const places = await page.locator('#flag label:has([type="radio"])').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()));
      assert.equal(places.length, 6);
      assert.ok(places.every((p) => p.width >= 44 && p.height >= 44 && p.left >= 0 && p.right <= width), `the backgrounds do not fit at ${width}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${view} scrolls sideways at ${width}`);
    }
  }
});

test('puts the flag and the verdict first on a phone', PHONE, async (page) => {
  await open(page);
  const tops = [];
  for (const place of [canvas(page), verdict(page), page.locator('#step-layout'), page.locator('#step-part'), page.locator('#step-color'), page.locator('#in-words')]) {
    tops.push((await place.boundingBox()).y);
  }
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
  assert.ok(tops[1] < 844, 'the verdict is below the first screen');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
});

test('stays still when reduced motion is asked for', { ...DESKTOP, reducedMotion: 'reduce' }, async (page) => {
  const heavy = [];
  page.on('request', (r) => /three|waveScene/.test(r.url()) && heavy.push(r.url()));
  await open(page);
  await button(page, 'No wind').click();
  await page.getByText('Hanging limp').waitFor();
  await button(page, 'Waving').click();
  await page.getByText('the flag holds still').waitFor();
  assert.equal(await button(page, 'Pause').count(), 0);
  const shot = () => page.locator('#flag [role="img"]').first().screenshot();
  await page.waitForTimeout(300);
  const before = await shot();
  await page.waitForTimeout(500);
  assert.ok(before.equals(await shot()));
  await background(page, 'Dusk').check({ force: true });
  await page.waitForTimeout(300);
  const neutral = await shot();
  await page.getByRole('checkbox', { name: 'Evening light on the flag' }).check();
  await page.waitForTimeout(300);
  assert.ok(!neutral.equals(await shot()), 'the still flag is not lit');
  await background(page, 'Gray').check({ force: true });
  await page.waitForTimeout(300);
  await page.getByRole('slider', { name: 'Wind' }).fill('1');
  await page.waitForTimeout(300);
  assert.ok(!before.equals(await shot()), 'the wind does not change the still flag');
  assert.deepEqual(heavy, [], 'a still flag needs no 3D library');
});

test('draws the flag without WebGL', DESKTOP, async (page) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
    };
  });
  await open(page);
  await button(page, 'Waving').click();
  await page.getByText('This is a simpler drawing.').waitFor();
  assert.equal(await button(page, 'Pause').count(), 0);
  // Not empty: the picture of a plain mat would compress to almost nothing.
  assert.ok((await page.locator('#flag [role="img"]').screenshot()).length > 8000);
  await background(page, 'Dusk').check({ force: true });
  await page.waitForTimeout(300);
  const neutral = await page.locator('#flag [role="img"]').first().screenshot();
  await page.getByRole('checkbox', { name: 'Evening light on the flag' }).check();
  await page.waitForTimeout(300);
  assert.ok(!neutral.equals(await page.locator('#flag [role="img"]').first().screenshot()), 'the simple drawing is not lit');
  return { expectErrors: true };
});

test('has a privacy page', DESKTOP, async (page) => {
  await open(page);
  await page.getByRole('link', { name: 'Privacy' }).click();
  await page.getByRole('heading', { name: 'Privacy' }).waitFor();
  assert.doesNotMatch(await page.content(), /%[A-Z_]+%/);
  await page.getByRole('link', { name: 'Back to Vexillographer' }).click();
  await verdict(page).waitFor();
});

/** axe, and the 44-pixel rule for everything but links and words inside text. */
async function audit(page, where, skip = []) {
  await page.evaluate(axeSource);
  const problems = await page.evaluate(async (skipped) => {
    const { violations } = await window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      rules: Object.fromEntries(skipped.map((id) => [id, { enabled: false }])),
    });
    const small = [...document.querySelectorAll('button, select, input, summary, a')]
      .filter((el) => el.checkVisibility() && !el.closest('p') && !el.disabled)
      .map((el) => [el, (el.type === 'checkbox' ? el.closest('label') : el).getBoundingClientRect()])
      .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
      .map(([el, r]) => `small target: ${el.getAttribute('aria-label') ?? el.textContent.slice(0, 30)} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
    return [...violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.failureSummary.split('\n')[1] ?? ''}`)), ...small];
  }, skip);
  assert.deepEqual(problems, [], where);
}
for (const [device, base] of [['desktop', DESKTOP], ['phone', PHONE]]) {
  for (const colorScheme of ['light', 'dark']) {
    test(`accessibility, ${device}, ${colorScheme}`, { ...base, colorScheme, reducedMotion: 'reduce' }, async (page) => {
      await open(page);
      await audit(page, 'opening flag');
      await more(page).click();
      await audit(page, 'all layouts');
      await (await layout(page, 'Saltire')).click();
      await page.locator('[data-card]').waitFor();
      await page.getByRole('toolbar', { name: /^Parts/ }).getByRole('button', { name: /^Saltire/ }).click();
      await page.getByText('Size and place', { exact: true }).click();
      await button(page, 'Add a charge (a symbol)').click();
      await button(page, 'Show color codes and heraldic name').click();
      await button(page, 'saltire').click();
      for (const tab of ['Tips', 'About']) {
        await page.getByRole('tab', { name: tab }).click();
        await page.locator('#tab-panel').getByText('Loading.').waitFor({ state: 'detached' });
        await audit(page, tab);
      }
      for (const view of ['Waving', 'No wind', 'Measurements']) {
        await button(page, view).click();
        await page.getByText('Loading this view.').waitFor({ state: 'detached' });
        await audit(page, view);
        if (view === 'Measurements') continue;
        for (const name of ['Overcast', 'Blue sky', 'Trees', 'Building', 'Dusk', 'Gray']) {
          await background(page, name).check({ force: true });
          await audit(page, `${view}, ${name}`);
          if (name !== 'Dusk') continue;
          await page.getByRole('checkbox', { name: 'Evening light on the flag' }).check();
          await audit(page, `${view}, evening light`);
        }
      }
      await button(page, 'Export').click();
      // While it is open, the menu covers part of the buttons behind it.
      await audit(page, 'export menu', ['target-size']);
      await page.keyboard.press('Escape');
      for (const name of ['Share', 'Mashup']) {
        await button(page, name).click();
        await page.getByRole('dialog').waitFor();
        await audit(page, name);
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({ state: 'detached' });
      }
      await page.goto(`${url}privacy.html`);
      await audit(page, 'privacy page');
      await page.goto(`${url}#1.broken`);
      await page.getByText('does not hold a complete flag').waitFor();
      await audit(page, 'broken link');
    });
  }
}

const wanted = process.argv[2] ?? '';
let failed = 0;
let ran = 0;
for (const { name, options, body } of tests.filter((t) => t.name.includes(wanted))) {
  ran++;
  const context = await browser.newContext(options);
  context.setDefaultTimeout(10_000);
  const complaints = [];
  context.on('page', (page) => {
    page.on('pageerror', (e) => complaints.push(e.message));
    page.on('console', (m) => {
      // The software renderer used here warns about its own speed.
      if (m.type() === 'error' || (m.type() === 'warning' && !m.text().includes('GL Driver Message'))) complaints.push(m.text());
    });
  });
  try {
    const result = await body(await context.newPage(), context);
    if (!result?.expectErrors) assert.deepEqual(complaints, [], 'console');
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}\n${String(error.message).replace(/^/gm, '      ')}`);
    if (complaints.length) console.log(`      console: ${complaints.join('\n      ')}`);
  } finally {
    await context.close();
  }
}
console.log(`\n${ran - failed} of ${ran} passed`);
await browser.close();
await close();
process.exit(failed || !ran ? 1 : 0);
