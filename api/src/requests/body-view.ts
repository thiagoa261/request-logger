export interface BodyView {
  encoding: 'utf8' | 'base64';
  content: string;
  sizeBytes: number;
  partial: boolean;
  truncated: boolean;
}

function decodeText(bytes: Buffer, isCut: boolean): string | undefined {
  try {
    // Com `stream`, um caractere cortado no fim é descartado em vez de recusado.
    const text = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes, { stream: isCut });
    return text.includes('\0') ? undefined : text;
  } catch {
    return undefined;
  }
}

export function toBodyView(
  preview: Buffer,
  storedBytes: number,
  sizeBytes: number,
  truncated: boolean,
): BodyView {
  const partial = preview.length < storedBytes;
  const text = decodeText(preview, partial || truncated);
  return {
    encoding: text === undefined ? 'base64' : 'utf8',
    content: text ?? preview.toString('base64'),
    sizeBytes,
    partial,
    truncated,
  };
}
