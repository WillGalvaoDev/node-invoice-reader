# DocScan — diagnóstico para reformulação

Data: 2026-11-27. Base: `113e1cc5c24d47b9c4790b46d8349ca5bc45aa20`.
Estado: investigação documental; nenhuma mudança de implementação autorizada nesta etapa.

Este diagnóstico sustenta a [proposta de escopo e arquitetura](reformulacao-arquitetura.md) e o [plano de avaliação e implementação](reformulacao-plano.md). Os documentos anteriores continuam registrando a implementação e suas decisões históricas. O fluxo futuro definido pelo responsável é regras → Gemini para casos não resolvidos → decisão automática elegível ou revisão humana. Essa decisão de escopo não altera os fatos do código descritos abaixo nem autoriza implementação ou transforma tarefas em concluídas.

## 1. Método e limites da investigação

Os achados D01–D10 possuem tarefas correspondentes no [roadmap detalhado do piloto](roadmap-implementacao-piloto.md), inclusive uma matriz de rastreabilidade ao final.

Foram inventariados backend, frontend, contratos, schema e migrations, testes unitários e de integração, scripts, CI, demonstração e documentação operacional. A leitura aprofundou os caminhos que extraem documentos, recuperam candidatos, decidem identidade, gravam estoque, autorizam acesso e contabilizam consumo. Testes e documentação histórica foram cruzados com o código atual; achados de auditorias antigas não foram presumidos ainda presentes.

Não houve acesso ao banco hospedado, leitura de segredos de `.env`, envio de documentos a provedores, instalação de bibliotecas ou benchmark de OCR/modelos. A revisão é arquitetural e estática, não uma auditoria exaustiva de cada linha ou certificação de produção. Artefatos `.js`, `.d.ts` e mapas compilados não foram tratados como implementações independentes dos fontes TypeScript. Resultados de testes citados nos documentos históricos não são resultados de execução desta rodada.

O working tree já continha `.claude/settings.local.json` não rastreado, que não pertence a esta revisão e não foi alterado.

## 2. Mapa do sistema e destino recomendado

| Área inspecionada | Implementação observada | Destino |
|---|---|---|
| `package.json`, `src/app.ts`, `src/index.ts`, `src/routes.ts` | Node 24, TypeScript, Express 5; composição manual; Prisma 7/PostgreSQL | Preservar stack e composição; separar responsabilidades do pipeline |
| `src/providers/ai.provider.ts`, `gemini-ai.provider.ts` | Uma interface reúne extração e similaridade; Gemini 2.5 Flash fixo; JSON estruturado | Separar extração documental e resolução de entidades; modelo configurado e versionado |
| `src/use-cases/read-invoice/` | Extração, validação, catálogo completo, loop sequencial de matching, plano de escrita | Decompor em estágios com resultados persistidos e reprocessáveis |
| `src/domain/`, `src/schemas/` | CNPJ numérico/alfanumérico, coerência monetária, regras de origem e unidade, schemas HTTP/IA | Reaproveitar regras; desacoplar modelo fiscal do provider; ampliar validação |
| `prisma/schema.prisma`, migrations | Produto é simultaneamente cadastro, código recebido e saldo de um estoque | Separar identidade, aliases de fornecedor, evidência fiscal e movimentação |
| Repositórios de persistência e sugestões | Transação, unique da chave fiscal, upsert atômico, decisão condicional | Preservar e estender ao novo domínio; não substituir por consistência eventual no saldo |
| Autenticação e autorização | JWT/Argon2, `authVersion`, owner e permissões por estoque; convite | Preservar; revalidar autorização na decisão e nos jobs |
| Upload e storage | PDF/PNG/JPEG, limite 10 MiB, magic bytes, temporário excluído ao final | Acrescentar XML, limites de expansão e evidência durável privada |
| Telemetria e ledger | Eventos best-effort separados da reserva autoritativa de chamadas | Preservar separação; generalizar unidade de cobrança e reserva por tentativa |
| React/Vite, `web/src/journey/`, API client | Upload síncrono; confirmação/rejeição de um candidato; JWT em memória | Evoluir para recebimento, revisão de extração, resolução e aplicação explícitas |
| Demo, exemplos e PDFs sintéticos | Sessões isoladas; reinício transacional; chaves sintéticas reservadas | Manter demonstração isolada; não usá-la como evidência de acurácia real |
| Vitest, PostgreSQL, Playwright, CI | Cobertura de rollback, concorrência, idempotência, contratos e E2E com IA simulada | Preservar regressões e acrescentar corpus rotulado e avaliação de qualidade |
| Build/deploy e runbooks | Compilados versionados; verificações de runtime; Render/Neon; migrations no build | Não misturar mudança de arquitetura com troca de framework ou empacotamento |

## 3. Fluxo real atual

