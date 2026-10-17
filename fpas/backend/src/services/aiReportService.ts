const ollamaUrl = () => process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate';
const ollamaModel = () => process.env.OLLAMA_MODEL || 'gemma3:1b';

async function generateLocalText(prompt: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.OLLAMA_TIMEOUT_MS || 120000));
  try {
    const response = await fetch(ollamaUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: ollamaModel(), prompt, stream: false }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`Local Ollama request failed (${response.status})`);
    const result = await response.json() as { response?: string };
    if (!result.response?.trim()) throw new Error('Local Ollama returned an empty response');
    return result.response.trim();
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
  return generateLocalText(prompt);
}

export async function getGrowthInsights(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[]
): Promise<any> {
  const scores = kpiScores.map((kpi) => ({ code: kpi.kpiCode, score: kpi.computedScore || 0 }));
  const prompt = `Return only valid JSON: {"professionalSummary":"two factual sentences","growthAreas":[{"focus":"area","recommendation":"specific advice"}]}. Base all claims only on these appraisal scores. Faculty: ${facultyData.fullName}; designation: ${facultyData.designation}; total: ${appraisalData.grandTotal}/300; KPI scores: ${JSON.stringify(scores)}`;
  const raw = await generateLocalText(prompt);
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}
