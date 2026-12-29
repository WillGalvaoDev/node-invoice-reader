# DocScan — especificação técnica refinada do piloto

**Versão:** 1.0 · **Data:** 2026-11-27 · **Estado:** especificação proposta, sem alteração de implementação.

Complementa o [roadmap NP-00 a NP-08](roadmap-implementacao-piloto.md). O fluxo de produto definido permanece: **regras → Gemini nos casos não resolvidos → automação elegível → revisão humana das exceções**. Esta especificação fecha escolhas técnicas para orientar a implementação futura. Valores operacionais abaixo são padrões de desenvolvimento propostos, não medições nem decisões humanas históricas.

Em caso de divergência, usar o escopo gratuito e o fluxo confirmado; para detalhes de contratos, estados e concorrência, esta especificação prevalece sobre alternativas abertas do roadmap. Não há autorização para iniciar código, migration, instalação, contratação ou deploy nesta rodada.

<a id="c01"></a>

## C01. Organização, configuração e fronteiras

### Estrutura proposta

Manter pastas e composição existentes; acrescentar arquivos conforme sua responsabilidade:

| Local | Conteúdo |
|---|---|
| `src/domain/invoice-document.ts` | Tipos normalizados e invariantes de documento |
| `src/domain/product-identity.ts` | Normalização e comparação de atributos |
| `src/domain/resolution-policy.ts` | Política pura de elegibilidade, sem SDK/DB |
| `src/domain/receipt-state.ts` | Transições permitidas |
| `src/schemas/receipt.schemas.ts` | Schemas estritos de API e documento |
| `src/providers/document-extractor.provider.ts` | Porta comum de extração |
| `src/providers/product-resolver.provider.ts` | Porta para conclusão do Gemini |
| `src/providers/implementations/` | XML, PDF.js, Tesseract, storage privado |
| `src/use-cases/receipts/` | Receber, processar, revisar, aplicar, estornar |
| `src/repositories/receipt.repository.ts` | Contratos de snapshots/estados e commands |
| `src/repositories/catalog.repository.ts` | Catálogo, escopo e recuperação |
| `src/repositories/receipt-application.repository.ts` | Única fronteira de commit de estoque v2 |
| `src/infra/receipt-runner.ts` | Consumidor local de tentativas persistidas |
| `test/fixtures/pilot-v2/` | Manifesto, catálogo e documentos sintéticos |
| `scripts/evaluate-pilot.mjs` | Avaliação offline/replay/live explicitamente separada |

São nomes propostos, não obrigação de criar arquivos vazios. Reutilizar logger, auth, Prisma e erros existentes. Controller valida HTTP e chama use case; política de identidade não importa Express, Prisma nem SDK.

### Configuração inicial

| Chave/configuração | Padrão proposto | Semântica |
|---|---|---|
| `PILOT_V2_ENABLED` | `false` | Registra rotas/runner novos; não migra estoque |
| `PILOT_V2_APPLY_ENABLED` | `false` | Permite commit v2, inclusive após decisão humana |
| `PILOT_V2_AI_AUTO_MATCH` | `false` | Autoriza aceitar conclusão `equivalent` elegível |
| `PILOT_V2_AUTO_CREATE` | `false` | Autoriza cadastro novo elegível, inclusive por catálogo vazio |
| `PILOT_V2_OCR_ENABLED` | `false` até verificar runtime | Controla capacidade de OCR do ambiente |
| `PILOT_V2_POLICY_ID` | `stationery-v1` | Artefato de política versionado, não texto livre |
| `PILOT_V2_EVIDENCE_ROOT` | caminho privado configurado | Fora de diretórios públicos e do Git |
| Concurrency de processamento | `1` | Uma tentativa de documento por processo |
| Limites | C05 | Fixados em configuração validada, expostos como capacidades |

Reutilizar `GEMINI_ENABLED`, timeout, tentativas e ledger. Nenhum body HTTP pode escolher flag, modelo, tenant, threshold ou caminho de arquivo. A política contém `evaluationManifestHash`; autoaceite exige manifesto aprovado nos testes da versão. Mudança de política/modelo/prompt invalida a habilitação anterior até reavaliação.

O modo de estoque é persistido (`LEGACY` ou `V2`), independente das flags. Desligar flag nunca devolve implicitamente um estoque V2 ao escritor legado. Com aplicação desligada, `READY` fica aguardando ativação, com motivo `APPLICATION_DISABLED`; não gerar revisão humana falsa.

<a id="c02"></a>

## C02. Contrato de dados normalizados

### Tipos escalares e proveniência

- IDs: UUIDs gerados no servidor; datas: ISO 8601 UTC, exceto a data fiscal original, preservada com offset quando existente.
- `DecimalString`: string decimal não exponencial, com ponto, sem separador de milhar e sem sinal `+`; quantidades/preços não negativos, quantidade estritamente positiva. Nunca `Number` na aritmética.
- Valores persistidos da extração: quantidade `numeric(18,4)`, preço unitário `numeric(22,10)`, totais `numeric(18,2)`. Rejeitar excesso de precisão/faixa, sem arredondar entrada silenciosamente. O recorte de aplicação limita preço a valor exatamente representável em duas casas enquanto usar a política de custeio legada de C09.
- Código do fornecedor, GTIN e classificação fiscal: strings. Preservar zeros à esquerda e diferenciar `supplierCode`, `gtinCommercial` e `gtinTaxable`.
- Texto bruto: preservado; texto normalizado: Unicode NFC, trim e espaços colapsados. Não remover tags com regex do texto bruto; escapar na apresentação.
- Campo ausente: `null` + motivo (`ABSENT`, `ILLEGIBLE`, `CONFLICT`); nunca inventar valor padrão comercial.

```ts
type FieldEvidence = {
  id: string;
  raw: string | null;
  normalized: string | null;
  method: 'XML' | 'PDF_TEXT' | 'OCR' | 'HUMAN';
  sourceAssetId: string;
  location: { kind: 'XML'; path: string }
    | { kind: 'PAGE'; page: number; bbox: [number, number, number, number] };
  quality: 'VALIDATED' | 'UNCERTAIN' | 'MISSING';
  missingReason: 'ABSENT' | 'ILLEGIBLE' | 'CONFLICT' | null;
  engineScore: number | null;
  supersedesEvidenceId: string | null;
};
```

Página começa em 1; bbox `[left, top, right, bottom]` normalizada em `[0,1]` após corrigir rotação. Guardar transformação da página original para a imagem exibida. `engineScore` só registra o motor: não é probabilidade comercial. Correção humana preserva localização e evidência anterior, com ator/motivo no evento de revisão.

### Documento e linha

`InvoiceDocument`: `schemaVersion`, `fiscalSchemaId`, `receiptId`, `revision`, `accessKey`, `model`, `series`, `number`, `issuedAt`, `issuerCnpj`, `recipientCnpj`, `purpose`, `fiscalEnvironment`, `goodsTotal`, `invoiceTotal`, `freight`, `insurance`, `discount`, `otherCharges`, `fiscalValidationStatus`, `evidence`, `lines`.

`InvoiceLine`: `lineId`, `sourceOrdinal`, `revision`, `supplierCode`, `description`, `gtinCommercial`, `gtinTaxable`, `ncm`, `commercialUnit`, `commercialQuantity`, `commercialUnitPrice`, `goodsValue`, `taxableUnit`, `taxableQuantity`, `taxableUnitPrice`, `attributes`, `evidence`, `issues`.

Cada campo crítico deve apontar para pelo menos um ID de evidência. `lineId` não depende de descrição/código; `sourceOrdinal` corresponde a `nItem` no XML ou à ordem da tabela reconstruída. Linhas iguais em uma nota não são deduplicadas por descrição. Revisar um valor conserva `lineId`; reconstruir cardinalidade/ordem cria revisão completa do documento e invalida todas as decisões anteriores.