1. Autenticação e rate limit precedem multipart; o controller valida o corpo, e o caso de uso autoriza o estoque antes de ler o conteúdo e chamar Gemini. O upload temporário já existe quando a autorização de estoque ocorre: autenticação antes do upload não equivale a autorização do recurso antes do upload.
2. Todo PDF/imagem é enviado ao Gemini para produzir cabeçalho e linhas. Não há rota de XML, extração nativa do PDF ou OCR especializado no fluxo produtivo.
3. A aplicação valida schema, CNPJ, formato da chave, números e coerência. Carrega todos os produtos do estoque.
4. Mesmo código exige fornecedor conhecido igual e unidade normalizada igual. Divergência aborta a nota.
5. Outros códigos passam pelo pré-filtro lexical (até 15 candidatos) e pelo Gemini. Um `match` vira sugestão pendente; `no_match` cria produto e entrada; `unavailable` aborta a nota sem persistência de domínio.
6. Nota, entradas imediatas e sugestões são gravadas numa transação. Auditoria é posterior e best-effort. O arquivo é removido no `finally`.
7. Confirmar uma sugestão aplica entrada ao candidato; rejeitar tenta criar produto. A transição condicional impede duas aplicações da mesma sugestão.

## 4. Achados que mudam o desenho

### D01 — Incerteza semântica ainda pode criar cadastro

Em `GeminiAiProvider.findSimilarProduct`, `matchFound=false` **ou** confiança abaixo do limiar produzem `no_match`. Em `ReadInvoiceUseCase`, candidatos vazios também produzem `no_match`, seguido de criação automática. O próprio prompt pede resposta negativa quando falta evidência. Assim, ausência de evidência de equivalência é confundida com evidência de novidade.

O estado técnico `unavailable` já está corretamente separado. Falta separar também `insufficient_evidence`, `ambiguous` e `new_product_candidate`. Este é o primeiro comportamento a corrigir depois da aprovação, independentemente do OCR escolhido.

### D02 — O contexto enviado ao modelo é insuficiente

O item enviado ao matching contém apenas descrição. Os candidatos contêm ID, código e descrição. Unidade recebida, GTIN, fabricante, embalagem, conteúdo, modelo e atributos da variante não compõem esse contrato. `ean` e `ncm` existem no schema de `Product`, mas não no contrato de extração de itens.

Nenhum modelo consegue inferir com segurança informação discriminante que o documento e o catálogo não possuem. Aumentar o limiar não corrige esse problema. A coleta e a revisão de atributos são parte central do novo produto.

### D03 — Código do fornecedor está acoplado ao produto e ao estoque

`Product` tem `@@unique([stockId, code])` e uma única `sourceSupplierCnpj`. Dois fornecedores podem legitimamente usar o mesmo código para itens diferentes. A guarda atual impede mistura, mas recusa um caso comercial que uma tabela de aliases resolveria. Confirmações entre códigos não criam um vínculo reutilizável entre código do fornecedor e produto interno.

Separar cadastro canônico de aliases e saldo permite aprender decisões aprovadas sem chamar IA novamente. Migração não deve unificar produtos antigos por descrição nem preencher origem nula por inferência.

### D04 — Auditoria não integra a transação de domínio

`PrismaInvoicePersistenceRepository` grava nota/produtos/sugestões. Os casos de uso chamam `persistAuditBestEffort` depois do commit, inclusive para confirmação/rejeição. Há teste de integração que preserva o commit quando essa auditoria falha. Isso é uma decisão anterior, não ausência de tratamento de erro.

Para decisões automáticas de identidade, recomendar registro obrigatório da decisão, evidência e movimento **na mesma transação**. Telemetria e logs operacionais continuam best-effort. Não alegar que o `AuditLog` atual é imutável, completo ou transacional.

### D05 — Evidência fiscal e proveniência são insuficientes

`ProcessedInvoice` retém chave, estoque, correlação e data; não contém snapshot completo de todas as linhas. Sugestões guardam parte do item recebido, mas o documento é descartado. Falta referenciar página/região ou caminho XML, preservar valores brutos, versão do extrator e revisão humana.

A futura revisão precisa distinguir erro de leitura, erro de identidade e erro de lançamento. Sem essa separação, o operador pode confirmar um produto correto com quantidade lida incorretamente.

### D06 — Validação atual não é validação fiscal completa

A chave é verificada por regex de 44 dígitos; não há nesse caminho cálculo de seu DV nem cruzamento com emitente/modelo/série/número. `assertDanfeCoherence` permite diferença por item de até o maior entre R$ 0,02 e 1% e recusa somente quando a soma dos itens excede o total da nota em mais de R$ 0,02. Não exige igualdade. Um item omitido pode passar; descontos legítimos podem exigir regra mais específica.

Não trocar isso por uma igualdade ingênua: totais de mercadorias, frete, descontos e tributos têm semânticas distintas. O novo contrato deve preservar componentes e regras por versão documental, e suspender aplicação quando não puder reconciliar. CNPJ já aceita alfanuméricos; a evolução fiscal não deve regredir para uma normalização que elimina letras.

