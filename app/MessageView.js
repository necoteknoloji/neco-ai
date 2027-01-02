'use client';
import { useState } from 'react';
import { IconCopy, IconCheck, IconDownload, IconPaperclip, IconRefresh, IconVolume } from './Icons';

const CodeBlock = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);
  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div style={{ margin: '10px 0', borderRadius: '10px', border: '1px solid #1e293b', backgroundColor: '#020617', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px', backgroundColor: '#0f172a', borderBottom: '1px solid #1e293b', fontSize: '11px', color: '#94a3b8' }}>
        <span style={{ textTransform: 'uppercase', fontWeight: '600' }}>{lang || 'KOD'}</span>
        <button type="button" onClick={copyCode} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', color: copied ? '#22c55e' : '#cbd5e1', cursor: 'pointer', fontSize: '11px' }}>
          {copied ? <IconCheck /> : <IconCopy />}
          <span>{copied ? 'Kopyalandı' : 'Kodu Kopyala'}</span>
        </button>
      </div>
      <pre style={{ margin: 0, padding: '12px', overflowX: 'auto', fontSize: '13.5px', lineHeight: '1.5', color: '#e2e8f0', fontFamily: 'Consolas, Monaco, monospace' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default function MessageView({ theme, m, index, isLast, loading, copiedMsgIdx, onCopyMessage, onRegenerate, onQuickAction }) {
  const [speaking, setSpeaking] = useState(false);
  const isLight = theme === 'light';

  const toggleSpeak = (text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (m.role === 'user') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        <div style={{
          backgroundColor: isLight ? '#0f172a' : '#ffffff',
          color: isLight ? '#ffffff' : '#030712',
          padding: '10px 15px', borderRadius: '18px 18px 4px 18px', maxWidth: '82%', fontWeight: '600', fontSize: '15px'
        }}>
          {m.attachment && (
            <div style={{ marginBottom: '6px', fontSize: '12px', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '4px' }}>
              {m.attachment.type?.startsWith('image/')
                ? <img src={m.attachment.content} alt="Ek" style={{ maxWidth: '180px', borderRadius: '8px' }} />
                : <><IconPaperclip /> <span>{m.attachment.name}</span></>}
            </div>
          )}
          <div>{m.text}</div>
        </div>
      </div>
    );
  }

  const parts = (m.text || '').split(/(```[\s\(\S\)]*?```)/g);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <div style={{ maxWidth: '92%', color: isLight ? '#0f172a' : '#f8fafc', fontSize: '15.5px', lineHeight: '1.65' }}>
        {parts.map((part, i) => {
          if (part.startsWith('```') && part.endsWith('```')) {
            const inner = part.slice(3, -3);
            const nl = inner.indexOf('\n');
            const lang = nl !== -1 ? inner.slice(0, nl).trim() : '';
            const code = nl !== -1 ? inner.slice(nl + 1) : inner;
            return <CodeBlock key={i} lang={lang} code={code} />;
          }
          return <div key={i} style={{ whiteSpace: 'pre-wrap' }}>{part}</div>;
        })}
        {m.image && (
          <div style={{ marginTop: '12px' }}>
            <img src={m.image} alt="NECO AI Görsel" style={{ maxWidth: '320px', width: '100%', borderRadius: '12px', border: '1px solid #334155' }} />
            <div style={{ marginTop: '6px' }}>
              <a href={m.image} download="neco-ai-gorsel.jpg" style={{ color: '#0284c7', fontSize: '12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <IconDownload /> <span>Görseli İndir</span>
              </a>
            </div>
          </div>
        )}
        {m.text && !m.image && (
          <>
            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
              <button type="button" onClick={() => onCopyMessage(m.text, index)} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', color: copiedMsgIdx === index ? '#16a34a' : '#64748b', cursor: 'pointer', fontSize: '12px', padding: 0 }}>
                {copiedMsgIdx === index ? <IconCheck /> : <IconCopy />}
                <span>{copiedMsgIdx === index ? 'Kopyalandı' : 'Cevabı Kopyala'}</span>
              </button>
              <button type="button" onClick={() => toggleSpeak(m.text)} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', color: speaking ? '#38bdf8' : '#64748b', cursor: 'pointer', fontSize: '12px', padding: 0 }}>
                <IconVolume />
                <span>{speaking ? 'Durdur' : 'Sesli Dinle'}</span>
              </button>
              {isLast && !loading && (
                <button type="button" onClick={onRegenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '12px', padding: 0 }}>
                  <IconRefresh />
                  <span>Yeniden Oluştur</span>
                </button>
              )}
            </div>

            {isLast && !loading && onQuickAction && (
              <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => onQuickAction('Bu cevabı 3 maddede kısaca özetle')} style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '11px', border: '1px solid #334155', backgroundColor: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>
                  Kısaca Özetle
                </button>
                <button type="button" onClick={() => onQuickAction('Devam et, biraz daha detaylandır')} style={{ padding: '4px 10px', borderRadius: '999px', fontSize: '11px', border: '1px solid #334155', backgroundColor: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>
                  Devam Et
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
