import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

async function genisAciSahneTarifi(turkceMetin) {
  const sistemKurali = `Convert the Turkish image request into a vivid, literal English image generation prompt. Frame as a medium wide shot. Output ONLY the English prompt sentence.`;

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
      headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: `${englishPrompt}, ultra detailed, 8k`, steps: 6 }),
    });

    if (res.ok) {
      const data = await res.json();
      const base64Str = data?.result?.image;
      if (base64Str) {
        // Görseli Supabase Storage'a yükle ve kalıcı link üret
        const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (sbUrl && sbKey) {
          try {
            const supabase = createClient(sbUrl, sbKey);
            const buffer = Buffer.from(base64Str, 'base64');
            const fileName = `neco_${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`;
            const { error: uploadErr } = await supabase.storage
              .from('images')
              .upload(fileName, buffer, { contentType: 'image/jpeg', upsert: false });

            if (!uploadErr) {
              const { data: pub } = supabase.storage.from('images').getPublicUrl(fileName);
              if (pub?.publicUrl) {
                return NextResponse.json({ image: pub.publicUrl });
              }
            }
          } catch (e) {}
        }
        return NextResponse.json({ image: `data:image/jpeg;base64,${base64Str}` });
      }
    }

    return NextResponse.json({ error: `Görsel sunucusu yanıt vermedi (Kod: ${res.status}).` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Görsel oluşturma hatası.' }, { status: 500 });
  }
}

