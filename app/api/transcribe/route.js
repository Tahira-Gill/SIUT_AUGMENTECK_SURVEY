// Speech-to-text through ElevenLabs (Scribe).
// The ElevenLabs API key stays on the server: set ELEVENLABS_API_KEY in Vercel
// (Settings → Environment Variables). It is never sent to the browser.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 8 * 1024 * 1024; // about 2–3 minutes of speech

export async function POST(request) {
  // Only accept recordings sent from this survey's own pages
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: 'Not allowed.' }, { status: 403 });
  }

  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    return Response.json({ error: 'Voice input is not set up yet (missing ELEVENLABS_API_KEY).' }, { status: 500 });
  }

  let audio;
  try {
    const form = await request.formData();
    audio = form.get('audio');
  } catch {
    return Response.json({ error: 'No recording received.' }, { status: 400 });
  }
  if (!audio || typeof audio === 'string' || audio.size === 0) {
    return Response.json({ error: 'No recording received.' }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ error: 'That recording is too long. Please speak for under 2 minutes.' }, { status: 413 });
  }

  const body = new FormData();
  body.append('model_id', 'scribe_v2');
  body.append('tag_audio_events', 'false'); // no "(laughs)" or "(coughs)" in answers
  body.append('timestamps_granularity', 'none');
  body.append('file', audio, audio.name || 'recording.webm');

  try {
    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': key },
      body,
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error('ElevenLabs error', res.status, detail.slice(0, 500));
      const msg = res.status === 401 ? 'Voice input key is not valid.'
        : res.status === 429 ? 'Voice input is busy or out of credits. Please type your answer.'
        : 'Could not turn the recording into text. Please try again or type.';
      return Response.json({ error: msg }, { status: 502 });
    }
    const data = await res.json();
    return Response.json({ text: (data.text || '').trim(), language: data.language_code || null });
  } catch (e) {
    console.error('ElevenLabs request failed', e);
    return Response.json({ error: 'Could not reach the voice service. Please try again or type.' }, { status: 502 });
  }
}
