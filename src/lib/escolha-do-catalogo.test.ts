import { describe, expect, it } from 'vitest'
import {
  MAXIMO_DE_ESCOLHIDOS,
  alternarEscolhido,
  hrefDaSolicitacao,
  lerEscolhidos,
} from './escolha-do-catalogo'

describe('escolha de presentes no catálogo', () => {
  it('lê os ids da URL sem repetir e descarta o que não é id', () => {
    expect(lerEscolhidos(' a1, b2 ,a1,,<script>')).toEqual(['a1', 'b2'])
    expect(lerEscolhidos(null)).toEqual([])
  })

  it('não passa do máximo, nem pela URL nem pelo clique', () => {
    const muitos = Array.from({ length: MAXIMO_DE_ESCOLHIDOS + 5 }, (_, i) => `p${i}`)
    expect(lerEscolhidos(muitos.join(','))).toHaveLength(MAXIMO_DE_ESCOLHIDOS)
    const cheio = muitos.slice(0, MAXIMO_DE_ESCOLHIDOS)
    expect(alternarEscolhido(cheio, 'outro')).toEqual(cheio)
  })

  it('o segundo clique tira o presente da escolha', () => {
    expect(alternarEscolhido(['a'], 'b')).toEqual(['a', 'b'])
    expect(alternarEscolhido(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('leva a escolha para a nova solicitação pela URL', () => {
    expect(hrefDaSolicitacao(['a', 'b'])).toBe('/solicitacoes/nova?itens=a,b')
    expect(hrefDaSolicitacao([])).toBe('/solicitacoes/nova')
  })
})
