const geminiModel = () => process.env.GEMINI_MODEL;

async function generateGeminiText(prompt: string, json = false): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = geminiModel();
  if (!apiKey || !model) throw new Error('Gemini AI is not configured. Add GEMINI_API_KEY and GEMINI_MODEL on the backend.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.GEMINI_TIMEOUT_MS || 45000));
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, ...(json ? { responseMimeType: 'application/json' } : {}) }
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({})) as any;
      throw new Error((body?.error?.message || `Gemini request failed (${response.status})`).slice(0, 300));
    }
    const result = await response.json() as any;
    const text = result?.candidates?.[0]?.content?.parts?.map((part: any) => part.text || '').join('').trim();
    if (!text) throw new Error('Gemini returned an empty response');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateAiReport(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[],
  historicalAppraisals: any[] = [],
  weights: any = null
): Promise<string> {
  const history = historicalAppraisals.length
    ? historicalAppraisals.map((item) => `${item.cycle?.academicYear || 'Past'}: ${item.grandTotal}/300 (${item.performanceBand})`).join('; ')
    : 'No prior history.';
  const scores = kpiScores.map((kpi) => `${kpi.kpiCode}: ${kpi.computedScore || 0}`).join(', ');
  const prompt = `Write a factual faculty appraisal audit report with exactly these sections: METRIC SNAPSHOT, EXECUTIVE AUDIT SUMMARY, SECTION ANALYSIS, CRITICAL GAPS & RECOMMENDATIONS. Use only the supplied data; do not invent evidence or benchmarks.\n\nFaculty: ${facultyData.fullName}\nDesignation: ${facultyData.designation}\nAcademic year: ${appraisalData.cycle?.academicYear || 'Current'}\nTotal: ${appraisalData.grandTotal}/300 (${appraisalData.percentage}%) — ${appraisalData.performanceBand}\nSections: Teaching ${appraisalData.s1Weighted}/${weights?.s1Max ?? 0}; Research ${appraisalData.s2Weighted}/${weights?.s2Max ?? 0}; Outreach ${appraisalData.s3Weighted}/${weights?.s3Max ?? 0}; Service ${appraisalData.s4Weighted}/${weights?.s4Max ?? 0}; Professional ${appraisalData.s5Weighted}/${weights?.s5Max ?? 0}\nHistory: ${history}\nKPI scores: ${scores}`;
  return generateGeminiText(prompt);
}

/** AI enriches an appraisal, but provider outages must not block review or approval. */
export async function tryGenerateAiReport(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[],
  historicalAppraisals: any[] = [],
  weights: any = null
): Promise<string | null> {
  try {
    return await generateAiReport(facultyData, appraisalData, kpiScores, historicalAppraisals, weights);
  } catch (error) {
    console.error('Optional AI report generation failed:', error);
    return null;
  }
}

export async function getGrowthInsights(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[]
): Promise<any> {
  const scores = kpiScores.map((kpi) => ({ code: kpi.kpiCode, score: kpi.computedScore || 0 }));
  const prompt = `Return only valid JSON: {"professionalSummary":"two factual sentences","growthAreas":[{"focus":"area","recommendation":"specific advice"}]}. Base all claims only on these appraisal scores. Faculty: ${facultyData.fullName}; designation: ${facultyData.designation}; total: ${appraisalData.grandTotal}/300; KPI scores: ${JSON.stringify(scores)}`;
  const raw = await generateGeminiText(prompt, true);
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

/** Insights are advisory too; provider outages should not fail an appraisal view. */
export async function tryGetGrowthInsights(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[]
): Promise<any | null> {
  try {
    return await getGrowthInsights(facultyData, appraisalData, kpiScores);
  } catch (error) {
    console.error('Optional AI growth insights failed:', error);
    return null;
  }
}
