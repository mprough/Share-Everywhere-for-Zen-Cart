'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright');

async function main() {
    const fixture = (...args) => execFileSync('php', [path.join(__dirname, 'render-fixture.php'), ...args], {encoding: 'utf8'});
    const html = new Map([
        ['', fixture()],
        ['?appearance=small', fixture('small', 'brand', '0')],
        ['?appearance=large', fixture('large', 'custom', '0')],
    ]);
    const plugin = path.join(__dirname, '..', 'files', 'zc_plugins', 'ShareEverywhere', 'v1.0.10');
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({viewport: {width: 1100, height: 800}});
        const remoteRequests = [];
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.origin !== 'https://shop.example') {
                remoteRequests.push(url.href);
                await route.abort();
            } else if (url.pathname === '/duck') {
                await route.fulfill({contentType: 'text/html', body: html.get(url.search) ?? html.get('')});
            } else if (url.pathname.startsWith('/zc_plugins/ShareEverywhere/v1.0.10/assets/')) {
                await route.fulfill({path: path.join(plugin, url.pathname.split('/v1.0.10/')[1])});
            } else {
                await route.fulfill({status: 404});
            }
        });
        await page.goto('https://shop.example/duck');
        const widget = page.locator('#share-everywhere');
        const toggle = widget.getByRole('button', {name: 'More ways to share'});
        const panel = widget.locator('.se-panel');
        const title = widget.locator('.se-title');
        const facebook = widget.getByRole('link', {name: 'Facebook', exact: true});
        assert.equal(await widget.evaluate(el => el.previousElementSibling.id), 'cartAdd');
        assert.equal(await widget.getAttribute('data-se-layout'), 'compact');
        assert.equal(await title.isVisible(), true);
        assert.equal(await title.textContent(), 'Share this duck');
        assert.equal(await facebook.isVisible(), true);
        assert.equal(await panel.isVisible(), false);
        await toggle.hover();
        await panel.waitFor({state: 'visible'});
        await widget.getByRole('button', {name: 'Product QR code'}).click();
        assert.ok(await widget.locator('canvas').evaluate(canvas => canvas.width > 0 && canvas.height > 0));
        await widget.getByRole('button', {name: 'Close QR code'}).click();
        await toggle.focus();
        await page.keyboard.press('Escape');
        assert.equal(await panel.isVisible(), false);
        await page.keyboard.press('Space');
        assert.equal(await panel.isVisible(), true);
        await page.keyboard.press('Space');
        assert.equal(await panel.isVisible(), false);

        await page.setViewportSize({width: 400, height: 760});
        await widget.getByRole('button', {name: 'Share this duck', exact: true}).waitFor();
        assert.equal(await widget.getAttribute('data-se-layout'), 'single');
        assert.equal(await title.isVisible(), false);
        assert.equal(await facebook.isVisible(), false);
        await widget.getByRole('button', {name: 'Share this duck', exact: true}).click();
        assert.equal(await facebook.isVisible(), true);
        assert.equal(await widget.getByRole('link', {name: 'Follow on Instagram'}).getAttribute('href'),
            'https://www.instagram.com/example/');
        await page.setViewportSize({width: 1100, height: 800});
        const readIcon = () => facebook.locator('.se-icon').evaluate(icon => ({
            width: icon.getBoundingClientRect().width,
            buttonHeight: icon.parentElement.getBoundingClientRect().height,
            color: getComputedStyle(icon).color,
        }));
        await page.goto('https://shop.example/duck');
        assert.deepEqual(await readIcon(), {width: 22, buttonHeight: 48, color: 'rgb(32, 38, 45)'});
        await page.goto('https://shop.example/duck?appearance=small');
        assert.equal(await title.isVisible(), false);
        assert.deepEqual(await readIcon(), {width: 16, buttonHeight: 44, color: 'rgb(8, 102, 255)'});
        await page.goto('https://shop.example/duck?appearance=large');
        assert.deepEqual(await readIcon(), {width: 30, buttonHeight: 56, color: 'rgb(161, 53, 124)'});
        await page.setViewportSize({width: 400, height: 760});
        const iconOnly = widget.getByRole('button', {name: 'Share this duck', exact: true});
        await iconOnly.waitFor();
        assert.equal(await title.isVisible(), false);
        assert.equal(await iconOnly.locator('.se-toggle-label').isVisible(), false);
        await iconOnly.click();
        assert.equal(await facebook.isVisible(), true);
        assert.deepEqual(remoteRequests, []);
        assert.deepEqual(errors, []);
        // Exercise both pre-rendered and dynamically added fields with the production script.
        const admin = await browser.newPage();
        await admin.setContent(`
            <input id="title" data-se-characters="100" maxlength="200">
            <div id="se-custom-links" data-limit="20"></div>
            <template id="se-custom-template"><div data-se-custom>
                <input name="row[__index__][label]" data-se-characters="100" maxlength="200">
            </div></template>
            <button id="se-add-custom">Add</button>`);
        await admin.addScriptTag({path: path.join(plugin, 'assets/admin.js')});
        await admin.click('#se-add-custom');
        for (const field of await admin.locator('[data-se-characters]').all()) {
            const select = (start, end = start) => field.evaluate((el, range) => {
                el.focus();
                el.setSelectionRange(...range);
            }, [start, end]);
            const state = () => field.evaluate(el => [el.value, el.selectionStart, el.selectionEnd]);
            for (const ch of ['A', 'Ж', '猫', '😀']) {
                const value = ch.repeat(99) + 'Z';
                await field.fill(value);
                for (const pos of [0, 25 * ch.length, value.length]) {
                    await select(pos);
                    await admin.keyboard.type('xy');
                    assert.deepEqual(await state(), [value, pos, pos]);
                }
                const pos = 25 * ch.length;
                await select(pos, pos + ch.length);
                await admin.keyboard.insertText('🎁語');
                assert.deepEqual(await state(), [ch.repeat(25) + '🎁' + ch.repeat(73) + 'Z', pos + 2, pos + 2]);
                await field.press('Backspace');
                await admin.keyboard.type('ab');
                assert.deepEqual(await state(), [ch.repeat(25) + 'a' + ch.repeat(73) + 'Z', pos + 1, pos + 1]);
            }
        }
        await admin.close();
    } finally {
        await browser.close();
    }
    console.log('Placement, compact/mobile layouts, hover, keyboard, QR, and local loading checks passed.');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
