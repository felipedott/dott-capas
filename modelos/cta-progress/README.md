# Barra de progresso de CTA — componente experimental

Pedido de Felipe em 30/11/2026. Três variantes para avaliação; nenhuma é padrão definitivo. Fonte editorial: AGENTS.md e REGRAS-CANAL-DOTT.md da biblioteca. Usar somente a barra, sem texto, ícones, contador, selo, logo, botão, som, brilho ou escurecimento da imagem. Trilha e preenchimento pertencem à mesma barra. Não confundir trilha visual com trilha musical.

## Pipeline analisado

Edição existente usa HyperFrames HTML, uma timeline GSAP pausada por composição, clips com início/duração explícitos e render por seek. Paleta atual em assets/identidade-dott/cores.json. Os modelos de lower third e chamadas são peças distintas. O helper antigo helpers/motion/templates/barra_progresso.py contém rótulos, porcentagens, faixa animada, brilho e som; NÃO foi usado, alterado nem promovido a este componente. A busca do registry foi consultada; os blocos genéricos não atendem ao escopo mínimo. O novo componente isolado usa o mesmo contrato de cena/host/timeline do workflow, sem atualizar as ferramentas.

## Configuração

config-exemplo.json é ilustrativo, não um preset aprovado. Parâmetros:

- start, end: segundos numéricos ou HH:MM:SS.mmm, no tempo absoluto da timeline. Fim exclusivo.
- fps: fps do projeto (30 na referência). Timestamps e fades devem alinhar-se aos frames; entradas fora da grade são rejeitadas, sem arredondamento silencioso.
- canvas.width, canvas.height: dimensões do projeto.
- color: hexadecimal #RRGGBB; exemplo #7DCBA0.
- thickness: espessura em pixels.
- width: obrigatório, sem variante implícita; pixels ou percentual da largura TOTAL do canvas.
- margins.left/right/bottom: pixels ou percentuais do eixo correspondente. Barra centralizada na região entre as margens. Largura não pode exceder a área disponível.
- trackOpacity: 0–1, aplicado só à trilha; preenchimento permanece opaco, salvo fades do conjunto.
- fadeIn e fadeOut: segundos dentro do intervalo do CTA; transition define os dois se não informados. Não somar fades ao CTA.

Duração = (endFrame − startFrame)/fps. Em cada frame inteiro f, p=(f−startFrame)/(endFrame−startFrame−1), limitado ao intervalo; assim primeiro frame0%, último100%. Preenchimento linear, inclusive durante fades. Opacidade usa smoothstep apenas nas transições e é zero fora do CTA. No primeiro/último frame, a barra está transparente, compatível com aparecimento/desaparecimento. Essa convenção representa cada endpoint nos frames existentes, sem um frame extra. A timeline local é derivada do frame e pode ser buscada em qualquer ordem, sem relógio, timers, acumulação ou aleatoriedade.

## Criar / integrar

Copiar o pacote para a edição antes de adaptar e usar a instalação existente de Node/Python/HyperFrames. O gerador não baixa dependências e só depende da biblioteca padrão Python e Node.

```sh
python3 scripts/build.py --config config-exemplo.json --project /caminho/do/projeto --id cta-progress-1
```

Sem --mount: grava somente composição e manifesto com o host para revisão. Com --mount: insere o host no root do index.html, sem reescrever mídia, áudio, trims, ganhos ou data-duration. Rejeita CTA que termine além do vídeo, canvas diferente, id duplicado, margens incompatíveis ou fades que não caibam. O index existente deve carregar GSAP e o runtime HyperFrames habitual. Host, id da composição e chave da timeline coincidem. Não inserir outro player ou controlar o playback do vídeo.

O componente pode ser montado em qualquer timestamp sem mudar a duração da composição raiz. O manifesto inclui status experimental e a duração calculada. A função state é pura; os testes verificam limites, linearidade, geometria, busca reversa e preservação do arquivo existente fora do host inserido.

```sh
node tests/timing.test.mjs
python3 tests/integration_test.py
```

## Avaliação A/B/C

Estudo em ESTUDOS VISUAIS/Dott Barra CTA. A:100%, margem inferior0. B:90%, margens laterais5% e inferior16px no vídeo720×1280. C:40%, centralizada, inferior16px. Cor #7DCBA0, espessura6px, trilha18%, fades0,30s, duração15s/450frames a30fps em todas. Apenas parâmetros de avaliação, sem variante preferida na configuração global.

Felipe autorizou usar qualquer material disponível para avaliar a barra. Mesmo trecho vertical do unboxing Salmon Nigiri,24–39s da prévia de60s, sem recorte espacial, reordenação ou mudança de velocidade. A base foi preparada uma vez com áudio existente, sem ganho, novos sons ou filtros sonoros; codificação AAC da amostra ajustada à fronteira exata de15s. Os três MP4 copiam exatamente o mesmo bitstream de áudio da base. O áudio/montagem de nenhum projeto original foi editado. O componente em si não contém áudio. Arquivos alpha WebM transparentes incluídos nas prévias; a composição é também entregue como HTML editável.

A renderização alpha é composta sobre a mesma base via FFmpeg. Alpha é limitado à faixa geométrica e codificado lossless para evitar halos de compressão fora da barra. Nenhuma cor, sombra ou faixa escurece o resto do vídeo. VERIFICACAO.json registra duração, frames, hash de áudio e amostras de alpha/preenchimento.

Status: aguardar aprovação explícita da variante antes de definir qualquer padrão de uso no pipeline. Este registro não autoriza inserir a barra em todos os CTAs automaticamente.
