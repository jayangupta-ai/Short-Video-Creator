// Provider-agnostic AI layer. The app talks to one facade; switching models
// or providers is a config change, not a code change.

export type Role = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
  signal?: AbortSignal;
}

export interface ProviderConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
}

export interface AIProvider {
  readonly id: string;
  readonly label: string;
  isConfigured(): boolean;
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<string>;
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly id = 'openai-compatible';
  readonly label: string;

  constructor(private config: ProviderConfig) {
    this.label = config.model;
  }

  isConfigured(): boolean {
    return Boolean(this.config.baseUrl && this.config.model && this.config.apiKey);
  }

  async chat(messages: ChatMessage[], options: ChatOptions = {}): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('AI provider is not configured');
    }
    const url = `${this.config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: this.addFormatting(messages, options),
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 2048,
          response_format: options.json ? { type: 'json_object' } : undefined,
        }),
        signal: options.signal ?? controller.signal,
      });

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`LLM request failed (${response.status}): ${body.slice(0, 300)}`);
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('LLM returned an empty response');
      return content;
    } finally {
      clearTimeout(timer);
    }
  }

  private addFormatting(messages: ChatMessage[], options: ChatOptions): ChatMessage[] {
    if (!options.json) return messages;
    const jsonInstruction: ChatMessage = {
      role: 'system',
      content: 'You must respond with a single valid JSON object and nothing else. No markdown fences, no commentary.',
    };
    return [jsonInstruction, ...messages];
  }
}
