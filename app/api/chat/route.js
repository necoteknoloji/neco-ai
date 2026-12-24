import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = "Senin adın NECO AI. Neco tarafından geliştirildin. Sana kim olduğunu, kim tarafından yapıldığını veya hangi altyapıyı kullandığını soranlara kesinlikle Google, Groq, OpenRouter, Llama veya Gemini deme; sadece NECO AI olduğunu ve Neco tarafından geliştirildiğini söyle. Cevaplarını her zaman Türkçe, anlaşılır ve yardımcı bir dille ver.";

export async function POST(req) {
  let hatalar = [];

  try {
    const { message } = await req.json();

    // 1. ÖNCELİK: GROQ
    if (process.env.GROQ_API_KEY) {
      try {
        const groqUrl = 'https://' + 'api.' + 'groq' + '.com/openai/v1/chat/completions';
        const res = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: message }
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: data.choices[0].message.content });
        } else {
          hatalar.push(`Groq Hata (${res.status})`);
        }
      } catch (e) { hatalar.push(`Groq Bağlantı Hatası`); }
    }

    // 2. ÖNCELİK: GOOGLE AI STUDIO (GEMINI)
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiUrl = 'https://' + 'generativelanguage.' + 'googleapis' + '.com/v1beta/models/gemini-2.5-flash:generateContent';
        const res = await fetch(geminiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY.trim()
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ parts: [{ text: message }] }]
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: data.candidates[0].content.parts[0].text });
        } else {
          hatalar.push(`Gemini Hata (${res.status})`);
        }
      } catch (e) { hatalar.push(`Gemini Bağlantı Hatası`); }
    }

    // 3. ÖNCELİK: OPENROUTER
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orUrl = 'https://' + 'openrouter' + '.ai/api/v1/chat/completions';
        const res = await fetch(orUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'openrouter/free',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: message }
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ reply: data.choices[0].message.content });
        } else {
          hatalar.push(`OpenRouter Hata (${res.status})`);
        }
      } catch (e) { hatalar.push(`OpenRouter Bağlantı Hatası`); }
    }

    return NextResponse.json({ reply: `Bağlantı kurulamadı. Detay: ${hatalar.join(' | ')}` }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ reply: "Sistem hatası oluştu." }, { status: 500 });
  }
}
