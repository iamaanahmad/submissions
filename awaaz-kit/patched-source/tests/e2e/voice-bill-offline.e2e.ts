import { test, expect, onboardDemoShop, resetDemoShop, BILL_URL } from './fixtures';
import {
  HAVE_MODEL,
  SKIP_REASON,
  controlledBySw,
  downloadVoice,
  micFrom,
  serveModelLocally,
} from './voice-helpers';

// The committed WAV is a synthetic English shop request, not a human recording.
const microphone = micFrom('order-en-sugar-rice.wav');
test.use({
  launchOptions: {
    ...microphone.launchOptions,
    executablePath: process.env.CHROME_BIN,
  },
});

test.describe('Spoken bill works offline', () => {
  test.skip(!HAVE_MODEL, SKIP_REASON);
  test.setTimeout(240_000);

  test('@voice bill speech creates two draft lines and repeats offline', async ({
    page,
    context,
    network,
  }) => {
    const model = await serveModelLocally(context);
    await resetDemoShop(page, BILL_URL);
    await onboardDemoShop(page);
    await controlledBySw(page);
    await page.getByRole('link', { name: /New Bill/ }).click();
    await expect(page.getByRole('heading', { name: 'New bill' })).toBeVisible();
    await downloadVoice(page);
    expect(model.hits()).toBe(4);

    async function recordBill() {
      await page.getByRole('button', { name: 'Start recording' }).click();
      await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
      await page.waitForTimeout(4_000);
      await page.getByRole('button', { name: 'Stop recording' }).click();
      const billText = page.getByLabel('Bill text');
      await expect(billText).not.toHaveValue('', { timeout: 90_000 });
      const heard = (await billText.inputValue()).toLowerCase();
      expect(heard).toContain('sugar');
      expect(heard).toContain('rice');
      await expect(page.getByTestId('parse-summary')).toHaveText('2 lines found.');
    }

    await recordBill();
    const before = model.hits();
    await network.goOffline();
    await page.goto(BILL_URL);
    await page.reload();
    await expect(page.getByText('Sharma Kirana (Demo)')).toBeVisible();
    await page.getByRole('link', { name: /New Bill/ }).click();
    await expect(page.getByText(/Voice is ready on this device/)).toBeVisible();
    await recordBill();
    expect(model.hits()).toBe(before);

    await page.getByRole('button', { name: 'Review lines' }).click();
    await expect(page.getByRole('heading', { name: 'Lines' })).toBeVisible();
    await page.getByRole('button', { name: 'Review bill' }).click();
    const finalize = page.getByRole('button', { name: 'Finalize' });
    await expect(finalize).toBeEnabled();
    await finalize.click();
    const status = page.getByRole('status').filter({ hasText: /Receipt #/ });
    await expect(status).toBeVisible();
    const receipt = /Receipt #(\S+?)\.$/.exec(((await status.textContent()) ?? '').trim())?.[1];
    expect(receipt).toBeTruthy();

    await page.goto(`${BILL_URL}bills`);
    await page.reload();
    await expect(page.getByRole('link', { name: new RegExp(receipt ?? '') })).toHaveCount(1);
    expect(model.hits()).toBe(before);
  });
});
