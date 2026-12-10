// POST /api/flow: the model proxy of the Spline AI flow demo (WI-22, ADR-0003), as one
// streaming Vercel function. src/proxy.js has the logic and its tests; this file connects the
// Anthropic API to it. Till reads the config (till.yml) from the env vars that Vercel sets.
// Read servers/README.md for the environment variables.
import Anthropic from '@anthropic-ai/sdk'
import { load } from '@till-ts/node'
import { createFlowHandler, parseOrigins } from '../src/proxy.js'
import { SYSTEM_PROMPT } from '../src/prompt.js'
import { manifest } from '../src/till.gen.js'

const env = await load(manifest, { mode: 'env' })
const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
const model = env.SPLINE_MODEL

const handler = createFlowHandler({
  allowedOrigins: parseOrigins(env.SPLINE_ALLOWED_ORIGINS),
  rateLimit: {
    limit: env.SPLINE_RATE_LIMIT,
    windowMs: 60_000,
  },
  model: {
    async *stream(prompt, signal) {
      // A refusal falls back to the model that the API picks for its category.
      const stream = client.beta.messages.stream(
        {
          model,
          max_tokens: 8000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'low' },
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: prompt }],
        },
        { signal },
      )
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta')
          yield event.delta.text
      }
    },
  },
})

export default { fetch: handler }
