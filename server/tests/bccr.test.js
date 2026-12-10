import { jest, describe, test, expect, afterEach } from '@jest/globals';
import { fetchBccrIndicator, BccrConfigurationError } from '../src/services/bccr.js';

afterEach(() => {
  delete process.env.BCCR_EMAIL;
  delete process.env.BCCR_TOKEN;
  delete process.env.BCCR_API_URL;
  delete process.env.BCCR_INDICATOR_SELL;
  jest.restoreAllMocks();
});

describe('BCCR integration', () => {
  test('rejects requests without official credentials', async () => {
    await expect(fetchBccrIndicator({ date: '2026-12-10' })).rejects.toBeInstanceOf(BccrConfigurationError);
  });

  test('requests the official indicator and extracts the returned XML value', async () => {
    process.env.BCCR_EMAIL = 'test@example.com';
    process.env.BCCR_TOKEN = 'test-token';
    process.env.BCCR_API_URL = 'https://bccr.test/indicator';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, text: async () => '<Data><VALUE>512,75</VALUE></Data>' });

    const result = await fetchBccrIndicator({ indicator: 318, date: '2026-12-10' });

    expect(result).toEqual({ indicator: 318, date: '2026-12-10', value: 512.75, source: 'BCCR' });
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('Indicador=318'), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('FechaInicio=10%2F12%2F2026'), expect.anything());
  });
});
