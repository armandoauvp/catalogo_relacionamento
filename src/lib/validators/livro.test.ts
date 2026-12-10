import { describe, expect, it } from 'vitest'
import { cancelamentoDeDoacaoSchema, configuracaoDoLivroSchema, doacaoSchema } from './livro'

const agora = new Date('2026-12-10T15:00:00Z')

describe('formulário de doação', () => {
  it('aceita a doação completa e lê o dia em São Paulo', () => {
    const r = doacaoSchema(agora).parse({
      quantidade: '30',
      doadoEm: '2026-12-09',
      destino: 'Biblioteca Municipal',
      cidadeUf: '',
      observacao: '',
    })
    expect(r.quantidade).toBe(30)
    expect(r.doadoEm.toISOString()).toBe('2026-12-09T03:00:00.000Z')
    expect(r.cidadeUf).toBeNull()
  })

  it('recusa quantidade zero, data no futuro e destino vazio', () => {
    const base = { quantidade: '1', doadoEm: '2026-12-09', destino: 'Escola' }
    expect(doacaoSchema(agora).safeParse({ ...base, quantidade: '0' }).success).toBe(false)
    expect(doacaoSchema(agora).safeParse({ ...base, doadoEm: '2026-12-11' }).success).toBe(false)
    expect(doacaoSchema(agora).safeParse({ ...base, destino: ' ' }).success).toBe(false)
  })

  it('cancelar pede motivo', () => {
    expect(cancelamentoDeDoacaoSchema.safeParse({ id: 'd1', motivo: '' }).success).toBe(false)
    expect(
      cancelamentoDeDoacaoSchema.safeParse({ id: 'd1', motivo: 'Lançada em dobro.' }).success,
    ).toBe(true)
  })
})

describe('configuração do livro', () => {
  const base = {
    produtosDaLoja: '377069238',
    nome: 'O Homem Mais Rico da Babilônia (HQ)',
    doacoesPorVenda: '1',
    limiteDeAlerta: '100',
    vendasDesde: '',
    textoPublico: '',
  }

  it('lê a lista de produtos e os checkboxes', () => {
    const r = configuracaoDoLivroSchema.parse({
      ...base,
      produtosDaLoja: '377069238, 123',
      estoqueCobreDoacao: 'on',
    })
    expect(r.produtosDaLoja).toEqual(['377069238', '123'])
    expect(r.estoqueCobreDoacao).toBe(true)
    expect(r.publicoLigado).toBe(false)
    expect(r.vendasDesde).toBeNull()
  })

  it('recusa produto que não é id numérico e lista vazia', () => {
    expect(configuracaoDoLivroSchema.safeParse({ ...base, produtosDaLoja: 'HQ-01' }).success).toBe(
      false,
    )
    expect(configuracaoDoLivroSchema.safeParse({ ...base, produtosDaLoja: ' ' }).success).toBe(
      false,
    )
  })
})
