'use client';

import { useEffect, useRef, useState } from 'react';

const MAX_SECONDS = 120;

// Records from the microphone, sends the audio to /api/transcribe (ElevenLabs),
// and hands back the text. Only one field records at a time.
export function useVoice() {
  const recRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const onTextRef = useRef(null);
  const [supported, setSupported] = useState(false);
  const [target, setTarget] = useState(null);       // id of the field in use
  const [phase, setPhase] = useState('idle');       // idle | recording | working
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined');
    return () => cleanup();
  }, []);

  function cleanup() {
    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function start(id, onText) {
    if (phase !== 'idle') return;
    setError('');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('The microphone is blocked. Click the lock icon next to the web address, allow the microphone, then try again.');
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];
    onTextRef.current = onText;
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunksRef.current.push(e.data); };
    rec.onstop = () => upload(rec.mimeType || 'audio/webm');
    recRef.current = rec;
    rec.start();
    setTarget(id);
    setPhase('recording');
    setSeconds(0);
    const t0 = Date.now();
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
  }

  function stop() {
    clearInterval(timerRef.current);
    if (recRef.current && recRef.current.state === 'recording') recRef.current.stop();
  }

  async function upload(mime) {
    cleanup();
    setPhase('working');
    const blob = new Blob(chunksRef.current, { type: mime });
    if (blob.size < 2000) {
      setError('Nothing was recorded. Tap the microphone, speak, then tap again to finish.');
      setPhase('idle'); setTarget(null);
      return;
    }
    const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
    const form = new FormData();
    form.append('audio', blob, `recording.${ext}`);
    try {
      const res = await fetch('/api/transcribe', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not turn the recording into text.');
      if (!data.text) setError('No words were picked up. Please try again, a little closer to the microphone.');
      else onTextRef.current?.(data.text);
    } catch (e) {
      setError(e.message || 'Could not turn the recording into text. Please try again or type.');
    } finally {
      setPhase('idle');
      setTarget(null);
    }
  }

  // Tap once to start, tap again to finish
  function toggle(id, onText) {
    if (phase === 'recording' && target === id) stop();
    else if (phase === 'idle') start(id, onText);
  }

  return { supported, target, phase, seconds, error, setError, toggle };
}

// Splits one spoken answer into separate points:
// by sentences, and by "first / second / number three / 4." style markers.
export function splitPoints(text) {
  const marker = /(?:^|[\s,;.])(?:(?:number|point)\s+)?(?:one|two|three|four|five|first(?:ly)?|second(?:ly)?|third(?:ly)?|fourth(?:ly)?|fifth(?:ly)?|[1-5])\s*[.):,-]\s*/gi;
  const spoken = /(?:^|[\s,;.])(?:number|point)\s+(?:one|two|three|four|five|[1-5])\b[\s,.:)-]*/gi;
  return text
    .replace(spoken, '\n')
    .replace(marker, '\n')
    .split(/[\n.!?۔]+/)
    .map((s) => s.replace(/^[\s,;:-]+|[\s,;:-]+$/g, ''))
    .filter((s) => s.length > 1)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

export function MicButton({ id, voice, onText, label, wide }) {
  const mine = voice.target === id;
  const recording = mine && voice.phase === 'recording';
  const working = mine && voice.phase === 'working';
  const busyElsewhere = voice.phase !== 'idle' && !mine;
  const mmss = `${Math.floor(voice.seconds / 60)}:${String(voice.seconds % 60).padStart(2, '0')}`;
  return (
    <button type="button" data-voice={id} className={`mic ${wide ? 'wide' : ''} ${recording ? 'on' : ''}`}
      disabled={busyElsewhere || working}
      onClick={() => voice.toggle(id, onText)}
      aria-label={recording ? 'Stop recording' : working ? 'Turning speech into text' : label}
      title={recording ? 'Tap to finish' : label}>
      {working ? <span className="spin" aria-hidden="true" />
        : recording ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>
        : <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>}
      {wide && <span>{recording ? `Tap to finish (${mmss})` : working ? 'Writing it down…' : label}</span>}
    </button>
  );
}
