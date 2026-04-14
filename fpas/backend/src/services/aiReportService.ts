// Uses local Ollama for AI report generation (no API key / rate limits)
const OLLAMA_URL = 'http://localhost:11434/api/chat';
const OLLAMA_MODEL = 'gemma3:1b';

export async function generateAiReport(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[],
  historicalAppraisals: any[] = [],
  weights: any = null
): Promise<string> {
  const utilization = weights ? {
    s1: weights.s1Max ? `${Math.round((appraisalData.s1Weighted / weights.s1Max) * 100)}%` : 'N/A',
    s2: weights.s2Max ? `${Math.round((appraisalData.s2Weighted / weights.s2Max) * 100)}%` : 'N/A',
    s3: weights.s3Max ? `${Math.round((appraisalData.s3Weighted / weights.s3Max) * 100)}%` : 'N/A',
    s4: weights.s4Max ? `${Math.round((appraisalData.s4Weighted / weights.s4Max) * 100)}%` : 'N/A',
    s5: weights.s5Max ? `${Math.round((appraisalData.s5Weighted / weights.s5Max) * 100)}%` : 'N/A',
  } : null;

  const historicalSnippet = historicalAppraisals.length > 0
    ? historicalAppraisals.map(h => `${h.cycle?.academicYear || 'Past'}: ${h.grandTotal}/300 (${h.performanceBand})`).join('; ')
    : 'No prior history.';

  const highlights = kpiScores
    .filter((k: any) => (k.computedScore || 0) > 0)
    .slice(0, 12)
    .map((k: any) => `${k.kpiCode}: ${k.computedScore}`)
    .join(', ');

  const prompt = `You are an Academic Performance Auditor. Output ONLY the formal report. Do NOT include greetings, conversational text, questions, or follow-up offers. Start directly with the report heading.

FACULTY PERFORMANCE APPRAISAL REPORT
=====================================
Name: ${facultyData.fullName}
Designation: ${facultyData.designation} (ID: ${facultyData.employeeId})
Academic Year: ${appraisalData.cycle?.academicYear || 'Current'}
Grand Total: ${appraisalData.grandTotal}/300 (${appraisalData.percentage}%) — ${appraisalData.performanceBand}

SECTION SCORES:
- Teaching: ${appraisalData.s1Weighted}/${weights?.s1Max || 125} (${utilization?.s1})
- Research: ${appraisalData.s2Weighted}/${weights?.s2Max || 50} (${utilization?.s2})
- Outreach: ${appraisalData.s3Weighted}/${weights?.s3Max || 50} (${utilization?.s3})
- Service: ${appraisalData.s4Weighted}/${weights?.s4Max || 30} (${utilization?.s4})
- Qualities: ${appraisalData.s5Weighted}/${weights?.s5Max || 45} (${utilization?.s5})

HISTORY: ${historicalSnippet}
KEY KPIs: ${highlights}

Write a structured audit report with exactly these 4 sections:
# METRIC SNAPSHOT
[Table-style summary comparing scores to benchmarks, including variance and utilization %]

# EXECUTIVE AUDIT SUMMARY
[2-3 paragraphs: overall performance level, designation-alignment, key strengths]

# SECTION ANALYSIS
[Bullet-point analysis per section: what is strong, what is underutilized, specific KPI gaps]

# CRITICAL GAPS & RECOMMENDATIONS
[Numbered, specific, measurable recommendations tied to KPI data]

Output the report now. Do not add any text after the Recommendations section.`;

  // Strip conversational wrappers the model might add
  const cleanOutput = (raw: string): string => {
    // Remove leading conversational lines (e.g. "Okay, here's...", "Sure!", "Of course!")
    const lines = raw.split('\n');
    let start = 0;
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const l = lines[i].toLowerCase().trim();
      if (l.startsWith('okay') || l.startsWith('sure') || l.startsWith('here') || l.startsWith('of course') || l === '') {
        start = i + 1;
      } else {
        break;
      }
    }
    // Remove trailing "would you like..." follow-up questions
    const text = lines.slice(start).join('\n');
    const cutoffs = ['\n\nTo further', '\n\nWould you', '\n\n---\n\n*To', '\n\nNote:', '\n\nPlease note'];
    let result = text;
    for (const cutoff of cutoffs) {
      const idx = result.indexOf(cutoff);
      if (idx !== -1) result = result.substring(0, idx);
    }
    return result.trim();
  };

  try {
    console.log(`Generating AI report via Ollama (${OLLAMA_MODEL})...`);
    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [{ role: 'user', content: prompt }],
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status} ${await response.text()}`);
    }

    const data = await response.json() as any;
    const rawText = data?.message?.content;
    if (!rawText) throw new Error('No content in Ollama response');

    const text = cleanOutput(rawText);
    console.log('AI report generated successfully.');
    return text;
  } catch (error) {
    console.error('AI Generation Error: ', error);
    return 'AI report generation failed. Ensure Ollama is running (ollama serve) with gemma3:1b model.';
  }
}
