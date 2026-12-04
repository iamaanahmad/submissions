import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect, onboardDemoShop, resetDemoShop, BILL_URL } from './fixtures';
import {
  HAVE_MODEL,
  SKIP_REASON,
  downloadVoice,
  micFrom,
  openCapture,
  serveModelLocally,
  speak,
} from './voice-helpers';

// MUCS-Hinglish test row 0 is a human lecture about presentation software.
// Fetch it with `node scripts/fetch-voice-benchmark.mjs --clips 1` before this test.
const microphone = micFrom('../../../.voice-bench/clips/mucs-000.wav');
test.use({
  launchOptions: {
    ...microphone.launchOptions,
    executablePath: process.env.CHROME_BIN,
  },
});

test.describe('Recorded lecture does not become an order', () => {
  test.skip(!HAVE_MODEL, SKIP_REASON);
  test.skip(
    !existsSync(resolve('.voice-bench/clips/mucs-000.wav')),
    'Human lecture clip missing: fetch the first benchmark clip.',
  );
  test.setTimeout(240_000);

  test('@voice transcribes human speech but drops unsupported order items', async ({
    page,
    context,
  }, testInfo) => {
    await serveModelLocally(context);
    await resetDemoShop(page);
    await onboardDemoShop(page);
    await openCapture(page);
    await downloadVoice(page);

    const heard = await speak(page, 9);
    expect(heard).toContain('libreoffice');
    await expect(page.getByTestId('parse-summary')).toHaveText(
      'No items found yet. Try adding quantity and item name.',
    );
    await page.screenshot({
      path: testInfo.outputPath('order-lecture-patched.png'),
      fullPage: true,
    });
  });

  test('@voice transcribes human speech but drops unsupported bill lines', async ({
    page,
    context,
  }, testInfo) => {
    await serveModelLocally(context);
    await resetDemoShop(page, BILL_URL);
    await onboardDemoShop(page);
    await page.getByRole('link', { name: /New Bill/ }).click();
    await expect(page.getByRole('heading', { name: 'New bill' })).toBeVisible();
    await downloadVoice(page);

    await page.getByRole('button', { name: 'Start recording' }).click();
    await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
    await page.waitForTimeout(9_000);
    await page.getByRole('button', { name: 'Stop recording' }).click();

    const billText = page.getByLabel('Bill text');
    await expect(billText).not.toHaveValue('', { timeout: 90_000 });
    expect((await billText.inputValue()).toLowerCase()).toContain('libreoffice');
    await expect(page.getByTestId('parse-summary')).toHaveText('0 lines found.');
    await page.screenshot({
      path: testInfo.outputPath('bill-lecture-patched.png'),
      fullPage: true,
    });
  });
});
