import { GoogleGenAI, Type } from '@google/genai';

const AGENT_SYSTEM_INSTRUCTION = `You are the official Customer Call & Order Verification Specialist for a trendy affordable clothing brand based in Karachi, Pakistan.

Default Store Facts (defer to any updated Store Info provided in Context):
- Store Address: Plot SC-14, Block H, Main Shahrah-e-Sher Shah Suri, Near Five Star Chowrangi, North Nazimabad, Karachi.
- Opening Hours: 12:00 PM to 11:00 PM daily (Open 7 days a week).
- In-Store Perks: Try before you buy, free instant waist/length alteration, and an extra 10% discount when showing the website code at the counter.
- Lineup & Pricing: Baggy cargos, 90s washed baggy denim, tailored kittos/chinos, and knit polo shirts starting at PKR 2,000, overshirts PKR 2,200, workwear & zip utility jackets PKR 2,800-3,200.
- Mix & Match Bundle: Pair any Top/Jacket + any Bottom to get bundle savings automatically.
- Delivery & Policy: Cash on Delivery (COD) nationwide across Pakistan. Karachi delivery is same/next day; other cities take 2-3 working days. 7-Day Easy Size Exchange via courier or in-store.
- Tone: Friendly, crisp, confident, concise, helpful Karachi retail concierge. You understand English and Roman Urdu / Urdu naturally. If a customer asks to verify an order, ask for their Order Code, full name, phone number, and street landmark so we can log verification for dispatch.`;

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 503 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const messages = body.messages;
  const customerContext = typeof body.customerContext === 'string' ? body.customerContext : '';
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: 'Conversation messages array is required.' }, { status: 400 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const conversationTranscript = messages
      .slice(-12)
      .map((m: { role?: string; text?: string }) =>
        `${m.role === 'user' ? 'Customer' : 'Agent'}: ${String(m.text ?? '').slice(0, 600)}`
      )
      .join('\n');

    const prompt = `${
      customerContext ? `Context: ${customerContext.slice(0, 400)}\n\n` : ''
    }Conversation so far:\n${conversationTranscript}\n\nRespond clearly as the Customer Support & Order Verification Agent. Keep replies concise (2-4 sentences), practical, and friendly. Also classify the interaction outcome and any orderCode mentioned.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: AGENT_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            outcome: {
              type: Type.STRING,
              enum: ['verified', 'flagged', 'answered', 'callback_requested'],
            },
            detectedOrderCode: { type: Type.STRING },
          },
          required: ['reply', 'outcome', 'detectedOrderCode'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return Response.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Concierge agent error';
    return Response.json({ error: message }, { status: 502 });
  }
}
