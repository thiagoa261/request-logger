import type { Readable } from 'node:stream';

export interface ReceivedBody {
  body: Buffer;
  size: number;
  truncated: boolean;
}

export async function readBody(
  stream: Readable,
  limit: number,
): Promise<ReceivedBody> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of stream as AsyncIterable<Buffer>) {
    const available = limit - size;
    if (available > 0) chunks.push(chunk.subarray(0, available));
    size += chunk.length;
  }

  return { body: Buffer.concat(chunks), size, truncated: size > limit };
}
