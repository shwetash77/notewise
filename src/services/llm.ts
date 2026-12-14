import { config } from '../config';

export interface LlmClient {
  complete(input: { system: string; user: string }): Promise<string>;
}

export class AnthropicClient implements LlmClient {
  constructor(
    private apiKey: string,
    private model: string,
    private timeoutMs: number,
  ) {}

  async complete({ system, user }: { system: string; user: string }): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 800,
          system,
          messages: [{ role: 'user', content: user }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`LLM API returned ${res.status}`);
      const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
      const text = (data.content ?? [])
        .filter((b) => b.type === 'text' && b.text)
        .map((b) => b.text)
        .join('\n')
        .trim();
      if (!text) throw new Error('LLM API returned no text');
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Returns null when no API key is configured; the RAG service then falls back to extractive answers. */
export function getLlm(): LlmClient | null {
  return config.ANTHROPIC_API_KEY
    ? new AnthropicClient(config.ANTHROPIC_API_KEY, config.ANTHROPIC_MODEL, config.LLM_TIMEOUT_MS)
    : null;
}
