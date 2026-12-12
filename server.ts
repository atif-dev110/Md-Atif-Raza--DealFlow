import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_CATEGORIES = [
  'flexible_packaging',
  'contract_snack_mfg',
  'bopp_pet_film',
  'freight_logistics',
  'fleet_saas',
  'fmcg_distribution',
  'industrial_solar',
  'corrugated_cartons',
  'cold_chain',
  'spices_ingredients',
  'reseller_channel',
  'cobrand_d2c',
  'other',
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dealflow-api' });
  });

  app.post('/api/ai/extract', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const preferredKind =
        req.body?.preferredKind === 'offer' || req.body?.preferredKind === 'need'
          ? req.body.preferredKind
          : null;

      if (!rawText || rawText.length < 6) {
        res.status(400).json({ error: 'Please enter a short plain-language description of what your business needs or offers.' });
        return;
      }
      if (rawText.length > 1500) {
        res.status(400).json({ error: 'Input text is too long (maximum 1,500 characters).' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'Extract structured B2B requirement or capability fields from the plain-language Indian business input below.',
        preferredKind ? `The user selected type: "${preferredKind}".` : 'Determine whether this describes a "need" (buying/seeking) or an "offer" (selling/spare capacity).',
        'Normalize Indian state abbreviations (e.g., MP -> Madhya Pradesh, MH -> Maharashtra, GJ -> Gujarat, TN -> Tamil Nadu, CG -> Chhattisgarh, UP -> Uttar Pradesh, TS -> Telangana, KA -> Karnataka, DL/NCR -> Delhi).',
        'Normalize quantities: convert "20k" to 20000 with unit "units", convert "2 tonnes" to 2000 with unit "kg" (or keep human-readable quantityText like "2 tonnes per month" while setting quantityValue=2000, quantityUnit="kg").',
        'Extract INR budget or price range as numbers when mentioned.',
        `Pick the closest category from: ${VALID_CATEGORIES.join(', ')}.`,
        '',
        `Input text: """${rawText}"""`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a precise B2B procurement intake parser for Indian SMEs. Return strictly valid JSON adhering to the schema. Never invent certifications or prices that were not stated.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              kind: {
                type: Type.STRING,
                enum: ['need', 'offer'],
                description: 'Whether this is a business need or an offer.',
              },
              title: {
                type: Type.STRING,
                description: 'Concise 3-8 word title of the product, material, or service.',
              },
              category: {
                type: Type.STRING,
                enum: VALID_CATEGORIES,
                description: 'Standardized capability taxonomy category.',
              },
              description: {
                type: Type.STRING,
                description: 'Clean 1-2 sentence commercial specification summary.',
              },
              quantityText: {
                type: Type.STRING,
                description: 'Human-readable volume, e.g. "20,000 units per month" or "2 tonnes per month", or empty string.',
              },
              quantityValue: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Normalized numeric volume (in units, kg, kW, or vehicles). Null if not specified.',
              },
              quantityUnit: {
                type: Type.STRING,
                description: 'Normalized unit: "units", "kg", "kW", "vehicles", or empty string.',
              },
              minOrderText: {
                type: Type.STRING,
                description: 'Human-readable minimum order quantity for offers, or empty string.',
              },
              minOrderValue: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Normalized numeric MOQ for offers. Null if not specified.',
              },
              minOrderUnit: {
                type: Type.STRING,
                description: 'Normalized MOQ unit: "units", "kg", "kW", "vehicles", or empty string.',
              },
              budgetMin: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Minimum budget or price in INR, or null.',
              },
              budgetMax: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Maximum budget or price in INR, or null.',
              },
              priceUnit: {
                type: Type.STRING,
                description: 'Pricing unit such as "INR/unit", "INR/kg", "INR/month", "INR total", or empty string.',
              },
              certifications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Required or held certifications mentioned (e.g., ["FSSAI", "ISO 9001"]).',
              },
              deliveryRegion: {
                type: Type.STRING,
                description: 'Primary Indian state or "Pan India" for a need, or empty string.',
              },
              regionsServed: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of Indian states or ["Pan India"] served for an offer.',
              },
            },
            required: [
              'kind',
              'title',
              'category',
              'description',
              'quantityText',
              'quantityUnit',
              'minOrderText',
              'minOrderUnit',
              'priceUnit',
              'certifications',
              'deliveryRegion',
              'regionsServed',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty extraction response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ extracted: parsed });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to extract structured fields.';
      const status = msg.includes('API_KEY') || msg.includes('GEMINI_API_KEY') ? 500 : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ai/intro', async (req, res) => {
    try {
      const {
        senderName,
        senderLocation,
        receiverName,
        receiverLocation,
        direction,
        needTitle,
        offerTitle,
        matchScore,
        reasons,
      } = req.body ?? {};

      if (!senderName || !receiverName) {
        res.status(400).json({ error: 'Sender and receiver company names are required.' });
        return;
      }

      const ai = getGeminiClient();

      const directionContext =
        direction === 'supplier_for_need'
          ? `${senderName} (${senderLocation}) is reaching out to ${receiverName} (${receiverLocation}) as a potential supplier for "${needTitle}", matched to their capability "${offerTitle}".`
          : `${senderName} (${senderLocation}) is reaching out to ${receiverName} (${receiverLocation}) offering "${offerTitle}" to fulfil their requirement "${needTitle}".`;

      const reasonsText = Array.isArray(reasons) ? reasons.slice(0, 5).join('; ') : '';

      const prompt = [
        directionContext,
        `Match fit score: ${matchScore ?? ''}%`,
        reasonsText ? `Verified fit points: ${reasonsText}` : '',
        '',
        'Write a crisp, professional B2B introduction message (3 to 4 sentences, under 90 words) from the sender to the receiver. Reference the exact product/capability, volume/region/certification alignment, and propose a concrete next step (sharing samples, specs, or a brief call). Plain text only, no subject line, no placeholders like [Your Name].',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You draft warm, direct, high-trust B2B first-contact introductions between Indian industrial and FMCG businesses. Keep tone factual, respectful, and concise.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const intro = (response.text ?? '').trim();
      if (!intro) {
        res.status(502).json({ error: 'Gemini returned an empty introduction. Please retry.' });
        return;
      }
      res.json({ intro });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to draft introduction.';
      const status = msg.includes('API_KEY') || msg.includes('GEMINI_API_KEY') ? 500 : 502;
      res.status(status).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DealFlow server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DealFlow server:', err);
  process.exit(1);
});
