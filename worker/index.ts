import type { Ai, RateLimit } from "@cloudflare/workers-types";

import { createTextStreamResponse, Output, streamText } from "ai";
import { createWorkersAI } from "workers-ai-provider";

import { MAX_PHRASE_LENGTH, SKY_INSTRUCTIONS, skySchema } from "./sky";

interface Env {
  AI: Ai;
  LIMITER: RateLimit;
}

const MAX_BODY_BYTES = 1_000;
const TIMEOUT_MS = 12_000;
const FIRST_CHUNK_MS = 4_000;
const ATTEMPTS = 2;
// Workers AI error once the daily free allocation is spent
const QUOTA_ERROR = /3036|daily free allocation/;

export default {
  async fetch(request: Request, env: Env) {
    if (request.method !== "POST") return new Response(null, { status: 405 });

    if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
      return new Response(null, { status: 413 });
    }

    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const { success } = await env.LIMITER.limit({ key: ip });
    if (!success) return new Response(null, { status: 429 });

    const phrase = (await request.text()).trim();
    if (!phrase || phrase.length > MAX_PHRASE_LENGTH) return new Response(null, { status: 400 });

    const start = Date.now();
    const deadline = AbortSignal.timeout(TIMEOUT_MS);
    let failure = "no output";
    const onError = ({ error }: { error: unknown }) => {
      failure = String(error);
      console.error({ outcome: "failed", failure, ms: Date.now() - start });
    };

    // Workers AI sometimes hangs, while a second call usually answers
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const hang = new AbortController();
      const timer = setTimeout(() => hang.abort(), FIRST_CHUNK_MS);

      const { textStream } = streamText({
        model: createWorkersAI({ binding: env.AI })("@cf/google/gemma-4-26b-a4b-it", {
          chat_template_kwargs: { enable_thinking: false },
        }),
        instructions: SKY_INSTRUCTIONS,
        prompt: phrase,
        output: Output.object({ schema: skySchema }),
        maxOutputTokens: 250,
        maxRetries: 0,
        abortSignal: AbortSignal.any([request.signal, deadline, hang.signal]),
        onError,
        onAbort: () => {
          const outcome = request.signal.aborted ? "abandoned" : "timeout";
          console.warn({ outcome, ms: Date.now() - start });
        },
        onEnd: ({ output }) => {
          console.log({ outcome: output ? "painted" : "invalid", ms: Date.now() - start });
        },
      });

      // An error ends the stream early, so the first chunk decides the status
      const [probe, body] = textStream.tee();
      const { done } = await probe
        .getReader()
        .read()
        .catch((error: unknown) => {
          onError({ error });
          return { done: true };
        });
      clearTimeout(timer);
      if (!done) return createTextStreamResponse({ stream: body });
      if (!hang.signal.aborted) break;
    }

    return new Response(null, { status: QUOTA_ERROR.test(failure) ? 503 : 502 });
  },
};
