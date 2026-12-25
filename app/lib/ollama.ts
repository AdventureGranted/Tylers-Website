// The one place this site talks to the LLM: Ollama's native API, directly.
//
// The GPU is shared with other apps that keep the same model loaded. Ollama
// reloads a model whenever a request asks for a different num_ctx, and the
// last request's keep_alive decides when it unloads, so every call here sends
// the same model, num_ctx and keep_alive. Do not override num_ctx for one
// feature: a prompt that does not fit must be trimmed instead. Only the native
// API accepts num_ctx, keep_alive and think, which is why this does not use
// the OpenAI-compatible /v1 endpoints.

const DEFAULT_OLLAMA_URL = 'http://192.168.1.221:11434';
const DEFAULT_AI_MODEL = 'gemma4:12b';
const DEFAULT_NUM_CTX = 4096;
const DEFAULT_KEEP_ALIVE = '30m';
const DEFAULT_TIMEOUT_MS = 60_000;

/** Every reply is capped at this many tokens; the prompt gets the rest of num_ctx. */
export const REPLY_TOKEN_BUDGET = 1000;
/** Slack for the chat template and for `estimateTokens` being an estimate. */
const CONTEXT_MARGIN_TOKENS = 96;

/** An env value, with empty and whitespace-only strings treated as unset. */
function env(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function ollamaUrl(): string {
  return (env('OLLAMA_URL') ?? DEFAULT_OLLAMA_URL).replace(/\/+$/, '');
}

/** The first of the given override env vars that is set, else AI_MODEL, else the default. */
export function aiModel(...overrideEnvVars: string[]): string {
  for (const name of overrideEnvVars) {
    const value = env(name);
    if (value) return value;
  }
  return env('AI_MODEL') ?? DEFAULT_AI_MODEL;
}

export function ollamaNumCtx(): number {
  const parsed = Number.parseInt(env('OLLAMA_NUM_CTX') ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_NUM_CTX;
}

/** Tokens a prompt may use and still leave room for a full reply (3000 at num_ctx 4096). */
export function promptTokenBudget(): number {
  return Math.max(
    256,
    ollamaNumCtx() - REPLY_TOKEN_BUDGET - CONTEXT_MARGIN_TOKENS
  );
}

/**
 * Rough token count for sizing a prompt before sending it. Digits,
 * punctuation and newlines are close to a token each; letters come out at
 * `lettersPerToken`. The default of 3.5 is deliberately pessimistic and holds
 * for capitalised receipt text; ordinary prose measures 4.2 or better.
 * Images are not counted.
 */
export function estimateTokens(text: string, lettersPerToken = 3.5): number {
  let letters = 0;
  let single = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) letters++;
    else if (code === 10 || (code > 32 && code !== 160)) single++;
  }
  return Math.ceil(letters / lettersPerToken + single);
}

export type OllamaErrorKind =
  | 'unreachable'
  | 'timeout'
  | 'http'
  | 'empty'
  /** The prompt does not fit in num_ctx. Ollama was told not to truncate it. */
  | 'context';

export class OllamaError extends Error {
  readonly kind: OllamaErrorKind;
  readonly status?: number;

  constructor(kind: OllamaErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'OllamaError';
    this.kind = kind;
    this.status = status;
  }
}

export interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  /** Base64-encoded images (no data: prefix) for vision requests. */
  images?: string[];
}

export interface OllamaChatOptions {
  /** Defaults to `aiModel()`. */
  model?: string;
  temperature?: number;
  /** Upper bound on reply tokens. Defaults to, and is capped at, REPLY_TOKEN_BUDGET. */
  maxTokens?: number;
  /** "json" for any JSON object, or a JSON schema to constrain the reply. */
  format?: 'json' | Record<string, unknown>;
  /** Defaults to 60 s. For a stream it bounds the whole reply. */
  timeoutMs?: number;
}

