import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rotas } from '../rotas';

// A Vercel só entrega o app nos endereços listados em vercel.json (e nos arquivos de
// dist/). Qualquer outro endereço recebe HTTP 404 com dist/404.html. Se uma página nova
// for criada em rotas.jsx sem a regra correspondente, ela viraria 404 em produção.
const { rewrites } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../vercel.json'), 'utf8'));
const origens = rewrites.map((r) => r.source);

function enderecosDoApp(lista, base = '') {
  return lista.flatMap((rota) => {
    if (rota.path === '*') return [];
    const caminho = rota.path === '/' ? '/' : `${base.replace(/\/$/, '')}/${rota.path ?? ''}`.replace(/\/$/, '') || '/';
    const proprios = rota.element && (rota.index || rota.path) && !rota.children ? [caminho] : [];
    return [...proprios, ...enderecosDoApp(rota.children ?? [], rota.path === '/' ? '' : caminho)];
  });
}

describe('vercel.json x rotas do app', () => {
  const enderecos = [...new Set(enderecosDoApp(rotas))].filter((e) => e !== '/');

  it('reconhece as páginas do site', () => {
    expect(enderecos).toEqual(expect.arrayContaining(['/privacidade', '/en', '/en/privacy']));
  });

  it.each(enderecos)('tem regra para %s', (endereco) => {
    expect(origens).toContain(endereco);
  });

  it('não manda endereços desconhecidos para o app (eles precisam dar 404)', () => {
    expect(origens).not.toContain('/(.*)');
    expect(origens).not.toContain('/en/(.*)');
  });
});
