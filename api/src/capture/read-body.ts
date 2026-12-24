import type { Readable } from 'node:stream';

export interface ReceivedBody {
  body: Buffer;
  size: number;
  truncated: boolean;
  refused: boolean;
}

export async function readBody(
  stream: Readable,
  limit: number,
  reserve: (bytes: number) => boolean = () => true,
): Promise<ReceivedBody> {
  const chunks: Buffer[] = [];
  let size = 0;
  let refused = false;

  for await (const chunk of stream as AsyncIterable<Buffer>) {
    const kept = chunk.subarray(0, Math.max(limit - size, 0));
    size += chunk.length;
    if (refused || kept.length === 0) continue;
    // Recusado, o restante é lido e descartado: fechar antes impediria a resposta.
    if (reserve(kept.length)) chunks.push(kept);
    else {
      refused = true;
      chunks.length = 0;
    }
  }

  return {
    body: Buffer.concat(chunks),
    size,
    truncated: size > limit,
    refused,
  };
}
