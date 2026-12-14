import { GoogleGenAI, Type } from '@google/genai';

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

  const orderCode = typeof body.orderCode === 'string' ? body.orderCode : '';
  const customerName = typeof body.customerName === 'string' ? body.customerName : '';
  const phone = typeof body.phone === 'string' ? body.phone : '';
  const city = typeof body.city === 'string' ? body.city : '';
  const address = typeof body.address === 'string' ? body.address : '';
  const itemSummaries = Array.isArray(body.itemSummaries) ? body.itemSummaries : [];
  const totalPkr = typeof body.totalPkr === 'number' ? body.totalPkr : 0;

  if (!customerName || !phone || !city || !address) {
    return Response.json(
      { error: 'Missing required order fields for verification.' },
      { status: 400 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `Evaluate this Cash on Delivery (COD) clothing order in Pakistan for dispatch readiness and rider verification:
Order Code: ${orderCode || 'Pending'}
Customer Name: ${customerName}
Phone: ${phone}
City: ${city}
Street Address: ${address}
Items: ${itemSummaries.length > 0 ? itemSummaries.join('; ') : 'N/A'}
Total COD Payable: PKR ${totalPkr}

Check:
1. Does the phone number look like a valid Pakistani mobile format (e.g., 03XX-XXXXXXX or +923XX... with 10-11 local digits)?
2. Does the address contain usable courier landmarks (House/Flat/Plot number, Block/Sector/Phase, Street/Area) or is it vague/incomplete?
3. If both phone and address look valid and clear, mark verificationStatus as "ai_verified" with confidence 80-98. If phone looks malformed/fake or address is too vague for a courier rider, mark "flagged_for_call" with confidence 25-65 and explain what a call agent should confirm.
4. Also write a short polite confirmationMessage for the customer and a 2-sentence callScript our verification agent can use if calling the customer.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are a senior COD logistics verification specialist for a Karachi streetwear brand. Respond strictly in JSON matching the requested schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verificationStatus: {
              type: Type.STRING,
              enum: ['ai_verified', 'flagged_for_call'],
            },
            confidence: {
              type: Type.NUMBER,
            },
            notes: {
              type: Type.STRING,
            },
            confirmationMessage: {
              type: Type.STRING,
            },
            callScript: {
              type: Type.STRING,
            },
          },
          required: [
            'verificationStatus',
            'confidence',
            'notes',
            'confirmationMessage',
            'callScript',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return Response.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Order verification agent error';
    return Response.json({ error: message }, { status: 502 });
  }
}
