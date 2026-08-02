export type FishIdAlternative = {
  species: string;
  confidence: number;
};

export type FishIdProvider = 'gemini' | 'openrouter';

export type FishIdResult = {
  species: string;
  scientificName?: string;
  confidence: number;
  alternatives: FishIdAlternative[];
  notes?: string;
  provider: FishIdProvider;
  rawText?: string;
};

export type FishIdErrorCode =
  | 'no_photo'
  | 'no_keys'
  | 'image_read_failed'
  | 'parse_failed'
  | 'provider_failed'
  | 'not_a_fish';

export class FishIdError extends Error {
  code: FishIdErrorCode;
  details?: string;

  constructor(code: FishIdErrorCode, message: string, details?: string) {
    super(message);
    this.name = 'FishIdError';
    this.code = code;
    this.details = details;
  }
}
