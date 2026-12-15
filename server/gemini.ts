import { GoogleGenAI, Type } from '@google/genai';
import type { ServiceCategory, ServiceItem } from '../src/types/homegrid.ts';

export interface AiAssistResult {
  preliminaryGuidance: string;
  safetyAlert: string | null;
  detectedLanguage: 'en' | 'ur' | 'roman';
  recommendedCategoryIds: string[];
  recommendedServices: Array<{
    id: string;
    name: string;
    urduName: string;
    basePricePkr: number;
    durationLabel: string;
    reason: string;
  }>;
  nextStepAdvice: string;
}

export async function runHomeGridAssist(params: {
  query: string;
  language: string;
  imageBase64?: string;
  imageMimeType?: string;
  categories: ServiceCategory[];
  services: ServiceItem[];
}): Promise<AiAssistResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server secrets. Configure it in Settings > Secrets to enable HomeGrid Assist.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Compact catalog summary so Gemini selects strictly from authoritative backend service IDs & prices
  const catalogContext = params.services.map((s) => ({
    id: s.id,
    categoryId: s.categoryId,
    name: s.name,
    urduName: s.urduName,
    pricePkr: s.basePricePkr,
    duration: s.durationLabel,
    keywords: s.romanKeywords.slice(0, 4).join(', '),
  }));

  const systemInstruction = `You are HomeGrid Assist for HomeGrid Pakistan (Har Ghar Ka Bharosa).
Your job is to help Pakistani customers (who may write in English, Urdu, or Roman Urdu like "bijli trip", "ac cooling nahi kar raha", "pani ki motor") identify the right home service from the authoritative catalog below.

STRICT RULES:
1. Present advice strictly as preliminary guidance, NOT a guaranteed technical diagnosis.
2. NEVER invent prices, worker availability, verification statuses, or fake confirmations. Only pick service IDs that actually exist in the provided catalog.
3. For dangerous electrical sparking/burning, gas leaks, fire, or structural collapse hazards, set safetyAlert with clear immediate safety instructions (turn off main breaker/gas valve, evacuate if needed, call Rescue 1122 for active fire/medical emergencies) and recommend qualified technician inspection.
4. Reply in the customer's language preference (${params.language}) cleanly and concisely.
5. Return 1 to 4 best matching service IDs from the catalog.`;

  const promptText = `Customer problem description: "${params.query}"
Categories: ${JSON.stringify(params.categories.map((c) => ({ id: c.id, name: c.name })))}
Authoritative Services Catalog: ${JSON.stringify(catalogContext)}`;

  const contents =
    params.imageBase64 && params.imageMimeType
      ? {
          parts: [
            { inlineData: { mimeType: params.imageMimeType, data: params.imageBase64 } },
            { text: promptText },
          ],
        }
      : promptText;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          preliminaryGuidance: { type: Type.STRING },
          safetyAlert: { type: Type.STRING, nullable: true },
          detectedLanguage: { type: Type.STRING },
          recommendedCategoryIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedServiceIds: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
            },
          },
          nextStepAdvice: { type: Type.STRING },
        },
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    preliminaryGuidance?: string;
    safetyAlert?: string | null;
    detectedLanguage?: string;
    recommendedCategoryIds?: string[];
    recommendedServiceIds?: Array<{ id: string; reason: string }>;
    nextStepAdvice?: string;
  };

  const serviceById = new Map(params.services.map((s) => [s.id, s]));
  const matchedServices = (parsed.recommendedServiceIds ?? [])
    .map((entry) => {
      const srv = serviceById.get(entry.id);
      if (!srv) return null;
      return {
        id: srv.id,
        name: srv.name,
        urduName: srv.urduName,
        basePricePkr: srv.basePricePkr,
        durationLabel: srv.durationLabel,
        reason: entry.reason,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    preliminaryGuidance:
      parsed.preliminaryGuidance ??
      'Preliminary guidance: Based on your description, please select one of the verified HomeGrid services below for an on-site check.',
    safetyAlert: parsed.safetyAlert && parsed.safetyAlert.trim().length > 0 ? parsed.safetyAlert : null,
    detectedLanguage:
      parsed.detectedLanguage === 'ur' || parsed.detectedLanguage === 'roman' ? parsed.detectedLanguage : 'en',
    recommendedCategoryIds: parsed.recommendedCategoryIds ?? [],
    recommendedServices: matchedServices,
    nextStepAdvice:
      parsed.nextStepAdvice ?? 'Select a service to view transparent PKR pricing, inclusions, and book a verified professional.',
  };
}
