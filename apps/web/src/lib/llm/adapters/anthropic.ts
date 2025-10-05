import Anthropic from '@anthropic-ai/sdk';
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

export class AnthropicProvider implements LLMProvider {
  name = 'anthropic';
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model: string = 'claude-3-5-sonnet-20241022') {
    if (!apiKey) {
      throw new Error('Anthropic API key is required');
    }
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  async decompose(params: DecomposeParams): Promise<DecomposeResult> {
    const prompt = buildDecomposePrompt(params);

    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const content =
        response.content[0]?.type === 'text' ? response.content[0].text : '';

      if (!content) {
        throw new LLMError('Empty response from Anthropic', this.name);
      }

      // Extract JSON from markdown code blocks if present
      let jsonContent = content;
      const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonContent = jsonMatch[1];
      } else {
        // Try to extract JSON object
        const objectMatch = content.match(/\{[\s\S]*\}/);
        if (objectMatch) {
          jsonContent = objectMatch[0];
        }
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonContent);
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
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
      };
    } catch (error) {
      if (error instanceof LLMError) {
        throw error;
      }

      // Check for APIError by duck typing (for better test compatibility)
      if (error && typeof error === 'object' && 'status' in error) {
        const apiError = error as { status?: number; message?: string; type?: string };
        if (apiError.status === 429) {
          throw new LLMRateLimitError(
            'Anthropic rate limit exceeded',
            this.name
          );
        }
        throw new LLMError(
          `Anthropic API error: ${apiError.message || 'Unknown error'}`,
          this.name,
          apiError.type || 'API_ERROR'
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
