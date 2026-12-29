# DocScan — proposta de novo escopo e arquitetura

Data da pesquisa: 2026-11-27. Estado: **fluxo de decisão definido pelo responsável; arquitetura detalhada proposta; implementação aguarda aprovação**.

Leitura complementar: [diagnóstico do código](reformulacao-diagnostico.md) e [avaliação e implementação incremental](reformulacao-plano.md).

Sequência executável do recorte gratuito: [roadmap detalhado de implementação do piloto](roadmap-implementacao-piloto.md). O fluxo está definido; o roadmap ainda não autoriza mudanças de código.

Contratos e critérios refinados: [especificação técnica do piloto](especificacao-tecnica-piloto.md). Seus detalhes fecham as alternativas técnicas do roadmap, sem autorizar implementação.

## Recorte vigente: piloto gratuito para portfólio

**Restrição informada pelo responsável em 2026-11-27:** continuar como piloto de portfólio, com ferramentas gratuitas e preferência por manter o Gemini já usado. Este recorte prevalece sobre as alternativas e ambições comerciais discutidas abaixo. A implementação continua pendente de aprovação.

- Manter a stack existente; XML com parser livre e PDF digital com PDF.js.
- Começar OCR com Tesseract local/CPU; comparar PaddleOCR somente se os erros justificarem. Software gratuito não garante capacidade de hospedagem gratuita: medir memória/CPU no ambiente disponível; processamento local é uma modalidade válida do piloto.
- Manter Gemini como único provedor de resolução assistida, dentro da cota gratuita, com regras/aliases antes da chamada. Serviços pagos de OCR, outros modelos, treinamento próprio e infraestrutura adicional paga ficam fora do plano executável.
- Usar documentos sintéticos e catálogo pequeno, com casos adversariais rotulados. A qualidade demonstrada deve ser limitada a esse conjunto, sem alegar validação comercial.
- Demonstrar decisão automática por regras e por Gemini quando elegível, com revisão humana nas exceções. Corpus comercial amplo, comprovação estatística de risco comercial, storage comercial e worker independente não são requisitos de conclusão do portfólio. Evidência sintética local com limpeza definida pode atender à revisão da demo; persistência após reinício deve ser declarada conforme a hospedagem efetiva.
- Sem cobrança contratada: usar somente recursos gratuitos, sem fallback pago. Cota esgotada interrompe novas inferências e conserva a possibilidade de revisão; não é sinal de produto novo. Não presumir cota numérica da conta sem verificá-la.