Campos críticos para aplicar: identidade fiscal do recorte, emitente/destinatário, cardinalidade de linhas, código, descrição, unidade, quantidade, preço e valor de mercadorias. Marca/variante/medida são críticos para a **política de identidade**, não para reconhecer que o arquivo é uma nota.

`ExtractionResult` é união: `EXTRACTED(document)`, `NEEDS_REVIEW(document parcial, issues)`, `UNSUPPORTED(reason)` ou `FAILED_RETRYABLE(reason)`. Schema inválido nunca produz documento “válido com lista vazia”.

<a id="c03"></a>

## C03. Persistência e constraints

Todas as tabelas novas possuem timestamps UTC e PK UUID, exceto as chaves herdadas/compostas explicitadas abaixo; entidades revisáveis têm `version integer > 0`. A tabela abaixo define campos específicos mínimos; não são migrations já executadas. Usar relações explícitas/colunas para identidade e estado, JSONB somente para snapshots/evidência de formato variável.

| Tabela lógica | Campos/relações essenciais | Restrições e índices |
|---|---|---|
| `CatalogScope` | `companyId` PK/FK, `revision` | Uma linha por empresa, lock de catálogo nas mutações |
| `StockPipeline` | `stockId` PK/FK, `companyId`, `mode`, `version` | FK composta para estoque/empresa |
| `DocumentReceipt` | empresa/estoque, `createdBy`, `processingPrincipalId`, `status`, `version`, `documentRevision`, `activeAttemptId?`, `currentPlanId?`, `accessKey?`, `lastErrorCode?`, `appliedAt?`, `reversedAt?` | Unique parcial `(stockId, accessKey)` quando não nulo; índice `(stockId,status,createdAt,id)` |
| `DocumentAsset` | receipt/empresa, `sha256`, `mime`, `bytes`, `storageKey`, `state`, `createdBy` | Unique `(receiptId,sha256)`; `state=AVAILABLE/MISSING/REMOVED`; storageKey não vem do cliente |
| `InvoiceRevision` | receipt/empresa, `revision`, snapshot do cabeçalho e validação, `canonicalHash` | Unique `(receiptId,revision)`; append-only |
| `InvoiceLine` | receipt/empresa, `firstDocumentRevision`, `sourceOrdinal`, `currentRevision` | Unique `(receiptId,firstDocumentRevision,sourceOrdinal)`; identidade estável nas correções de valor; revisão do documento lista IDs/revisões participantes |
| `InvoiceLineRevision` | linha/receipt/empresa, `revision`, campos de C02 e evidências JSONB | Unique `(lineId,revision)`; append-only |
| `CatalogProduct` | empresa, `internalCode`, `description`, `category`, `attributes`, `commercialUnit`, `packCount`, `gtin?`, `active`, `version` | Unique `(companyId,internalCode)`; índice escopado de descrição; GTIN indexado, **não** único sem saneamento |
| `CatalogProductStock` | produto/estoque/empresa | PK composta `(stockId,productId)`; define visibilidade comercial no estoque |
| `SupplierProductAlias` | empresa, fornecedor, código literal, unidade/apresentação, produto, `state`, `version`, `approvedBy`, evidência de origem | Unique parcial de origem comercial quando `ACTIVE`; vínculo novo de outra origem é outra linha |
| `ResolutionDecision` | receipt/linha/revisão/empresa, sequência, `actorType`, `actorUserId?`, `outcome`, `targetProductId?`, `draftProduct?`, snapshots de candidatos, `catalogRevision`, `policyId/hash`, modelo/prompt/attempt opcional, motivos/evidências, `supersedesId?` | Unique `(lineId,lineRevision,sequence)`; `targetProductId` obrigatório só para MATCH; append-only |
| `LineResolution` | `lineId` PK, `decisionId?`, `state`, `version` | Ponteiro corrente por linha; alterações com CAS; decisões antigas conservadas |
| `ApplicationPlan` | receipt/empresa, `documentRevision`, decisões/versões, `catalogRevision`, `planHash`, `policyHash` | Unique `(receiptId,planHash)`; append-only |
| `StockBalance` | produto/estoque/empresa, `quantity`, `averageUnitCost`, `totalValue`, `version`, `lastMovementId?` | Unique `(stockId,productId)`; quantidade/valores não negativos |
| `InventoryMovement` | empresa/estoque/produto, receipt/linha/decisão, `kind`, qty/valor/snapshots antes/depois, `reversesId?` | Unique parcial `(lineId)` para ENTRY; unique parcial `reversesId` para REVERSAL; OPENING usa origem legada única |
| `ProcessingAttempt` | receipt/empresa, `stage`, `state`, `attemptNo`, `leaseToken?`, `leaseUntil?`, `heartbeatAt?`, `deadlineAt?`, `expectedRevision`, erro | Unique parcial `receiptId` com estado QUEUED/RUNNING; índice `(state,createdAt,id)` |
| `ReceiptCommand` | empresa/usuário, rota/recurso, `key`, `payloadHash`, `responseStatus`, `responseBody`, receipt | Unique `(companyId,userId,route,resourceId,key)`; replay só depois de reautorizar |
| `AiUsageAttempt` | `id`, receipt/linha, principal, período UTC da reserva, modelo solicitado/respondido, `state`, `usageState`, tokens nullable | Estado transicional único; reconciliação modifica agregados uma vez |
| `LegacyProductLink` | `legacyProductId`, `productId`, `stockId`, `migrationVersion` | Unique legacyProductId; sem fusão por nome |

`StockBalance`: quantidade `numeric(18,4)`, custo médio `numeric(18,2)`, valor `numeric(18,2)`. `InventoryMovement` registra as mesmas escalas, inclusive snapshots; a extração conserva precisão maior.

Todas as relações de domínio que atravessam tabelas devem incluir `companyId` na FK composta, com unique correspondente `(id,companyId)` no destino. Para linhas, vincular também receipt; para estoque, empresa. Não confiar em UUID difícil de adivinhar para isolamento. Prisma pode precisar de SQL manual para CHECK e índice parcial: migration e teste verificam a constraint real.

CHECKs mínimos: quantidade de entrada > 0; número de linha > 0; revisão/versão > 0; campos de resultado coerentes; REVERSAL tem `reversesId`; `APPLIED` tem `appliedAt`; preço/valor não negativo; `packCount >= 1`. FK de movimento/decisão é `RESTRICT`, não cascade que apaga histórico. Exclusão de sessão arquiva a demo; não apaga as entidades auditadas.

Manter `ProcessedInvoice.accessKey` globalmente único como barreira de aplicação compartilhada. Criá-lo somente no commit de aplicação v2; receipt não é `ProcessedInvoice`. Não usar nova unique de receipt para enfraquecer essa barreira.

<a id="c04"></a>

## C04. API HTTP, autorização e comandos

### Envelope e erros

Manter `status: 'success'|'error'`. Sucesso: `{status:'success', data: ...}`. Erro v2: `{status:'error', code, message, requestId}`; sem SQL, texto bruto do provider ou metadados de outro tenant. Validação de corpo usa schemas estritos e recusa propriedades desconhecidas.

| Status | Código exemplificativo | Regra |
|---|---|---|
| 400 | `INVALID_REQUEST` | JSON, id, versão ou comando inválido |
| 401 | `UNAUTHENTICATED` | Token ausente/inválido/revogado |
| 404 | `RESOURCE_NOT_FOUND` | Recurso inexistente ou inacessível; mesma resposta |
| 409 | `STALE_VERSION`, `IDEMPOTENCY_CONFLICT`, `ALREADY_APPLIED`, `PIPELINE_MISMATCH` | Estado/versão/payload conflitante |
| 413 | `DOCUMENT_LIMIT_EXCEEDED` | Bytes, páginas, pixels ou quantidade de itens excessivos |
| 415 | `UNSUPPORTED_MEDIA` | Tipo fora da allowlist ou assinatura incompatível |
| 422 | `INVALID_DOCUMENT`, `UNSUPPORTED_FISCAL_CASE` | Documento legível mas incompatível com o recorte |
| 429 | `REQUEST_LIMIT` | Limite da API do usuário; `Retry-After` |
| 503 | `PROCESSING_UNAVAILABLE` | Serviço indisponível antes de aceitar persistência |

