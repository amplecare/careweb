// supabase/functions/voice-note/index.ts
//
// Edge Function: CareMango — voice to care note.
//
// A carer holds a button, speaks their note, and gets structured prose back.
// Whisper transcribes; Claude tidies. Both API keys live HERE and never
// reach the handset — anything shipped in a mobile bundle is extractable
// with a zip utility, and a leaked key means someone else billing the
// account until it is noticed.
//
// Flow:
//   phone --(audio + user JWT)--> this function --> Whisper --> Claude
//                                              <-- draft + transcript
//
// The carer always sees the draft and always presses save. The AI never
// writes to the database. That is deliberate: under CQC the provider is
// accountable for the record, so a human must remain in the loop between
// what was said and what is filed.
//
// Deno runtime — `Deno`, `npm:` / `https://esm.sh` imports are valid.

// @ts-expect-error — Deno globals aren't in tsconfig; run by the Supabase
// Edge Runtime, not the Next.js build.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
// @ts-expect-error — see above.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
// @ts-expect-error — see above.
import Anthropic from 'npm:@anthropic-ai/sdk@0.68.0';

import { SYSTEM_PROMPT, buildUserMessage } from './prompt.ts';

// @ts-expect-error — Deno global.
const env = (k: string): string | undefined => Deno.env.get(k);

/**
 * Sonnet 5 rather than Opus.
 *
 * This task is grammar and structure, not judgement — the prompt forbids
 * the model from reasoning about care at all. Sonnet does it well, and at
 * roughly a fifth of the Opus price it is the difference between an AI
 * feature an agency uses freely and one they ration.
 */
const MODEL = 'claude-sonnet-5';

/**
 * A visit note is a few hundred words. This ceiling exists to stop a
 * pathological transcript producing a bill rather than a note.
 */
const MAX_TOKENS = 1500;

/** Whisper's ceiling. A 25MB upload is ~20 minutes of speech. */
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

/**
 * Below this the transcript is almost always a mis-tap or silence, and
 * asking a model to expand three words into a care note is exactly how
 * fabrication happens.
 */
const MIN_TRANSCRIPT_CHARS = 15;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // --- Authenticate the carer -------------------------------------------
  //
  // The anon client + the caller's own JWT, so RLS applies exactly as it
  // would from the app. A function holding the service-role key and
  // skipping this check would be an open transcription endpoint for
  // anyone who found the URL.
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Not signed in' }, 401);

  const supabase = createClient(
    env('SUPABASE_URL') ?? '',
    env('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth?.user) return json({ error: 'Not signed in' }, 401);

  // --- Read the audio ----------------------------------------------------
  let audio: File | null = null;
  let clientName: string | null = null;

  try {
    const form = await req.formData();
    const file = form.get('audio');
    audio = file instanceof File ? file : null;
    const name = form.get('clientName');
    clientName = typeof name === 'string' && name.trim() ? name.trim() : null;
  } catch {
    return json({ error: 'Could not read the recording.' }, 400);
  }

  if (!audio) return json({ error: 'No recording was attached.' }, 400);
  if (audio.size === 0) return json({ error: 'The recording was empty.' }, 400);
  if (audio.size > MAX_AUDIO_BYTES) {
    return json({ error: 'That recording is too long. Try a shorter one.' }, 413);
  }

  const openaiKey = env('OPENAI_API_KEY');
  const anthropicKey = env('ANTHROPIC_API_KEY');
  if (!openaiKey || !anthropicKey) {
    console.error('[voice-note] missing API keys in function secrets');
    return json({ error: 'Voice notes are not set up yet. Please type your note.' }, 503);
  }

  // --- 1. Transcribe -----------------------------------------------------
  let transcript: string;
  try {
    const whisperForm = new FormData();
    whisperForm.append('file', audio, 'note.m4a');
    whisperForm.append('model', 'whisper-1');
    // British English. Without this, Whisper Americanises spellings and
    // guesses badly at UK place names and medication brands.
    whisperForm.append('language', 'en');
    // Seeding the vocabulary measurably improves accuracy on the terms this
    // domain uses constantly and general models get wrong.
    whisperForm.append(
      'prompt',
      'A UK care worker describing a home visit. Terms may include: personal care, ' +
        'continence, catheter, PEG feed, pressure sore, hoist, PRN, MAR chart, ' +
        'safeguarding, district nurse, next of kin.',
    );

    const whisper = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}` },
      body: whisperForm,
    });

    if (!whisper.ok) {
      console.error('[voice-note] whisper', whisper.status, await whisper.text());
      return json({ error: 'Could not hear that clearly. Please try again.' }, 502);
    }

    const result = await whisper.json();
    transcript = (result.text ?? '').trim();
  } catch (e) {
    console.error('[voice-note] whisper threw', e);
    return json({ error: 'Could not reach the transcription service.' }, 502);
  }

  if (transcript.length < MIN_TRANSCRIPT_CHARS) {
    // Deliberately does NOT go to Claude. Asking a model to turn three
    // words into a care note is precisely how invention starts.
    return json({ error: 'That was too short to hear. Please try again.' }, 422);
  }

  // --- 2. Structure ------------------------------------------------------
  //
  // Returned to the carer for review, never written to the database here.
  let draft: string;
  try {
    const anthropic = new Anthropic({ apiKey: anthropicKey });

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserMessage(transcript, clientName) }],
    });

    // A safety refusal here almost certainly means the carer described
    // something distressing. Their words are not lost — the raw transcript
    // goes back and they can save it as-is.
    if (message.stop_reason === 'refusal') {
      return json({
        transcript,
        draft: transcript,
        tidied: false,
        note: 'The note could not be tidied automatically. Your own words are below — please check and save.',
      });
    }

    draft = message.content
      .filter((b: { type: string }) => b.type === 'text')
      .map((b: { text: string }) => b.text)
      .join('')
      .trim();
  } catch (e) {
    console.error('[voice-note] claude threw', e);
    // The transcript is the valuable part and it already exists. Handing it
    // back beats making the carer speak the whole visit again.
    return json({
      transcript,
      draft: transcript,
      tidied: false,
      note: 'The note could not be tidied just now. Your own words are below — please check and save.',
    });
  }

  if (!draft) {
    return json({ transcript, draft: transcript, tidied: false });
  }

  return json({ transcript, draft, tidied: true });
});
