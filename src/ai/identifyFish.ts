import { configuredProviders, hasAnyAiKey } from './config';
import { identifyWithGemini } from './gemini';
import { uriToImagePayload } from './image';
import { identifyWithOpenRouter } from './openrouter';
import { FishIdError, type FishIdResult } from './types';

export type IdentifyFishOutcome = {
  result: FishIdResult;
  /** Providers that failed before a successful response (if any). */
  failedProviders: Array<{ provider: string; message: string }>;
};

/**
 * Identify fish species from a photo URI.
 * Order: Gemini (if key set) → OpenRouter (if key set).
 */
export async function identifyFishFromPhoto(
  photoUri: string | null | undefined
): Promise<IdentifyFishOutcome> {
  if (!photoUri) {
    throw new FishIdError(
      'no_photo',
      'Add a photo first, then run AI identification.'
    );
  }

  if (!hasAnyAiKey()) {
    throw new FishIdError(
      'no_keys',
      'No AI API keys configured. Add EXPO_PUBLIC_GEMINI_API_KEY and/or EXPO_PUBLIC_OPENROUTER_API_KEY to a .env file and restart the dev server.'
    );
  }

  const image = await uriToImagePayload(photoUri);
  const providers = configuredProviders();
  const failedProviders: IdentifyFishOutcome['failedProviders'] = [];

  for (const provider of providers) {
    try {
      const result =
        provider === 'gemini'
          ? await identifyWithGemini(image)
          : await identifyWithOpenRouter(image);
      return { result, failedProviders };
    } catch (err) {
      const message =
        err instanceof FishIdError
          ? `${err.message}${err.details ? ` (${err.details})` : ''}`
          : err instanceof Error
            ? err.message
            : String(err);
      failedProviders.push({ provider, message });
    }
  }

  const summary = failedProviders
    .map((f) => `${f.provider}: ${f.message}`)
    .join(' | ');
  throw new FishIdError(
    'provider_failed',
    'All AI providers failed to identify the fish.',
    summary
  );
}

export { hasAnyAiKey, configuredProviders };
