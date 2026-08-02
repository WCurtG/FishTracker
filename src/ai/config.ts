/**
 * Client-side API config via Expo public env vars.
 * For local/hobby use only — do not ship production keys in the browser.
 */

export function getGeminiApiKey(): string | undefined {
  const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  return key || undefined;
}

export function getOpenRouterApiKey(): string | undefined {
  const key = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY?.trim();
  return key || undefined;
}

export function getGeminiModel(): string {
  return (
    process.env.EXPO_PUBLIC_GEMINI_MODEL?.trim() || 'gemini-2.0-flash'
  );
}

/**
 * Free vision-capable OpenRouter models (order = try order).
 * Free `:free` slugs change often; keep several fallbacks.
 */
export const OPENROUTER_FREE_VISION_MODELS = [
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-nano-12b-v2-vl:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
  'google/gemma-4-31b-it:free',
  'openrouter/free',
] as const;

export function getOpenRouterModel(): string {
  return (
    process.env.EXPO_PUBLIC_OPENROUTER_MODEL?.trim() ||
    OPENROUTER_FREE_VISION_MODELS[0]
  );
}

/** Preferred model first, then other free vision fallbacks (deduped). */
export function getOpenRouterModelCandidates(): string[] {
  const preferred = getOpenRouterModel();
  const rest = OPENROUTER_FREE_VISION_MODELS.filter((m) => m !== preferred);
  return [preferred, ...rest];
}

export function hasAnyAiKey(): boolean {
  return Boolean(getGeminiApiKey() || getOpenRouterApiKey());
}

export function configuredProviders(): Array<'gemini' | 'openrouter'> {
  const list: Array<'gemini' | 'openrouter'> = [];
  if (getGeminiApiKey()) list.push('gemini');
  if (getOpenRouterApiKey()) list.push('openrouter');
  return list;
}