async function send(
  messages: OllamaMessage[],
  options: OllamaChatOptions,
  stream: boolean
): Promise<{ response: Response; model: string; timeoutSignal: AbortSignal }> {
  const url = ollamaUrl();
  const model = options.model?.trim() || aiModel();
  const numCtx = ollamaNumCtx();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutSignal = AbortSignal.timeout(timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream,
        think: false,
        // Without this Ollama silently drops the start of a prompt that does
        // not fit and answers as if nothing happened.
        truncate: false,
        keep_alive: env('OLLAMA_KEEP_ALIVE') ?? DEFAULT_KEEP_ALIVE,
        ...(options.format !== undefined && { format: options.format }),
        options: {
          num_ctx: numCtx,
          num_predict: Math.min(
            options.maxTokens ?? REPLY_TOKEN_BUDGET,
            REPLY_TOKEN_BUDGET
          ),
          ...(options.temperature !== undefined && {
            temperature: options.temperature,
          }),
        },
      }),
      signal: timeoutSignal,
    });
  } catch (error) {
    throw transportError(error, timeoutSignal, url, model, timeoutMs);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    if (response.status === 400 && /context (size|length)/i.test(text)) {
      throw new OllamaError(
        'context',
        `Prompt does not fit in num_ctx ${numCtx} (model ${model}): ${text.slice(0, 200)}`,
        response.status
      );
    }
    throw new OllamaError(
      'http',
      `Ollama returned ${response.status} for model ${model}: ${text.slice(0, 200)}`,
      response.status
    );
  }
  return { response, model, timeoutSignal };
}

function transportError(
  error: unknown,
  timeoutSignal: AbortSignal,
  url: string,
  model: string,
  timeoutMs: number
): OllamaError {
  if (error instanceof OllamaError) return error;
  if (timeoutSignal.aborted) {
    return new OllamaError(
      'timeout',
      `Ollama at ${url} did not answer within ${Math.round(timeoutMs / 1000)}s (model ${model})`
    );
  }
  const cause =
    error instanceof Error
      ? ((error.cause as { code?: string } | undefined)?.code ?? error.message)
      : String(error);
  return new OllamaError(
    'unreachable',
    `Cannot reach Ollama at ${url}: ${cause}`
  );
}

/**
 * Send one chat request and return the whole reply. Throws OllamaError when
 * Ollama is unreachable, times out, answers with an error status, returns no
 * content, or the prompt does not fit. There is no fallback endpoint or model.
 */
export async function ollamaChat(
  messages: OllamaMessage[],
  options: OllamaChatOptions = {}
): Promise<{
  content: string;
  promptTokens: number;
  doneReason: string | null;
}> {
  const { response, model, timeoutSignal } = await send(
    messages,
    options,
    false
  );
  let data: {
    message?: { content?: string };
    prompt_eval_count?: number;
    done_reason?: string;
  };
  try {
    data = await response.json();
  } catch (error) {
    throw transportError(
      error,
      timeoutSignal,
      ollamaUrl(),
      model,
      options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    );
  }
  const content = data?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new OllamaError(
      'empty',
      `Ollama returned an empty reply (model ${model})`
    );
  }
  return {
    content,
    promptTokens: data.prompt_eval_count ?? 0,
    doneReason: data.done_reason ?? null,
  };
}

/**
 * Send one chat request and yield the reply's text as it is generated.
 * Connection and status errors throw before the first chunk, so a caller can
 * still answer with an error status.
 */
export async function ollamaChatStream(
  messages: OllamaMessage[],
  options: OllamaChatOptions = {}
): Promise<AsyncGenerator<string, void, void>> {
  const { response, model } = await send(messages, options, true);
  const reader = response.body?.getReader();
  if (!reader) {
    throw new OllamaError('empty', `Ollama returned no body (model ${model})`);
  }

  async function* chunks(): AsyncGenerator<string, void, void> {
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      // Ollama streams one JSON object per line; a network chunk can end mid-line.
      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline: number;
        while ((newline = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (!line) continue;
          const json = JSON.parse(line) as {
            message?: { content?: string };
            error?: string;
            done?: boolean;
          };
          if (json.error)
            throw new OllamaError('http', `Ollama stream error: ${json.error}`);
          if (json.message?.content) yield json.message.content;
          if (json.done) return;
        }
      }
    } finally {
      reader!.cancel().catch(() => {});
    }
  }
  return chunks();
}
