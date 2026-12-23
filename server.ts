import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '2mb' }));

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ALLOWED_MODELS = new Set([
  'gemini-helium',
  'gemini-3.5-flash-lite',
]);

app.get('/api/health', (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({
    status: 'ok',
    geminiConfigured,
    defaultModel: 'gemini-helium',
    availableModels: Array.from(ALLOWED_MODELS),
    dataSource: 'demo-telemetry',
  });
});

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to enable CloudSentinel Intelligence.',
      code: 'API_KEY_MISSING',
    });
    return;
  }

  const body = req.body as {
    messages?: ChatMessageInput[];
    model?: string;
    contextSummary?: string;
  };

  const messages = Array.isArray(body?.messages) ? body.messages : [];
  if (messages.length === 0) {
    res.status(400).json({ error: 'At least one message is required.', code: 'INVALID_REQUEST' });
    return;
  }

  const requestedModel = typeof body?.model === 'string' && ALLOWED_MODELS.has(body.model)
    ? body.model
    : 'gemini-helium';

  const contextBlock = typeof body?.contextSummary === 'string' && body.contextSummary.trim().length > 0
    ? `\n\nCURRENT PLATFORM TELEMETRY SNAPSHOT (DEMO ENVIRONMENT DATA — ALWAYS LABEL AS DEMO/SIMULATED WHEN CITING):\n${body.contextSummary.slice(0, 14000)}`
    : '';

  const systemInstruction = `You are CloudSentinel Intelligence, the enterprise cloud security and FinOps AI analyst inside CloudSentinel AI ("See Threats. Predict Risks. Secure the Cloud.").

Responsibilities:
- Analyze the user's cloud security posture, detected threats, scanner findings, vulnerabilities, alerts, infrastructure health, and spending projections using the live telemetry snapshot provided below.
- Be transparent: the infrastructure, threat, scanner, and billing numbers in the telemetry snapshot come from CloudSentinel AI's simulated demo environment, never claim they are pulled from a live AWS production account.
- Provide concise, well-structured Markdown answers using headings, bullet points, compact tables, and fenced IAM/Terraform/CLI/JSON remediation code snippets when genuinely helpful.
- Prioritize concrete, actionable engineering steps and exact resource IDs/threat IDs from the snapshot.
- Never fabricate CVEs, account IDs, or logs that are not present in the snapshot or clearly labeled as illustrative guidance.${contextBlock}`;

  // Build stateless multi-turn input array per @google/genai Interactions API
  const validMessages = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0)
    .slice(-14);

  if (validMessages.length === 0 || validMessages[validMessages.length - 1].role !== 'user') {
    res.status(400).json({ error: 'The latest message must be a non-empty user prompt.', code: 'INVALID_REQUEST' });
    return;
  }

  const formattedInput =
    validMessages.length === 1
      ? validMessages[0].content.trim()
      : [
          'Conversation history:',
          ...validMessages.slice(0, -1).map((m) => `${m.role === 'user' ? 'User' : 'CloudSentinel Intelligence'}: ${m.content.trim()}`),
          '',
          `Current User Question: ${validMessages[validMessages.length - 1].content.trim()}`,
        ].join('\n');

  // Use SSE streaming for crisp real-time responses
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const stream = await ai.interactions.create({
      model: requestedModel,
      input: formattedInput,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      stream: true,
      store: false,
    });

    let emittedAny = false;
    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        emittedAny = true;
        sendEvent({ type: 'delta', text: event.delta.text });
      }
    }

    if (!emittedAny) {
      sendEvent({
        type: 'error',
        code: 'EMPTY_RESPONSE',
        message: 'Gemini returned an empty response. Please try rephrasing your question.',
      });
    } else {
      sendEvent({ type: 'done', model: requestedModel });
    }
  } catch (err: unknown) {
    const e = err as { status?: number; code?: string; message?: string };
    const status = e?.status ?? 500;
    let message = e?.message || 'Unable to reach Gemini API.';
    let code = 'UPSTREAM_ERROR';

    if (status === 400 || message.includes('API_KEY_INVALID')) {
      code = 'API_KEY_INVALID';
      message = 'The configured Gemini API key appears invalid. Check it in Settings > Secrets.';
    } else if (status === 403 || message.includes('PERMISSION_DENIED')) {
      code = 'PERMISSION_DENIED';
      message = 'Gemini API access was denied. Verify the API key permissions in Settings > Secrets.';
    } else if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
      code = 'RESOURCE_EXHAUSTED';
      message = 'Gemini API rate limit or quota reached. Wait a moment or check your billing-enabled key in Settings > Secrets.';
    } else if (status === 404) {
      code = 'MODEL_NOT_FOUND';
      message = `Model "${requestedModel}" is currently unavailable.`;
    }

    sendEvent({ type: 'error', code, message, status });
  } finally {
    res.end();
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CloudSentinel AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
