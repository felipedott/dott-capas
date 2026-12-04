# DOTT-LISTA-V1 — arquivos mestres da skill editor-video

Padrão pessoal de Felipe para vídeos de lista, aprovado em19/11/2026. Alias DOTT-ALIEXPRESS-V1. Esta pasta é independente dos projetos de vídeo e deve permanecer dentro de assets/padroes/ da skill. Para as instruções completas leia ../../../references/formato-lista-dott.md, resolvido a partir desta pasta.

- Vinheta: vinheta-entrada-2.html e referencias/vinheta-entrada-2-360p.mp4. A amostra começa em04s do vídeo; a animação em1s da amostra equivale a05s absoluto. Deslocar os tweens conforme a referência ao aplicar no vídeo novo.
- Legenda: legenda-2.html e referencias/legenda-2.png. Branca com destaque verde, sem caixa; aprovação visual estática.
- Cards: cards/watch01.html a watch05.html. Clássico central, opção8. Exemplos de conteúdo, não preços atuais. Adaptar para qualquer número de itens.
- Assets: fontes locais, GSAP e trechos de vídeo/foto apenas como exemplos para conferir o visual.
- padrao.json: parâmetros e escopo.

Copie os modelos para o projeto novo antes de editar. Não recrie o estilo de memória e não procure arquivos na pasta SHORT. Use dados reais do novo vídeo. A entrada da vinheta é em05s absoluto em todos os hooks; prévia360p/30fps. Os assets usam caminhos relativos e não dependem da localização do OneDrive.

Comando: Use o padrão de lista salvo na skill de edição de vídeo (DOTT-LISTA-V1), reutilizando os modelos e fontes da própria skill. Prévia em360p.

Aprovação final19/11/2026: este é o formato global de edição de lista do canal. Preferir vinheta-producao.html (tempo local0, host em5s) e legenda-producao.html, extraídos dos finais1080p aprovados. Referências finais em referencias/final-1080-*.jpg. Cores globais do canal em ../../identidade-dott/cores.json. Finais verticais1080×1920/30fps a partir do original; prévias360p.
