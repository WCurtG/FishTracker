import { getGeminiApiKey, getGeminiModel } from './config';
import type { ImagePayload } from './image';
import { FISH_ID_PROMPT, parseFishIdJson } from './prompt';
import { FishIdError, type FishIdResult } from './types';

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  error?: { message?: string };
};

export async function identifyWithGemini(
  image: ImagePayload
): Promise<FishIdResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new FishIdError('no_keys', 'Gemini API key is not configured.');
  }

  const model = getGeminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [
      {
        parts: [
          { text: FISH_ID_PROMPT },
          {
            inline_data: {
              mime_type: image.mimeType,
              data: image.base64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      // REST API accepts snake_case (see Gemini generateContent shell samples)
      response_mime_type: 'application/json',
    },
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FishIdError('provider_failed', 'Gemini network request failed.', message);
  }

  const raw = (await response.json()) as GeminiResponse;
  if (!response.ok) {
    throw new FishIdError(
      'provider_failed',
      `Gemini error (${response.status})`,
      raw.error?.message ?? JSON.stringify(raw).slice(0, 300)
    );
  }

  const text = raw.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new FishIdError(
      'parse_failed',
      'Gemini returned an empty response.',
      JSON.stringify(raw).slice(0, 300)
    );
  }

  try {
    const parsed = parseFishIdJson(text);
    return {
      ...parsed,
      provider: 'gemini',
      rawText: text,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FishIdError(
      'parse_failed',
      'Could not parse Gemini species response.',
      message
    );
  }
}
