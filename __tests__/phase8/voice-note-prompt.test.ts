/**
 * The voice-note system prompt.
 *
 * Testing a prompt is unusual, and these are not testing the model — they
 * pin the *instructions*. The no-invention rule is the single property that
 * makes an AI-drafted care note safe to put in front of a carer, and it is
 * one careless edit away from being deleted. If someone trims this prompt
 * for tokens, a test should fail before a fabricated clinical detail reaches
 * a legal record.
 */

import { SYSTEM_PROMPT, buildUserMessage } from '@/supabase/functions/voice-note/prompt';

describe('the no-invention rule', () => {
  test('the prompt forbids adding information outright', () => {
    expect(SYSTEM_PROMPT).toMatch(/never add information that is not in the transcript/i);
  });

  /** A hedge upgraded to a fact is the most dangerous single edit. */
  test('hedges must be preserved', () => {
    expect(SYSTEM_PROMPT).toMatch(/hedge/i);
  });

  test('unclear audio is marked, not guessed', () => {
    expect(SYSTEM_PROMPT).toContain('[unclear]');
  });

  test('times, measurements and vitals are explicitly named as un-inventable', () => {
    expect(SYSTEM_PROMPT).toMatch(/never invent times, measurements, quantities, or vital signs/i);
  });

  /** Describing a symptom is the carer's job; naming a condition is not. */
  test('the model may not reach a conclusion the carer did not', () => {
    expect(SYSTEM_PROMPT).toMatch(/do not name a condition/i);
  });

  test('it explains WHY, so an editor understands the stake before cutting it', () => {
    expect(SYSTEM_PROMPT).toMatch(/coroner|safeguarding board/i);
  });
});

describe('voice and register', () => {
  /** "Personal care was administered" is not how a carer speaks or reads. */
  test('the carer keeps their own vocabulary', () => {
    expect(SYSTEM_PROMPT).toMatch(/keep the carer's own vocabulary/i);
  });

  test('British English is specified', () => {
    expect(SYSTEM_PROMPT).toMatch(/british english/i);
  });

  test('prose, not bullet points — a care note is read as prose', () => {
    expect(SYSTEM_PROMPT).toMatch(/not bullet points/i);
  });

  test('a short note stays short rather than being padded', () => {
    expect(SYSTEM_PROMPT).toMatch(/do not pad/i);
  });

  /** The model is a typist. Any drift toward clinician is the failure mode. */
  test('the role is explicitly not clinical', () => {
    expect(SYSTEM_PROMPT).toMatch(/not a clinician/i);
  });
});

describe('concern flagging', () => {
  test('uses an exact machine-readable marker the app can detect', () => {
    expect(SYSTEM_PROMPT).toContain('CONCERN:');
  });

  /**
   * The model restates; a human decides. An AI that graded severity would
   * be making a clinical judgement the provider is accountable for.
   */
  test('the model restates a concern but never assesses or escalates it', () => {
    expect(SYSTEM_PROMPT).toMatch(/do not assess severity/i);
    expect(SYSTEM_PROMPT).toMatch(/a human decides/i);
  });

  test('silence rather than a false all-clear when nothing is wrong', () => {
    expect(SYSTEM_PROMPT).toMatch(/do not write "no concerns"/i);
  });
});

describe('output shape', () => {
  test('the note comes back bare, ready to drop into an editor', () => {
    expect(SYSTEM_PROMPT).toMatch(/no preamble/i);
    expect(SYSTEM_PROMPT).toMatch(/no markdown headings/i);
  });
});

describe('buildUserMessage', () => {
  const transcript = 'so I got there about half eight and she was already up';

  test('carries the transcript through unchanged', () => {
    expect(buildUserMessage(transcript, 'Doris Fenwick')).toContain(transcript);
  });

  /**
   * Speech-to-text mangles names badly, and a note filed against the wrong
   * person is a data breach and a clinical risk at once. The name comes
   * from the database, never from the audio.
   */
  test('the client name is supplied out-of-band and overrides the audio', () => {
    const msg = buildUserMessage(transcript, 'Doris Fenwick');
    expect(msg).toContain('Doris Fenwick');
    expect(msg).toMatch(/not whatever the transcript contains/i);
  });

  test('works without a name rather than failing', () => {
    const msg = buildUserMessage(transcript, null);
    expect(msg).toContain(transcript);
    expect(msg).not.toMatch(/the client is/i);
  });

  test('the transcript is clearly delimited from the instruction', () => {
    expect(buildUserMessage(transcript, null)).toMatch(/transcript:/i);
  });
});
