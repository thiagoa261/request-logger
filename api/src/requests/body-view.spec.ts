import { toBodyView } from './body-view.js';

const view = (bytes: Buffer, stored = bytes.length, size = stored) =>
  toBodyView(bytes, stored, size, size > stored);

describe('toBodyView', () => {
  it('mostra texto como UTF-8', () => {
    expect(view(Buffer.from('ação'))).toEqual({
      encoding: 'utf8',
      content: 'ação',
      sizeBytes: 6,
      partial: false,
      truncated: false,
    });
  });

  it.each([
    ['bytes inválidos em UTF-8', Buffer.from([0x00, 0xff, 0x10])],
    ['byte nulo', Buffer.from('a\0b')],
    ['caractere incompleto no fim', Buffer.from('ação').subarray(0, 2)],
  ])('mostra %s como base64', (_case, bytes) => {
    expect(view(bytes)).toMatchObject({
      encoding: 'base64',
      content: bytes.toString('base64'),
    });
  });

  it('mantém UTF-8 quando a prévia corta um caractere', () => {
    const bytes = Buffer.from('ação');
    expect(view(bytes.subarray(0, 2), bytes.length)).toEqual({
      encoding: 'utf8',
      content: 'a',
      sizeBytes: 6,
      partial: true,
      truncated: false,
    });
  });

  it('mantém UTF-8 quando o limite de gravação corta um caractere', () => {
    expect(view(Buffer.from('ação').subarray(0, 2), 2, 6)).toMatchObject({
      encoding: 'utf8',
      content: 'a',
      partial: false,
      truncated: true,
    });
  });

  it('mostra body vazio', () => {
    expect(view(Buffer.alloc(0))).toMatchObject({
      encoding: 'utf8',
      content: '',
      sizeBytes: 0,
    });
  });
});
