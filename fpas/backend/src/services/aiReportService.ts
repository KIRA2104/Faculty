import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
const jsonModel = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-flash',
  generationConfig: { responseMimeType: "application/json" }
});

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
- Teaching: ${appraisalData.s1Weighted}/${weights?.s1Max || 150} (${utilization?.s1})
- Research: ${appraisalData.s2Weighted}/${weights?.s2Max || 80} (${utilization?.s2})
- Outreach: ${appraisalData.s3Weighted}/${weights?.s3Max || 50} (${utilization?.s3})
- Service: ${appraisalData.s4Weighted}/${weights?.s4Max || 30} (${utilization?.s4})
- Professional: ${appraisalData.s5Weighted}/${weights?.s5Max || 45} (${utilization?.s5})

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
    console.log(`Generating AI report via Gemini API (gemini-1.5-flash)...`);
    
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured in .env file');
    }

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const rawText = response.text();
    
    if (!rawText) throw new Error('No content in Gemini response');

    return cleanOutput(rawText);
  } catch (error: any) {
    console.error('AI Generation Error: ', error);
    return `AI report generation failed. ${error.message || 'Check your Gemini API Key.'}`;
  }
}

export async function getGrowthInsights(
  facultyData: any,
  appraisalData: any,
  kpiScores: any[]
): Promise<any> {
  const kpiDataStr = kpiScores
    .map(k => {
      const inputs = typeof k.dataInput === 'string' ? k.dataInput : JSON.stringify(k.dataInput);
      return `KPI ${k.kpiCode}: Score=${k.computedScore || 0}, Raw Data=${inputs}`;
    })
    .join('\n');

  const prompt = `Analyze the following Academic Performance Appraisal data for ${facultyData.fullName} (${facultyData.designation}).
Identify professional areas for growth (weaknesses/gaps) and provide highly actionable academic recommendations.
Keep it strictly under 50 words per recommendation. Maintain an encouraging and highly professional tone.

KPI Data Summary:
${kpiDataStr}

Overall Score: ${appraisalData.grandTotal} / 300

OUTPUT FORMAT: Return ONLY a valid JSON object with this exact structure:
{
  "professionalSummary": "A 2-sentence encouraging summary of their overall profile and trajectory.",
  "growthAreas": [
    { "focus": "Name of area", "recommendation": "Specific actionable advice" }
  ]
}`;

  try {
    console.log(`Generating Growth Insights via Gemini API (JSON mode)...`);
    
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const result = await jsonModel.generateContent(prompt);
    const response = await result.response;
    const rawText = response.text();
    
    if (rawText) {
      return JSON.parse(rawText);
    }
    throw new Error('Empty response from Gemini');
  } catch (error: any) {
    console.error('Gemini Insights Error:', error);
    return {
      professionalSummary: 'Detailed insights plan generated. Review KPI specifics for targeted growth.',
      growthAreas: [
        { focus: "Technical Verification", recommendation: "Verify Gemini API key status in system configuration." }
      ]
    };
  }
}
