# Política do piloto — `stationery-v1`

**Versão:** 1 · **Data:** 2026-12-28 · **Tarefa:** NP-00.2 · **Código:** `src/domain/pilot-policy.ts`

Resume o recorte que o piloto v2 aceita. Detalhes normativos: [C05](especificacao-tecnica-piloto.md#c05), [C06](especificacao-tecnica-piloto.md#c06), [C07](especificacao-tecnica-piloto.md#c07) e [C09](especificacao-tecnica-piloto.md#c09). Mudar atributos, vetos ou limites cria nova versão e exige reavaliação.

## Origem das decisões

| Decisão | Origem |
|---|---|
| Aceitar automaticamente associação ou cadastro proposto pela IA quando todas as guardas passarem | **Confirmada pelo responsável em 2026-12-28** |
| Papelaria como domínio e caneta esferográfica como primeira categoria automatizável por IA | Proposta técnica (C07) |
| Atributos obrigatórios, limites, casos fiscais e custeio abaixo | Proposta técnica (C05, C06, C07, C09) |

As propostas técnicas valem para o desenvolvimento e podem ser revistas pelo responsável antes de a política ser congelada para avaliação.

## Campos obrigatórios e vetos — caneta (`BALLPOINT_PEN`)

Categoria e cada campo abaixo precisam de evidência. Valor desconhecido nunca conta como igual.

| Campo | Normalização | Veto à associação automática |
|---|---|---|
| `brand` | NFC, maiúsculas, espaços colapsados | Diferente ou desconhecida |
| `manufacturerModel` | Igual a `brand`; dígitos e sufixos preservados | Diferente ou desconhecido; o código do distribuidor não serve |
| `inkColor` | Dicionário versionado (`AZ` → `AZUL`) | Diferente ou desconhecida |
| `tipDiameterMm` | Decimal em milímetros | Diferente ou desconhecido |
| `packCount` | Quantidade com fonte explícita | Diferente ou desconhecido; ausência não significa 1 |
| `commercialUnit` | `UN`, `UND`, `UNIDADE` → `UN` | Diferente ou desconhecida; `CX` nunca equivale a `UN` |

GTINs válidos diferentes no mesmo nível de apresentação também vetam. Outras categorias podem ser extraídas e revisadas por uma pessoa, mas não são automatizadas por IA nesta versão.

## Guardas para aceitar a conclusão da IA

**Associar a produto existente** exige todas:

1. documento e linha elegíveis;
2. conclusão `equivalent` com um único candidato autorizado e evidências existentes;
3. todos os atributos obrigatórios conhecidos e iguais, recalculados pelo servidor;
4. nenhuma alternativa possível no conjunto completo de até 500 produtos;
5. `PILOT_V2_AI_AUTO_MATCH` ligada e avaliação aprovada para a versão.

**Cadastrar produto novo** exige todas:

1. documento e linha elegíveis, com todos os atributos obrigatórios;
2. catálogo comprovadamente vazio (decisão por regra, sem IA) ou conclusão `distinct`;
3. todos os produtos da empresa excluídos por categoria ou atributo explicitamente diferente, em busca completa;
4. nenhuma colisão de GTIN ou alias;
5. `PILOT_V2_AUTO_CREATE` ligada e avaliação aprovada para a versão.

Associações por alias ou GTIN confiável são decididas por regra, sem IA. Nos demais casos, uma pessoa revisa. Falha técnica pede nova tentativa ou revisão, nunca cadastro. A confiança declarada pelo modelo não autoriza decisão, e não há limiar que substitua estas guardas. As flags começam desligadas.

## Recorte fiscal e custeio

| Caso | Tratamento |
|---|---|
| NF-e modelo 55, finalidade normal, entrada de mercadoria, destinatário autorizado | Aceito |
| Devolução, ajuste ou complemento; frete, seguro, desconto ou outras despesas diferentes de zero | `UNSUPPORTED_FISCAL_CASE` |
| Preço ou quantidade não positivos | Fora do recorte |
| Preço com mais de duas casas significativas (`1.2345`) | Preservado na extração; aplicação recusada com `UNSUPPORTED_COST_PRECISION` |
| Unidade recebida diferente da unidade do produto | Bloqueado; não há conversão |
| Versão fiscal não homologada | `UNSUPPORTED_FISCAL_VERSION` |

Revisão humana corrige leitura, mas não libera caso fora do recorte. Documentos sintéticos são identificados como “SEM VALOR FISCAL” e passam pelas mesmas validações.

O custo médio ponderado atual é mantido, com arredondamento `ROUND_HALF_UP` em duas casas. Exemplo: 10 UN a 2,00 mais 5 UN a 4,00 resulta em 15 UN a 2,67, total de 40,05. A diferença de 0,05 para o valor documental é registrada, não escondida. Não há rateio de frete ou tributos nem revalorização histórica.

## Limites iniciais

| Recurso | Limite |
|---|---|
| Arquivo | 10 MiB; 5 páginas; 100 linhas; uma nota |
| Descrição, código, unidade | 1.000, 120 e 12 caracteres |
| XML | Profundidade 32; 100.000 nós; 64 KiB por texto; sem DTD |
| Imagem | 20 megapixels por página; 60 por documento; 200 DPI |
| Processo filho | 512 MiB; saída de 8 MiB; stderr de 16 KiB |
| Tempo | 120 s no total; parser 15 s; OCR 60 s; Gemini 30 s por chamada |
| Concorrência | Uma extração por processo; 5 recebimentos abertos por estoque |
| Armazenamento sintético | 100 MiB por sessão demo; 1 GiB por instância |

Exceder um limite é erro explícito; nada é truncado. São valores iniciais a medir: até serem impostos em runtime, os novos parsers não podem ser expostos.
