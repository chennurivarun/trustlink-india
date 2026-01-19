
import { GoogleGenAI, Type } from "@google/genai";

export async function synthesizeTrustProfile(profile: any, records: any[], reviews: any[]) {
  // Always initialize a new instance before making an API call to ensure use of correct API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Analyze the following dealership employee data from India.
    Provide a professional, concise hiring synthesis focused on reliability, role fitness, and rater credibility.
    Profile: ${JSON.stringify(profile)}
    History: ${JSON.stringify(records)}
    Reviews: ${JSON.stringify(reviews)}
    
    Format the response as a JSON object with:
    - executiveSummary: A 2-sentence professional overview.
    - keyStrengths: Top 3 strengths based on performance data (e.g. Lead Closure, SOP Compliance).
    - riskAssessment: Low/Medium/High with 1 reason.
    - sentimentScore: 0-100 based on qualitative feedback.
    - raterCredibilityNote: Remark on the trustworthiness of the organizations providing feedback.
    - incidentAnalysis: Brief note on any incidents or disputes mentioned.
  `;

  try {
    // Upgrading to gemini-3-pro-preview for advanced reasoning requirements of synthesis tasks
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: { type: Type.STRING },
            keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskAssessment: { type: Type.STRING },
            sentimentScore: { type: Type.NUMBER },
            raterCredibilityNote: { type: Type.STRING },
            incidentAnalysis: { type: Type.STRING }
          },
          required: ["executiveSummary", "keyStrengths", "riskAssessment", "sentimentScore", "raterCredibilityNote", "incidentAnalysis"]
        }
      }
    });

    const text = response.text;
    return JSON.parse(text || '{}');
  } catch (error) {
    console.error("Gemini Synthesis Error:", error);
    return null;
  }
}
