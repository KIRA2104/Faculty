import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAiReport, getGrowthInsights, tryGetGrowthInsights } from './aiReportService';

const saveEnvironment = () => ({
  key: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL,
  fetch: globalThis.fetch
});

const restoreEnvironment = (saved: ReturnType<typeof saveEnvironment>) => {
  if (saved.key === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = saved.key;
  if (saved.model === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = saved.model;
  globalThis.fetch = saved.fetch;
};

test('reports and insights call the configured Gemini model', async () => {
  const saved = saveEnvironment();
  process.env.GEMINI_API_KEY = 'test-only-key';
  process.env.GEMINI_MODEL = 'test-model';
  const requests: Array<{ url: string; headers: Headers; body: any }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(input), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
    const responseText = requests.length === 1
      ? 'METRIC SNAPSHOT\nEXECUTIVE AUDIT SUMMARY\nSECTION ANALYSIS\nCRITICAL GAPS & RECOMMENDATIONS'
      : JSON.stringify({ professionalSummary: 'A factual summary.', growthAreas: [] });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: responseText }] } }] }), { status: 200 });
  }) as typeof fetch;

  try {
    const report = await generateAiReport(
      { fullName: 'Test Faculty', designation: 'Professor' },
      { grandTotal: 240, percentage: 80, performanceBand: 'Very Good', s1Weighted: 1, s2Weighted: 2, s3Weighted: 3, s4Weighted: 4, s5Weighted: 5 },
      []
    );
    const insights = await getGrowthInsights(
      { fullName: 'Test Faculty', designation: 'Professor' },
      { grandTotal: 240 },
      []
    );
    assert.match(report, /METRIC SNAPSHOT/);
    assert.equal(insights.professionalSummary, 'A factual summary.');
    assert.equal(requests.length, 2);
    assert.match(requests[0].url, /models\/test-model:generateContent$/);
    assert.equal(requests[0].headers.get('x-goog-api-key'), 'test-only-key');
    assert.equal(requests[1].body.generationConfig.responseMimeType, 'application/json');
  } finally {
    restoreEnvironment(saved);
  }
});

test('growth insights return null when Gemini is unavailable', async () => {
  const saved = saveEnvironment();
  process.env.GEMINI_API_KEY = 'test-only-key';
  process.env.GEMINI_MODEL = 'test-model';
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: { message: 'quota exceeded' } }), { status: 429 })) as typeof fetch;
  const originalError = console.error;
  console.error = () => undefined;
  try {
    const insights = await tryGetGrowthInsights({ fullName: 'Test Faculty' }, { grandTotal: 0 }, []);
    assert.equal(insights, null);
  } finally {
    console.error = originalError;
    restoreEnvironment(saved);
  }
});
