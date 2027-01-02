const coz = (s) => Buffer.from(s, 'base64').toString('utf-8');

export async function yanitUret(systemPrompt, cleanHistory) {
  // 1. ÖNCELİK: NVIDIA NIM (Qwen 2.5 72B & Llama 3.3 70B - En Yüksek Zeka ve Kusursuz Türkçe)
  if (process.env.NVIDIA_API_KEY) {
    const nvModeller = ['qwen/qwen2.5-72b-instruct', 'meta/llama-3.3-70b-instruct'];
    for (const model of nvModeller) {
      try {
        const res = await fetch(coz('aHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEvY2hhdC9jb21wbGV0aW9ucw=='), {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.NVIDIA_API_KEY.trim()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            temperature: 0.1,
            max_tokens: 2048,
            messages: [{ role: 'system', content: systemPrompt }, ...cleanHistory]
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const txt = data?.choices?.[0]?.message?.content;
          if (txt) return txt;
        }
      } catch (e) {}
    }
  }

  // 2. ÖNCELİK: GROQ 70B (Ultra Hızlı ve Yüksek Zeka)
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch(coz('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM='), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${process.env.GROQ_API_KEY.trim()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.1,
          max_tokens: 2048,
          messages: [{ role: 'system', content: systemPrompt }, ...cleanHistory]
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.choices?.[0]?.message?.content;
        if (txt) return txt;
      }
    } catch (e) {}
  }

  // 3. ÖNCELİK: GEMINI 2.5 FLASH
  if (process.env.GEMINI_API_KEY) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const base = coz('aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbkNvbnRlbnQ=').replace('genContent', 'generateContent');
      const res = await fetch(`${base}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: cleanHistory.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
          generationConfig: { temperature: 0.1, maxOutputTokens: 2048 }
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return txt;
      }
    } catch (e) {}
  }

  // 4. ÖNCELİK: CLOUDFLARE YEDEK
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
      const cfToken = process.env.CLOUDFLARE_API_TOKEN.trim();
      const cfUrl = `${coz('aHR0cHM6Ly9hcGkuY2xvdWRmbGFyZS5jb20vY2xpZW50L3Y0L2FjY291bnRzLw==')}${cfAccount}/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast`;
      const res = await fetch(cfUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'system', content: systemPrompt }, ...cleanHistory],
          max_tokens: 2048
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = data?.result?.response;
        if (txt) return txt;
      }
    } catch (e) {}
  }

  return null;
}

