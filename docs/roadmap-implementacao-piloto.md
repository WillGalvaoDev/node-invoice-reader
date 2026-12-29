# DocScan — roadmap de implementação do novo piloto

**Versão:** 1.1 · **Data:** 2026-11-27 · **Estado:** planejamento concluído; implementação aprovada pelo responsável em 2026-12-28 e em andamento (NP-00.1 e NP-00.2 DONE; demais tarefas PENDING).

**Objetivo:** entregar um piloto gratuito de portfólio que extrai documentos por parsing/OCR, resolve produtos por regras e Gemini, automatiza decisões elegíveis e encaminha somente as exceções para revisão humana, preservando integridade, isolamento e auditoria.

Documentos de origem: [arquitetura e fluxo definido](reformulacao-arquitetura.md), [diagnóstico da implementação](reformulacao-diagnostico.md) e [estratégia de avaliação](reformulacao-plano.md). Este roadmap detalha a execução do recorte gratuito e substitui R0–R7 como sequência de trabalho **do piloto**; os experimentos comerciais daquele plano permanecem referência futura. Os históricos M/P/DP não são reclassificados.

**Refinamento v1.1:** a [especificação técnica do piloto](especificacao-tecnica-piloto.md) complementa cada tarefa com contratos, campos, constraints, estados, algoritmos, limites e 40 cenários de aceite identificados. Ler Trabalho/Aceite junto com as seções vinculadas e a matriz C12. Detalhes técnicos fechados nessa especificação substituem alternativas abertas deste roadmap; o fluxo e a restrição de ferramentas gratuitas permanecem. O status de cada tarefa é registrado em sua seção; sem registro, ela está PENDING.

## 1. Contrato da entrega

### Fluxo definitivo

1. Receber XML, PDF ou imagem sintética e validar escopo/arquivo.
2. Extrair sem geração livre: XML → parser; PDF digital → texto/geometria; imagem/página sem texto útil → OCR.
3. Validar campos, completude e coerência. Dados críticos ausentes ou inconsistentes exigem correção; matching não repara leitura por suposição.
4. Resolver casos conhecidos por regras/identificadores/vínculos confiáveis, sem chamada de IA.
5. Encaminhar os demais casos utilizáveis ao Gemini, com candidatos autorizados e evidência estruturada.
6. Aceitar automaticamente associação ou novo cadastro quando a política específica for satisfeita. Confiança declarada pelo modelo não autoriza escrita.
7. Exigir revisão humana quando restarem ambiguidade, contradições ou dados insuficientes. Falha técnica permanece retentativa/revisão, nunca “produto novo”.
8. Aplicar o plano da nota inteira, uma vez, somente quando todas as linhas estiverem resolvidas e validadas. Essa unidade de aplicação é a recomendação técnica adotada para este planejamento; sua implementação integra a aprovação futura do roadmap.

Não adicionar botão obrigatório de confirmação da nota aos caminhos totalmente automáticos: atingir `READY` deve acionar a aplicação controlada. Ao resolver a última pendência humana, a aplicação deve prosseguir sob as mesmas guardas.

### Limites de escopo

| Incluído no piloto | Fora da entrega |
|---|---|
| NF-e modelo 55 em cenários de entrada sintéticos, documentados | Emissão, escrituração, consulta SEFAZ, certificados ou promessa de autenticidade fiscal |
| XML, PDF digital, imagem e PDF escaneado no ambiente local | Garantia de OCR em qualquer hospedagem gratuita ou de suporte a qualquer layout |
| Stack atual e Gemini como único provedor de decisão | OCR pago, outros provedores/modelos, agentes votantes, treinamento/fine-tuning |
| Tesseract CPU; PaddleOCR somente por necessidade demonstrada | GPU paga, Redis, Kafka, Kubernetes, microserviços de domínio |
| Produto interno, atributos, aliases, evidência, decisão e saldo separados | Catálogo global entre clientes, fusão automática de cadastros legados |
| Associação e criação automáticas com políticas distintas | Inferência de conversão de embalagem ou cadastro por baixa confiança |
| Demo com revisão, concorrência, idempotência e auditoria | SLA, precisão comercial certificada ou uso irrestrito de notas reais |

A modalidade local completa é um resultado válido de portfólio. Publicação de funcionalidades compatíveis com recursos gratuitos é trabalho de preparação; deploy externo continua sujeito à autorização do responsável. Não remover OCR local para chamar uma versão limitada hospedada de “entrega completa”.

## 2. Convenções de execução

Todos os itens `NP-*` começam **PENDING**. Usar `IN_PROGRESS`, `BLOCKED` ou `DONE` somente com registro de evidência. Um marco só termina quando seu gate técnico passa. Gates são critérios de engenharia, não pedidos repetidos de permissão: após autorização de implementação, trabalho reversível dentro do escopo pode continuar normalmente.

Cada tarefa concluída deve registrar: arquivos alterados, comportamento demonstrado, testes/comandos e resultado, limitações e próximo passo. Salvar evidência concisa em `docs/evidence/NP-xx.md`, criada somente quando existir execução. Não marcar sucesso de provider real com base em mock nem reutilizar resultados antigos como testes desta mudança.

**Responsabilidades:** implementador entrega código/testes/evidências; responsável pelo projeto aprova implementação e decisões de produto ainda abertas; revisão técnica verifica guardas e migração. Não exige equipe adicional nem delegação a agentes.

O roadmap não autoriza alteração de modelo, contratação, envio de dados reais, deploy, commit ou push por sua mera existência. Mudança de arquivo/dependência proposta aqui é futura.

## 3. Visão geral e dependências

