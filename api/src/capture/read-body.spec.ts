import { Readable } from 'node:stream';
import { readBody } from './read-body.js';

const streamOf = (...chunks: string[]) =>
  Readable.from(chunks.map((chunk) => Buffer.from(chunk)));

describe('readBody', () => {
  it('lê o body inteiro quando cabe no limite', async () => {
    expect(await readBody(streamOf('abc', 'def'), 6)).toEqual({
      body: Buffer.from('abcdef'),
      size: 6,
      truncated: false,
      refused: false,
    });
  });

  it('guarda o começo e conta o restante quando passa do limite', async () => {
    expect(await readBody(streamOf('abc', 'def', 'ghi'), 4)).toEqual({
      body: Buffer.from('abcd'),
      size: 9,
      truncated: true,
      refused: false,
    });
  });

  it('lê body vazio', async () => {
    expect(await readBody(streamOf(), 4)).toEqual({
      body: Buffer.alloc(0),
      size: 0,
      truncated: false,
      refused: false,
    });
  });
});