Falha **depois** de aceitar um receipt fica no estado consultável, não transforma retroativamente o `202` em erro HTTP. Erro de negócio conhecido após parsing assíncrono aparece no receipt (`REJECTED` ou revisão) com código e motivo.

### Permissões

Leitura exige owner ou `canView`. Receber/processar/decidir exige owner ou **ambos** `canView` e `canCreate` no estoque; esse requisito adicional v2 evita permitir decisão sem poder ler evidência. Estorno e aprovação/revogação de alias são owner-only no piloto. Catalog candidates: somente produtos com vínculo `CatalogProductStock` em estoque visível ao ator, nunca todo o catálogo da empresa por inferência.

Para criar produto sem poder inspecionar o catálogo completo, consultar duplicatas internamente no escopo da empresa, sem expor IDs ocultos. Se houver possível conflito oculto ou não for possível excluir duplicidade com evidência disponível, `OWNER_REVIEW_REQUIRED`; não autorizar criação simplesmente porque a busca visível veio vazia. Não transformar permissão parcial em permissão de catálogo global.

### Endpoints

Prefixo fixo `/v2`. Todos os POST/PATCH de domínio exigem `Idempotency-Key` UUID; multipart computa hash do arquivo recebido antes de registrar o comando, mas autoriza e limita antes de ler bytes. Hash do payload usa JSON canônico (chaves ordenadas, sem whitespace significativo), rota e recurso; arquivo usa SHA-256 de bytes + MIME detectado.

| Endpoint | Entrada | Retorno e comportamento |
|---|---|---|
| `GET /capabilities` | — | Flags de capacidade pública do fluxo, formatos/limites e política; sem chaves/cotas privadas |
| `POST /stocks/:stockId/receipts` | multipart com somente `file` | 202 `{receiptId,status,version}` e `Location`; autorizar recurso antes do multipart |
| `GET /stocks/:stockId/receipts` | `limit=20` (1–100), `cursor?`, `status?` | Lista paginada ordenada `createdAt,id`; cursor validado no mesmo escopo |
| `GET /receipts/:id` | — | Cabeçalho, status, versão, linha/revisão/decisão, ações permitidas e capacidades; decimais como strings |
| `GET /receipts/:id/evidence/:assetId` | — | Stream autorizado, `Cache-Control: private,no-store`, `nosniff`, nome controlado; 409 `EVIDENCE_UNAVAILABLE` se faltante |
| `POST /receipts/:id/assets` | multipart `file`, `expectedVersion` inteiro | 202 para reenvio de evidência da mesma nota; comparar conteúdo em C08 antes de substituir referências |
| `POST /receipts/:id/retry` | `{expectedVersion}` | 202; só estado recuperável, sem outra tentativa ativa; reautoriza e redefine principal para o ator |
| `PATCH /receipts/:id/extraction` | `{expectedVersion,reason,changes:[{lineId?,field,value,evidenceId}]}` | 200; no máximo 100 mudanças, nova revisão, cancela tentativa obsoleta e agenda validação/resolução |
| `GET /receipts/:id/lines/:lineId/candidates` | `query?`, `cursor?`, `limit=15` (1–50) | Apenas candidatos visíveis; inclui atributos e versão, nunca somente ID dependente da paginação de saldo |
| `POST /receipts/:id/lines/:lineId/decision` | ver abaixo | 200 com decisão/receipt atual; ao completar, agenda aplicação automática |
| `POST /receipts/:id/reject` | `{expectedVersion,reason}` | 200 `REJECTED`; nenhum movimento; somente antes da aplicação |
| `POST /receipts/:id/reversal` | `{expectedVersion,reason}` | 200 se C09 permitir; repetição retorna mesmo resultado; owner-only |
| `POST /stocks/:stockId/aliases` | `{supplierCnpj,supplierCode,unit,packCount,productId,productVersion,decisionId,reason}` | 201; owner-only, evidência de decisão humana compatível obrigatória |
| `POST /stocks/:stockId/aliases/:aliasId/revoke` | `{expectedVersion,reason}` | 200; revoga, não apaga; incrementa revision de catálogo |

Valores de `changes.field` têm allowlist para campos extraídos de C02; IDs/tenant/status/modelo/política não são editáveis. Alterar identidade fiscal em receipt já identificado ou cardinalidade de linhas exige **novo documento/extração**, não PATCH arbitrário. Permitido corrigir campos comerciais antes de aplicar; revalidar totais e todos os campos afetados. `reason` tem 10–500 caracteres; limites não conferem verdade ao conteúdo.

Comando de decisão:

```json
{
  "expectedVersion": 8,
  "lineRevision": 2,
  "action": "MATCH",
  "productId": "UUID",
  "productVersion": 3,
  "reason": "Mesma marca, modelo e apresentação na evidência."
}
```

`action` é `MATCH`, `CREATE` ou `DEFER`. MATCH exige IDs/versão e proíbe draft; CREATE exige `draftProduct` com os campos obrigatórios de C07 e proíbe productId; DEFER exige somente motivo. CREATE humano continua sujeito a busca de duplicatas; MATCH humano não ignora conflitos duros. Corrigir a fonte/cadastro é a solução para um conflito, não um botão “forçar”.

Retry idêntico reautoriza antes de consultar command e retorna o **status/body original**, mesmo se o receipt avançou; cliente faz GET para estado atual. Pedido concorrente com mesma chave/payload espera a transação curta vencedora e lê resultado; payload diferente retorna 409. Erro transitório/rollback não grava sucesso. Uma resposta de decisão 200 confirma decisão persistida, não saldo aplicado; status do receipt é explícito.

<a id="c05"></a>

## C05. Limites e extração determinística

### Limites iniciais executáveis

| Recurso | Limite para desenvolvimento do piloto |
|---|---|
| Arquivo recebido | 10 MiB; um arquivo por request; PDF/PNG/JPEG/XML UTF-8 |
| Documento | 5 páginas; 100 linhas; uma nota |
| XML | profundidade 32; 100.000 nós; texto por nó 64 KiB; sem DTD/entidades declaradas |
| Descrição / código / unidade | 1.000 / 120 / 12 caracteres; excesso é erro, não truncamento |
| Imagem | 20 megapixels por página, 60 megapixels por documento; dimensões > 0 |
| Rasterização | 200 DPI inicial; baixar para caber no teto, registrar DPI efetivo |
| Memória de processo filho | alvo de teto 512 MiB; isolamento de SO para impor teto em exposição pública |
| Tempo | 120 s por tentativa de processamento; parser 15 s, OCR até 60 s restantes; Gemini até 30 s por chamada dentro do saldo global |
| Saída dos filhos | até 8 MiB; stderr sanitizado até 16 KiB; exceder encerra processo |
| Requisições | reaproveitar limite de upload existente; no máximo 5 receipts não terminais por estoque |
| Storage sintético | 100 MiB por sessão demo e 1 GiB por instância; recusar novos bytes acima do teto |

Uma chamada Gemini só inicia se houver tempo para seu timeout configurado; quando não houver, persistir linhas ainda pendentes para retry ou revisão. Não truncar os 100 itens para caber no tempo. Valores iniciais podem ser ajustados por ensaio, com mudança do hash da configuração e reexecução dos testes de limite.

Subprocesso por si só não é sandbox nem impõe limite de memória nativa. Runtime local usa apenas fixtures sintéticas confiáveis, spawn sem shell, deadline e encerramento da árvore. Exposição pública de parsing pesado exige limites efetivos de SO/contêiner e acesso mínimo a arquivos/rede; se indisponíveis, a capacidade pública fica desabilitada. Não alegar isolamento de segurança só por usar `--max-old-space-size` ou magic bytes.

