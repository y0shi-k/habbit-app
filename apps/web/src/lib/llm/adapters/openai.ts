import OpenAI from 'openai';
import {
  LLMProvider,
  DecomposeParams,
  DecomposeResult,
  LLMError,
  LLMValidationError,
  LLMRateLimitError,
} from '../index';
import { buildDecomposePrompt, SYSTEM_PROMPT } from '../prompts';
import { z } from 'zod';

const DecomposeResponseSchema = z.object({
  milestones: z.array(
    z.object({
      title: z.string(),
      order: z.number().int().min(0),
      dueDate: z.string().optional(),
    })
  ),
  tasks: z.array(
    z.object({
      title: z.string(),
      milestoneIndex: z.number().int().min(0).nullable().optional(),
      estimateMin: z.number().int().min(1),
      frequency: z.enum(['daily', 'weekly']).nullable().optional(),
    })
  ),
});

export class OpenAIProvider implements LLMProvider {
  name = 'openai';
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model: string = 'gpt-4o') {
    if (!apiKey) {
      throw new Error('OpenAI API key is required');
    }
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async decompose(params: DecomposeParams): Promise<DecomposeResult> {
    const prompt = buildDecomposePrompt(params);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new LLMError('Empty response from OpenAI', this.name);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(content);
      } catch (e) {
        throw new LLMValidationError(
          `Invalid JSON response: ${e instanceof Error ? e.message : 'Unknown error'}`,
          this.name
        );
      }

      const validated = DecomposeResponseSchema.safeParse(parsed);
      if (!validated.success) {
        throw new LLMValidationError(
          `Schema validation failed: ${validated.error.message}`,
          this.name
        );
      }

      return {
        milestones: validated.data.milestones,
        tasks: validated.data.tasks,
        model: this.model,
        promptTokens: response.usage?.prompt_tokens || 0,
        completionTokens: response.usage?.completion_tokens || 0,
      };
    } catch (error) {
      if (error instanceof LLMError) {
        throw error;
      }

      // Check for APIError by duck typing (for better test compatibility)
      if (error && typeof error === 'object' && 'status' in error) {
        const apiError = error as { status?: number; message?: string; code?: string };
        if (apiError.status === 429) {
          throw new LLMRateLimitError(
            'OpenAI rate limit exceeded',
            this.name
          );
        }
        throw new LLMError(
          `OpenAI API error: ${apiError.message || 'Unknown error'}`,
          this.name,
          apiError.code || 'API_ERROR'
        );
      }

      throw new LLMError(
        `Unexpected error: ${error instanceof Error ? error.message : 'Unknown'}`,
        this.name
      );
    }
  }

  estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
}
