// LLM Provider Interface and Types

export interface DecomposeParams {
  goalTitle: string;
  goalDescription?: string;
  targetDate?: string;
  weeklyHours: number;
}

export interface DecomposedMilestone {
  title: string;
  order: number;
  dueDate?: string;
}

export interface DecomposedTask {
  title: string;
  milestoneIndex?: number | null;
  estimateMin: number;
  frequency?: 'daily' | 'weekly' | null;
}

export interface DecomposeResult {
  milestones: DecomposedMilestone[];
  tasks: DecomposedTask[];
  model: string;
  promptTokens: number;
  completionTokens: number;
}

export interface LLMProvider {
  name: string;
  decompose(params: DecomposeParams): Promise<DecomposeResult>;
  estimateTokens(text: string): number;
}

// Error types
export class LLMError extends Error {
  constructor(
    message: string,
    public provider: string,
    public code?: string
  ) {
    super(message);
    this.name = 'LLMError';
  }
}

export class LLMValidationError extends LLMError {
  constructor(message: string, provider: string) {
    super(message, provider, 'VALIDATION_ERROR');
    this.name = 'LLMValidationError';
  }
}

export class LLMRateLimitError extends LLMError {
  constructor(message: string, provider: string) {
    super(message, provider, 'RATE_LIMIT');
    this.name = 'LLMRateLimitError';
  }
}
