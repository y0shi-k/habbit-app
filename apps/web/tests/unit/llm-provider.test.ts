import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenAIProvider } from '@/lib/llm/adapters/openai';
import { AnthropicProvider } from '@/lib/llm/adapters/anthropic';
import {
  LLMValidationError,
  LLMRateLimitError,
  DecomposeParams,
} from '@/lib/llm/index';

// Mock OpenAI
vi.mock('openai', () => {
  return {
    default: class OpenAI {
      chat = {
        completions: {
          create: vi.fn(),
        },
      };
      static APIError = class APIError extends Error {
        status?: number;
        code?: string;
        constructor(message: string, status?: number, code?: string) {
          super(message);
          this.status = status;
          this.code = code;
        }
      };
    },
  };
});

// Mock Anthropic
vi.mock('@anthropic-ai/sdk', () => {
  return {
    default: class Anthropic {
      messages = {
        create: vi.fn(),
      };
      static APIError = class APIError extends Error {
        status?: number;
        type?: string;
        constructor(message: string, status?: number, type?: string) {
          super(message);
          this.status = status;
          this.type = type;
        }
      };
    },
  };
});

describe('LLM Providers', () => {
  const testParams: DecomposeParams = {
    goalTitle: 'Next.jsを習得する',
    goalDescription: '3ヶ月でNext.js 14をマスターする',
    targetDate: '2026-01-05',
    weeklyHours: 10,
  };

  const validResponse = {
    milestones: [
      {
        title: '基礎理解とセットアップ完了',
        order: 0,
        dueDate: '2025-11-05',
      },
      {
        title: '実践的なアプリ開発',
        order: 1,
        dueDate: '2025-12-05',
      },
    ],
    tasks: [
      {
        title: '公式ドキュメントを読む',
        milestoneIndex: 0,
        estimateMin: 120,
        frequency: null,
      },
      {
        title: '毎日コーディング練習',
        milestoneIndex: null,
        estimateMin: 30,
        frequency: 'daily' as const,
      },
    ],
  };

  describe('OpenAIProvider', () => {
    let provider: OpenAIProvider;
    let mockCreate: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      const OpenAI = require('openai').default;
      provider = new OpenAIProvider('test-api-key');
      mockCreate = (provider as any).client.chat.completions.create;
      mockCreate.mockClear();
    });

    it('should successfully decompose goal', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify(validResponse),
            },
          },
        ],
        usage: {
          prompt_tokens: 500,
          completion_tokens: 300,
        },
      });

      const result = await provider.decompose(testParams);

      expect(result).toMatchObject({
        milestones: validResponse.milestones,
        tasks: validResponse.tasks,
        model: 'gpt-4o',
        promptTokens: 500,
        completionTokens: 300,
      });
    });

    it('should throw LLMValidationError for invalid JSON', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: 'invalid json',
            },
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
        },
      });

      await expect(provider.decompose(testParams)).rejects.toThrow(
        LLMValidationError
      );
    });

    it('should throw LLMValidationError for schema mismatch', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                milestones: [],
                tasks: 'invalid', // Should be array
              }),
            },
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
        },
      });

      await expect(provider.decompose(testParams)).rejects.toThrow(
        LLMValidationError
      );
    });

    it('should throw LLMRateLimitError on 429', async () => {
      const OpenAI = require('openai').default;
      const error = new OpenAI.APIError('Rate limit exceeded');
      error.status = 429;
      mockCreate.mockRejectedValueOnce(error);

      await expect(provider.decompose(testParams)).rejects.toThrow(
        LLMRateLimitError
      );
    });

    it('should estimate tokens correctly', () => {
      const text = 'This is a test text';
      const estimate = provider.estimateTokens(text);
      expect(estimate).toBeGreaterThan(0);
      expect(estimate).toBe(Math.ceil(text.length / 4));
    });
  });

  describe('AnthropicProvider', () => {
    let provider: AnthropicProvider;
    let mockCreate: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      const Anthropic = require('@anthropic-ai/sdk').default;
      provider = new AnthropicProvider('test-api-key');
      mockCreate = (provider as any).client.messages.create;
      mockCreate.mockClear();
    });

    it('should successfully decompose goal', async () => {
      mockCreate.mockResolvedValueOnce({
        content: [
          {
            type: 'text',
            text: JSON.stringify(validResponse),
          },
        ],
        usage: {
          input_tokens: 500,
          output_tokens: 300,
        },
      });

      const result = await provider.decompose(testParams);

      expect(result).toMatchObject({
        milestones: validResponse.milestones,
        tasks: validResponse.tasks,
        model: 'claude-3-5-sonnet-20241022',
        promptTokens: 500,
        completionTokens: 300,
      });
    });

    it('should extract JSON from markdown code blocks', async () => {
      mockCreate.mockResolvedValueOnce({
        content: [
          {
            type: 'text',
            text: '```json\n' + JSON.stringify(validResponse) + '\n```',
          },
        ],
        usage: {
          input_tokens: 500,
          output_tokens: 300,
        },
      });

      const result = await provider.decompose(testParams);

      expect(result.milestones).toEqual(validResponse.milestones);
      expect(result.tasks).toEqual(validResponse.tasks);
    });

    it('should throw LLMRateLimitError on 429', async () => {
      const Anthropic = require('@anthropic-ai/sdk').default;
      const error = new Anthropic.APIError('Rate limit exceeded');
      error.status = 429;
      mockCreate.mockRejectedValueOnce(error);

      await expect(provider.decompose(testParams)).rejects.toThrow(
        LLMRateLimitError
      );
    });

    it('should estimate tokens correctly', () => {
      const text = 'This is a test text';
      const estimate = provider.estimateTokens(text);
      expect(estimate).toBeGreaterThan(0);
      expect(estimate).toBe(Math.ceil(text.length / 4));
    });
  });
});
