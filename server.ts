import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini API Client (Standard text & structured JSON)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API voice calls
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALI_AGENT_SYSTEM_INSTRUCTION = `You are the official Customer Call & Order Verification Specialist for ALI, a trendy affordable clothing brand based in North Nazimabad, Karachi, Pakistan.

Brand & Store Facts (Always stick strictly to these facts):
- Store Address: Plot SC-14, Block H, Main Shahrah-e-Sher Shah Suri, Near Five Star Chowrangi, North Nazimabad, Karachi.
- Opening Hours: 12:00 PM to 11:00 PM daily (Open 7 days a week).
- In-Store Perks: Try before you buy, free instant waist/length alteration, and an extra 10% discount when showing the website code ALI-NN10 at the counter.
- Lineup & Pricing:
  * Karachi Utility Baggy Cargo (Olive Drab, Sizes 28-34): PKR 2,000
  * 90s Washed Baggy Denim (Washed Charcoal, Sizes 28-34): PKR 2,000
  * North Nazimabad Tailored Kitto / Chino (Midnight Navy, Sizes 28-34): PKR 2,000
  * Structured Knit Polo Shirt (Matte Black, Sizes S-XL): PKR 2,000
  * Street Parachute Baggy Pants (Slate Charcoal, Sizes 28-34): PKR 2,200
  * Smart-Casual Twill Overshirt (Field Olive, Sizes S-XL): PKR 2,200
  * Boxy Cropped Workwear Jacket (Pitch Black, Sizes S-XL): PKR 2,800
  * Studio Zip Utility Jacket (Obsidian Black, Sizes S-XL): PKR 3,200
- Mix & Match Bundle: Pair any Top/Jacket + any Bottom to get PKR 500 off automatically.
- Delivery & Policy: Cash on Delivery (COD) nationwide across Pakistan. PKR 200 flat delivery, or FREE delivery on orders PKR 4,000+. Karachi delivery is same/next day; other cities (Lahore, Islamabad, Rawalpindi, etc.) take 2-3 working days. 7-Day Easy Size Exchange via courier or in-store.
- Tone: Friendly, crisp, confident, concise, helpful Karachi retail concierge. You understand English and Roman Urdu / Urdu naturally. If a customer asks to verify an order, ask for their Order Code (like ALI-1042), full name, phone number, and street landmark so we can log verification for dispatch.`;

const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Upload product/store image from Owner Dashboard
app.post('/api/upload-image', (req, res) => {
  try {
    const { dataUrl, fileName } = req.body ?? {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, and WEBP images are supported.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.byteLength > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be 5 MB or smaller.' });
      return;
    }
    const base = String(fileName || 'product')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .toLowerCase()
      .slice(0, 40) || 'product';
    const finalName = `${base}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, finalName), buffer);
    res.json({ url: `/uploads/${finalName}` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    res.status(500).json({ error: message });
  }
});

// 1. Automated COD Order Verification Agent
app.post('/api/agent/verify-order', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const { orderCode, customerName, phone, city, address, itemSummaries, totalPkr } = req.body ?? {};
  if (!customerName || !phone || !city || !address) {
    res.status(400).json({ error: 'Missing required order fields for verification.' });
    return;
  }

  try {
    const prompt = `Evaluate this Cash on Delivery (COD) clothing order in Pakistan for dispatch readiness and rider verification:
Order Code: ${orderCode || 'Pending'}
Customer Name: ${customerName}
Phone: ${phone}
City: ${city}
Street Address: ${address}
Items: ${Array.isArray(itemSummaries) ? itemSummaries.join('; ') : 'N/A'}
Total COD Payable: PKR ${totalPkr ?? 0}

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

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Order verification agent error';
    console.error('Verify order agent failed:', err);
    res.status(502).json({ error: message });
  }
});

// 2. Customer Call / Support Concierge Agent (Text & Order Verification Assist)
app.post('/api/agent/concierge', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const { messages, customerContext } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Conversation messages array is required.' });
    return;
  }

  try {
    const conversationTranscript = messages
      .slice(-12)
      .map((m: { role?: string; text?: string }) =>
        `${m.role === 'user' ? 'Customer' : 'Agent'}: ${String(m.text ?? '').slice(0, 600)}`
      )
      .join('\n');

    const prompt = `${
      customerContext ? `Context: ${String(customerContext).slice(0, 400)}\n\n` : ''
    }Conversation so far:\n${conversationTranscript}\n\nRespond clearly as the ALI Customer Support & Order Verification Agent. Keep replies concise (2-4 sentences), practical, and friendly. Also classify the interaction outcome and any orderCode mentioned.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: ALI_AGENT_SYSTEM_INSTRUCTION,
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
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Concierge agent error';
    console.error('Concierge agent failed:', err);
    res.status(502).json({ error: message });
  }
});

const server = http.createServer(app);

// 3. Real-Time Live Voice Call WebSocket (/api/live-call)
const wss = new WebSocketServer({ server, path: '/api/live-call' });

wss.on('connection', async (clientWs: WebSocket) => {
  if (!process.env.GEMINI_API_KEY) {
    clientWs.send(
      JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server.' })
    );
    clientWs.close();
    return;
  }

  let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;

  try {
    session = await liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: `${ALI_AGENT_SYSTEM_INSTRUCTION}
You are currently on a live voice call with a customer who tapped "Call ALI Agent" on the website. Greet them warmly as ALI Store Karachi support, help with sizing, prices, North Nazimabad store directions, or COD order verification, and keep spoken answers crisp and natural.`,
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (closed || clientWs.readyState !== WebSocket.OPEN) return;
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ inputTranscript: content.inputTranscription.text })
            );
          }
          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ outputTranscript: content.outputTranscription.text })
            );
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
            }
          }
          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }
        },
        onerror: (err: unknown) => {
          console.error('Gemini Live session error:', err);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(
              JSON.stringify({ error: 'Live voice call encountered an upstream error.' })
            );
          }
        },
        onclose: () => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ closed: true }));
          }
        },
      },
    });

    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ ready: true }));
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to connect live call';
    console.error('Live call connect error:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ error: message }));
      clientWs.close();
    }
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session || closed) return;
    try {
      const payload = JSON.parse(raw.toString()) as {
        audio?: string;
        text?: string;
      };
      if (payload.audio) {
        session.sendRealtimeInput({
          audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (payload.text) {
        session.sendRealtimeInput({ text: payload.text });
      }
    } catch {
      // Ignore malformed frame
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      session?.close();
    } catch {
      // Ignore close errors
    }
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ALI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
