import {
  getOpenRouterApiKey,
  getOpenRouterModelCandidates,
} from './config';
import type { ImagePayload } from './image';
import { FISH_ID_PROMPT, parseFishIdJson } from './prompt';
import { FishIdError, type FishIdResult } from './types';

type OpenRouterResponse = {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  error?: { message?: string; code?: number | string };
};

function extractContent(
  content: string | Array<{ type?: string; text?: string }> | undefined
): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => part.text ?? '').join('');
  }
  return '';
}

function shouldTryNextModel(status: number, message: string): boolean {
  if (status === 404 || status === 429 || status === 503) return true;
  const lower = message.toLowerCase();
  return (
    lower.includes('unavailable') ||
    lower.includes('rate-limited') ||
    lower.includes('rate limit') ||
    lower.includes('no endpoints') ||
    lower.includes('not found') ||
    lower.includes('does not support') ||
    lower.includes('temporarily')
  );
}

async function callOpenRouterModel(
  apiKey: string,
  model: string,
  image: ImagePayload
): Promise<FishIdResult> {
  const url = 'https://openrouter.ai/api/v1/chat/completions';

  const body = {
    model,
    temperature: 0.2,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: FISH_ID_PROMPT },
          {
            type: 'image_url',
            image_url: { url: image.dataUrl },
          },
        ],
      },
    ],
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://fishtracker.local',
        'X-Title': 'FishTracker',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FishIdError(
      'provider_failed',
      'OpenRouter network request failed.',
      message
    );
  }

  const raw = (await response.json()) as OpenRouterResponse;
  if (!response.ok) {
    const errMsg =
      raw.error?.message ?? JSON.stringify(raw).slice(0, 300);
    throw new FishIdError(
      'provider_failed',
      `OpenRouter error (${response.status}) on ${model}`,
      errMsg
    );
  }

  const text = extractContent(raw.choices?.[0]?.message?.content).trim();
  if (!text) {
    throw new FishIdError(
      'parse_failed',
      `OpenRouter returned an empty response from ${model}.`,
      JSON.stringify(raw).slice(0, 300)
    );
  }

  try {
    const parsed = parseFishIdJson(text);
    return {
      ...parsed,
      provider: 'openrouter',
      rawText: text,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FishIdError(
      'parse_failed',
      `Could not parse OpenRouter species response from ${model}.`,
      `${message}\n\nRaw: ${text.slice(0, 240)}`
    );
  }
}

/**
 * Identify with OpenRouter, trying several free vision models if needed.
 */
export async function identifyWithOpenRouter(
  image: ImagePayload
): Promise<FishIdResult> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new FishIdError('no_keys', 'OpenRouter API key is not configured.');
  }

  const models = getOpenRouterModelCandidates();
  const failures: string[] = [];

  for (const model of models) {
    try {
      return await callOpenRouterModel(apiKey, model, image);
    } catch (err) {
      const message =
        err instanceof FishIdError
          ? `${err.message}${err.details ? `: ${err.details}` : ''}`
          : err instanceof Error
            ? err.message
            : String(err);
      failures.push(`${model} → ${message}`);

      // Network failures: don't burn the whole list
      if (
        err instanceof FishIdError &&
        err.message.includes('network request failed')
      ) {
        break;
      }

      // Only rotate models for availability/rate-limit style failures
      const statusMatch = /OpenRouter error \((\d+)\)/.exec(message);
      const status = statusMatch ? Number(statusMatch[1]) : 0;
      if (!shouldTryNextModel(status, message) && status !== 0) {
        // Parse errors on a model that responded: still try next free model
        if (!(err instanceof FishIdError && err.code === 'parse_failed')) {
          break;
        }
      }
    }
  }

  throw new FishIdError(
    'provider_failed',
    'OpenRouter free models all failed.',
    failures.join('\n')
  );
}
