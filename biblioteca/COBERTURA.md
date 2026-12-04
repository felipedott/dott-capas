# Catálogo do framework base — cobertura

Criado a pedido de Felipe em 04/12/2026, separado do catálogo Dott e sem alterar os padrões aprovados do canal.

## Inventário

**601 opções distintas.** Cobertura integral dos itens nomeados no inventário consultado nesta data; combinações livres de parâmetros, conteúdo e novas cenas sob medida são abertas, portanto não há um número finito de todas as edições imagináveis.

| Grupo | Opções |
|---|---:|
| Legendas | 9 |
| Ganchos | 5 |
| Motion clássico | 14 |
| Composições | 8 |
| Receitas de edição | 13 |
| Recursos de edição | 7 |
| Peças HyperFrames do editor | 12 |
| Sons | 65 |
| Exemplos completos | 8 |
| Blocos HyperFrames | 210 |
| Componentes HyperFrames | 238 |
| Kit 2D | 8 |
| Kit 3D | 4 |

O registro oficial contém 456 itens: 210 blocos, 238 componentes e 8 exemplos completos. Snapshot preservado no commit `163b6beda5eda040537a3e5da71165b466b509bd` do repositório heygen-com/hyperframes. As fontes originais e seus metadados ficam em upstream/; este catálogo não atualizou o HyperFrames instalado.

## Como ver as opções

- Abra **CATALOGO FRAMEWORK BASE.html** na raiz de Editando Com Codex, ou index.html nesta pasta. Mantenha a pasta inteira no OneDrive; o HTML de entrada é apenas um atalho.
- Busque por nome ou use categorias e filtros rápidos. Os nomes/IDs originais são preservados para pedir a aplicação da opção certa.
- Abra um cartão. Os exemplos do editor têm **Longo (16:9)**, **Curto (9:16)** e **Comparar**. Os componentes oficiais mantêm a proporção original: esticar um exemplo não seria uma adaptação fiel.
- Os 14 motions clássicos têm 9 temas cada, em duas proporções (252 combinações visuais). Os controles de parâmetros dos componentes originais aparecem quando declarados pelo autor e quando a prévia é interativa. Demais parâmetros ficam disponíveis em Recursos e implementação.
- Use o coração para selecionar opções. A seleção fica neste navegador; **Exportar minha seleção** cria um JSON transportável para outro computador. **Copiar pedido de teste** prepara o pedido com nome e ID. Favoritar não altera nem aprova o kit Dott.

## Tipos de demonstração

147 vídeos são prévias oficiais do autor, preservadas localmente. Nove prévias 3D adicionais foram renderizadas localmente a partir do código original para evitar depender do carregamento de módulos ao abrir o HTML como arquivo. Os demais itens usam implementação original em uma moldura de demonstração, com GSAP local, integração indicada pelo próprio autor e, quando necessário, um assunto visual de apoio.

Receitas de edição são **ilustrações curtas de montagem**, não vídeos completos nem presets que resolvem uma edição inteira sozinhos. As 12 peças documentadas do editor foram ilustradas; as animações clássicas e legendas usam os renderers originais. O recorte de pessoa mostrado no layout Tela verde usa um quadro realmente segmentado sobre b-roll em movimento; não é uma alegação de segmentação de vídeo completo. Exemplos 2D/3D mantêm textos ilustrativos do framework.

Os trechos de câmera e produto foram copiados de cortes em VIDEOS EM EDICAO e b-rolls em VIDEOS PRO CHAT, conforme media-sources.json. Os originais foram preservados. A legenda vertical usa palavras e tempos já alinhados do corte HIF Rolex. A versão horizontal usa o mesmo texto como comparação visual silenciosa; não é uma transcrição da fala do review ABART. Textos, nomes, valores e dados dos exemplos não representam informações para um vídeo novo.

O catálogo e os vídeos, sons, estados de legenda e sprites de motion são locais. Algumas implementações interativas originais ainda fazem referência a fontes ou bibliotecas CDN; podem precisar de internet. Para as cenas 3D, as prévias MP4 locais são o caminho padrão. Abrir o arquivo HTML não depende de manter um servidor desta sessão ativo.

## Conferência

- 601 IDs únicos; referências de todos os arquivos usados pela galeria conferidas, sem ausentes.
- 68 demonstrações próprias verificadas em ambas as proporções.
- 321 implementações interativas carregadas no navegador, sem erros JavaScript na última verificação; nove delas também têm exportação portátil.
- 224 arquivos de mídia válidos no ffprobe e 159 vídeos com quadro decodificado pelo FFmpeg.
- 788 imagens de estados/sprites verificadas.
- Busca, favoritos, troca de tema, comparação e layout móvel verificados. A revisão visual usou capturas e folhas de contato; não equivale a assistir manualmente a cada quadro de cada exemplo.
- Os 410 arquivos adicionais declarados por URL nos manifests também foram preservados. Licenças e origem dos sons/fontes/código acompanham a pasta quando disponíveis nas fontes.

Relatórios em verification/. Ferramentas de reconstrução em scripts/. Arquivos de mídia de demonstração e código original são recursos do catálogo; nada aqui foi incorporado automaticamente aos mestres aprovados do Dott. A sincronização em outros computadores é responsabilidade do OneDrive e não foi verificada remotamente.