| Marco | Resultado verificável | Dependências | Estimativa em dias úteis |
|---|---|---|---|
| NP-00 | Baseline, políticas do piloto e corpus inicial | Aprovação de implementação | 2–3 |
| NP-01 | Contratos desacoplados e incerteza explícita | NP-00 | 2–4 |
| NP-02 | Recebimento, evidências e estados persistidos | NP-01 | 3–5 |
| NP-03 | Extração XML/PDF/OCR validada | NP-02 | 6–10 |
| NP-04 | Catálogo, aliases e recuperação segura | NP-01; NP-02 para persistência integrada | 4–6 |
| NP-05 | Decisão seletiva com Gemini e políticas | NP-03 e NP-04 | 4–6 |
| NP-06 | Aplicação integral, idempotente e auditada | NP-02, NP-04 e contrato de NP-05 | 4–6 |
| NP-07 | Interface dos caminhos automáticos e exceções | NP-03, NP-05 e NP-06 | 3–5 |
| NP-08 | Avaliação congelada, migração e aceite de portfólio | NP-00 a NP-07 | 4–6 |

Estimativa total sequencial: **32–51 dias úteis**, sem compromisso de calendário; somar disponibilidade de revisão, ajuste de OCR e eventuais bloqueios do provedor. Reestimar após NP-03. Não somar o antigo R0–R7 a esta estimativa: são recortes diferentes.

NP-03 e NP-04 são tecnicamente independentes após os contratos; NP-06 pode avançar com decisões simuladas enquanto NP-05 é finalizado. Isso não exige trabalho paralelo nem múltiplos agentes. Migração e corte devem ter um único responsável e um único escritor de saldo por escopo.

```mermaid
flowchart LR
    A[NP-00 Baseline] --> B[NP-01 Contratos]
    B --> C[NP-02 Recebimento]
    C --> D[NP-03 Extração]
    C --> E[NP-04 Catálogo]
    D --> F[NP-05 Resolução]
    E --> F
    C --> G[NP-06 Aplicação]
    E --> G
    F --> G
    F --> H[NP-07 Interface]
    G --> H
    H --> I[NP-08 Aceite]
```

## 4. Marco NP-00 — estabelecer a base executável

### NP-00.1 — Fotografar o estado e proteger a demo existente

**Status:** DONE em 2026-12-28 — [evidência](evidence/NP-00.md).