**Limitação externa ao requisito de modelo:** o código usa `gemini-2.5-flash`. A documentação oficial consultada nesta atualização informa depreciação, acesso restrito a usuários existentes até 01/12/2026 e redirecionamento automático das chamadas para `gemini-3.5-flash-lite` nessa data. Portanto, manter o mesmo identificador não garante manter o mesmo modelo. Nenhuma substituição foi autorizada ou implementada; disponibilidade e elegibilidade gratuita da conta precisam ser verificadas antes da próxima execução. [Estado oficial do Gemini 2.5 Flash](https://aistudio.google.com/docs/models/gemini-2.5-flash), [preços](https://aistudio.google.com/docs/pricing), [limites por projeto](https://aistudio.google.com/docs/rate-limits).

As comparações com cloud OCR e modelos alternativos nas seções seguintes ficam como pesquisa de referência, não dependências nem tarefas obrigatórias do piloto.

### Fluxo definitivo de decisão

Decisão de escopo confirmada pelo responsável nesta conversa: **regras determinísticas → Gemini para casos não resolvidos → decisão automática se elegível → revisão humana se continuar inconclusivo**. Este fluxo substitui a proposta anterior de confirmação humana obrigatória para toda recomendação nova do modelo.

1. Extração e validação produzem os dados de entrada. Falta de campos críticos ou documento inválido vai para correção/reenvio; o Gemini não deve inventar a informação faltante.
2. Regras e vínculos confiáveis resolvem automaticamente os casos conhecidos, desde que não haja conflito de atributos.
3. Casos de identidade ainda não resolvidos, mas com dados utilizáveis, vão ao Gemini com candidatos autorizados e evidências.
4. Conclusões que atendam à política avaliada de associação ou cadastro são aceitas automaticamente, sem confirmação humana rotineira. A aplicação executa a escrita sob suas guardas transacionais.
5. Ambiguidade, informação insuficiente, contradição ou reprovação pelos critérios de automação exigem revisão humana antes da aplicação. Aprovação humana não dispensa validação, autorização ou compatibilidade de unidade.

“Segurança” significa elegibilidade verificada pela aplicação e avaliada em exemplos rotulados, não confiança autodeclarada do Gemini. A política de novo cadastro exige também busca de duplicatas e atributos mínimos; rejeitar os candidatos oferecidos não basta. Falha técnica continua separada: retentativa limitada ou revisão, nunca cadastro automático.

O fluxo definitivo não aprova automaticamente os detalhes restantes da arquitetura nem autoriza implementação. Avaliação em modo de observação é etapa de desenvolvimento antes da ativação, não o comportamento final pretendido do piloto. Decisões automáticas não se tornam aliases confiáveis por simples repetição: sua reutilização exige política própria, proveniência e revalidação de conflitos.

## 1. Recomendação central

Transformar o DocScan em um sistema de **recebimento documental e resolução auditável de produtos**, com extração especializada e automação seletiva. Priorizar XML da NF-e, depois texto nativo de PDF, depois OCR. Resolver identidades por identificadores e vínculos aprovados antes de recorrer a modelos. Usar IA para comparar evidências ambíguas, com possibilidade explícita de abstenção; regras do domínio autorizam a aplicação.

Manter Node.js/TypeScript, Express, React, PostgreSQL e Prisma. Não há evidência que justifique reescrever a aplicação em Python, trocar ORM, introduzir agentes autônomos, Kafka, Kubernetes, CQRS ou banco vetorial. Python passa a fazer sentido apenas se um motor local de OCR vencer a avaliação e exigir esse runtime.

Três correções à premissa inicial:

- O primeiro recurso deve ser o **documento estruturado**, quando disponível, e não OCR. O XML contém campos que o DANFE pode abreviar ou omitir; o ganho esperado é eliminar uma etapa sujeita a erro, não apenas trocar de modelo.
- OCR especializado também pode usar redes neurais. A distinção útil é entre extração com evidência verificável e geração livre, não entre “com IA” e “sem IA”.
- IA não precisa atuar em toda resolução. Um alias previamente aprovado, com atributos compatíveis, pode dispensar nova inferência; incerteza não deve ser convertida em cadastro por conveniência.

Essas são recomendações de arquitetura. Ainda não há medição que prove qual extrator ou modelo tem menor custo total no corpus do DocScan.

## 2. Escopo proposto

### Primeira entrega utilizável

Receber NF-e de aquisição de mercadorias, inicialmente modelo 55 e cenários explicitamente homologados, por XML enviado pelo usuário e DANFE em PDF/PNG/JPEG. Uma nota por documento; documentos com múltiplas notas devem ser recusados ou separados em revisão, nunca parcialmente interpretados sem aviso.

Entregar:

1. Identificação da fonte, extração de cabeçalho/linhas, validação e revisão de campos duvidosos.
2. Cadastro interno de produtos separado dos códigos dos fornecedores; atributos mínimos de identidade e apresentação comercial.
3. Resolução com três saídas de negócio: **associar existente**, **cadastrar novo quando elegível**, **revisão humana**. Propostas de cadastro que não cumpram os critérios automáticos permanecem pendentes; falha técnica tem estado próprio.
4. Revisão com fonte e candidatos, correção de leitura, justificativa e rastreabilidade.
5. Aplicação idempotente em estoque, após elegibilidade da nota e resolução de todas as linhas, com custo e auditoria consistentes.
6. Reutilização controlada de vínculos aprovados e medição contínua de qualidade, custo e esforço humano.

O piloto deve demonstrar automação tanto por regras quanto por decisão do Gemini validada pela aplicação. Observação e avaliação precedem a ativação por categoria; a revisão humana fica reservada aos casos não elegíveis. Associação e criação de cadastro têm critérios distintos. A evidência sintética permite demonstrar esse funcionamento, sem sustentar promessa de precisão comercial.

### Fora do recorte inicial

Emissão fiscal, escrituração tributária, substituição de ERP, busca automática na SEFAZ com certificados, catálogo global compartilhado entre clientes, NFS-e, CT-e, NFC-e, devoluções/complementos/ajustes automáticos, rateio complexo de recebimentos entre estoques, inventário completo, treinamento de modelo próprio e conversões arbitrárias de unidades. Detectar casos fora do escopo e bloquear aplicação; não forçar uma nota de devolução no fluxo de entrada positiva.

Não prometer autenticidade fiscal por reconhecer XML, conferir DV ou ler um protocolo. Parsing, XSD, assinatura e situação fiscal são verificações distintas. A primeira entrega é assistência ao recebimento; estado de autenticidade deve ser explícito. Automação baseada em autenticidade exige posteriormente verificação apropriada, incluindo eventos relevantes, e não só presença de `protNFe`.

## 3. O significado de equivalência comercial

Definição operacional proposta: dois registros representam a **mesma unidade comercial controlada no catálogo da empresa**, com atributos discriminantes compatíveis. Um produto substituto ou de mesma categoria não é automaticamente o mesmo SKU.

| Evidência | Interpretação |
|---|---|
| Alias aprovado para fornecedor + código + apresentação | Sinal forte reutilizável; revalidar vigência, atributos e conflitos |
| GTIN válido e coincidente | Sinal forte; verificar nível de embalagem, qualidade da fonte e ausência de contradições |
| Marca, fabricante/modelo, variante, conteúdo e embalagem compatíveis | Evidência de identidade; campos obrigatórios dependem da categoria |
| Descrição parecida, NCM igual, preço próximo | Recuperação/priorização; insuficientes para autorizar associação |
| Marca/modelo/voltagem/conteúdo conflitantes | Veto quando atributo discrimina identidade naquela categoria |
| Atributo ausente | Desconhecido; não representa igualdade nem incompatibilidade |
| Unidade diferente com fator cadastrado e validado | Mesma identidade pode ter outra apresentação; conversão é decisão separada |

Exemplos de política:

- “LEITE INTEGRAL MARCA A 1L” e “LEITE INT A 1000ML”, ambos de mesma apresentação: possível equivalência com atributos confirmados.
- Leite integral versus desnatado, 900 ml versus 1 l, peça 127 V versus 220 V: produtos distintos apesar da proximidade textual.
- Caixa com 12 unidades de 1 l versus uma unidade de 1 l: não somar `2 CX` como `2 UN`; só converter para `24 UN` com vínculo de apresentação e fator aprovado. Não confundir normalização de volume com quantidade recebida.
- Parafuso “10 mm” versus “20 mm”, embalagem com 10 versus 100 peças: números devem ser preservados e comparados.
- Mesmo código `123` de fornecedores diferentes: aliases distintos. Mesmo fornecedor reutilizando código com atributos conflitantes: revisão, mesmo que exista vínculo antigo.

As regras da GS1 exigem novos GTINs em mudanças relevantes de conteúdo e quantidade por embalagem. Isso fundamenta tratar esses atributos como discriminantes, sem presumir que todo catálogo possui GTIN correto. [GS1 — GTIN Management Standard](https://ref.gs1.org/standards/gtin-management/1.1.0/).

## 4. Pipeline recomendado

```mermaid
flowchart TD
    A[Upload autenticado e autorizado] --> B[Recebimento privado, hash e limites]
    B --> C{Fonte}
    C -->|XML| D[Parsing e validação por versão]
    C -->|PDF digital| E[Texto e coordenadas]
    C -->|Imagem ou página sem texto útil| F[OCR especializado]
    E --> G[Parsing de layout e linhas]
    F --> G
    D --> H[Documento normalizado e evidências]
    G --> H
    H --> I{Campos e nota elegíveis?}
    I -->|Não| J[Revisar extração ou recusar]
    I -->|Sim| K[Aliases e identificadores]
    K --> L{Regras resolvem com segurança?}
    L -->|Sim| N[Decisão automática validada]
    L -->|Não| M[Recuperar candidatos e consultar Gemini]
    M --> Q{Conclusão passa nos critérios?}
    Q -->|Sim| N
    Q -->|Não| R[Revisão humana obrigatória]
    R --> S[Corrigir ou decidir e revalidar]
    S --> O[Plano completo de recebimento]
    N --> O
    O --> P[Commit: decisões, movimentos, saldo e auditoria]
```

### 4.1 Ingestão e extração

**XML:** preservar namespaces, ordem/identidade das linhas, códigos e decimais como strings. Validar estrutura e mapear campos conhecidos por versão. Rejeitar DTD, entidades externas, referências remotas e documentos excessivamente profundos/grandes; nunca buscar schemas pela URL recebida. XSD homologado fica local e versionado. XML malformado não deve cair silenciosamente em OCR ou LLM.

O MOC fornece campos distintos de produto, código, GTIN comercial/tributável, unidade/quantidade comercial e tributável, valores e número da linha. Preservar essas distinções: `cProd` não é sinônimo de GTIN; `uCom/qCom` não devem ser trocados por `uTrib/qTrib`. O documento de 2020 é referência de base, não pacote fiscal atualizado: selecionar e registrar schemas e Notas Técnicas aplicáveis antes de homologar documentos atuais. [Portal NF-e — MOC 7.0, Anexo I](https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?AspxAutoDetectCookieSupport=1&conteudo=J+I+v4eN00E%3D).

**PDF digital:** PDF.js para texto e coordenadas; verificar cobertura útil por página, estrutura da tabela e completude. Texto presente não prova qualidade: fontes mal codificadas, ordem de leitura e camada OCR antiga podem exigir fallback. Parser por regiões/cabeçalhos/colunas, com poucos adaptadores versionados para layouts demonstrados; evitar uma coleção ilimitada de regex por fornecedor. [PDF.js](https://github.com/mozilla/pdf.js), [exemplos oficiais](https://mozilla.github.io/pdf.js/examples/).

**Imagem/PDF escaneado:** OCR com palavras, caixas, páginas e scores, seguido de reconstrução de linhas e validação. Corrigir orientação e escala sem degradar o original; limitar pixels após rasterização. Avaliar motores no mesmo corpus. OCR é percepção: confiança alta de caracteres não certifica quantidade ou identidade.

**Documento misto:** escolher por página/região e reconciliar linhas; proibir duplicação entre texto e OCR. Preservar referência estável da linha e da versão da extração. Se houver XML e DANFE da mesma nota, vincular ambos e explicitar divergências, sem combinar arbitrariamente os valores que “fecham a conta”.

**Falha de leitura:** pedir XML ou revisão/reenvio quando faltam campos críticos. Extração generativa pode permanecer como comparador experimental ou exceção assistida, se demonstrar ganho; nunca fallback automático oculto que muda o contrato de confiabilidade.

### 4.2 Contrato normalizado

`InvoiceDocument` e `InvoiceLine` independentes de Gemini/OCR, com versões de schema e extração. Cabeçalho inclui identidade fiscal, emitente, destinatário, data, tipo/finalidade e componentes de total. Cada linha preserva ID/número original, descrição bruta, código de fornecedor, GTINs quando disponíveis, classificação fiscal, unidades/quantidades/preços/valores e atributos extraídos.

Todo campo crítico carrega valor bruto, valor normalizado, método, localização (`page+bbox` ou caminho XML), estado de validação e eventual correção humana. Dados ausentes são nulos com motivo; não são zero nem texto inventado. Quantidades e dinheiro usam Decimal/string nas fronteiras; precisão e arredondamento explícitos por campo. Não reduzir automaticamente preços fiscais à precisão atual de duas casas antes da reconciliação.

Conferir completude de linhas, duplicação, destinatário autorizado, chaves e identificadores, versão suportada, componentes de totais e limites. A aprovação de extração e a decisão de produto são registros diferentes. Nenhuma soma coerente comprova que a descrição ou a quantidade foi lida corretamente.

### 4.3 Recuperação e decisão

1. Consultar alias aprovado e identificadores exatos no escopo autorizado.
2. Extrair atributos com dicionários, normalização e parsers determinísticos; preservar diferenças numéricas e texto bruto.
3. Buscar candidatos com índices B-tree e `pg_trgm`, combinando código/GTIN, tokens e atributos. Não carregar catálogo inteiro. Indexação e filtros devem aplicar empresa/estoque antes de devolver resultados.
4. Executar regras de compatibilidade. Divergência discriminante impede autoassociação. Ausência de atributos críticos exige revisão.
5. Para casos restantes, fornecer ao modelo item estruturado e candidatos limitados, com evidências e campos ausentes. Retornar ID permitido ou abstenção, atributos comparados, contradições e motivo tipado. Nenhuma ferramenta, SQL, navegação ou permissão de escrita ao modelo.
6. Validar saída e aplicar política determinística, separada do provider. Pontuação textual autodeclarada não é probabilidade calibrada.

`pg_trgm` oferece índices GIN/GiST; GiST suporta busca dos mais próximos com ordenação por distância. Escolher índice pela consulta e por `EXPLAIN ANALYZE`, não instalar ambos por padrão. Não há equivalência comercial implícita nesse ranking. [PostgreSQL — pg_trgm](https://www.postgresql.org/docs/17/pgtrgm.html).

| Resultado interno | Saída de negócio | Efeito permitido |
|---|---|---|
| `equivalent` + guardas + evidência suficiente | Associar existente | Decisão automática na política habilitada; fora dela, revisão |
| `distinct` + extração suficiente + busca de duplicatas + atributos mínimos | Cadastrar novo quando elegível | Criação automática na política específica habilitada; fora dela, proposta pendente de revisão |
| `insufficient_evidence`, `ambiguous`, conflito ou busca inconclusiva | Revisão humana | Nenhum movimento |
| `unavailable`, timeout, quota, resposta inválida | Aguardando nova tentativa ou revisão | Nunca transformar em novo produto |
| Documento/linha inválido ou fora do escopo | Revisão de extração ou recusa | Nunca lançar estoque |

`distinct` em relação ao top-k não prova inexistência no catálogo. A recuperação deve ter recall medido e busca complementar antes de autorizar cadastro. Catálogo realmente vazio pode dispensar matching, mas não a validação do item nem os critérios próprios de criação automática.

Não propagar equivalência transitiva sem verificação: A≈B e B≈C não autorizam A=C. Não usar aprovação humana isolada como regra global. Um vínculo aprovado é local, versionado, revogável e condicionado aos atributos que o sustentaram.

## 5. Modelo de dados proposto

Modelo conceitual; não é migration pronta nem autorização para mudar schema.

| Entidade | Responsabilidade e restrições |
|---|---|
| `CatalogProduct` | Identidade interna por empresa; descrição canônica, marca/modelo/variante e atributos tipados. Sem saldo e sem código de fornecedor como identidade |
| `ProductPresentation` | Unidade comercial, conteúdo e embalagem; fator para unidade de estoque somente quando aprovado. Pode começar como campos/tabela simples conforme categorias |
| `SupplierProductAlias` | Empresa, fornecedor, código, apresentação/unidade de origem, produto alvo, evidência, versão e vigência. Apenas um vínculo ativo por identidade de origem; conflitos bloqueiam |
| `StockBalance` | Estoque + produto/apresentação, quantidade e valor contábil; atualização atômica |
| `DocumentReceipt` | Upload, hash, localização privada, autor, escopo, estado e retenção; não equivale a nota aplicada |
| `InvoiceDocument` / `InvoiceLine` | Identidade fiscal e snapshots versionados de cabeçalho/linhas com proveniência |
| `ResolutionDecision` | Linha e versão, candidatos e versões, evidências, regra/modelo/prompt, resultado, autor humano/sistema, revisão e supersessão |
| `InventoryMovement` | Entrada por linha de nota, produto, quantidade/unidade convertida e valor; unique de origem efetiva, sem edição destrutiva |
| `ProcessingAttempt` | Estágio, lease/tentativa, versões, erros, consumo e correlação; não decide saldo |

Catálogo por empresa evita replicar identidades por estoque. Contudo, colaboradores só podem receber candidatos de um escopo para o qual tenham permissão: acesso a um estoque não libera automaticamente dados de todos os estoques da empresa. Até existir permissão de catálogo, restringir busca aos produtos autorizados. Caches e fingerprints sempre incluem escopo e versões.

Manter original e normalizado; nome canônico não é sobrescrito pela descrição da nota. Aliases com origem desconhecida ficam inativos até saneamento. Rejeitar um candidato não cria produto, alias ou movimento como efeito colateral.

## 6. Consistência, idempotência e auditoria

### Unidade de aplicação

Recomendação para o novo fluxo: **nenhum saldo é alterado até todas as linhas estarem resolvidas e a nota validada**. O plano completo é aplicado numa única transação curta. Isso muda deliberadamente a experiência atual, em que itens diretos entram enquanto sugestões ficam pendentes, e exige aprovação do novo escopo.

O estado persistido de processamento não é entrada parcial em estoque. Estados sugeridos: `RECEIVED → EXTRACTED → VALIDATION_REVIEW/RESOLUTION_REVIEW → READY → APPLIED`; `FAILED_RETRYABLE` e `REJECTED` são explícitos. Falha técnica pode deixar evidências/job persistidos, mas nenhum saldo aplicado. Não manter transação aberta durante OCR ou modelo.

No commit: reautorizar, bloquear/validar versões das decisões e aliases, conferir a nota e seu plano, reservar identidade fiscal no mesmo mecanismo compartilhado com o legado, inserir movimentos únicos, atualizar saldos e gravar auditoria de domínio. Qualquer falha reverte o conjunto. Uma revisão obsoleta responde conflito e exige reavaliação.

### Identidades diferentes para problemas diferentes

- Hash do conteúdo: reaproveitar bytes/extração no mesmo escopo, com versão do pipeline; não prova identidade fiscal.
- Chave fiscal: impedir aplicação duplicada entre formatos/reenvios. Preservar a restrição global atual na transição; duplicata de outro escopo não expõe metadados.
- ID estável da linha: impedir duas movimentações da mesma origem. Revisão não cria nova “linha fiscal” para contornar unique.
- Chave do comando de decisão: mesma chave + payload retorna resultado já produzido; payload diferente gera conflito.
- ID da tentativa externa: reserva e reconciliação de uso uma vez; timeout com resultado desconhecido não prova ausência de cobrança.

Mudança futura para identidade fiscal por empresa/destinatário requer desenho específico e testes entre estoques. Não relaxar unique global apenas para facilitar fixtures. Documentos da demo permanecem sintéticos e reservados.

Movimentos e decisões são append-only na aplicação, com permissões de banco apropriadas. Correções após aplicação exigem operação compensatória auditada; reprocessamento de OCR/modelo só produz nova análise, nunca reaplica estoque. Não adotar event sourcing de todo o sistema: saldo continua materializado e transacional.

Auditoria obrigatória de domínio inclui ator, versão, evidência e resultado efetivo; leitura prévia do saldo fora da transação não é prova do estado anterior sob concorrência. Logs e métricas ficam fora dessa garantia. Outbox só é necessária se houver publicação externa de eventos; não adicioná-la para substituir uma escrita de auditoria que cabe na mesma transação.

## 7. Decisões tecnológicas e alternativas

| Componente | Recomendação | Fundamentação e condição |
|---|---|---|
| Aplicação | Manter TypeScript/Node/Express/React | Reaproveita contratos, segurança e testes; troca não melhora identidade ou OCR por si só |
| Banco | PostgreSQL/Prisma, SQL explícito nas operações críticas | Transações, constraints e conhecimento existente; `pg_trgm` atende primeira busca |
| XML | Adaptador TypeScript com parser mantido, inicialmente avaliar `sax` em modo estrito | Streaming permite limites durante leitura; não é validador XSD. Fixar versão, namespaces e testes adversariais antes de adoção |
| XML alternativo | `fast-xml-parser` só após revisão de versão/configuração e advisories | Conveniente, mas possui avisos oficiais de expansão de entidades; conveniência não elimina isolamento/limites |
| PDF nativo | PDF.js / `pdfjs-dist` em processo isolado | Ecossistema JS, texto/geometria; o `unpdf` já presente é devDependency, não prova um parser produtivo |
| OCR de referência | PaddleOCR PP-OCRv5 com modelo latino/português | Candidato local prioritário no benchmark, sem declarar vencedor; comparar CPU, memória, latência e tabelas |
| Layout complexo | PP-StructureV3 ou Docling, somente se necessário | Podem reduzir código de reconstrução; acrescentam modelos/dependências e não validam regras da NF-e |
| OCR baseline simples | Tesseract 5 + português | Local, Apache-2.0; testar como baseline e escolher se cumprir metas; não presumir reconstrução correta de tabelas |
| Serviço gerenciado | Comparar Google Document AI OCR/Invoice Parser e Azure Document Intelligence | Menor operação de modelos; custo externo, região, retenção e cobertura precisam de verificação contratual e benchmark |
| Matching inicial | Regras + aliases + PostgreSQL | Explicável, barato e suficiente para casos conhecidos |
| Matching ambíguo | Adaptador do Gemini existente como baseline textual; comparar classificador especializado | Reaproveitar integração sem fixar um modelo como vencedor; versão disponível e tarifa verificadas na implementação |
| Embeddings / cross-encoder | Adiar até medir falhas de recall/ranking | Similaridade semântica pode aproximar variantes erradas; só adotar com ganho medido sobre baseline |
| Jobs | Worker da mesma aplicação com estado durável em PostgreSQL, quando OCR entrar | Evita requisições longas e permite retomada sem Redis inicial; não é microserviço de domínio |

Fontes específicas: [`sax`](https://github.com/isaacs/sax-js); [advisories de fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser/security). `saxes` foi considerado, mas o repositório está arquivado: não é a opção recomendada para uma nova dependência. [Repositório saxes](https://github.com/lddubeau/saxes).

O PaddleOCR documenta reconhecimento multilíngue incluindo português; escolher explicitamente o modelo apropriado, sem assumir que o default atende português. Ganhos publicados em seus benchmarks não são resultados em DANFE do DocScan. [PP-OCRv5 multilíngue](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/algorithm/PP-OCRv5/PP-OCRv5_multi_languages.en.md), [PP-StructureV3](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/PP-StructureV3.en.md).

Docling é alternativa de conversão/layout, não mecanismo de identidade de produto. Não adotar pipeline generativo/VLM apenas porque pertence à mesma biblioteca; selecionar componentes necessários e revisar licenças dos pesos separadamente. [Docling](https://github.com/docling-project/docling). Tesseract é um motor de OCR que exige preparação e parsing próprios para o fluxo fiscal. [Tesseract](https://github.com/tesseract-ocr/tesseract).

Document AI lista português no Invoice Parser; Azure documenta modelo de invoice com extração de linhas e múltiplos idiomas. Isso não certifica cobertura dos campos fiscais brasileiros. Comparar OCR simples + parser próprio com extrator de invoice, incluindo campos omitidos. [Google — processadores](https://docs.cloud.google.com/document-ai/docs/processors-list), [Azure — invoice](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/invoice?view=doc-intel-4.0.0).

Textract foi considerado, mas a FAQ distingue reconhecimento de texto em português de processamento de invoices/receipts em inglês. Portanto, não é o primeiro candidato para `AnalyzeExpense` em DANFE; OCR/tabelas podem ser avaliados se houver infraestrutura AWS existente. [AWS — FAQ](https://aws.amazon.com/textract/faqs/).

Na pesquisa atual, Google também documenta Gemini Decision 1 para classificação/escolhas e probabilidades. É um candidato mais alinhado a classificação do que geração de explicação livre, mas a calibração anunciada pelo fornecedor não demonstra calibração nas categorias do DocScan. Avaliar disponibilidade, termos, versão e qualidade; não migrar o baseline por anúncio. [Gemini Decision 1](https://aistudio.google.com/docs/models/gemini-decision-1).

Se dados rotulados justificarem modelo local, comparar classificador simples de atributos e cross-encoder ajustado para equivalência, não apenas reranker de relevância textual. Isso exige conjunto de negativos difíceis, manutenção e nova operação; não pertence ao MVP. [Sentence Transformers — cross-encoders](https://sbert.net/docs/cross_encoder/usage/usage.html).

## 8. Segurança e operação

Preservar autenticação, revogação, isolamento, validação, rate limits, CSP da interface, redação de segredos, healthcheck, shutdown e CI. Acrescentar controles onde os novos componentes ampliam a superfície:

- Autorizar estoque/empresa antes de aceitar documento durável; o contrato novo pode colocar o recurso na URL para autorizar antes do multipart. Reautorizar decisões, downloads e aplicação.
- Processar XML/PDF/imagens em processo sem privilégios, com memória/CPU/tempo/páginas/pixels limitados, acesso mínimo a arquivos e rede negada salvo endpoints necessários. Não confiar somente em magic bytes.
- Armazenar originais e evidências em storage privado durável, criptografado, com acesso curto autorizado, retenção explícita e limpeza de órfãos. O disco efêmero da demo não sustenta revisão posterior. Hash sem original não permite reconstruir evidência.
- Não seguir QR codes/URLs/document links automaticamente. Entrada do documento e catálogo é dado não confiável. Saída do modelo não decide tenant, candidato autorizado, ferramenta ou escrita.
- Enviar ao modelo somente atributos necessários e candidatos autorizados; evitar documento completo, CNPJ, chave e dados pessoais quando não necessários ao matching. Retenção e cache privados por tenant.
- Guardar somente evidências/justificativas estruturadas necessárias, não raciocínio interno do modelo. Explicação livre não substitui referências verificáveis a atributos.
- Reservar consumo antes da chamada; cotas por usuário/empresa/global, páginas, tokens e concorrência. Limitar tentativas e tempo global, manter política conservadora para `429`, e permitir revisão humana com IA desligada.

Para dados reais, rever contrato, região, retenção e uso para treinamento. Os termos atuais de Gemini distinguem serviços pagos e não pagos; pago não significa retenção zero ou residência garantida. A demo sintética não autoriza envio de notas reais. [Termos oficiais Gemini](https://aistudio.google.com/docs/terms).

Worker: leases com expiração, heartbeat, limite de tentativas e token de versão para impedir commit de worker antigo. Reexecução é esperada; efeitos no banco são idempotentes. Provider externo pode cobrar novamente após timeout: rastrear tentativa e resultado desconhecido. Jobs não recebem credenciais do usuário; recebem IDs internos autorizados, com revalidação de permissões/política na aplicação. Se a permissão foi revogada, pausar para responsável autorizado.

Não implantar OCR pesado junto ao processo HTTP sem medição. Opção inicial de menor operação: adaptador gerenciado chamado pelo worker TypeScript. Opção local: processo/contêiner Python com API mínima ou stdin/stdout tipado; domínio, identidade e persistência continuam em TypeScript. Escolher **um** caminho de produção após benchmark. Fila PostgreSQL exige testes de leases e manutenção; usar biblioteca mantida pode ser preferível a construir scheduler genérico. Redis/BullMQ somente se carga e requisitos justificarem.

## 9. Custos e escolha econômica

O objetivo é menor custo por linha **corretamente resolvida**, incluindo revisão e incidentes, e não menor preço por página isolada.

`Custo mensal = infraestrutura + armazenamento + OCR/parsing + inferência + minutos de revisão × custo/minuto + manutenção operacional`.

Modelar separadamente notas XML, PDFs digitais e páginas escaneadas; número de itens que exigem modelo; reenvios; retries; taxa de revisão. Preço de modelo deve incluir entrada, saída e demais unidades cobradas. Mecanismo local tem custo fixo e de operação mesmo sem tarifa por chamada.

Exemplo aritmético ilustrativo, não orçamento nem benchmark: 1.000 notas com 2 páginas cada, todas enviadas ao Google Invoice Parser, custariam US$ 100 pela tarifa pública padrão de US$ 0,10 por documento de até 10 páginas. Não calcular US$ 20 multiplicando cegamente páginas por US$ 0,01: a cobrança tem blocos por documento. Se apenas 100 dessas notas precisarem do parser, seriam US$ 10 de parsing; CPU, storage, matching e revisão continuam fora dessa conta. Tarifas, moeda, impostos e descontos devem ser reconfirmados no momento da contratação. [Document AI — preços e exemplos](https://cloud.google.com/products/document-ai/pricing).

Não escolher self-host apenas para eliminar cobrança de API: para baixo volume, engenharia e disponibilidade podem dominar a conta. Não escolher cloud apenas pelo preço de OCR: retenção, precisão de linhas e revisão humana podem inverter o resultado. O [plano de avaliação](reformulacao-plano.md) define como decidir.

## 10. Decisão de fluxo vigente e detalhes ainda propostos

O fluxo regras → Gemini → automação elegível ou revisão humana está definido pelo responsável. Os demais detalhes abaixo continuam propostos; sua implementação exige aprovação específica.

1. Novo foco em recebimento e identidade, com XML prioritário e extração especializada.
2. Separação entre produto, apresentação, alias de fornecedor, evidência e saldo.
3. Fluxo definido: automação por regras e conclusões elegíveis do Gemini; abstenção e revisão humana nas exceções. Critérios e limiares concretos de associação/cadastro ainda devem ser avaliados.
4. Aplicação da nota completa após resolução, mantendo preparação/revisão duráveis sem alterar saldo.
5. Auditoria de domínio transacional e evidências privadas, com política de retenção a definir antes de dados reais.
6. Evolução na stack atual; escolha final de OCR/modelo após benchmark; automação estatística somente após os gates.

Volume, categorias prioritárias, disponibilidade de XML, orçamento, tempo de revisão e requisitos de dados reais ainda não foram informados. O plano começa por medi-los e usa valores propostos claramente identificados. Nenhuma contratação, mudança de implementação ou ativação de automação decorre da existência deste documento.
