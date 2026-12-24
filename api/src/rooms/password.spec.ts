import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('aceita a senha correta e recusa outra', async () => {
    const hash = await hashPassword('segredo');
    expect(await verifyPassword('segredo', hash)).toBe(true);
    expect(await verifyPassword('Segredo', hash)).toBe(false);
  });

  it('gera hashes diferentes para a mesma senha, sem expô-la', async () => {
    const [a, b] = await Promise.all([
      hashPassword('segredo'),
      hashPassword('segredo'),
    ]);
    expect(a).not.toBe(b);
    expect(a).not.toContain('segredo');
  });
});
