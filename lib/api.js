const BASE_URL = process.env.API_URL || 'https://test.royalcaribbean.com.tr/api/v1/package/json';

export async function fetchEndpoint(path, params = {}) {
  const url = new URL(BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const start = Date.now();
  try {
    const response = await fetch(url.toString(), {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(30000),
    });
    const elapsed = Date.now() - start;
    const text = await response.text();

    let data = null;
    let jsonValid = false;
    try {
      data = JSON.parse(text);
      jsonValid = true;
    } catch {}

    return {
      url: url.toString(),
      status: response.status,
      ok: response.ok,
      elapsed,
      jsonValid,
      data,
      rawLength: text.length,
      error: null,
    };
  } catch (err) {
    return {
      url: url.toString(),
      status: null,
      ok: false,
      elapsed: Date.now() - start,
      jsonValid: false,
      data: null,
      rawLength: 0,
      error: err.message,
    };
  }
}

export function getEndpoints() {
  return [
    { name: 'All Packages', params: {} },
    { name: 'Package by ID', params: { packageId: 'SI4BH169' } },
    { name: 'Date Range', params: { startDate: '2025-03-01', endDate: '2025-12-31' } },
    { name: 'Visa Free', params: { visaFree: 'true' } },
  ];
}