### XML

Pipeline: validar encoding/tamanho → parser SAX estrito com namespaces e callback que recusa DOCTYPE/declarations → limites estruturais → `xmllint` com schema **local** fixado → mapeamento → regras de C06. Não usar `--noent`, `--loaddtd`, `--xinclude`, `--huge` ou modo recover. Ambiente de child tem catálogo XML controlado e não aceita paths/URLs fornecidos pelo arquivo. `--nonet` é defesa adicional, não substitui a recusa de DTD nem isolamento do SO. [`xmllint` oficial](https://gnome.pages.gitlab.gnome.org/libxml2/xmllint.html).

Aceitar raiz `NFe` ou `nfeProc` contendo exatamente uma `NFe`, namespace esperado e schema homologado. Fixtures fixam versão do schema em manifesto com SHA-256. O pacote fiscal exato é dependência a verificar em NP-00/03, não deve ser inventado aqui. Versão não homologada retorna `UNSUPPORTED_FISCAL_VERSION`. Não baixar XSD pelo `schemaLocation` do documento.

Mapeamento principal: `infNFe/@Id` → chave, `ide/{mod,serie,nNF,dhEmi,finNFe,tpAmb}` → identificação, `emit/CNPJ`, `dest/CNPJ`, `det/@nItem`, `prod/{cProd,xProd,cEAN,NCM,uCom,qCom,vUnCom,vProd,cEANTrib,uTrib,qTrib,vUnTrib}`. Preservar campos opcionais ausentes. `SEM GTIN` vira null com motivo explícito, não um GTIN literal. Campos fiscais não usados são preservados no snapshot original e considerados no filtro de caso suportado de C06.

### PDF e OCR

PDF.js `getTextContent` fornece texto e transformações; converter em caixas normalizadas. Não presumir que ordem de array é ordem de leitura. Usar renderização PDF.js com canvas Node compatível (dependência fixada e verificada no runtime) para PNG quando necessário. [API PDFPageProxy](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html).

Para cada layout homologado, versionar um arquivo de configuração com anchors do cabeçalho da tabela, intervalos de colunas, footer e tolerâncias. Algoritmo inicial:

1. Corrigir rotação conhecida; agrupar palavras em linhas por centro Y dentro de 0,5 da altura mediana dos caracteres, em coordenadas da página.
2. Detectar anchors obrigatórios de tabela e mapear limites de colunas; ausência/ambiguidade de anchors exige revisão.
3. Linha com código e colunas numéricas válidas inicia item. Linha seguinte com somente descrição é continuação; valores numéricos sem item identificável geram revisão, nunca são anexados por adivinhação.
4. Ignorar cabeçalho repetido somente se todos os anchors coincidirem; separar footer/total por região definida pelo layout.
5. Na passagem de página, completar item somente com evidência de continuação definida no layout; caso contrário, revisão.
6. Preservar todos os tokens não atribuídos da região de itens; tokens comerciais não explicados ou linha parcialmente interpretada impedem considerar extração completa.

Camada de texto é “utilizável” para o layout somente se anchors forem únicos, pelo menos uma linha estiver estruturada, não houver caractere de substituição em campo crítico e as regiões relevantes tiverem tokens atribuíveis. Quando falhar, tentar OCR da página uma vez. Se texto e OCR produzirem valores críticos divergentes, revisão; não escolher o resultado que fecha o total.

Tesseract: `spawn(executable, [inputPath, outputBase, '-l', 'por', '--oem', '1', '--psm', '3', 'tsv'], {shell:false, ...})`. Executável/arquivos são gerados/configurados no servidor. Fixar hash do `por.traineddata`. Usar tokens TSV de nível palavra com bbox; `conf=-1` não é score de palavra. [CLI Tesseract](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html).

Score mínimo inicial 85/100 em **cada token** de campos críticos para elegibilidade automática de leitura; abaixo disso, revisão. Esse número é apenas filtro operacional a calibrar no corpus, não probabilidade. Estrutura, completude e regras continuam obrigatórias mesmo acima dele. Campo de identidade omitido ou GTIN com DV inválido não é corrigido pelo modelo. Rotação de fotografia desconhecida pode exigir reenvio; não executar múltiplos passes ilimitados.

<a id="c06"></a>

## C06. Validação fiscal e custeio suportados no piloto

Selecionar recorte explícito: modelo 55, finalidade normal, destinatário da empresa autorizada, entrada positiva de mercadoria, sem devolução/ajuste/complemento. Fixtures sintéticas possuem CNPJ/chave com dígitos coerentes para o schema homologado e aviso visual “SEM VALOR FISCAL”; não aceitar chave arbitrária só por ser demo. Validar DV e campos componentes da chave conforme schema selecionado, sem presumir que o MOC antigo cobre todos os formatos atuais.

Na política inicial, automatizar somente casos em que os componentes de total estejam explícitos e compatíveis com custo de mercadorias simples: frete/seguro/desconto/outras despesas e componentes que alterariam o custo de entrada são zero. Caso com componente não suportado ou fórmula fiscal não implementada gera `UNSUPPORTED_FISCAL_CASE`, não revisão que permita ignorá-lo. Tributos informativos que não alterem esse cálculo exigem mapeamento no perfil fiscal homologado; ausência de regra para um componente implica recusa, não tratá-lo como zero.

Regras aritméticas usando Decimal, rounding `ROUND_HALF_UP` quando explicitamente necessário:

- `round(qCom × vUnCom, 2)` deve coincidir com `vProd` no perfil sintético; sem tolerância percentual de 1%.
- Soma de `vProd` coincide com total de produtos declarado; fórmula do perfil coincide com `vNF`.
- Quantidade > 0; preço > 0 para aplicação deste piloto; brindes/valor zero ficam fora do recorte inicial.
- Unidade comercial normalizada igual à unidade de apresentação do produto. `CX` não equivale a `UN`, mesmo se a descrição tiver “12”. Conversão não é implementada na v1.
- Preço fiscal com mais de duas casas significativas é preservado na extração, mas a aplicação v1 retorna `UNSUPPORTED_COST_PRECISION`; não arredondar antes de avaliar.
- Mesmo total não prova completude: lista `det/nItem` no XML deve ser íntegra; PDF/OCR exige regiões e tokens explicados conforme C05.

Revisão de extração pode corrigir valor transcrito errado com evidência e justificar, mas não “aprovar” um caso fiscal fora do perfil. `fiscalValidationStatus=STRUCTURE_AND_RULES_ONLY`; não exibir “autenticidade confirmada”.

<a id="c07"></a>

## C07. Identidade, recuperação e decisão

### Política `stationery-v1`

Usar `category=BALLPOINT_PEN` para o primeiro grupo de autoaceite por IA. Outros subtipos podem ser extraídos e revisados, mas exigem política própria antes de automação pelo modelo. Aliases confiáveis também precisam dos atributos discriminantes definidos para seu subtipo; não constituem dispensa geral de qualidade.

Campos obrigatórios de identidade para caneta: `brand`, `manufacturerModel`, `inkColor`, `tipDiameterMm`, `packCount`, `commercialUnit`. Categoria e todos esses campos precisam de evidência; `manufacturerModel` não é o código do distribuidor. `packCount=1` exige fonte “unidade”/apresentação explicitada, não default por campo ausente.

Normalização: marca/modelo NFC + caixa alta + espaços colapsados; aliases de escrita somente em dicionário versionado do corpus (ex.: `AZ` → `AZUL` para cor, quando contextualmente identificado). Medida decimal parseada em mm; `1,0 mm` → `1.0`. Não remover dígitos nem sufixos do modelo. Unidade: allowlist de sinônimos (`UN`, `UND`, `UNIDADE` → `UN`); `CX` permanece `CX`. GTIN valida comprimento e DV; diferentes GTINs válidos no mesmo nível de apresentação são conflito, salvo vínculo manual documentado fora da automação v1.

LLM pode interpretar abreviação/identidade semanticamente, mas não inventa atributo faltante: qualquer equivalência de atributos não coberta pela normalização determinística bloqueia autoaceite nessa versão. Isso torna a cobertura inicialmente limitada; ampliar dicionário/política exige avaliação, sem mudar a regra silenciosamente.

### Busca reproduzível

1. Obter `catalogRevision` e escopo visível.
2. Procurar alias ativo por origem comercial e GTIN válido exato. Alias e GTIN apontando para alvos diferentes geram conflito.
3. Recuperar candidatos por categoria e texto normalizado, mantendo candidatos com atributo desconhecido. Não filtrar desconhecido como incompatível.
4. Ranking lexical inicial: maior `similarity(descriptionNormalized, query)`; desempate por `internalCode,id`. `topK=15`; exatos sempre incluídos. Se mais de 15 exatos/indistinguíveis, revisão. Escopo aplicado na consulta, não só depois do LIMIT.
5. Snapshot contém candidatos, versões, atributos, origem de recuperação, `truncated`, `catalogRevision`, `retrievalVersion` e tempo. Persistir lista enviada para auditoria; candidato de outro tenant é erro.

`pg_trgm` é otimização. Na falta da extensão, ranking lexical determinístico no catálogo **limitado a 500 produtos por empresa no piloto**, com mesma indicação de truncamento; catálogo acima do limite desabilita criação automática e registra `CATALOG_LIMIT`. Não prometer ranking idêntico entre adapters; versionar e medir cada um.

Busca de duplicatas para criação examina todos os até 500 produtos da empresa, incluindo possíveis produtos fora da visibilidade do ator, sem retorná-los ao modelo/UI. Pode excluir um produto como distinto apenas por categoria conhecida diferente ou pelo menos um atributo discriminante explicitamente diferente; campos desconhecidos mantêm possibilidade de equivalência. GTIN/alias conflitante impede criação. Busca incompleta/falha/revisão de catálogo alterada impede decisão de novidade.

### Contrato do resolvedor Gemini

Entrada: `policyId`, item com atributos/evidenceIds, candidatos com IDs/versões/atributos/evidenceIds, regras de equivalência e campos desconhecidos. O servidor pode usar IDs opacos temporários no prompt e mapear de volta; nunca aceitar ID fora do snapshot.

```ts
type ModelResolution = {
  outcome: 'equivalent' | 'distinct' | 'insufficient_evidence' | 'ambiguous';
  candidateId: string | null;
  comparisons: Array<{
    candidateId: string;
    attribute: string;
    relation: 'SAME' | 'DIFFERENT' | 'UNKNOWN';
    itemEvidenceIds: string[];
    candidateEvidenceIds: string[];
  }>;
  missingAttributes: string[];
  reason: string; // máximo 500 caracteres; dado não confiável
};
```

`equivalent` exige candidateId; outros outcomes proíbem candidato escolhido. Servidor verifica todas as referências, recomputa comparações determinísticas e recusa afirmação contraditória. Resposta inválida é `unavailable/INVALID_MODEL_RESPONSE`, nunca `distinct`. Não exigir cadeia de pensamento, votos de agentes ou explicação longa.

### Ordem da política final

| Condição, na ordem | Resultado efetivo |
|---|---|
| Documento/linha não elegível | Revisão de extração ou recusa por C06; não chamar modelo |
| Alias confiável ou GTIN único, atributos obrigatórios conhecidos/iguais, sem conflito | MATCH por regra, sem Gemini |
| Catálogo comprovadamente vazio no escopo completo, item completo, auto-create habilitado | CREATE por regra |
| Restante com dados utilizáveis | Consultar Gemini uma vez por item/snapshot; retry técnico conforme C10 |
| Gemini `equivalent`, um único candidato compatível, evidências válidas, nenhuma alternativa possível no conjunto completo até 500, flag e política habilitadas | MATCH por IA |
| Gemini `distinct`, item completo, todos os produtos excluídos por busca complementar, sem colisão, flag e política de criação habilitadas | CREATE por IA |
| Gemini inconclusivo, resposta não elegível, flag desligada ou alternativa ainda possível | RESOLUTION_REVIEW com motivo específico |
| Falha técnica | FAILED_RETRYABLE ou RESOLUTION_REVIEW/PROVIDER_UNAVAILABLE; nunca CREATE |

Não usar “margem de score” ou `confidence >= 0.99` como requisito substituto. Sem alias/GTIN confiável, Gemini propõe equivalência ou distinção considerando descrição e evidência; a política valida atributos e pode vetar a proposta. Neste recorte conservador, atributos completos podem tornar parte dessas conclusões também alcançável por regras. A avaliação deve comparar regras isoladas versus regras + Gemini, registrando ganho, abstenção adicional, latência e chamadas. Não alegar necessidade semântica nem esconder uma regra suficiente para fabricar demonstração de IA; ausência de ganho é resultado válido que fundamenta simplificação futura.

Draft de produto novo: descrição canônica, categoria, todos os atributos obrigatórios, unidade, apresentação e GTIN opcional; `internalCode` gerado no servidor (`P-` + UUID abreviado com constraint/retry). Não copiar código do fornecedor como chave interna. Duas linhas da mesma nota que produzam a mesma assinatura completa de identidade compartilham **um** draft, mas preservam duas movimentações de origem. Se assinatura parcial ou conflito, revisar, não deduplicar por descrição.

Criar produto automaticamente **não** cria alias ACTIVE. Propostas de alias podem ser armazenadas INACTIVE; promoção exige decisão humana explícita owner-only nessa versão. Rastrear essa distinção para evitar que um erro do modelo se propague como regra confiável.

<a id="c08"></a>

## C08. Estados, retomada, versões e documentos repetidos

### Máquina de estados

| Estado atual | Evento válido | Próximo estado / efeito |
|---|---|---|
| RECEIVED | Extração concluída | EXTRACTED; snapshot persistido |
| EXTRACTED | Validação falha corrigível | VALIDATION_REVIEW |
| EXTRACTED | Validação válida, resolução incompleta | RESOLUTION_REVIEW |
| EXTRACTED/RESOLUTION_REVIEW | Todas as decisões elegíveis | READY; plano versionado |
| VALIDATION_REVIEW | Correção válida | EXTRACTED, invalidar decisões e agendar resolução |
| RESOLUTION_REVIEW | Decisão humana válida | RESOLUTION_REVIEW ou READY se última pendência |
| READY | Commit atômico autorizado | APPLIED |
| READY | Versão/catálogo/permissão não válida | RESOLUTION_REVIEW com motivo; nenhum saldo |
| Qualquer estado pré-aplicação | Erro técnico recuperável | FAILED_RETRYABLE com `resumeStage` |
| FAILED_RETRYABLE | Retry autorizado | Retomar estágio preservando snapshots válidos |
| Estado pré-aplicação | Recusa definitiva autorizada | REJECTED |
| APPLIED | Estorno permitido | Continua APPLIED + `reversedAt`; movimentos compensatórios |

APPLIED e REJECTED são terminais para extração/aplicação. `DEFER` mantém revisão, grava motivo e não agenda IA automaticamente. Perda de evidência não apaga estado histórico: issue `EVIDENCE_UNAVAILABLE` bloqueia revisão/aplicação dependente da fonte. Se falha no commit por banco sem informação do resultado, consultar receipt/ProcessedInvoice antes de repetir.

`receipt.version` incrementa em toda mutação de domínio; `documentRevision` somente em correção/reextração. `lineRevision` muda com seus campos. Decisão humana exige as versões atuais e não invalida decisões independentes de outras linhas; alteração de cabeçalho/completude invalida todas. Plano contém ponteiros exatos, nunca “usar decisão mais recente” implicitamente.

### Consumidor local durável

Escolha definida: API aceita receipt/tentativa em transação e retorna 202; consumidor na mesma aplicação busca QUEUED a cada 1 s, com concorrência 1. Claim curto `FOR UPDATE SKIP LOCKED` altera para RUNNING com UUID `leaseToken`, `leaseUntil=DB now()+30s` e deadline absoluto `DB now()+120s`. Heartbeat a cada 10 s, condicionado a token e estado. Leitura de relógio de lease usa banco, não relógio do cliente.

Resultado só é persistido se token, lease e `expectedRevision` continuarem válidos. Correção/rejeição incrementa versão e invalida claim; subprocesso é cancelado quando possível, mas fencing é a proteção final. Boot marca RUNNING expirado como FAILED_RETRYABLE; **não** refaz chamada externa automaticamente. Usuário autorizado pode retomar; estágios já salvos e válidos são reutilizados.

READY é retomável no boot sem nova inferência, mas aplicação reautoriza principal registrado e flags. Credencial JWT não é armazenada no job. Se conta/permissão foi revogada, revisão para owner. Shutdown para novos claims, tenta drenar até prazo existente e encerra filhos; não aumenta timeout indefinidamente.

### Reenvio e deduplicação

- Mesmo comando/hash: replay do receipt, sem nova tentativa.
- Hash idêntico no mesmo estoque: reutilizar receipt existente, mas reautorizar; não compartilhar evidência/cache entre tenants.
- Hash diferente, mesma chave fiscal no mesmo estoque: comparar hash canônico dos campos de negócio de C02, excluindo proveniência/layout. Se igual, vincular asset ao receipt; se diferente, `DUPLICATE_CONTENT_CONFLICT`, sem substituir valores nem estoque.
- Mesma chave já aplicada: replay apenas se puder identificar receipt autorizado equivalente; caso contrário, conflito genérico de duplicidade, sem revelar outro estoque/empresa.
- Correção de chave que poderia colidir é nova submissão validada, não editar unique de receipt aplicado.
- Hash canônico não permite evitar a extração de arquivo novo; apenas a chave fiscal impede duplicação entre formatos diferentes.

<a id="c09"></a>

## C09. Transação, custeio, estorno e corte

### Ordem de locks e commit

Usar transação curta no PostgreSQL; ordem única para todos os escritores v2: `CatalogScope(company)` → `StockPipeline(stock)` → `DocumentReceipt(receipt)` → usuário → empresa → colaboração → permissão de estoque → produtos/aliases e saldos. Ordenar IDs dentro de cada grupo. Adquirir locks das linhas de autorização antes de validar existência, titularidade e permissões; mantê-los até commit. Reautorização valida `authVersion` atual para comandos HTTP e existência/permissão atual do principal para runner.

Operações administrativas que alterem/excluam usuário, owner, colaboração ou permissão devem adquirir os mesmos locks de autorização nessa ordem, sem depois adquirir locks anteriores do protocolo. Se precisarem de locks anteriores, devem começar por eles. Revogação confirmada antes da aplicação bloqueia o commit; se aplicação já detém os locks, ela termina antes da revogação. Testar ambas as ordens. Não habilitar aplicação v2 enquanto houver caminho de revogação incompatível; restringir silenciosamente a owner não substitui esse requisito.

Lock de CatalogScope serializa criação/mudança de identidades no pequeno catálogo. Todo escritor de catálogo incrementa `revision` sob esse lock; alteração só de saldo não incrementa revision de catálogo. Não chamar Gemini dentro de lock.

Algoritmo de aplicação:

1. Verificar estado READY, modo V2, flags, principal autorizado e versão/hash do plano.
2. Conferir revisões de documento/linhas/decisões, catálogo, aliases e produtos. Catálogo mudou: abortar commit e agendar reavaliação fora da transação, sem tentar “corrigir” com IA sob lock.
3. Reexecutar vetos de identidade/unidade e busca final de colisão de drafts sob lock. Agrupar drafts com assinatura completa igual. Caso novo conflito apareça, revisão; não associar automaticamente ao vencedor sem decisão válida.
4. Inserir `ProcessedInvoice` na barreira global; conflito não altera saldo.
5. Criar drafts aprovados, vínculo de visibilidade no estoque e saldos ausentes. Não promover alias automático.
6. Para cada linha em `sourceOrdinal` crescente, inserir movimento ENTRY único e atualizar saldo/custo, com snapshots antes/depois calculados sob lock.
7. Inserir `AuditLog` de aplicação com plano, decisões e movimentos; inserir auditoria de novos produtos. Escrita obrigatória dentro da mesma transação, usando o client transacional.
8. Marcar APPLIED, salvar resposta do comando interno e confirmar. Telemetria é posterior/best-effort.

No conflito/rollback, nenhuma dessas escritas sobrevive. Erro de estado que requer revisão é registrado por transação curta **posterior**, sem alegar que foi persistido dentro da transação abortada. Deadlock/serialização podem repetir no máximo duas vezes se o deadline permitir; resultado desconhecido é consultado antes de repetir.

Locks explícitos e ordem consistente são mecanismos do banco, não garantias do ORM. [PostgreSQL — locks explícitos](https://www.postgresql.org/docs/current/explicit-locking.html).

### Custeio compatível v1

Manter algoritmo atual para entradas suportadas, agora em Decimal end-to-end:

`Qnovo = Qanterior + q`; `Cnovo = round((Qanterior × Canterior + q × preço)/Qnovo, 2)`; `Vnovo = round(Qnovo × Cnovo, 2)`.

Se saldo anterior zero, `Cnovo=round(preço,2)`. Persistir também `round(q×preço,2)` como valor documental do movimento; a diferença entre delta contábil e valor documental decorrente de arredondamento fica registrada, não escondida. Ordem das linhas é fixa para reproduzir o cálculo legado. Faixa excedida recusa a nota integralmente.

Exemplo obrigatório: saldo 10 UN a 2,00; entrada 5 UN a 4,00 → 15 UN, custo médio 2,67 e total 40,05, valor documental de entrada 20,00. Este comportamento conserva a política legada e expõe a diferença de 0,05. Não alegar conservação exata de valor nesse algoritmo. Troca para valor acumulado com mais precisão é decisão contábil futura, não parte implícita do refinamento.

### Estorno mínimo seguro

Permitido owner-only, uma vez por nota, somente se **nenhum** produto afetado tiver movimento posterior aos ENTRY dessa nota. Verificar `lastMovementId` e sequência dos movimentos de cada produto sob os mesmos locks. Se houve entrada/estorno posterior, retornar 409 `REVERSAL_NOT_LAST`; não recomputar toda a história nem subtrair custo médio atual.

Para cada produto, restaurar quantidade/custo/valor do snapshot anterior à primeira linha da nota e criar REVERSALs vinculados às entradas, na ordem inversa. Preservar produtos criados (saldo zero, histórico intacto), ProcessedInvoice e chave fiscal. Incrementar versões e auditar; `reversedAt` marca resultado. Repetição idêntica retorna sucesso anterior. Não editar/deletar movimentos originais.

### Migração definida

Migration 1: adicionar schema/constraints, manter legado. Migration/backfill 2: criar CatalogScope/StockPipeline LEGACY e mapear cada Product individualmente, preservar valores e criar OPENING auditado por origem legada. Origem conhecida pode gerar alias INACTIVE; sem prova de identidade completa, não ACTIVE. Não preencher marca/modelo a partir de palpite.

Corte por estoque exige ausência de sugestão PENDING legada ou migração explícita testada dessas pendências; escolha padrão do piloto: **concluir/arquivar sessão antiga e criar nova sessão V2**, preservando histórico. Para migrar saldo existente, congelar escritor por lock de StockPipeline, reconciliar e mudar modo na mesma operação controlada. Endpoints legados passam a verificar mode **dentro** da transação; checagem só no controller é insuficiente.

Conciliação: contagem de links, soma de quantidade por unidade, custo/valor por produto, saldos de abertura e chaves já processadas. Falha impede corte. Antes de nova escrita, retorno é mode LEGACY; depois de nova escrita, bloquear reversão de mode e exigir versão compatível/retorno ensaiado, nunca um rollback cego de binário.

<a id="c10"></a>

## C10. Ledger e falhas externas

Estado de `AiUsageAttempt`: `RESERVED`, `DISPATCHED`, `SETTLED`, `CANCELLED_BEFORE_DISPATCH`. `usageState`: `UNKNOWN` ou `KNOWN`. Reservar tentativa + incrementos global/usuário numa transação; recusa desfaz tudo. Período UTC da reserva permanece fixo mesmo se resposta chegar no dia seguinte.

Marcar DISPATCHED imediatamente antes de tocar o SDK. Crash entre esse registro e chamada pode consumir uma unidade conservadora de cota, mas não implica cobrança confirmada. Cancelar antes de DISPATCHED libera reserva uma vez. Após DISPATCHED, resultado sem usage continua UNKNOWN, não token zero confirmado.

Reconciliação usa update condicional da tentativa e do ledger na mesma transação: reservedRequests −1, spentRequests +1 somente na primeira passagem para SETTLED. Tokens/custo conhecidos adicionados uma vez; se chegarem depois, aplicar somente delta de UNKNOWN→KNOWN, sem novo incremento de requisição. Não somar estimativa de custo como cobrança real. Flags de quota e dados históricos não são redefinidos silenciosamente.

Timeout/5xx: máximo de duas tentativas por operação, backoff atual, somente se houver deadline/cota. `429`: zero retry automático. Cada tentativa externa tem ID/reserva próprios. Retries explícitos do usuário respeitam rate limit e não reaplicam decisões já válidas. Prompts/documentos não são gravados em logs de operação; snapshot mínimo necessário fica na evidência autorizada.

<a id="c11"></a>

## C11. Interface e avaliação reproduzível

UI consulta receipt a cada 2 s enquanto ativo; backoff até 10 s após erros temporários; para ao desmontar/sair. 401 encerra sessão, 404 mostra indisponível sem revelar motivo, 409 de versão recarrega e solicita rever alterações. Não reenviar automaticamente comando de decisão com nova chave após timeout: consultar/repetir a mesma chave.

Estados visíveis: “Recebido”, “Processando”, “Corrigir leitura”, “Revisar produto”, “Pronto para aplicar”, “Aplicado”, “Recusado”; `reversedAt` mostra “Entrada estornada”. READY com flag desligada informa espera operacional, não pede confirmação comercial. Evidência pode ser exibida via imagem renderizada autorizada; original XML/PDF pode ser baixado como attachment. Não incorporar HTML/XML bruto executável.

Revisão separa dados da nota, candidato completo e conflitos. `CREATE` humano é ação explícita. `DEFER` não cria nada. Falta de evidência ou unidade incompatível desabilita ação e explica o requisito; backend continua sendo autoridade. Correções preservam rastro e não atualizam nome canônico do catálogo automaticamente.

Manifesto de corpus: `version`, `logicalInvoiceId`, `assetPaths/hashes`, `split`, `category`, `catalogSnapshotId/hash`, `expectedFields`, `expectedOutcome`, `expectedProductId?`, `expectedIssues`, `sourceEvidence`. IDs lógicos sintéticos não são usados como bypass na aplicação. Proposta concreta: 25 notas lógicas e 150 linhas, split 15/5/5; múltiplos formatos da mesma nota permanecem juntos. Pode haver mais arquivos que notas.

Runner: `--mode offline|replay|live`, `--manifest`, `--output`, `--max-calls` obrigatório em live. Offline não instancia cliente Gemini. Replay verifica hashes de prompt/política/catalog snapshot; não reaproveita resposta incompatível. Live usa somente projeto gratuito verificado, não ativa billing nem altera modelo. Exportar contagens brutas, denominadores, erros por exemplo e métricas; denominador zero produz `N/A`, não 100%.

Aceite do corpus reservado do piloto: zero associação/cadastro incorreto **observado**, zero linha omitida/duplicada aceita, ambiguidades deliberadas encaminhadas, e ao menos dois exemplos distintos por caminho de regra, MATCH por Gemini, CREATE elegível e revisão. Pelo menos um MATCH e um CREATE por Gemini devem ter execução live válida para declarar esse caminho demonstrado com IA real. Se cota/modelo bloquear, marcar esse aceite pendente; integração com replay pode estar concluída separadamente.

Corrigir política após falhar no teste exige novo conjunto reservado/versionado; não apagar o caso difícil. Estimar cobertura e recall, mas não exigir meta comercial de 0,1% com 150 linhas. Repetições da mesma resposta não contam como observações independentes.

<a id="c12"></a>

## C12. Especificação de execução e aceite das 33 tarefas

Cada linha abaixo complementa **Trabalho/Aceite** do roadmap. `T-*` identifica cenário a implementar, não teste já existente. Arquivos afetados seguem C01 e repositórios atuais citados no diagnóstico.

| Tarefa | Sequência de implementação fechada | Critério/teste verificável |
|---|---|---|
| NP-00.1 | Registrar SHA/status; executar scripts existentes contra banco efêmero; guardar comandos, exit codes e limitações em NP-00 | T-001: confirmar cenário legado 10→12→15 e rejeição sem mudar candidato; baseline não usa DATABASE_URL publicado |
| NP-00.2 | Registrar policy `stationery-v1`, perfil fiscal/custeio C06/C09 e limites C05 em manifesto; não escolher threshold de LLM | T-002: UN/UND normalizam; CX/UN bloqueia; preço 1,2345 preservado mas aplicação fora do recorte |
| NP-00.3 | Verificar modelo/cota grátis; fixar versões/config; manter fake e flags off enquanto não houver evidência live | T-003: modelo indisponível não troca automaticamente, não cobra e não bloqueia execução offline |
| NP-00.4 | Gerar manifesto C11 com 25 notas/150 linhas; revisar rótulos; dividir por nota/família antes de testes | T-004: nenhum logicalInvoiceId ou variante de arquivo cruza splits; caminhos esperados presentes no holdout |
| NP-01.1 | Criar tipos/schemas C02; portas de extração/resolução; adapter legado isolado; composição manual | T-005: código `000123` e preço `1.2300` mantidos no bruto; expoente/NaN/tenant extra recusados |
| NP-01.2 | Remover tradução no v2 de baixa confiança/lista vazia para CREATE; mapear motivos explicitamente | T-006: `no_match` legado não satisfaz `distinct`; zero produto/movimento criado |
| NP-01.3 | Adicionar flags C01 e mode persistido; API v2 não altera contratos legados | T-007: mode V2 com flags off recusa writer legado; desligar flag não reabre esse escritor |
| NP-02.1 | Migrations receipt/revisões/linhas C03; CAS em version; gravação de snapshot transacional | T-008: falha na segunda linha reverte revisão inteira; corrigir linha incrementa revisão e invalida decisão antiga |
| NP-02.2 | Storage privado, hash, limites/índice; evidence endpoint; reenvio C08; limpeza só de órfãos sem referências | T-009: `../` nunca vira path; outro usuário recebe 404; arquivo sumido retorna 409 e bloqueia aplicar/revisar |
| NP-02.3 | Consumer C08 com QUEUED persistido, claim/heartbeat/fencing, shutdown e retry explícito | T-010: processo A perde lease; B conclui nova tentativa; resposta tardia A não altera receipt nem aplica |
| NP-02.4 | Rotas C04, auth pré-multipart, commands C03, GET paginado e capabilities | T-011: upload não autorizado não cria arquivo; retry com mesma chave/hash retorna mesmo receipt, sem job novo |
| NP-03.1 | SAX estrito → limites → XSD local → mapeamento C05 → validação C06 | T-012: XXE, duas NFe, namespace incorreto e schema remoto falham sem rede; XML homologado extrai todos os nItem |
| NP-03.2 | Tokens/geometria PDF.js; parser por layout C05; detectar incompletude; fallback único por página | T-013: descrição em duas linhas não cria item extra; cabeçalho repetido não vira produto; coluna solta exige revisão |
| NP-03.3 | Rasterização limitada, spawn Tesseract TSV, tokens/bbox/score; child deadline/kill; capability off onde não há contenção necessária | T-014: imagem >20 MP recusada; OCR com score crítico 84 exige revisão; texto/OCR divergentes não autoaplicam |
| NP-03.4 | Validador comum de campos/totais/perfil, sem dependência do engine; issues tipadas | T-015: total bate mas sobra linha não interpretada → revisão; frete não zero → fora do perfil, não aceite humano cego |
| NP-04.1 | CatalogScope/produto/visibilidade/saldo/link; backfill um-a-um e abertura; não cortar writer | T-016: dois legados homônimos continuam dois produtos; código de fornecedor não é unique de catálogo |
| NP-04.2 | Normalizador C07; aliases com unique parcial/vigência; endpoints owner-only e revision de catálogo | T-017: origem desconhecida não cria ACTIVE; mesmo código com packCount conflitante não reutiliza alias |
| NP-04.3 | Busca C07, snapshot/revision/truncamento, busca complementar até 500; EXPLAIN no adapter indexado | T-018: candidato verdadeiro na posição 16 impede CREATE; candidato oculto nunca é enviado ao Gemini |
| NP-05.1 | Regras na ordem C07; identidade exata + guardas sem chamada; demais ao adapter | T-019: alias válido resolve com spy Gemini=0; alias/GTIN com alvos diferentes vai a conflito |
| NP-05.2 | Schema estrito de ModelResolution; snapshot autorizado; validar IDs/evidências; não persistir por SDK | T-020: Gemini escolhe ID externo ou cita evidência inexistente → unavailable; zero produto/movimento |
| NP-05.3 | Política pura MATCH/CREATE/REVIEW; flags e manifest hash; revalidar comparações; draft agrupado | T-021: mesmo modelo/cor/medida/pack e candidato único permite MATCH com flag; pack diferente ou UNKNOWN impede; duas linhas iguais compartilham draft |
| NP-05.4 | AiUsageAttempt + agregados sob transação; reconciliação CAS e UNKNOWN; deadline/retries | T-022: duas reconciliações geram spentRequests +1; timeout não confirma zero tokens; 429 não repete |
| NP-06.1 | Decisões append-only + ponteiro corrente + plano com hashes/revisões; complete-all antes de READY | T-023: uma linha pendente mantém zero movimentos; revisão de cabeçalho invalida plano de todas as linhas |
| NP-06.2 | Commit C09 com locks, reautorização, unique fiscal/movimento, saldos e auditoria no tx client | T-024: 10×2 +5×4 → 15/2,67/40,05; falhar AuditLog restaura saldo anterior e não consome chave fiscal |
| NP-06.3 | Command único, payload canônico, CAS e replay autorizado; READY agenda apply | T-025: duas decisões concorrentes com versão 8 → uma aceita e outra stale; retry vencedor retorna body original |
| NP-06.4 | Reversal last-only C09; writer mode dentro da transação; não apagar chave nem movimentos | T-026: estornar último recebimento restaura snapshot; entrada posterior retorna REVERSAL_NOT_LAST sem mutação |
| NP-07.1 | Tipos v2/decimais strings, polling C11, recuperação de receipt e command; flags/capabilities na UI | T-027: timeout do POST não dispara novo comando; login recupera receipt; caminho automático não exige clique |
| NP-07.2 | Fonte/diff/atributos; actions MATCH/CREATE/DEFER; PATCH com version; detalhes autorizados do candidato | T-028: candidato fora da página de estoque é visível por endpoint autorizado; reject/defer não cria produto |
| NP-07.3 | Labels de autoria, demo v2 e reinício não destrutivo; roteiro dos caminhos e erros | T-029: UI identifica rule/AI/human; conteúdo `<script>` aparece como texto; nova sessão não apaga audit antigo |
| NP-08.1 | Runner C11, versão congelada, offline/replay/live separados; publicar erros e denominadores | T-030: dataset sem decisões automáticas falha gate de demonstração; fake não satisfaz evidência live |
| NP-08.2 | Ensaiar expand/backfill/conciliar/corte C09; resolver pendência legada antes; rollback compatível | T-031: corte com PENDING legado é recusado; saldo de abertura igual legado; writer concorrente antigo não passa |
| NP-08.3 | Runtime deps/binários/limites, CI e runbook; readiness por capability; validar local e medir hosted | T-032: ausência Tesseract desabilita OCR com erro explícito, não quebra XML; sem billing/serviço pago no fluxo |
| NP-08.4 | Atualizar docs, guia, diagrama, resultados e lista de capacidades; status real por marco | T-033: guia reproduzível em ambiente novo; claims distinguem implementado/mock/live/local/hospedado |

### Casos transacionais adicionais obrigatórios

- T-034: XML e imagem da mesma nota em concorrência → uma aplicação, mesmo com dois hashes.
- T-035: notas distintas criam simultaneamente o mesmo produto completo → um plano precisa reavaliar após revision do catálogo; não dois cadastros automáticos sem guarda.
- T-036: revogação confirmada antes de a aplicação adquirir os locks de autorização → nenhum movimento; na ordem inversa, revogação aguarda commit e bloqueia a próxima aplicação. Autorizar antes da chamada externa não basta.
- T-037: dois retries do mesmo comando de estorno → uma sequência de REVERSALs; chave fiscal original preservada.
- T-038: falha de telemetria após commit → APPLIED permanece; falha de auditoria dentro dele → rollback.
- T-039: linha 1/2 resolvidas automaticamente, linha 3 DEFER → nenhum saldo; resolver linha 3 produz três entradas numa transação.
- T-040: worker morre depois do commit antes do ACK → consulta detecta APPLIED; não faz nova chamada nem nova movimentação.

Não escrever testes que só repetem internals: esses cenários devem observar contratos HTTP, estados e efeito real no banco quando envolverem transação/constraints. Testes unitários do comparador podem usar tabelas puras; testes de confiança não precisam chamar provedor pago.

<a id="c13"></a>

## C13. Pontos que continuam condicionais, com saída definida

| Dependência | O que já está especificado | O que falta e quando resolve |
|---|---|---|
| Modelo/cota Gemini | Um provider, sem fallback pago, sem troca silenciosa | NP-00.3 verifica disponibilidade; se precisar substituir modelo, decisão do responsável; restante usa fake |
| Pacote fiscal atual | Versão homologada por hash, XSD local, recusa de desconhecido | NP-03.1 seleciona pacote oficial compatível com fixtures e registra; não promete legislação completa |
| Binários/versões | SAX + xmllint, PDF.js/canvas, Tesseract por TSV, spawn sem shell | Fixar versões mantidas compatíveis com Node/OS e licenças no ensaio NP-03; advisory bloqueante exige alternativa documentada |
| Qualidade OCR/limites | Algoritmo e limites iniciais concretos em C05 | Benchmark NP-03/08 pode revisar valores; alteração versionada/retestada |
| Autonomia IA | Política C07 e gate C11, sem confiança autodeclarada | Habilitar somente após avaliação; se cobertura for zero, entrega incompleta, não relaxar vetos |
| Hospedagem grátis | Local completo é aceite; capacidade pública declarada | Medir contenção/recursos; desabilitar OCR público se não cumprir, sem contratar |
| Custeio mais amplo | Legado explícito e estorno last-only | Rateio, mais precisão ou reversão histórica são evolução fora da v1 |

Esses itens dependem de evidência externa ou de mudança de escopo; não são convites para escolher silenciosamente outra arquitetura. A especificação permite implementar e testar o restante sem esperar definição comercial que o piloto não requer.

**Critério de conclusão do refinamento documental:** todas as tarefas do roadmap ligadas a contratos, políticas e cenários concretos; nenhuma tarefa marcada implementada. A autorização para código continua pendente.
