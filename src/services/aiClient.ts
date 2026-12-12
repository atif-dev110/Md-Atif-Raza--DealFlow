import { ExtractedIntakePayload, MatchDirection } from '../types/dealflow';

export async function extractStructuredIntake(
  text: string,
  preferredKind?: 'need' | 'offer'
): Promise<ExtractedIntakePayload> {
  const response = await fetch('/api/ai/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, preferredKind }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Extraction failed (HTTP ${response.status}).`);
  }
  return data.extracted as ExtractedIntakePayload;
}

export async function generateConnectionIntro(payload: {
  senderName: string;
  senderLocation: string;
  receiverName: string;
  receiverLocation: string;
  direction: MatchDirection;
  needTitle: string;
  offerTitle: string;
  matchScore: number;
  reasons: string[];
}): Promise<string> {
  const response = await fetch('/api/ai/intro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Could not generate introduction (HTTP ${response.status}).`);
  }
  return String(data.intro || '');
}