**Especificação vinculada:** [C01](especificacao-tecnica-piloto.md#c01), [C12](especificacao-tecnica-piloto.md#c12); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** registrar SHA, alterações preexistentes, contratos HTTP atuais, cenários de estoque e CI. Executar baseline unitário, web e integração em PostgreSQL isolado; separar falha ambiental de regressão. Não utilizar o banco publicado para testes. Preservar arquivos alheios à tarefa.

**Áreas:** `package.json`, `web/package.json`, `.github/workflows/ci.yml`, testes de integração e docs de evidência. Não reescrever ferramentas só para produzir baseline.

**Aceite:** relatório reproduzível, com comandos e resultados; nenhuma garantia herdada declarada sem identificar sua evidência; cenário de confirmação/rejeição legado preservado até o corte.

### NP-00.2 — Fixar o recorte de domínio e limites

**Status:** DONE em 2026-12-28 — [evidência](evidence/NP-00.md) e [política](politica-piloto-stationery-v1.md).

**Especificação vinculada:** [C05](especificacao-tecnica-piloto.md#c05), [C06](especificacao-tecnica-piloto.md#c06), [C07](especificacao-tecnica-piloto.md#c07); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** registrar políticas iniciais propostas: papelaria como categoria principal, aproveitando a demo; atributos discriminantes por subtipo (marca, variante/cor, medida/modelo e apresentação); unidade recebida igual à unidade de estoque; conversões não cadastradas bloqueadas. Casos de outras categorias servem inicialmente como exemplos de recusa/abstenção.

Manter custeio ponderado existente como baseline, explicitando arredondamento; não implementar rateio tributário/frete nem revalorização histórica. Selecionar casos fiscais homologados e rejeitar os restantes de forma legível. Documento sintético deve ser claramente identificado, mas não possuir bypass de validação habilitado em runtime normal.

Parâmetros iniciais para ensaio: arquivo até 10 MiB e até 100 itens, reaproveitando limites atuais; até 5 páginas; uma extração pesada por processo; deadline global de processamento de 120 s, incluindo tentativas externas. Medir e ajustar antes de congelar o aceite. Fixar também pixels renderizados, tamanho/profundidade XML e tamanho de texto por campo conforme medição; ausência desses limites bloqueia exposição do parser.

**Aceite:** tabela versionada de campos obrigatórios, veto por atributo, casos fora do escopo, limites e critério de novo cadastro. Distinguir sugestões técnicas de decisões confirmadas pelo responsável; não criar limiar de confiança arbitrário para substituir essas regras.

### NP-00.3 — Verificar Gemini e execução gratuita

**Especificação vinculada:** [C01](especificacao-tecnica-piloto.md#c01), [C13](especificacao-tecnica-piloto.md#c13); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** registrar versão configurada, versão efetivamente respondida quando disponível, SDK, elegibilidade gratuita e limites observáveis da conta. A arquitetura registra uma limitação de ciclo de vida do modelo atual; reconfirmá-la na execução, sem adotar outra versão silenciosamente. Manter provider fake para desenvolvimento e reservar a cota real para avaliação pequena e planejada.

**Aceite:** configuração sem fallback pago e sem contratação; kill switch e recusa por cota preservados. Se o modelo desejado não estiver disponível, marcar apenas validação real/ativação dependente como bloqueada e apresentar a alternativa gratuita ao responsável; continuar regras, OCR, UI e testes simulados. Não declarar demo com Gemini real concluída enquanto houver esse bloqueio.

### NP-00.4 — Criar corpus sintético e manifesto de avaliação

**Especificação vinculada:** [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** 25 notas lógicas e 150 linhas, distribuídas entre XML, PDF digital e imagem/escaneamento; incluir versões pareadas de algumas notas e layouts diferentes. Usar geradores existentes quando úteis. Registrar resultado esperado por campo, ID interno correto ou novidade/insuficiência, atributos, origem e localização.

Separar desenvolvimento, ajuste da política e teste reservado, 15/5/5 notas lógicas (60/20/20), conforme C11. Todos os formatos/variações da mesma nota ficam na mesma divisão. O teste reservado inclui famílias não vistas e todos os tipos de decisão. Catalog snapshots não incorporam resultados futuros.

**Aceite:** dados exclusivamente sintéticos, manifesto versionado e rótulos revisados; casos fáceis, negativos difíceis, ambiguidades e falhas técnicas. Não confundir os poucos exemplos existentes com cobertura do novo domínio.

**Gate NP-00:** baseline conhecido, corpus e políticas documentados, limitações do provider/ambiente explícitas.

## 5. Marco NP-01 — separar leitura, resolução e aplicação

### NP-01.1 — Introduzir contratos independentes do Gemini

**Especificação vinculada:** [C01](especificacao-tecnica-piloto.md#c01), [C02](especificacao-tecnica-piloto.md#c02); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** definir `InvoiceDocument`, `InvoiceLine`, `FieldEvidence`, `ExtractionResult`, `CandidateSet`, `ResolutionOutcome` e `ApplicationPlan`. Separar portas de extração, OCR, recuperação e decisão; manter composição manual em `src/routes.ts`. Domínio não importa tipos do SDK Gemini.

Quantidades/valores em string decimal ou Decimal, códigos em string, campos ausentes explícitos. Proveniência inclui versão, método e página/região ou caminho XML. Resultado de resolução distingue `equivalent`, `distinct`, `insufficient_evidence`, `ambiguous` e `unavailable`; invalidade documental é resultado da validação.

**Áreas:** `src/providers/ai.provider.ts`, `src/schemas/`, `src/domain/`, `src/use-cases/read-invoice/`, contratos de repositório. Nomes finais podem variar, sem criar camadas vazias.

**Aceite:** testes de contratos rejeitam números não finitos, ID fora da lista e resultado sem evidência exigida; serialização preserva zeros à esquerda e decimais.

### NP-01.2 — Encerrar a equivalência entre incerteza e novidade

**Especificação vinculada:** [C07](especificacao-tecnica-piloto.md#c07); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** no fluxo novo, remover o caminho que transforma baixa confiança, resposta negativa genérica ou lista truncada vazia em criação. Um adapter legado pode coexistir, mas não deve ser usado pelo fluxo novo para traduzir estados desconhecidos em `distinct`.

**Aceite:** testes para confiança baixa, catálogo realmente vazio, busca sem resultado, lista truncada, timeout, quota e JSON inválido. Só catálogo comprovadamente vazio com item completo pode seguir a política determinística de novo cadastro; os demais casos não têm efeito de escrita implícito.

### NP-01.3 — Isolar ativação e compatibilidade

**Especificação vinculada:** [C01](especificacao-tecnica-piloto.md#c01), [C09](especificacao-tecnica-piloto.md#c09); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** definir flags de pipeline novo e automação de associação/cadastro, verificadas no servidor; flags não são parâmetros enviados pelo cliente. Manter API legada e demo antiga até o corte. Novas rotas podem usar namespace `/v2` para separar contratos incompatíveis.

**Aceite:** fluxo novo desligado não muda comportamento público existente; habilitar leitura/observação não habilita escrita automática; flags são documentadas e testadas. Rotas antigas não poderão escrever em estoque migrado.

**Gate NP-01:** contratos testáveis e política de incerteza explícita, sem mudança silenciosa de estoque.

## 6. Marco NP-02 — recebimento e evidências

### NP-02.1 — Persistir recebimento, linhas e revisões

**Especificação vinculada:** [C02](especificacao-tecnica-piloto.md#c02), [C03](especificacao-tecnica-piloto.md#c03), [C08](especificacao-tecnica-piloto.md#c08); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** migrations aditivas para receipt/documento/linhas e tentativas, com empresa/estoque, autor, hash, identidade fiscal quando conhecida, versão e status. Persistir valores brutos e normalizados; revisão humana cria nova versão e invalida resoluções dependentes. Usar constraints para associação consistente entre documento, linha e escopo.

**Aceite:** salvar ou corrigir uma extração nunca altera saldo. Falha transacional não deixa linhas órfãs; número original do item permanece distinto do índice de UI.

### NP-02.2 — Guardar e servir evidência privada no piloto

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04), [C05](especificacao-tecnica-piloto.md#c05), [C08](especificacao-tecnica-piloto.md#c08); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** storage local fora da raiz pública, com nome gerado no servidor e path controlado; autenticação/autorização para leitura. Originais sintéticos podem ficar no disco local durante a sessão, com limpeza explicitamente comandada e limites de volume. Não reutilizar `finally` atual para apagar evidência ainda pendente.

Na hospedagem efêmera, guardar referência e reportar `EVIDENCE_UNAVAILABLE` se o original sumir; impedir revisão que depende dessa evidência e pedir reenvio. Reenvio vincula nova cópia ao mesmo processo/nota sem criar entrada adicional. Não simular durabilidade nem expor diretório temporário.

**Aceite:** teste de download cross-tenant, traversal, limpeza, evidência ausente e reenvio. Retenção operacional de dados sintéticos documentada; nenhum bucket pago obrigatório.

### NP-02.3 — Implementar orquestração retomável mínima

**Especificação vinculada:** [C08](especificacao-tecnica-piloto.md#c08); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** estado persistido com `RECEIVED`, `EXTRACTED`, `VALIDATION_REVIEW`, `RESOLUTION_REVIEW`, `READY`, `APPLIED`, `FAILED_RETRYABLE`, `REJECTED`. Estado de tentativa técnica separado da pendência de negócio. Não usar booleano único “processado”.

Executar trabalho limitado na mesma aplicação, com subprocesso para parsing/OCR pesado. Claim condicional e versão impedem duas execuções efetivas; tentativas interrompidas podem ser retomadas explicitamente após expiração, sem fila/daemon distribuído. Registrar deadline global, cancelamento e limpeza. Se processamento continuar após a resposta HTTP, usar receipt/tentativa durável e recuperação no boot; não usar tarefa disparada sem rastreamento.

**Aceite:** crash/restart conserva diagnóstico e permite retomada; tentativa antiga não sobrescreve versão nova. Não há transação de banco aberta enquanto OCR/Gemini executam. Encerramento encerra filhos ou registra tentativa recuperável.

### NP-02.4 — Criar API de acompanhamento

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** endpoints propostos `POST /v2/stocks/:stockId/receipts`, `GET /v2/receipts/:id`, `GET /v2/receipts/:id/evidence`, `POST /v2/receipts/:id/retry`. Recurso na URL permite autorizar antes do multipart. `202` significa aceito/processando, nunca estoque aplicado.

**Aceite:** validar IDs e corpo, rate limit, autorização antes de upload/trabalho e respostas sem vazamento cross-tenant. Hash de conteúdo é consultado dentro do escopo; não revela documento de outra conta.

**Gate NP-02:** receber, consultar, interromper e retomar sem lançar estoque ou perder silenciosamente evidência.

## 7. Marco NP-03 — extração especializada

### NP-03.1 — Parser XML fiscal

**Especificação vinculada:** [C05](especificacao-tecnica-piloto.md#c05), [C06](especificacao-tecnica-piloto.md#c06); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** selecionar parser livre mantido, fixar versão e configuração; avaliar inicialmente `sax` estrito. Rejeitar DTD/entidades externas/rede, limitar bytes, profundidade e nós. Validar namespace, tipo, versão e cardinalidade. Fixar conjunto de schemas/regras compatível com os fixtures; XSD local, sem download indicado pelo documento. Escolher validador XSD gratuito e mantido, em processo restrito se nativo; parser sintático sozinho não é validação XSD.

Mapear código do fornecedor, GTIN comercial/tributável, descrição, unidade/quantidade comercial/tributável, preços, valores e número da linha sem colapsar semânticas. Validar destinatário e finalidade suportados; distinguir documento bem formado de documento fiscal autenticado. Não implementar XML Signature/consulta de situação neste piloto.

**Aceite:** fixture válida gera campos esperados; inválidos/múltiplas notas/versão não suportada/XXE são recusados sem chamada Gemini ou rede. Não alterar normalização alfanumérica de CNPJ para remover letras.

### NP-03.2 — Texto e layout de PDF digital

**Especificação vinculada:** [C05](especificacao-tecnica-piloto.md#c05); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** adapter PDF.js com texto e coordenadas, por página. Reconstituir tabela por cabeçalhos/colunas/regiões dos layouts do corpus; suportar quebra de descrição/linha e cabeçalho repetido. Detectar camada de texto inutilizável, PDF protegido e página sem conteúdo útil.

**Aceite:** PDFs homologados extraídos sem OCR/Gemini; páginas e linhas completas, sem mistura entre colunas. Layout desconhecido produz revisão, não resultado aparentemente completo. Dependências necessárias ao runtime não podem ficar apenas em devDependencies.

### NP-03.3 — OCR Tesseract e roteamento por página

**Especificação vinculada:** [C05](especificacao-tecnica-piloto.md#c05); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** instalar/documentar versão Tesseract e dados de português no ambiente de desenvolvimento autorizado. Rasterizar com dependência gratuita, versão/licença registradas; limitar DPI e pixels. Usar saída com palavras/caixas/scores. Integrar ao parser de layout; preservar imagem original.

Chamar executável com argumentos separados e sem shell montado por conteúdo do usuário. Aplicar timeout/memória/concurrency e encerrar processo. Página com texto útil usa PDF.js; página escaneada usa OCR; documento misto não duplica linhas. Pré-processamento deve ser mensurável e reversível.

**Aceite:** corpus escaneado e fotografias homologadas executam localmente, com métricas de erro e consumo. Erros de leitura críticos geram revisão. Se Tesseract não atingir o gate, executar comparação pequena com PaddleOCR, sem adotar segundo motor permanente sem ganho demonstrado.

### NP-03.4 — Validar o documento normalizado

**Especificação vinculada:** [C06](especificacao-tecnica-piloto.md#c06); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** regras independentes de extrator para completude, chave/identificadores segundo versão homologada, destinatário, quantidades, unidades e componentes de totais. Conservar bruto e normalizado. Separar valor da mercadoria, total da nota e valor usado no custeio; cenários não implementados ficam explicitamente fora de escopo.

Não trocar a validação atual por igualdade ingênua entre soma dos itens e total da nota. Não aceitar subtotal muito baixo como prova de completude. Não inferir identidade de produto para “consertar” uma unidade ilegível.

**Aceite:** suíte com omissão/duplicação de linha, decimais, frete/desconto, valores inválidos e totais incoerentes. Linhas com campos críticos incertos não chegam à autoaplicação.

**Gate NP-03:** todos os formatos executáveis localmente; resultado validado ou revisão explícita; nenhuma extração generativa no caminho principal. Publicar matriz de formatos/layouts aceitos e limites.

## 8. Marco NP-04 — identidade comercial e busca

### NP-04.1 — Separar catálogo e saldo

**Especificação vinculada:** [C03](especificacao-tecnica-piloto.md#c03), [C09](especificacao-tecnica-piloto.md#c09); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** schema aditivo para produto canônico por empresa, apresentação simples e saldo por estoque. No piloto, apresentação pode ser um conjunto de campos tipados, sem hierarquia complexa. Preservar registro de correspondência com `Product` legado. Um produto legado gera inicialmente um produto canônico, sem deduplicação automática.

**Aceite:** códigos de fornecedores diferentes deixam de disputar a identidade interna; nomes canônicos não são sobrescritos pela nota; autorização de estoque não concede acesso irrestrito ao catálogo da empresa. Migração ensaiada, ainda sem corte de escritor.

### NP-04.2 — Aliases confiáveis e atributos discriminantes

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04), [C07](especificacao-tecnica-piloto.md#c07); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** vínculo por empresa + fornecedor + código + apresentação/unidade, com alvo, versão, proveniência, estado e motivo de revogação. Apenas um vínculo ativo por origem comercial. Origem legada nula não gera vínculo confiável; códigos com zeros à esquerda são preservados.

Normalizar unidades e extrair atributos com regras simples. Ausência de marca/modelo/embalagem exigida não equivale a igualdade. No piloto, aprovações humanas podem criar alias explícito; decisão automática permanece registrada como tal e não se promove sozinha a alias confiável.

**Aceite:** código reutilizado, unidade divergente, mudança de atributo e alias revogado bloqueiam reaproveitamento. Mesma descrição não unifica produtos. Aprovação humana não autoriza conversão não suportada.

### NP-04.3 — Recuperar candidatos com escopo e cobertura

**Especificação vinculada:** [C07](especificacao-tecnica-piloto.md#c07); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** busca exata por alias/identificador e lexical por índices do PostgreSQL; `pg_trgm` se disponível no banco gratuito. Normalização preserva medidas e números. Registrar critérios, top-k, truncamento e versão do catálogo. Verificar plano de consulta e evitar carregar catálogo inteiro em cada item.

Para novo cadastro, executar busca complementar autorizada além do top-k inicial. Se recuperação falhar ou não permitir concluir cobertura suficiente, revisão. Um catálogo pequeno pode permitir varredura limitada explícita para essa verificação; não confundir isso com tornar a busca principal ilimitada.

**Aceite:** medir Recall@k no corpus, testar candidato verdadeiro fora do top-k, catálogo vazio e catálogo duplicado; nenhum ID de outro escopo chega ao modelo. Catálogo duplicado com identidade indistinguível gera ambiguidade, não escolha arbitrária.

**Gate NP-04:** identidade independente de fornecedor/saldo, vínculos versionados e recuperação mensurada com isolamento.

## 9. Marco NP-05 — decisão automática seletiva

### NP-05.1 — Resolver deterministicamente o que for comprovável

**Especificação vinculada:** [C07](especificacao-tecnica-piloto.md#c07); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** política pura para vínculo aprovado/identificador e compatibilidade de atributos. Preço, NCM ou semelhança textual isolados nunca bastam. Conflito explícito não é ignorado por existir alias. Documento inválido é impedimento anterior à resolução.

**Aceite:** casos conhecidos não chamam Gemini; registram regra/versão e evidências. Exceções de identidade com entrada utilizável são encaminhadas ao adapter do modelo; informação crítica ilegível vai à revisão de extração.

### NP-05.2 — Adaptar Gemini para decisão estruturada

**Especificação vinculada:** [C07](especificacao-tecnica-piloto.md#c07), [C10](especificacao-tecnica-piloto.md#c10); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** enviar somente atributos necessários, candidatos autorizados, campos ausentes e instruções de equivalência por categoria. Saída contém resultado, candidato opcional, atributos comparados e referências às evidências de entrada, contradições e motivo tipado. Modelo não recebe ferramenta, SQL, segredo, tenant controlável ou poder de escrita.

**Áreas:** `gemini-ai.provider.ts`, schemas, composição, testes de outcome e prompt. Preservar contexto de correlação e minimizar payload. Não incluir documento completo para resolver uma comparação de produtos.

**Aceite:** ID inventado, evidência inexistente, atributos contraditórios, JSON inválido e prompt injection não autorizam associação/cadastro. `confidence` pode ser observada, mas não determina elegibilidade sozinha. Modelo/SDK/prompt/política ficam versionados.

### NP-05.3 — Política final separada do modelo

**Especificação vinculada:** [C07](especificacao-tecnica-piloto.md#c07), [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** validar conclusão contra snapshot e regras. Critérios iniciais para associação: extração válida; candidato autorizado e ativo; atributos discriminantes completos/compatíveis; ausência de alternativa indistinguível; nenhum veto; categoria e versão da política habilitadas após avaliação.

Para criação: extração suficiente; campos mínimos completos; busca complementar de duplicatas concluída; ausência de colisão com alias/identificador; resultado `distinct` sustentado ou catálogo comprovadamente vazio; política de cadastro habilitada. Qualquer requisito não satisfeito gera pendência humana, sem produto definitivo.

**Aceite:** três caminhos reais na orquestração — regra automática, Gemini elegível automático, humano por inconclusão. Testes cobrem confiança alta com conflito, baixa confiança sem novidade, dois candidatos equivalentes, falha de busca e dados faltantes. Conclusões automáticas entram no plano, não escrevem diretamente no saldo.

### NP-05.4 — Controlar cota e reconciliar tentativas

**Especificação vinculada:** [C10](especificacao-tecnica-piloto.md#c10); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** manter reserva forte antes de chamada e telemetria best-effort. Acrescentar ID individual da tentativa e reconciliação condicional/idempotente; preservar agregados anteriores. Estado de consumo desconhecido não vira zero confirmado. Aplicar deadline global e limitar tentativas ao orçamento da nota; sem repetição automática irrestrita em `429`.

**Aceite:** cota esgotada deixa revisão disponível; nenhuma chamada ocorre após recusa do ledger; dupla reconciliação não decrementa reserva duas vezes. Falha depois de chamar provider deixa estado recuperável e não é falsamente contabilizada como sucesso sem tokens.

**Gate NP-05:** resolvedor completo em modo de observação, com relatório inicial de erros; escrita automática só habilitada após os testes de NP-06 e gate de qualidade de NP-08.

## 10. Marco NP-06 — aplicação integral e auditada

### NP-06.1 — Persistir decisões e montar plano versionado

**Especificação vinculada:** [C03](especificacao-tecnica-piloto.md#c03), [C08](especificacao-tecnica-piloto.md#c08); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** `ResolutionDecision` imutável por revisão, ator humano/sistema, evidência, candidatos/versões e política. Preparar alvos, quantidades e valores de todas as linhas. Rascunho de cadastro não é produto definitivo. Reprocessar uma linha invalida o plano antigo.

**Aceite:** nenhuma nota com pendência chega a `READY`; revisão não altera linha já aplicada; resposta do modelo sozinha não decide status de aplicação. Snapshot antigo não pode ser reaproveitado depois de alteração de produto/alias relevante.

### NP-06.2 — Uma transação para aplicar a nota

**Especificação vinculada:** [C09](especificacao-tecnica-piloto.md#c09); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** reautorizar, conferir versões e adquirir guardas; reservar identidade fiscal compartilhada com `ProcessedInvoice`; criar produtos elegíveis, inserir movimentos únicos por linha, atualizar saldos/custo, gravar auditoria obrigatória e marcar `APPLIED`, no mesmo commit.

Revalidar duplicatas de novos produtos sob concorrência. Definir identidade forte/lock por escopo quando houver identificador; para entradas ambíguas sem chave forte, serializar a verificação final no escopo pequeno do piloto e reavaliar duplicatas. Não alegar que unique de código de fornecedor resolve duplicidade semântica de produto.

**Aceite:** falha em qualquer escrita/auditoria reverte tudo; duplicata fiscal não reaplica; atualizações concorrentes não perdem valor; candidato removido/mudado gera conflito e nova revisão. Leituras de estado anterior para auditoria ocorrem sob a mesma proteção da atualização.

### NP-06.3 — Comandos humanos e automáticos idempotentes

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04), [C08](especificacao-tecnica-piloto.md#c08); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** aplicar chave de comando + hash do payload e controle de versão. Mesmo comando retorna resultado existente; payload diferente com mesma chave gera conflito. Mesma linha não ganha duas decisões efetivas. Endpoint proposto `POST /v2/receipts/:id/lines/:lineId/decision`; autoria e escopo são definidos no servidor.

**Aceite:** duplo clique, retry depois de timeout e decisão humana concorrente com automática produzem um efeito. As chaves de comando são escopadas e não revelam respostas de outro usuário/empresa. Atingir `READY` aplica sem exigir confirmação adicional.

### NP-06.4 — Correção e compatibilidade de escrita

**Especificação vinculada:** [C09](especificacao-tecnica-piloto.md#c09); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** operações após aplicação não podem editar/apagar movimento original. Entregar mecanismo mínimo de estorno compensatório da entrada, idempotente e auditado, para o recorte de entradas do piloto; definir seu efeito no valor contábil antes de implementar. Caso a reversão não seja segura no cenário, bloquear e registrar motivo, sem alterar saldo parcialmente. UI de contabilidade geral fica fora do escopo.

Registrar modo de escrita por estoque: legado ou novo. Endpoints antigos devem recusar escrita em estoque migrado. Manter barreira fiscal comum e resolver sugestões antigas antes do corte ou migrá-las explicitamente.

**Aceite:** reprocessar documento aplicado não cria entrada adicional; estorno não apaga auditoria nem libera chave para duplicar a nota. Dois caminhos de escrita nunca ficam ativos para o mesmo estoque.

**Gate NP-06:** rollback, concorrência, auditoria e idempotência provados em PostgreSQL real; caminho automático pronto para ativação controlada.

## 11. Marco NP-07 — interface de automação e exceções

### NP-07.1 — Receber e acompanhar

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04), [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** atualizar tipos/client/endpoints e jornada para XML/PDF/imagem e estados do receipt. Mostrar recebido, em processamento, aguardando correção, aguardando decisão e aplicado. Tratar resultado HTTP desconhecido consultando receipt/comando antes de reenviar.

**Aceite:** usuário entende que processar não significa lançar; rota automática não pede clique extra; reload/login recupera sessão e pendências autorizadas. Limites e capacidades do ambiente ficam visíveis, inclusive OCR somente local quando aplicável.

### NP-07.2 — Revisar leitura e identidade separadamente

**Especificação vinculada:** [C04](especificacao-tecnica-piloto.md#c04), [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** exibir fonte/região, bruto/normalizado, atributos que coincidem/divergem/faltam e candidato completo. Buscar candidato autorizado por ID, sem depender da página atual do estoque. Ações: corrigir campo, associar outro candidato, criar cadastro, adiar, rejeitar documento. Rejeitar um candidato não cria produto.

**Aceite:** correção invalida decisões afetadas; versão obsoleta gera aviso e recarregamento; unidade incompatível continua bloqueada após clique humano. Texto do documento/modelo é renderizado como dado, sem HTML executável. Evidência ausente impede confirmação cega.

### NP-07.3 — Explicar decisões e preparar demonstração

**Especificação vinculada:** [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** mostrar “resolvido por regra”, “resolvido com IA” ou “decidido por pessoa”, com motivo verificável e status do estoque. Atualizar fixtures e reinício da demo para as novas entidades, preservando isolamento. Auditoria técnica detalhada permanece em área autorizada, sem transformar UI em painel de infraestrutura.

**Aceite:** E2E demonstra associação automática, novo cadastro elegível, exceção humana, cota esgotada, duplicata e reinício. Dados persistem conforme a modalidade declarada; interface acessível e utilizável em viewport móvel existente.

**Gate NP-07:** jornada completa funciona sem SQL manual e sem confirmação humana nos caminhos elegíveis.

## 12. Marco NP-08 — avaliar, migrar e entregar

### NP-08.1 — Executar avaliação reservada

**Especificação vinculada:** [C11](especificacao-tecnica-piloto.md#c11); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** congelar versões e critérios antes de abrir o conjunto reservado. Medir extração por campo/documento, linhas omitidas/duplicadas, Recall@k, falsos vínculos, novos cadastros duplicados, abstenção, cobertura por regra/IA, latência, memória e chamadas/tokens. Avaliar decisão sobre extração de referência e sobre extração real.

Executar poucos casos reais de Gemini dentro da cota gratuita, registrando modelo respondido, datas e resultados; não substituir falha real por mock no relatório. Não retunar no mesmo teste e manter a alegação de holdout: criar nova versão/divisão se precisar iterar.

**Aceite do piloto:** zero erro crítico observado nos cenários obrigatórios de automação/integração, nenhuma omissão silenciosa aceita, todos os casos deliberadamente ambíguos encaminhados corretamente. Isso é critério para aquele conjunto, não garantia populacional. Deve haver exemplos reais não vazios de cada caminho automático: bloquear tudo não conclui a entrega. Resultado insuficiente bloqueia somente a política/categoria afetada e exige correção/reavaliação.

### NP-08.2 — Ensaiar migração e corte

**Especificação vinculada:** [C09](especificacao-tecnica-piloto.md#c09); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** expandir → mapear legados sem fusão → backfill em lotes idempotentes → reconciliar → shadow → bloquear escrita brevemente → corte de estoque → observar. Comparar contagens, quantidades por unidade, valores e pendências. Saldo de abertura é explícito; não inventar movimentos fiscais históricos ausentes.

Em demo sintética, uma sessão nova pode iniciar no novo modelo e sessões antigas permanecerem legadas/arquivadas. Isso reduz risco de corte, mas não apaga dados existentes nem dispensa teste de compatibilidade. Limpeza destrutiva não é parte implícita do roadmap.

**Aceite:** plano e ensaio de retorno, sugestões antigas tratadas e nenhum saldo duplicado. Antes do corte, desligar flag basta; depois de escrita nova, rollback exige versão compatível ou retorno reconciliado. Não voltar a binário que desconhece os novos saldos.

### NP-08.3 — Preparar operação gratuita e CI

**Especificação vinculada:** [C05](especificacao-tecnica-piloto.md#c05), [C13](especificacao-tecnica-piloto.md#c13); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** atualizar pipeline, runtime checks e documentação de instalação dos binários de OCR. Medir CPU/memória/tempo na modalidade local e, se disponível, no ambiente gratuito hospedado. Não presumir que software livre cabe na instância atual. Manter `/health`, `/version`, revogação, limites, logs redigidos e encerramento gracioso.

Runbook cobre quota, arquivo ausente, parser travado, tentativa interrompida, decisão obsoleta, rollback e desligamento da automação. Um relatório simples substitui dashboard novo; nenhum sistema externo de métricas é obrigatório.

**Aceite:** instalação local reproduzível e testes de runtime sem dependências dev indevidas; exposição hospedada só de capacidades verificadas. Registrar publicação como não executada se não autorizada; não impedir aceite local por ausência de deploy.

### NP-08.4 — Encerrar documentação e apresentação

**Especificação vinculada:** [C11](especificacao-tecnica-piloto.md#c11), [C12](especificacao-tecnica-piloto.md#c12); [cenário de aceite da tarefa](especificacao-tecnica-piloto.md#c12).

**Trabalho:** atualizar README PT/EN, visão técnica, guia da demo, contratos de API e estado dos documentos de reformulação. Publicar exemplos sintéticos e relatório com resultados/limites, diagrama final e roteiro de 5–10 minutos. Indicar o que está implementado, testado com mock, validado com Gemini real e hospedado.

**Aceite:** nenhuma alegação de precisão comercial ou processamento universal; nenhuma ferramenta paga no caminho executável. Lista de pendências explícita e todos os marcos necessários com evidência. Aprovação de publicação/commit continua separada quando aplicável.

**Gate NP-08:** piloto local completo, avaliado e apresentável, com fluxo real de IA demonstrado e limitações honestas.

## 13. Matriz mínima de aceitação ponta a ponta

| Caso | Resultado obrigatório | Principal cobertura |
|---|---|---|
| A01 Alias válido e atributos iguais | Decisão automática, zero chamada Gemini | NP-04/05/06 |
| A02 Sem alias, Gemini conclui e guardas passam | Associação automática sem clique humano | NP-05/06/07/08 |
| A03 Produto novo comprovado pela política | Cadastro automático sem duplicata | NP-04/05/06/08 |
| A04 Dois candidatos indistinguíveis | Revisão humana, nenhum saldo antecipado | NP-05/07 |
| A05 Modelo confiante com embalagem/medida conflitante | Veto à associação automática | NP-05 |
| A06 Campo crítico ilegível | Revisão de extração antes de identidade | NP-03/07 |
| A07 Top-k sem correspondente, existente fora dele | Não criar produto por ausência local | NP-04/05 |
| A08 Timeout, quota ou JSON inválido | Retentativa limitada/revisão; nenhum cadastro implícito | NP-02/05 |
| A09 XML e PDF da mesma nota | Uma aplicação apesar de hashes diferentes | NP-02/06 |
| A10 Duas aplicações ou decisões concorrentes | Um efeito; versão/chave efetiva únicas | NP-06 |
| A11 Usuário de outro estoque/empresa | Sem evidência, candidatos ou efeitos indevidos | NP-02/04/06/07 |
| A12 Auditoria de domínio falha | Rollback integral | NP-06 |
| A13 Telemetria falha | Domínio continua consistente | NP-05/06 |
| A14 Crash/retomada e tentativa velha | Sem perda silenciosa nem dupla aplicação | NP-02/06 |
| A15 Documento com omissão/duplicação de linha | Não autoaplicar extração incoerente/incompleta | NP-03 |
| A16 XML hostil, PDF excessivo, imagem enorme | Recusa limitada, sem rede/execução do conteúdo | NP-03 |
| A17 Catálogo/alias muda durante revisão | Decisão obsoleta recusada e reavaliada | NP-04/06/07 |
| A18 Revisão humana resolve última pendência | Revalidação e aplicação integral, uma vez | NP-06/07 |
| A19 Nota contém linhas automáticas e uma pendente | Nenhum saldo até resolução completa | NP-06/07 |
| A20 Estorno e reprocessamento de nota aplicada | Compensação auditada; sem replay da entrada | NP-06 |
| A21 Reconciliação repetida de uso | Contabilização idempotente | NP-05 |
| A22 Migração com sugestão antiga | Um escritor por estoque; pendência preservada/resolvida | NP-08 |

Para cenários sem determinismo do Gemini, testes CI usam fake controlado; A02/A03 também precisam de evidência real no conjunto de avaliação. Resposta real inconclusiva não deve ser forçada para “passar”: registrar e ajustar corpus/política somente no conjunto de desenvolvimento.

## 14. Comandos e política de verificação

Comandos já existentes, a executar em ambiente isolado conforme a mudança:

```text
npm run prisma:validate
npm run prisma:generate
npm run typecheck
npm run lint
npm run build
npm run verify:artifacts
npm test
npm run test:integration:postgres:docker
npm --prefix web run typecheck
npm run web:test
npm run web:build
npm run web:test:e2e
```

Executar testes direcionados por tarefa; suíte completa nos marcos de schema/persistência, integração final e antes do corte. Preservar convenção de artefatos compilados versionados até mudança específica aprovada, evitando resíduos divergentes de `.ts`.

Adicionar, na implementação, runner de corpus que produza JSON/CSV local de métricas e um resumo Markdown. A avaliação deve funcionar offline para regras/OCR e com replay de respostas; execução real Gemini é comando separado, com limite de chamadas e sem integração obrigatória ao CI. Não introduzir plataforma de MLOps para isso.

## 15. Decisões pendentes e resposta a bloqueios

| Questão | Padrão proposto para avançar | O que depende da resposta |
|---|---|---|
| Autorização de implementação | Nenhuma alteração de código nesta rodada | Início de NP-00 e demais tarefas |
| Modelo atual indisponível | Continuar desenvolvimento com fake; não trocar versão silenciosamente | Chamada real/ativação de IA depende de decisão do responsável |
| Categorias/atributos | Papelaria e poucos subtipos sintéticos | Formalizar em NP-00.2 antes de congelar a política |
| Unidade e custeio | Sem conversão não cadastrada; custeio atual como baseline | Mudança contábil requer decisão explícita e ensaio |
| Tesseract insuficiente | Medir erros de OCR versus parsing; comparar PaddleOCR local | Escolha técnica por evidência, sem contratação |
| OCR não cabe na hospedagem | Entrega local completa e hospedada com capacidades declaradas | Não exige serviço pago nem abandona OCR local |
| Evidência perdida no disco efêmero | Marcar indisponível e pedir reenvio seguro | Revisão dependente da fonte fica bloqueada |
| Meta de qualidade não atingida | Desligar política afetada, corrigir e reavaliar | Não reduzir guardas para aumentar cobertura artificialmente |
| Extensão de busca não disponível | Busca lexical limitada com medição no catálogo pequeno | Não instalar outro banco nem declarar recall não medido |

As tarefas técnicas não dependentes continuam avançando quando houver bloqueio externo. Não converter dúvida em escolha comercial implícita. A preferência gratuita permanece requisito, inclusive para experimentos.

## 16. Checklist final e rastreabilidade

- [ ] NP-00: baseline, corpus e políticas documentados.
- [ ] NP-01: contratos desacoplados e incerteza explícita.
- [ ] NP-02: receipt/evidência/retomada sem efeitos no estoque.
- [ ] NP-03: XML, PDF digital e OCR local com validação.
- [ ] NP-04: identidade, aliases e recuperação autorizada.
- [ ] NP-05: Gemini seletivo, guardas e consumo controlado.
- [ ] NP-06: aplicação integral e auditoria transacional.
- [ ] NP-07: automação visível e revisão humana das exceções.
- [ ] NP-08: avaliação, corte ensaiado e apresentação reproduzível.

| Problema do diagnóstico | Tarefas que o tratam |
|---|---|
| D01 Incerteza cria cadastro | NP-01.2, NP-05.3 |
| D02 Contexto insuficiente para o modelo | NP-01.1, NP-04.2, NP-05.2 |
| D03 Código/fornecedor/saldo acoplados | NP-04.1–04.3, NP-08.2 |
| D04 Auditoria pós-commit | NP-06.1–06.2 |
| D05 Proveniência insuficiente | NP-02.1–02.2, NP-03, NP-07.2 |
| D06 Validação fiscal limitada | NP-00.2, NP-03.1, NP-03.4 |
| D07 Idempotência tardia | NP-02.4, NP-06.2–06.3 |
| D08 Latência/custo por linha | NP-02.3, NP-04.3, NP-05.1, NP-05.4 |
| D09 Rejeição implica cadastro | NP-05.3, NP-07.2 |
| D10 Consumo sem tentativa individual | NP-05.4 |

**Estado de entrega deste documento:** roadmap detalhado salvo; NP-00.1 e NP-00.2 concluídas. A próxima ação é NP-00.3, sem necessidade de repetir a investigação arquitetural já registrada.