### D07 — Idempotência forte na escrita, tardia no processamento

`ProcessedInvoice.accessKey` é globalmente único. A transação impede reaplicação concorrente, mas a extração e o matching acontecem antes da tentativa de inserir a chave. Reenvio pode consumir IA novamente. Hash do arquivo ajuda a reaproveitar processamento, mas não substitui identidade fiscal: XML e PDF da mesma nota têm hashes diferentes.

Manter a proteção global durante a migração. Qualquer mudança futura de escopo deve definir destinatário, empresa e alocação entre estoques; jamais simplesmente trocar por `(stockId, accessKey)` e permitir dupla entrada da mesma nota em dois estoques.

### D08 — O custo e a latência crescem por linha

O pré-filtro é determinístico e limita o payload, mas o catálogo completo é carregado e ordenado para cada item. Chamadas de similaridade são sequenciais. Cem itens podem gerar muitas chamadas, cada uma com até duas tentativas e timeout próprio; timeout do servidor não constitui orçamento global de processamento.

Recuperação indexada no PostgreSQL, aliases aprovados, deduplicação de consultas e limites globais de trabalho têm prioridade sobre paralelismo irrestrito ou banco vetorial.

### D09 — A interface confunde recusa de candidato com criação

`ReviewPanel` oferece confirmar ou “rejeitar: cadastrar como produto novo”. O candidato é localizado na página carregada de produtos e pode não estar disponível nela. Não há correção de campo extraído, escolha de outro candidato, adiamento, nem visualização da fonte.

O novo fluxo deve distinguir rejeitar este candidato, propor novo cadastro, corrigir leitura e manter inconclusivo. Buscar detalhes autorizados do candidato por ID, sem depender da paginação do estoque.

### D10 — Controles de consumo não equivalem a orçamento monetário completo

O ledger reserva chamadas por usuário/global de forma forte; reconciliação é best-effort. A configuração desliga enforcement por padrão na demo, e tokens/custos são observados, não limitados por um teto monetário completo. Reservas não possuem ID individual no contrato atual.

OCR pago acrescenta páginas, operações e possíveis jobs externos. É necessário ledger por tentativa identificada, reconciliação idempotente e tarifas versionadas; ausência de custo observado não pode virar custo zero confirmado.

## 5. Garantias a transportar e respectivos testes

| Garantia observada | Evidência no repositório | Requisito na evolução |
|---|---|---|
| Falha técnica não cria produto | `read-invoice.similarity-unavailable.spec.ts`, provider outcome tests | Também incerteza de domínio não cria automaticamente |
| Rollback e proteção de origem/unidade | `prisma-weighted-product-entry.ts`, `product-origin.integration.spec.ts` | Guardas no commit, inclusive conversão e versão do alias |
| Nota não aplicada duas vezes | `postgres-gate.integration.spec.ts`, unique SQL de chave | Proteção compartilhada entre pipeline antigo/novo e formatos |
| Uma decisão por sugestão | Transição `PENDING` condicional, testes concorrentes | Uma decisão efetiva e um movimento por linha; replay seguro |
| Isolamento de leitura/escrita | `prisma-stock.repository.ts`, testes de rotas/integração | Incluir evidência, busca, caches, jobs, aliases e snapshots |
| Sessão revogada na troca de senha | `authVersion`, testes de revogação | Preservar e definir comportamento de jobs após revogação de permissão |
| Limites e limpeza de upload | Upload/magic bytes, testes de controller/storage | Acrescentar páginas, pixels, CPU, memória, XML e retenção |
| Ledger separado da telemetria | Testes `ai-usage-ledger` e reconciliação | Reserva por tentativa, inclusive OCR; falhar fechado na autorização de gasto |
| Demo isolada | Sessões, índice parcial, reinício e E2E | Fixtures sintéticas próprias; novos validadores não devem aceitar atalhos em produção |
| Operação verificável | CI, runtime/artifact checks, `/health`, `/version`, lifecycle | Preservar; medir worker, backlog e recuperação antes de operação real |

## 6. Documentação histórica e prioridades

`auditoria-tecnica.md` descreve problemas de uma versão anterior; várias correções estão no backlog e no código. `pilot-decisions.md` e `pilot-readiness-roadmap.md` foram sobrepostos pelo recorte de demonstração. `docs/evidence/DP-05.md` distingue validação manual relatada de aceite formal incompleto. Nenhum desses materiais prova precisão de OCR, equivalência comercial ou prontidão para dados reais.

O novo planejamento reaproveita os gates de integridade, segurança e operação. Substitui, **se aprovado**, a estratégia futura de extração generativa obrigatória e as bandas baseadas somente em confiança do modelo. Não reabre correções concluídas, não muda decisões humanas históricas e não transforma evidência sintética em benchmark de negócio.
