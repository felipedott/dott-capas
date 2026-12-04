# Catálogo permanente Dott Watch Lab

Site estático pronto para GitHub Pages e outras hospedagens de arquivos estáticos. Não precisa de Node, Python, banco de dados ou etapa de build no servidor.

## Publicar no GitHub Pages

1. Extraia o pacote. A pasta que contém este README também contém o **index.html** da página inicial.
2. Crie um repositório no GitHub e envie **todo o conteúdo desta pasta**, preservando as subpastas e o arquivo `.nojekyll`. Com tantos recursos, GitHub Desktop é a forma mais prática de enviar a pasta completa; o envio pelo navegador aceita até 100 arquivos por vez.
3. No repositório, abra **Settings → Pages**. Em **Build and deployment**, selecione **Deploy from a branch**. Escolha a branch que recebeu os arquivos (normalmente `main`) e a pasta **/(root)**; salve.
4. Aguarde o GitHub mostrar o endereço do site. Não é preciso editar os links para colocar o nome do repositório: eles são relativos e funcionam em uma subpasta.

Não envie apenas o ZIP esperando que o GitHub Pages o extraia: os arquivos extraídos devem estar no repositório. Se quiser usar outro host estático, envie a mesma pasta e defina a pasta que contém index.html como diretório publicado.

## O que está incluído

- `capas/index.html`: editor de capas A/B/C, obtido de felipedott/dott-capas, com funções originais de projeto e JPG preservadas.
- `index.html`: catálogo Dott com as 15 prévias aprovadas e acesso à biblioteca completa.
- `biblioteca/index.html`: biblioteca de 601 opções.
- `biblioteca/index-en.html`: versão em inglês, usando as mesmas mídias.
- `assets/`, `previews/`: fontes e vídeos da página inicial.
- `modelos/`: arquivos dos modelos Dott e páginas para baixá-los.
- `guia/`: instruções convertidas em páginas HTML.
- `arquivos/`, `estudos/`: recursos relativos necessários aos modelos e guias.
- `.nojekyll`: preserva a estrutura estática sem processamento Jekyll.

As fontes, mídias e códigos de terceiros mantêm os avisos de origem e licença disponíveis nas fontes. O pacote não concede uma licença nova a todos os recursos.

## Usar e atualizar

Busca, filtros, comparação, temas e reprodução funcionam no navegador. Favoritos ficam no navegador de cada visitante; use Exportar minha seleção para levar a seleção a outro computador. Algumas demonstrações interativas originais utilizam CDNs e podem precisar de internet. As prévias 3D principais têm MP4 local.

A biblioteca soberana continua em Editando Com Codex. Esta pasta é uma exportação para publicação. Para regenerar a exportação a partir da biblioteca atual, use os scripts da pasta SITE CATALOGO, fora desta pasta publicada. Edições futuras do site devem preservar seus arquivos de mídia e fontes.

## Conferência

O pacote foi verificado em HTTP, incluindo um caminho de subpasta que simula um repositório do GitHub Pages. Os vídeos otimizados mantêm a duração dos originais. Os arquivos da biblioteca de origem foram preservados.

## Documentação oficial

- Criar um site: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- Configurar a fonte de publicação: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Enviar arquivos e limites do envio no navegador: https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- Limites do GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

## Editor de capas integrado

As três áreas compartilham uma navegação: Capas, Kit Dott e Biblioteca completa. O editor conserva os identificadores do localStorage e do IndexedDB. Esses dados pertencem à origem do navegador: se publicar no mesmo domínio/origem, podem continuar disponíveis; em outro domínio ou em outro computador, use Salvar projeto (JSON) e Abrir projeto (JSON), e exporte/importe sua biblioteca de conceitos. O salvamento de projeto inclui fotos, textos, ajustes e elementos aplicados; não equivale a sincronizar automaticamente toda a biblioteca de adesivos entre dispositivos.

Origem do editor: https://github.com/felipedott/dott-capas . A integração local preserva o código de funcionamento e acrescenta a navegação do portal.
## Portal atualizado em 04/12/2026

Identidade verde escura comum ao Kit DottWatch, Estúdio de capas e Biblioteca completa. Seletor PT/EN na navegação; versões index.html e index-en.html nas três áreas. No Kit e nas Capas, o idioma pode ser trocado sem recarregar a edição. Os textos escritos pelo usuário e os projetos são preservados; prévias e documentos técnicos de origem conservam seu conteúdo original.

O Estúdio mostra uma capa grande com miniaturas A/B/C e abas Foto, Texto, Elementos e Ajustes. Capas novas começam com texto base neutro. A biblioteca de conceitos existente no navegador continua disponível. Projetos mantêm o formato v3, com fotos, ajustes e elementos, e a exportação JPG em 1920 × 1080.
