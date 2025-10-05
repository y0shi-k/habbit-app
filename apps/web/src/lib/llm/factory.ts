import { LLMProvider } from './index';
import { OpenAIProvider } from './adapters/openai';
import { AnthropicProvider } from './adapters/anthropic';

export type LLMProviderType = 'openai' | 'anthropic';

export function createLLMProvider(
  provider?: LLMProviderType
): LLMProvider {
  const selectedProvider =
    provider || (process.env.DEFAULT_LLM_PROVIDER as LLMProviderType) || 'openai';

  switch (selectedProvider) {
    case 'openai': {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error('OPENAI_API_KEY environment variable is required');
      }
      return new OpenAIProvider(apiKey);
    }

    case 'anthropic': {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new Error('ANTHROPIC_API_KEY environment variable is required');
      }
      return new AnthropicProvider(apiKey);
    }

    default:
      throw new Error(`Unsupported LLM provider: ${selectedProvider}`);
  }
}

// Helper to check if provider is available
export function isProviderAvailable(provider: LLMProviderType): boolean {
  switch (provider) {
    case 'openai':
      return !!process.env.OPENAI_API_KEY;
    case 'anthropic':
      return !!process.env.ANTHROPIC_API_KEY;
    default:
      return false;
  }
}

// Get all available providers
export function getAvailableProviders(): LLMProviderType[] {
  const providers: LLMProviderType[] = [];
  if (isProviderAvailable('openai')) providers.push('openai');
  if (isProviderAvailable('anthropic')) providers.push('anthropic');
  return providers;
}
