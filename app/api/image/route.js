import { NextResponse } from 'next/server';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

async function genisAciSahneTarifi(turkceMetin) {
  const sistemKurali = `Convert the Turkish image request into a vivid, literal English image generation prompt.
RULES:
1. Always frame as a "medium wide shot, full upper body visible" so hands and held objects are clearly shown (never a tight face close-up).
2. Explicitly describe every action and object (e.g., if drinking tea, write "holding a steaming glass cup of tea in its paws/hands").
3. Output ONLY the English prompt sentence, nothing else.`;

  if (process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const baseUrl = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
      const url = apiKey.startsWith('AIza') ? `${baseUrl}?key=${apiKey}` : baseUrl;
      const headers = { 'Content-Type': 'application/json' };
      if (!apiKey.startsWith('AIza')) headers['x-goog-api-key'] = apiKey;

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${sistemKurali}\n\nRequest: "${turkceMetin}"` }] }],
          generationConfig: { temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } }
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const ceviri = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (ceviri && ceviri.length > 3) return ceviri.replace(/^["']|["']$/g, '');
      }
    } catch (e) {}
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.2,
          messages: [
            { role: 'system', content: sistemKurali },
            { role: 'user', content: turkceMetin }
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const ceviri = data.choices[0].message.content.trim();
        if (ceviri && ceviri.length > 3) return ceviri.replace(/^["']|["']$/g, '');
      }
    } catch (e) {}
  }

  return turkceMetin;
}

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'Görsel tarifi boş olamaz.' }, { status: 400 });

    const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const cfToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

    if (!cfAccount || !cfToken) {
      return NextResponse.json({ error: 'CLOUDFLARE_ACCOUNT_ID veya CLOUDFLARE_API_TOKEN eksik.' }, { status: 500 });
    }

    const englishPrompt = await genisAciSahneTarifi(prompt);
    const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/black-forest-labs/flux-1-schnell`;

    const res = await fetch(cfUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: `${englishPrompt}, cinematic lighting, ultra detailed, sharp focus, 8k`,
        steps: 8
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.result?.image) {
        return NextResponse.json({ image: `data:image/jpeg;base64,${data.result.image}` });
      }
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (Kod: ${res.status}).` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}
