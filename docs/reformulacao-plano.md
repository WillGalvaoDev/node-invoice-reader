# DocScan — avaliação de qualidade e implementação incremental

Data: 2026-11-27. Estado: **fluxo de decisão definido; plano técnico proposto; implementação depende de aprovação**.

Este plano executa a [arquitetura proposta](reformulacao-arquitetura.md), fundamentada no [diagnóstico atual](reformulacao-diagnostico.md). Não altera os status históricos M/P/DP e não significa que os experimentos abaixo já foram executados.

**Detalhamento de execução:** o [roadmap do piloto NP-00 a NP-08](roadmap-implementacao-piloto.md) é a sequência de tarefas para a entrega gratuita de portfólio. Este documento permanece como referência de avaliação; o plano amplo R0–R7 e as metas comerciais não são requisitos adicionais ao roadmap do piloto.

Contratos e critérios refinados: [especificação técnica do piloto](especificacao-tecnica-piloto.md). Seus detalhes fecham as alternativas técnicas do roadmap, sem autorizar implementação.

## Ajuste de prioridade: portfólio gratuito

O responsável definiu piloto de portfólio com ferramentas gratuitas e preferência pelo Gemini atual. O [recorte vigente da arquitetura](reformulacao-arquitetura.md#recorte-vigente-piloto-gratuito-para-portfólio) prevalece sobre o plano amplo abaixo.

Sequência mínima proposta, ainda sem autorização de implementação:

1. Criar 20–30 documentos sintéticos variados e cerca de 100–200 linhas rotuladas para demonstrar extração, equivalência, distinção e abstenção. Não usar esse tamanho como prova estatística para automação comercial.
2. Separar extração de resolução e corrigir o caminho de incerteza que hoje pode criar cadastro; preservar testes de integridade.
3. Implementar XML e PDF digital; acrescentar Tesseract em CPU para imagens, medindo execução local e viabilidade na hospedagem gratuita. PaddleOCR só se houver ganho necessário.
4. Introduzir aliases de fornecedor, atributos discriminantes e revisão com evidências; consultar Gemini nos casos não resolvidos pelas regras e dentro da cota gratuita. Aceitar automaticamente conclusões que cumpram a política avaliada; encaminhar as demais para revisão humana.
5. Demonstrar os três caminhos — decisão por regras, decisão automática apoiada pelo Gemini e exceção humana — além de auditoria, duplicatas, concorrência e falhas. Avaliar associação e criação separadamente; publicar métricas e limitações reais da demo.

Não executar comparativos pagos, contratar storage/worker nem exigir milhares de rótulos ou a comprovação comercial de R7 para concluir o portfólio. A automação seletiva demonstrada no recorte sintético faz parte da entrega; observar decisões sem aplicá-las é apenas etapa de avaliação. Preservar segurança, transação e idempotência. O plano R0–R7 abaixo é referência de evolução, não compromisso integral desta entrega.

### Aceite do fluxo definitivo no piloto

- Caso conhecido resolvido por regra: nenhuma chamada de IA e nenhuma confirmação humana necessária.
- Caso não resolvido por regra, concluído pelo Gemini e elegível: decisão automática registrada, sem confirmação humana.
- Caso ainda inconclusivo ou incompatível com os critérios: pendência humana, sem aplicação enquanto não resolvida.
- Novo cadastro: criação automática apenas com política própria satisfeita; ausência no top-k ou baixa confiança não autorizam criar.
- Confiança alta declarada com atributo conflitante: automação bloqueada. Falha/quota da IA: retentativa limitada ou revisão, sem criação implícita.
- Decisão automática e humana concorrentes: um único efeito; cada caminho preserva autoria, evidência e versão. Reutilização de decisão automática como alias requer critérios próprios.

Registrar antes do teste as categorias e critérios habilitados; medir falsos vínculos, duplicatas e abstenções no conjunto reservado. Qualquer erro crítico encontrado bloqueia a política afetada até correção e reavaliação. A amostra pequena demonstra comportamento e limites, não comprova a meta comercial de 0,1% descrita abaixo. O fluxo está definido; critérios numéricos e implementação não estão automaticamente aprovados.

O requisito de manter exatamente `gemini-2.5-flash` tem limitação de ciclo de vida documentada na arquitetura. Não trocar automaticamente o modelo no código; registrar a dependência externa e validar a alternativa gratuita com o responsável se a versão deixar de estar disponível.

## 1. Perguntas que a avaliação precisa responder

1. Quanto da entrada é XML, PDF digital, escaneamento e fotografia? Quantas páginas/linhas por nota?
2. Qual caminho extrai todas as linhas e campos críticos com menor custo total e revisão?
3. O produto correto está entre os candidatos? Se não, o problema é recuperação, não classificador.
4. O decisor separa identidade comercial, produto distinto e falta de evidência?
5. Quando o sistema se abstém, a interface permite uma decisão humana correta e rápida?
6. Há evidência suficiente para automatizar uma categoria específica sem exceder o risco aprovado?
7. O pipeline retoma falhas sem reaplicar estoque, perder evidências ou contabilizar consumo duas vezes?

Não usar taxa de confirmação humana como acurácia: o operador pode concordar com uma sugestão errada, e só os casos mostrados chegam à revisão. Não comparar modelos apenas com extração perfeita se, em produção, recebem OCR imperfeito.

## 2. Corpus e verdade de referência

Proposta de ponto de partida: 300–500 documentos de pelo menos 10 fornecedores/layouts e aproximadamente 5.000 linhas rotuladas, combinando categorias prioritárias, documentos fáceis e difíceis. Esses números são **meta de coleta exploratória**, não demonstração de poder estatístico para autoassociação. Se só houver material sintético, a conclusão deve ficar limitada a integração e regras.

Dados reais somente com autorização, finalidade e armazenamento apropriados; não commitar notas, imagens ou dados pessoais no repositório público. Para avaliação de extração, anonimização que altera layout/números pode mudar a dificuldade: documentar transformação, conservar referência controlada e usar conjunto sintético separado para publicação.

Anotar:

- Cabeçalho, todos os itens, valores/unidades e sua localização na fonte.
- Identidade comercial correta em um snapshot do catálogo disponível naquele instante, ou `NEW_PRODUCT` / `INSUFFICIENT_EVIDENCE`.
- Atributos que sustentam identidade/distinção, apresentação e conversão quando existente.
- Campo ausente versus ilegível versus realmente divergente; não forçar rótulo binário.
- Tipo/qualidade da fonte, fornecedor, layout, categoria, tamanho do catálogo e método de obtenção da referência.

Usar XML pareado ao DANFE como referência de campos, depois de verificar que pertence à mesma nota. XML não fornece automaticamente o ID do produto interno; equivalência exige especialista de negócio. Nos casos difíceis, dois anotadores independentes e adjudicação; registrar discordância, sem mostrar a sugestão do sistema na primeira anotação.

Separar desenvolvimento, calibração e teste congelado, por exemplo 60/20/20, mantendo todas as páginas, reenvios e formatos da mesma nota no mesmo conjunto. Acrescentar holdouts por fornecedor/layout e por família de produto, e corte temporal. Evitar que alias aprendido no teste volte ao treino. Medir separadamente produtos conhecidos e primeira ocorrência; snapshot do catálogo não pode conter conhecimento adquirido no futuro.

Conjunto adversarial obrigatório: diferenças de volume/embalagem/voltagem/modelo/cor/tamanho; marcas diferentes; abreviações; caracteres `O/0`, `I/1`; casas decimais; GTIN inválido ou conflitante; `SEM GTIN`; códigos repetidos entre fornecedores; fornecedor que reutiliza código; catálogo duplicado; item correto fora do top-k; texto instrucional malicioso; documento sem itens completos; linhas quebradas entre páginas; tabelas com cabeçalhos repetidos; documento misto; descontos/frete; destinatário incorreto; XML malformado/DTD/expansão; páginas excessivas e imagem descomprimida muito grande.

## 3. Experimentos comparáveis

### Extração

Executar, após aprovação, no mesmo corpus:

| Variante | Finalidade |
|---|---|
| Gemini atual, mesma versão/configuração registrada | Baseline do sistema existente; não assumir que OCR necessariamente vence |
| XML + parser/validações | Medir cobertura real de XML e referência de campos |
| PDF.js + parser geométrico | Baseline sem OCR para PDF digital |
| Tesseract português + mesmo parser | Baseline local simples |
| PaddleOCR latino/português + parser | Candidato local principal |
| PP-StructureV3 ou Docling | Só no subconjunto em que layout/tabelas sejam o gargalo |
| Google Document AI e Azure Document Intelligence | Comparar serviço gerenciado, incluindo OCR simples e extração de invoice quando aplicáveis |

Não implementar todos como caminhos de produção. Prototipar adaptadores de avaliação isolados; selecionar finalistas após uma amostra pequena e executar teste congelado apenas ao final. Fixar versões/pesos, parâmetros, DPI, hardware, região e tarifas. Repetir casos estocásticos e medir dispersão. Registrar downloads/licenças dos pesos e dependências; benchmark de fornecedor não substitui esse experimento.

Separar desempenho do OCR (caracteres/palavras) do parser (linhas/campos). Se OCR lê “12” corretamente e o parser coloca na coluna preço, trocar o reconhecedor pode não resolver. Medir também pipeline completo com páginas/itens ausentes.

### Resolução

Comparar em ordem incremental:

1. Regras + aliases aprovados + identificadores.
2. Busca lexical indexada + regras de atributos.
3. Mesmo conjunto de candidatos + Gemini textual com saída estruturada e abstenção.
4. Classificador especializado, incluindo Gemini Decision 1 se disponível/adequado na execução.
5. Apenas se os erros justificarem: embeddings para recuperação híbrida, classificador de atributos supervisionado ou cross-encoder de equivalência.

Fazer ablações: retirar GTIN, alias, embalagem ou modelo para medir o ganho de cada componente. Variar top-k e medir recall, tokens e latência; o valor atual 15 é baseline, não objetivo universal. Comparar resolução sobre extração de referência e sobre extração real para localizar propagação de erros.

Não selecionar um modelo apenas por pontuação declarada, explicação convincente ou benchmark genérico. Structured output garante forma, não correção semântica. [Google — saída estruturada](https://aistudio.google.com/docs/structured-output).

## 4. Métricas e gates propostos

Os limites abaixo são **propostas iniciais para aprovação**, não SLAs existentes nem resultados obtidos. Precisão tem prioridade sobre cobertura automática. Ajustar metas por risco/categoria e custo de revisão antes de abrir o teste congelado.

| Área | Métrica | Gate inicial proposto |
|---|---|---|
| Extração | Exact match de identificadores, quantidades, unidades e valores, por campo e por documento | No conjunto aceito sem revisão, ≥99,5% de documentos com todos os campos críticos corretos, acompanhado de intervalo de confiança |
| Completude | Recall de linhas, duplicação e campos obrigatórios omitidos | Zero omissão/duplicação silenciosa no conjunto adversarial; falhas devem ser recusadas/revisadas |
| Recuperação | Recall@k sobre linhas cujo equivalente existe | ≥99% no teste global; reportar por categoria e fornecedor; queda em estrato impede automação naquele estrato |
| Autoassociação | Precisão seletiva e taxa de falso vínculo | Limite superior unilateral de 95% para falso vínculo ≤0,1% na população automatizada |
| Novo cadastro | Precisão de `NEW_PRODUCT`, duplicatas por 1.000 decisões | Política avaliada separadamente; só automatizar casos elegíveis, mantendo revisão nos demais |
| Abstenção | Cobertura automática versus risco, revisão por motivo | Não há meta mínima de cobertura que permita relaxar precisão |
| Ponta a ponta | Linha correta inclui produto + quantidade + unidade + valor corretos | Separar erro de leitura de erro de matching; requisito para liberar aplicação automática |
| Segurança/integridade | Duplicidade, concorrência, tenant, rollback, obsolescência | Todos os cenários obrigatórios aprovados; qualquer violação bloqueia release |
| Operação | Latência p50/p95/p99, fila, memória/CPU, retries | Proposta de investigação: p95 ≤60 s para nota de até 5 páginas, sob carga documentada; redefinir após baseline |
| Custo humano | Tempo por revisão e correções posteriores | Menor custo total que baseline para qualidade equivalente; medir usabilidade com operadores |

A meta de falso vínculo não pode ser declarada atingida com dezenas de exemplos. Com zero erros em `n` decisões independentes, o limite superior unilateral exato de 95% é `1 − 0,05^(1/n)`. Para ficar abaixo de 0,1%, são necessárias aproximadamente 2.995 decisões sem erro. Linhas da mesma nota/fornecedor são correlacionadas: reportar intervalos por agrupamento e cobertura dos estratos; não contar 3.000 repetições do mesmo produto como evidência independente. Se houver erros, calcular intervalo binomial apropriado e investigar causas; não excluir casos difíceis depois de observar resultado.

Acurácia de extração de 99,5% não implica qualidade ponta a ponta suficiente para automação de estoque. Gates são cumulativos, e a precisão do caminho automático deve ser medida com erros reais de entrada. Categorias sem amostra suficiente permanecem em revisão.

Calibrar scores com conjunto próprio, quando houver score utilizável: curvas de confiabilidade, Brier score/ECE e risco versus cobertura. Ajustar limiar/margem entre candidatos somente na calibração. Avaliar no teste congelado sem retunar. Mesmo probabilidade anunciada como calibrada pelo fornecedor precisa de validação no domínio.

O custo de falso vínculo costuma ser diferente de duplicar um cadastro ou revisar manualmente. Registrar essa matriz de perdas com o responsável de negócio; enquanto não houver valores, adotar abstenção conservadora. F1 global ou acurácia por pares podem esconder o risco de poucos vínculos falsos em muitos pares negativos.

## 5. Avaliação humana e monitoramento

A revisão deve mostrar documento/região, valor bruto/normalizado, candidato completo e atributos que concordam, divergem ou faltam. Permitir buscar outro produto, corrigir extração, propor cadastro, adiar e recusar documento. Não apresentar confiança como garantia nem deixar “rejeitar” executar cadastro implicitamente.

Medir tempo, erro e discordância de operadores com e sem sugestão; balancear ordem para reduzir viés. Uma amostra independente das decisões automáticas e das propostas de novo cadastro deve ser auditada, não apenas os casos encaminhados pelo modelo. Correções não viram treinamento ou alias global automaticamente.

Painel mínimo: precisão auditada por estrato, taxa de revisão e motivo, candidatos ausentes, novos cadastros/duplicatas, alterações de alias, custo por documento/linha correta, latência por estágio, backlog, idade da pendência mais antiga, retries, quotas e reconciliações pendentes. Alertar mudança de distribuição de fornecedores/layouts/atributos e aumento de revisão.

Qualquer falso vínculo grave ou violação de integridade desliga autoassociação no escopo afetado, conserva evidências e abre investigação. Rollback de modelo/regra deve ser imediato por versão/flag, mantendo revisão humana. Não desfazer estoque por troca de versão: usar correção compensatória explícita.

## 6. Plano incremental

Estimativas são de ordem de grandeza para um desenvolvedor familiarizado com a base, com tempo adicional de coleta/anotação e revisão. Não são compromisso de prazo. Cada fase produz evidência revisável; nenhuma começa nesta rodada documental.

| Fase | Entrega e arquivos/áreas afetadas | Dependência | Aceite / mecanismo de retorno |
|---|---|---|---|
| R0 — Contratos e corpus (1–2 semanas + coleta) | Glossário de identidade, categorias, política de unidade/custeio, contratos `InvoiceDocument`/`ResolutionOutcome`, corpus e baseline | Aprovação desta proposta | Corpus versionado e relatório sem promessas de acurácia; nenhuma alteração de saldo |
| R1 — Separar responsabilidades e incerteza (1–2 semanas) | Desacoplar `IAiProvider`; adapters de compatibilidade; distinguir insuficiência de novidade; UI para manter pendência sem candidato | R0 | Baixa confiança, lista vazia, timeout e ID inválido não criam cadastro; regressões preservadas; flag de fluxo novo |
| R2 — Evidência e transação de recebimento (2–3 semanas) | Receipts/linhas/decisões, storage privado, comandos idempotentes, auditoria obrigatória e plano de aplicação integral | R1 | Falha/restart/revisão não movimentam; um commit por nota; teste de falha da auditoria reverte novo fluxo |
| R3 — XML e PDF nativo (2–3 semanas) | Parser XML, validação versionada, PDF.js e extração geométrica; revisão de campos | R2 | Testes de documentos malformados, decimais, completude, versões, destinatário e formatos equivalentes; shadow antes de usar entrada real |
| R4 — Identidade e busca convencional (2–3 semanas) | Produto canônico, aliases, apresentação, saldo separado; migração gradual; índices e recuperação | R2, contrato de R0 | Não misturar fornecedores/códigos; origem desconhecida não inferida; recall medido; conciliação da migração |
| R5 — OCR selecionado e retomada (2–3 semanas) | Benchmark finalistas, um adapter escolhido, worker, leases/limites e consumo por tentativa | R3; corpus e storage | Retomada após crash; nenhuma dupla linha/aplicação; qualidade e custo aprovados; suporte ao hardware/região |
| R6 — Resolvedor seletivo (1–2 semanas) | Atributos, regras, Gemini, critérios de aceitação automática e revisão das exceções | R4 e extração validada | Shadow antes de ativação; demonstrar decisões automáticas elegíveis e abstenção no piloto sintético; associação e cadastro avaliados separadamente |
| R7 — Validação comercial da automação (prazo depende da amostra; fora do aceite do portfólio) | Calibração ampliada, gates por categoria, canário, amostragem e desligamento | R5/R6, evidência suficiente | Precisão/risco ponta a ponta aprovados; rollback ensaiado; categorias sem evidência continuam humanas |

R3 e R4 podem ser desenvolvidas em sequência independente após R2, mas integrar sem dois escritores autoritativos de saldo. Caso XML e aliases resolvam a maior parte do volume, R5/R7 podem ser reduzidas ou adiadas por decisão baseada em dados. O plano não depende de instalar todas as tecnologias pesquisadas.

### R0: decisões concretas a registrar

Definir categorias iniciais e atributos discriminantes; unidade comercial versus unidade de saldo; quais conversões são permitidas; custeio e rateio de frete/descontos; volume e proporção de XML; orçamento mensal; prazo de retenção de original/evidência; permissões de catálogo; condições para dados reais; risco de falso vínculo aceitável. As opções recomendadas estão na arquitetura, mas não registrar esses parâmetros como decisão humana já tomada.

Validar o pacote fiscal atual antes de codificar schemas: CNPJ alfanumérico já é aceito no projeto e a Receita documenta a transição. Não generalizar a regex atual de chave nem congelar o MOC antigo como norma universal; conferir Notas Técnicas e schemas correspondentes à versão homologada. [Receita Federal — CNPJ alfanumérico](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-alfanumerico/cnpj-alfa?cl=en&set_language=pt-br).

### Migração de dados e compatibilidade

1. **Expandir:** tabelas/colunas novas, nullable quando necessário, mantendo contratos antigos. Fixtures e demo separadas. Não remover constraints existentes antes de ter proteção equivalente.
2. **Preservar identidades:** inicialmente um produto canônico por registro legado, com tabela de correspondência; não deduplicar por nome. Preservar ID legado, unidade, quantidade, valor e origem. Origem nula não cria alias aprovado. Homônimos continuam separados até decisão explícita.
3. **Conciliar:** contagem por empresa/estoque, soma de quantidades por unidade e valores, vínculos e sugestões pendentes. Não somar unidades diferentes nem usar média de médias. Definir saldo de abertura auditado; histórico fiscal ausente não pode ser reconstruído como se fosse verdadeiro.
4. **Ler em shadow:** comparar decisões/resultados sem novos movimentos. O caminho antigo continua único escritor durante essa fase.
5. **Trocar escritor por escopo:** curta janela controlada ou bloqueio de escrita por empresa/estoque; decidir previamente como concluir/migrar sugestões pendentes. Registrar estoque habilitado e impedir requests antigos de escrever nesse escopo. Ambos os caminhos usam a mesma barreira de idempotência fiscal durante a transição.
6. **Validar e contrair:** somente após conciliação, período de observação, backup e restore ensaiado. Não apagar snapshots nem histórico de decisões.

Rollback antes do corte: desligar fluxo novo. Depois de novas movimentações autoritativas, não voltar a um binário que ignora os novos saldos: pausar escrita e usar versão compatível ou migração de retorno ensaiada. Não prometer rollback por simples flag após mudança irreversível de modelo de dados.

Preservar custeio atual como baseline de regressão, sem afirmar que a política contábil já atende todas as NF-e reais. O algoritmo atual arredonda preço médio a duas casas e calcula total a partir dele. Caso a nova política mantenha valor acumulado com maior precisão, tratar como mudança explícita de custeio, medir diferenças e não revalorizar histórico silenciosamente.

## 7. Testes obrigatórios antes de cada corte

- XML e PDF da mesma nota, reenvio idêntico e reenvio com bytes diferentes: no máximo uma aplicação.
- Duas aplicações concorrentes, duas decisões concorrentes e confirmação versus rejeição: um efeito efetivo.
- Crash depois da chamada externa, depois de guardar extração, antes/durante/depois do commit; lease vencido com worker antigo ativo.
- Catálogo/alias alterado enquanto operador revisa: versão obsoleta bloqueada.
- Permissão revogada durante job ou antes de aplicar; busca/download/cache de outro tenant bloqueados.
- Falha de auditoria de domínio: novo fluxo não confirma saldo; falha de telemetria: domínio continua válido.
- Conversão com fator válido, ausente ou divergente; GTINs de níveis diferentes de embalagem; código reutilizado.
- Nota fora de escopo, destinatário incorreto, chave inválida, quantidade ilegível, linhas omitidas ou duplicadas, descontos/frete e precisão decimal.
- Falha/quota de modelo e OCR: revisão/retentativa explícita, nunca cadastro por indisponibilidade.
- Decisão corrigida depois de aplicar: compensação auditada, sem apagar histórico e sem replay da entrada.
- Reserva de consumo/reconciliação repetida e resposta externa desconhecida: não perder nem duplicar contabilização autoritativa.
- Migração/rollback com sugestões antigas pendentes e notas já processadas: sem dois escritores nem perda de idempotência.

Executar regressões Vitest, integração PostgreSQL real, web e E2E conforme CI. Acrescentar testes adversariais do parser em processo isolado e carga controlada. E2E com provider fake prova integração; benchmark real prova qualidade. São evidências complementares.

## 8. Critério de escolha final

Escolher a solução mais simples entre as que passam os gates: segurança/integridade primeiro, precisão e cobertura por estrato depois, custo total e desempenho em seguida. Um motor mais rápido que exige o dobro de revisão pode ser pior; um motor local com acurácia semelhante pode ser preferível por privacidade, desde que sua operação caiba no orçamento.

Relatório do experimento deve conter: corpus e divisão, versões, hardware/região, exemplos de erro, métricas com intervalos, custo observado e hipótese de escala, horas de operação, restrições de licença/dados e decisão de adotar/adiar/rejeitar. Registrar ausência de evidência quando houver, especialmente em categorias raras.

Antes de operação com notas reais, retomar pendências operacionais já documentadas: backup/restore, recuperação de acesso, observabilidade, limitação de IP/proxy e aceite hospedado. Esta reformulação não transforma a demonstração de portfólio em produto comercial pronto.

## 9. Estado desta rodada

Entregues diagnóstico, escopo/arquitetura, pesquisa em fontes primárias e plano de avaliação/migração. Nenhum parser, modelo, endpoint, dependência, migration, configuração de runtime ou comportamento de estoque foi alterado. Não houve benchmark nem execução de provider pago. A próxima etapa autorizável é R0 e o detalhamento de contratos; implementação continua aguardando aprovação explícita do responsável.
