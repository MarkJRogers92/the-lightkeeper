// Exercise the production build at a Pages-style prefix or at a supplied URL.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const remote = process.argv[2];
const site = remote ? null : await preview({
  base: '/the-lightkeeper/',
  preview: { host: '127.0.0.1', port: 4289 },
});
const url = remote || site.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
    args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-unsafe-webgpu'] : ['--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [], models = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) errors.push(response.status()+' '+response.url());
    if (response.url().endsWith('.glb')) models.add(response.url());
  });
  try {
    await page.goto(url);
    await page.waitForSelector('#begin:enabled', { timeout: 120000 });
    assert.equal(models.size, 12, 'Each GLB should load once at the project URL');
    assert.equal(await page.evaluate(() => 'watchTest' in window), false, 'Production build expected');
    await page.click('#settings');
    console.log(url, await page.innerText('#tag'), models.size, 'models');
    await page.uncheck('#lock');
    await page.click('#actions button');
    await page.click('#begin');
    await page.getByText('Enter the lighthouse', { exact: true }).waitFor();
    await page.keyboard.press('p');
    await page.getByText('End watch', { exact: true }).click();
    await page.getByText('Return to title', { exact: true }).click();
    await page.click('#night2');
    await page.click('#begin');
    await page.locator('#use:visible').waitFor();
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'The answering bell' }).waitFor();
    await page.getByText('Take the watch', { exact: true }).click();
    await page.getByText('Go out the south door to the bell', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log('Both nights started, and the second register opened and closed.');
  } catch (error) {
    console.error('Game status:', await page.locator('#status').textContent(), errors);
    throw error;
  }
} finally {
  await browser?.close();
  await site?.close();
}
