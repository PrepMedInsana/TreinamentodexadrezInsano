# Gambito 4 · Estudo e tática de xadrez

[Abrir o tabuleiro](https://prepmedinsana.github.io/TreinamentodexadrezInsano/) · [Entrar e sincronizar](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#conta) · [Zurique 1953](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953)

O Gambito permite estudar partidas, escrever notas, criar variantes e resolver exercícios com defesas automáticas. A primeira abertura exige conexão. A análise com Stockfish e o treino funcionam no aparelho. O login é opcional.

## Começar a sincronizar

1. Se já usa o app, exporte um backup JSON em cada aparelho que tenha conteúdo próprio. Abra o app com internet, feche todas as abas e janelas instaladas do Gambito e abra de novo. Preserve os dados do site.
2. O administrador cria um usuário uma única vez em **Supabase → projeto Gambito → Authentication → Users → Add user → Create new user**. Informe um e-mail sob seu controle, escolha uma senha exclusiva do app e marque **Auto Confirm User** para a sua própria conta. O login é do Gambito. Guarde a senha em local privado.
3. Comece no aparelho com a biblioteca mais completa. No computador, use **Conta**. No celular, toque em **Mais → Entrar e sincronizar**. No primeiro acesso à conta em cada navegador, mantenha **Incluir meus estudos locais** marcado se quiser trazer os dados que já estão ali. Para carregar só o conteúdo da conta e os exemplos iniciais, desmarque a opção.
4. Aguarde **Sincronizado** antes de abrir o app no outro aparelho. Entre com o mesmo usuário. Em **Biblioteca → Capítulos**, use **Continuar de onde parei** para retomar a última posição salva. O livro aberto, o tema e o idioma do comentário podem variar por dispositivo.
5. Para conferir, cadastre um exercício no computador, espere **Sincronizado** e abra **Biblioteca → Exercícios** no mesmo livro do celular. Se necessário, use **Minha conta → Sincronizar agora**.

O modo sem login preserva uma biblioteca independente. A cópia inicial de uma conta neste navegador ocorre uma única vez. Alterações posteriores feitas sem login ficam na biblioteca local. Como o app mantém uma cópia offline mesmo depois de sair, use um perfil de navegador de confiança. O backup JSON contém dados pessoais de estudo. Guarde-o fora do GitHub.

## Cadastrar conteúdo no livro aberto

- **Biblioteca → Novo livro** cria um espaço para suas próprias partidas e exercícios. Toque no nome do livro para trocar.
- **Partida** permite informar jogadores, resultado e abertura. Dê um título ou informe os dois jogadores. Digite os lances ou grave-os no tabuleiro. Use **Organizar → Capítulos** para corrigir os dados de uma partida.
- **PGN** acrescenta uma ou várias partidas ao livro atual. Cada partida fica separada e preserva as variantes e os comentários importados.
- **Exercício** parte da posição exibida. Ajuste as peças ou cole o FEN, escreva o enunciado e grave a sequência de solução com as defesas. Use **Organizar → Exercícios** para editar.
- **Capítulo** permite criar estudos de aberturas, meio-jogo e finais. A revisão espaçada continua exclusiva de aberturas. Os erros de exercícios têm uma fila própria.

## O que acontece ao salvar

O navegador grava em IndexedDB. Com login, as mudanças vão para a biblioteca privada do Supabase quando há conexão. O app procura novidades ao abrir, voltar à janela e recuperar a internet, e aproximadamente a cada 30 segundos enquanto estiver em primeiro plano. Se fechar o app offline, reabra com conexão para enviar as pendências. O painel **Minha conta** informa o estado e o tamanho dos documentos da biblioteca sincronizada. O espaço inclui os textos dos documentos, sem índices, histórico interno do banco ou tráfego de rede.

Os aparelhos compartilham livros, capítulos, partidas, exercícios, notas, variantes, progresso, respostas, agenda de aberturas e a última posição de cada estudo. Um editor aberto ou um treino em andamento pode adiar o recebimento de alterações. Edições compatíveis são combinadas. Notas simultâneas podem aparecer separadas por “Outra versão”. Em conflito de soluções, procure “cópia em conflito”. Quando um item excluído também tiver sido editado em outro aparelho, o app recupera o item alterado. Confira o resultado antes de excluir cópias.

O GitHub Pages distribui o código, a interface, a engine e os livros públicos da instalação. A conta salva o conteúdo pessoal no Supabase sem fazer commits no GitHub. Exclusões e restaurações de backup feitas com login também se propagam. Mantenha cópias JSON periódicas.

## Configuração do Supabase para manutenção

O projeto desta publicação já tem as duas migrações de [_fonte/supabase/migrations](_fonte/supabase/migrations). Para uma instalação independente, em um projeto Supabase próprio, aplique os arquivos SQL na ordem dos nomes, habilite o acesso por e-mail e senha e atualize `_fonte/src/cloud-config.js` com a URL, a chave publicável e o link administrativo do seu projeto antes de compilar. Nunca coloque senhas, tokens de sessão ou uma chave de servidor no site.

As tabelas ficam no esquema `gambito_private`, com políticas de acesso por usuário. As funções `gambito_pull_v1` e `gambito_push_v1` são executadas com as permissões de quem fez o login. Cada envio declara a revisão da biblioteca que foi usada para preparar as mudanças. Se outra gravação chegar primeiro, o app lê a versão mais recente antes de refazer o envio. O cache do Service Worker contém apenas os recursos estáticos da aplicação.

## [Zurique 1953 · 1ª rodada](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953)

Abra **Biblioteca → Zurique 1953 · 1ª rodada** ou use o link acima. Na tela de estudo, toque no nome do livro para ver a lista. As setas ao lado dos jogadores trocam a partida. Cada uma mantém suas próprias variantes, notas e progresso.

O capítulo corresponde às páginas impressas 24 a 40 da edição em espanhol de *Zurique 1953*, de David Bronstein. Gligoric folgou na rodada.

| Partida | Brancas × Pretas | Resultado | Páginas |
|---|---|---|---|
| [1](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/1) | Szabo × Geller | 0–1 | 24–26 |
| [2](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/2) | Najdorf × Reshevsky | ½–½ | 26–28 |
| [3](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/3) | Petrosian × Keres | ½–½ | 28–30 |
| [4](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/4) | Averbaj × Smyslov | ½–½ | 30–31 |
| [5](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/5) | Taimanov × Bronstein | 0–1 | 31–34 |
| [6](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/6) | Euwe × Kotov | 1–0 | 34–36 |
| [7](https://prepmedinsana.github.io/TreinamentodexadrezInsano/#zurique-1953/7) | Stahlberg × Boleslavsky | ½–½ | 36–40 |

- **PT** mostra a tradução preparada para o app com a mesma notação internacional do tabuleiro. **ES** mostra o texto da edição espanhola. Use as setas na faixa do comentário para saltar entre os trechos. Um ponto verde identifica cada lance comentado na notação.
- Em **Variantes deste comentário**, toque em um lance para analisá-lo e use **Voltar ao comentário** para retomar a partida. Em **Diagramas**, cada atalho reproduz uma posição impressa. As continuações analisadas depois dos empates das partidas 2 e 7 são variantes.
- Três notas da edição do app explicam correções na notação das variantes das partidas 1 e 3 e a reconstrução de 15...Nxe5 na partida 5. As respectivas linhas principais seguem a partida registrada.
- O livro é acrescentado uma vez a cada instalação, na categoria **Partidas**. Ele não entra na revisão espaçada. O backup JSON conserva os dois idiomas, as referências e as notas pessoais. O PGN contém a tradução, as notas e a árvore de lances.
- Para carregar a atualização de uma instalação antiga, abra o site com internet, feche todas as abas e janelas do Gambito e abra-o de novo. Mantenha os dados do navegador.

### Manutenção deste repositório

A raiz continua pronta para publicação no Pages. A pasta [`_fonte`](_fonte) contém o projeto editável desta versão. Na pasta `_fonte`, use Node 24, `npm ci`, `npm test` e `npm run build`. Para atualizar a publicação do repositório, copie os arquivos gerados de `_fonte/dist/` para a raiz, preservando os outros arquivos, e confirme as alterações na `main`. O guia abaixo também descreve os pacotes independentes e as alternativas de hospedagem da versão anterior.

O livro vem de [livros/zurique-1953.json](livros/zurique-1953.json). A cópia para futuras compilações está em `_fonte/public/livros/`. O campo opcional `source` de um capítulo ou lance inclui `es` (texto), `page` (páginas impressas), `editor` (nota editorial opcional) e `lines` (lista opcional de referências). Cada referência indica quantos meios-lances da linha principal precedem a variante em `from` e seus lances em `san`. A árvore de jogadas é validada antes da instalação.


<details>
<summary>Arquivo histórico · publicação dos pacotes da versão 3</summary>

## Se você já usa o Gambito 2

1. Antes de atualizar, abra **Backup → Exportar backup (.json)**. No celular, entre por **Mais → Backup e instalação**. Guarde o arquivo fora do repositório.
2. Use o mesmo tipo de publicação e o mesmo endereço do app. Com GitHub Actions, copie o conteúdo extraído de **Gambito-v3-GitHub.zip** sobre a pasta de trabalho do seu repositório, mantendo a pasta oculta `.git`. Inclua `.github` e `public/stockfish`. Confira as alterações e use os comandos de atualização da seção 1. Para publicação manual, extraia **Gambito-v3-Publicacao.zip** e envie a estrutura completa à raiz publicada, inclusive `assets/` e `stockfish/`.
3. Depois da publicação, abra o app com internet. Aguarde o carregamento, feche todas as abas e janelas do Gambito e abra de novo. Confira se aparece **Stockfish** no painel **Estudo**. Espere a indicação **Pronto offline**. O endereço, navegador, perfil e instalação originais ajudam a manter o mesmo acesso ao banco local.
4. Confira seus livros, variantes, notas e progresso. A v3 continua usando o IndexedDB da versão anterior. Se trocar de aparelho ou perder acesso aos dados anteriores, restaure o JSON conforme a seção 4. A restauração substitui os dados locais do destino.

## 1. Publicar de graça pelo GitHub Actions

Use **Gambito-v3-GitHub.zip** para manter o código-fonte e publicar a cada atualização. O pacote inclui o workflow oculto `.github/workflows/deploy.yml`. Não é necessário instalar Node no computador para publicar assim. O GitHub executa a compilação.

1. Extraia o ZIP para uma pasta vazia. Abra a pasta que contém `package.json` e `index.html`. Confira se `.github/workflows/deploy.yml` está presente. Ative a exibição de arquivos ocultos, se necessário.
2. Acesse [github.com/new](https://github.com/new). Selecione sua conta, dê ao repositório o nome `gambito`, escolha **Public** e deixe desmarcadas as opções de criar README, licença e .gitignore. Clique em **Create repository**. A configuração pública permite usar o GitHub Pages no plano gratuito. Só o código e o livro de demonstração precisam ir para o repositório. Mantenha backups pessoais fora dessa pasta.
3. No repositório, abra **Settings → Pages → Build and deployment → Source** e escolha **GitHub Actions**. Se essa opção ainda não estiver disponível no repositório vazio, faça o envio do próximo passo, volte a esta tela e selecione a opção.
4. Com [Git](https://git-scm.com/downloads) instalado, abra o terminal na pasta extraída. No Windows, você pode clicar na barra de endereço do Explorador, digitar `powershell` e pressionar Enter. Substitua `SEU_USUARIO` pelo seu usuário real. Use os comandos abaixo apenas para o primeiro envio a um repositório vazio.

```sh
git init -b main
git add .
git status --short
git commit -m "Publicar Gambito 3"
git remote add origin https://github.com/SEU_USUARIO/gambito.git
git push -u origin main
```

5. Autorize a autenticação do GitHub no navegador quando solicitado. Se o Git pedir identificação antes do commit, configure `git config user.name "Seu nome"` e `git config user.email "Seu e-mail do GitHub"` nesta pasta. Repita o commit e prossiga.
6. Em **Actions → Publicar Gambito no GitHub Pages**, aguarde o sinal verde. Se o primeiro envio ocorreu antes da configuração do Pages, clique em **Run workflow**, escolha `main` e confirme. A execução instala as dependências com `npm ci`, roda os testes de unidade, gera `dist/` e publica seu conteúdo.
7. Abra **Settings → Pages → Visit site**. O endereço típico é `https://SEU_USUARIO.github.io/gambito/`. Se escolheu outro nome, use o endereço fornecido pelo GitHub. A barra final faz parte da URL da pasta.

**Para atualizar**, edite a pasta do código, confirme as alterações com `git status` e faça um novo envio.

```sh
git add .
git commit -m "Atualizar treinamento"
git push
```

Depois que o fluxo terminar, abra o site com internet. Para usar a nova versão, feche todas as abas e janelas instaladas do Gambito e abra de novo. O navegador pode manter o Service Worker anterior enquanto uma janela estiver aberta. Faça um backup antes de mudar de domínio, navegador, perfil ou dispositivo.

### Alternativa de publicação manual

**Gambito-v3-Publicacao.zip** contém a compilação pronta. Esta opção é útil para publicar pelo navegador sem Git e sem build automático. Escolha somente um método por repositório.

1. Crie um repositório público com uma branch `main`. Extraia o pacote de publicação.
2. Use **Add file → Upload files** ou o atalho para enviar arquivos do repositório vazio. Arraste todos os arquivos extraídos e as duas pastas `assets` e `stockfish`. Confira que `index.html`, `manifest.json` e `sw.js` ficarão na raiz. Confirme o commit em `main`. Enviar apenas o arquivo ZIP não publica o site.
3. Em **Settings → Pages → Source**, escolha **Deploy from a branch**, `main` e `/(root)`. Clique em **Save**.
4. Para atualizar, envie todos os arquivos do novo build juntos. Os nomes dos recursos incluem uma identificação da versão.

</details>

## 2. Validar a instalação e o uso offline

1. Abra a URL publicada em HTTPS. No computador, espere **Pronto offline** na barra lateral. No celular, abra **Mais → Backup e instalação** e confira a mensagem ao lado de **Instalar aplicativo**. Se necessário, feche e abra esse painel para ver o estado atualizado.
2. No Chrome do computador, abra o DevTools com F12 ou ⌥⌘I no Mac. Entre em **Application → Manifest** e confira nome, modo `standalone`, ícones e URL inicial. Em **Service Workers**, verifique se `sw.js` está ativo e seu escopo corresponde à pasta do site.
3. Em **Cache Storage**, procure o cache do Gambito. Ele contém HTML, JS, CSS, fontes, peças, fundo, manifest, ícones, livro, schema, licença e os arquivos JS e WASM do Stockfish. Para conferir a persistência, faça um lance novo e salve uma nota. Em **IndexedDB → gambito-pwa → state**, procure o registro `library` ou `library:<id>` para o perfil da conta.
4. Em **Network**, escolha **Offline** e recarregue a página normalmente. Teste um lance, abra a nota, ligue o Stockfish e aguarde as linhas de análise. Resolva também um exercício. Volte para **No throttling**. No celular, faça o mesmo com o modo avião depois de concluir a primeira abertura dentro do app instalado.
5. Se houver erro 404, verifique a URL em **Settings → Pages**, o resultado de **Actions** e o nível das pastas. Se o app parecer desatualizado, abra com conexão, feche todas as janelas e abra novamente. Evite apagar os dados do site sem um backup recente.

### Como instalar

| Dispositivo | Caminho |
| --- | --- |
| Android | Abra no Chrome. Toque em **⋮ → Instalar e criar atalho → Instalar**. Em algumas versões aparece **Adicionar à tela inicial → Instalar**. |
| iPhone ou iPad | Abra no Safari. Toque em **Compartilhar → Adicionar à Tela de Início**. Quando disponível, ative **Abrir como App da Web**. Confirme em **Adicionar**. Se a ação estiver oculta, abra **Editar Ações** no menu de compartilhamento. |
| Windows, Linux ou macOS | No Chrome, clique no ícone de instalação da barra de endereço ou use **⋮ → Transmitir, salvar e compartilhar → Instalar esta página como um app**. Confirme. |
| Mac com macOS Sonoma 14 ou posterior | No Safari, use **Arquivo → Adicionar ao Dock → Adicionar**. |

O botão **Instalar app** mostra o convite de instalação quando o navegador permite. Caso contrário, abre as instruções. Para o primeiro uso instalado, mantenha a internet ligada até carregar o tabuleiro. Dependendo do sistema, o app instalado pode ter armazenamento separado do navegador. Entre com a mesma conta ou use o backup para transferir os registros.

## 3. Usar os modos de treino

### Biblioteca e criação de conteúdo

- **Biblioteca → Novo livro** cria um livro vazio com título, autor e descrição. Para trocar de livro, toque no título do livro aberto dentro da biblioteca.
- Na lista **Capítulos**, use **+ Capítulo**. Em **Exercícios**, use **+ Exercício**. O novo item entra no livro aberto. Outra opção é **Importar**, com o destino desejado.
- **Organizar** permite editar, mudar a ordem e excluir livros, capítulos e exercícios. Selecione a lista no alto do painel. As setas mudam a ordem. A biblioteca de estudo mostra os capítulos agrupados por fase. A ordem geral também define a sequência no PGN do livro.
- Para editar um comentário editorial, selecione a posição no capítulo, abra **Biblioteca → Organizar → Capítulos** e use o lápis do capítulo atual. No caso de outro capítulo, a edição se refere à posição inicial. O campo **Meios-lances ao abrir** define a posição de entrada, contada a partir do início da linha principal. As notas pessoais ficam em **Minha nota**.
- Em listas com vários itens, procure por livro ou autor, capítulo ou fase, exercício ou tema. A busca ignora acentos e diferenças entre letras maiúsculas e minúsculas.
- A exclusão pede confirmação e também remove o histórico do item. Para guardar uma cópia, exporte o backup antes. Ao substituir a posição ou solução de um exercício, o histórico pessoal é conservado. Para começar com estatísticas zeradas, crie um novo exercício.

### Editor de posições

Abra **Editor** pelo computador ou **Mais → Editor de posições** pelo celular. O editor carrega a posição do tabuleiro. Também é possível começar pela biblioteca.

1. Use **Inicial**, **Limpar** ou **Posição atual**. Escolha uma peça na paleta e toque nas casas desejadas. Toque de novo com a mesma peça para removê-la ou selecione **Borracha**. Para mudar um rei de lugar, selecione-o na paleta e toque na nova casa.
2. Escolha **Lado a jogar**. Em **FEN, roques e contadores**, ajuste as permissões de roque, a casa de en passant e os contadores. Também é possível colar os seis campos da FEN e tocar em **Carregar FEN**. Confira os direitos de roque após montar uma posição do zero. A validação verifica os reis, o turno, os peões, os roques, a FEN e a legalidade dos lances, sem provar a origem histórica da posição.
3. Em **Salvar como**, escolha **Capítulo** ou **Exercício**. Dê um título. Para capítulos, defina a fase e, se quiser, um comentário inicial. Para exercícios, informe o enunciado e inclua tema, dica e explicação conforme desejar.
4. Toque em **Gravar lances**. Jogue os dois lados por toque ou clique. Escolha a peça antes de promover um peão. **Desfazer** corrige a sequência em gravação. **Terminar linha** volta à posição de partida e mantém o texto gravado. Para outra variante, repita a gravação desde a posição de partida.
5. Se preferir, digite uma linha completa por alternativa em SAN internacional ou UCI. Por exemplo, escreva `e4 e5 Nf3` em uma linha e `e4 c5 Nf3` na seguinte. O app combina os lances iniciais comuns. Um exercício exige pelo menos uma solução. Um capítulo pode começar sem lances.
6. Toque em **Salvar no livro**. Em um capítulo, você pode continuar lançando variantes pelo tabuleiro principal. Para avaliar uma posição montada sem gravar uma sequência, salve como capítulo e ative **Stockfish**.

**Exemplo de exercício.** Limpe o tabuleiro, coloque rei branco em g1, torre branca em e1, rei preto em g8 e peões pretos em f7, g7 e h7. Deixe as brancas com a vez e os roques desmarcados. Escolha **Exercício** e grave a torre de e1 até e8. Confira `Re8#` no campo de solução e salve.

### Stockfish e partidas de treino

- Em **Estudo**, toque em **Stockfish** para ligar ou desligar a análise. A engine inicia desligada. O app usa Stockfish 19 Lite em um Web Worker local, com WebAssembly de uma única thread. Após a instalação do cache, a análise funciona sem internet. O navegador precisa oferecer suporte a WebAssembly.
- Uma barra na borda esquerda representa a avaliação. Valores positivos favorecem as brancas, negativos favorecem as pretas. `+0.50` indica uma vantagem estimada de meio peão. `M3` indica mate em três para as brancas e `−M3` para as pretas. Até três sequências e setas aparecem em verde, azul e dourado. Use **Setas** para ocultá-las.
- **Prof.** define o alvo de profundidade de 8 a 20, com 12 como padrão. A busca tem limite de tempo de aproximadamente 14 segundos por posição. Se a profundidade ficar abaixo do alvo, o painel informa **Análise parcial**. Em celulares, reduza para 8 ou 10 se desejar resultados mais rápidos e menor consumo.
- Ao mudar de posição, o app compara avaliações para estimar a perda do último lance. A indicação de melhor lance segue a primeira escolha da engine. Para os demais, a partir de 0,50 peão há imprecisão, de 1,00 há erro e de 2,00 há erro grave. Mudanças de mate têm tratamento próprio. São estimativas de profundidade limitada, sujeitas a variações.
- Toque em **+** ao lado de uma linha para gravar aquela sequência no capítulo. Os lances já existentes e suas notas são preservados. Uma variante adicionada a uma abertura também passa a fazer parte do repertório de treino.
- **Jogar daqui** inicia uma partida temporária contra a engine, na posição exibida. Escolha sua cor e um dos quatro níveis. Use **Desfazer** para voltar à sua jogada anterior. **Voltar** encerra a sessão e retoma o estudo. Para jogar depois de um mate, volte para uma posição anterior primeiro.
- Em **Exercícios**, resolva ou revele a solução para liberar **Analisar com Stockfish**. Jogue alternativas livremente, desfaça lances ou volte à **Posição inicial**. Se o tabuleiro já estiver em mate, a análise abre na posição inicial. Essa sessão não altera a solução, as notas ou a taxa de acerto.
- A pasta `stockfish/` da publicação contém os arquivos da engine e a licença GNU GPL v3. Os créditos e o [código-fonte correspondente do Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) estão indicados em `CREDITOS.txt`. Mantenha esses recursos na publicação.

### Aberturas e revisão espaçada

1. Abra um capítulo da fase **Aberturas** que tenha lances, toque em **Treinar** e escolha sua cor. O treino começa na posição inicial do capítulo. O seletor só oferece cores que tenham pelo menos uma jogada cadastrada.
2. Jogue uma das continuações do repertório. O adversário responde automaticamente. Se houver respostas alternativas, ele alterna as opções após rodadas sem erro. Um lance fora da árvore pede nova tentativa. **Mostrar lance** revela uma continuação.
3. Termine a linha para registrar a rodada. A primeira rodada sem erro ou ajuda agenda a revisão para o dia seguinte. Nos acertos seguintes na data prevista ou depois, os intervalos passam a 3, 7, 14, 30 e 60 dias. Depois disso, o intervalo máximo permanece em 60 dias. Um acerto antecipado mantém a data já prevista.
4. Ao concluir uma rodada com erro ou ajuda, o intervalo volta ao início e a revisão fica para hoje. Sair antes do fim descarta a rodada. A agenda é separada por capítulo e cor. As datas seguem o calendário local do dispositivo.
5. Em **Progresso → Fila de revisão → Aberturas**, veja os treinos de hoje e as datas futuras. Toque numa entrada para iniciar a rodada. Só a fase **Aberturas** recebe agendamento. Meio-jogo e finais seguem disponíveis para estudo livre. Os exercícios têm uma fila separada de erros, sem intervalo de tempo.


### Estudo

O livro inicial **Primeiros lances** abre na **Defesa Siciliana**, depois de `1.e4 c5 2.Nf3 d6 3.d4 cxd4`. O ponto verde identifica o lado a jogar. As letras da notação são internacionais. K indica rei, Q dama, R torre, B bispo e N cavalo. Os peões são escritos sem letra.

- Clique em uma peça e depois no destino, arraste ou use o botão de teclado. O teclado aceita SAN, como `Nxd4`, e UCI, como `f3d4`. O menu de promoção permite escolher dama, torre, bispo ou cavalo.
- Os quatro controles levam ao início, ao lance anterior, ao próximo e ao fim. As setas esquerda e direita do teclado também navegam. O botão com setas verticais inverte o tabuleiro.
- Selecione qualquer lance na notação ou nas variantes para carregar aquela posição. Um lance legal ausente da árvore cria um ramo. De volta à posição inicial, jogue `d4` para criar uma alternativa a `e4`. Jogue `d5`, volte um lance e jogue `Nf6` para criar uma subvariante. O símbolo de ramificação identifica lances pessoais.
- O texto do livro aparece no painel neutro. Em **Minha nota**, crie, edite ou exclua sua anotação para a posição atual. A nota acompanha aquele caminho da árvore, inclusive quando uma transposição leva à mesma posição por outra ordem de lances.
- **Concluir capítulo** marca a leitura. O botão **Concluído** desfaz a marca. O seletor de fase permite reclassificar cada capítulo em **Aberturas**, **Meio-jogo**, **Finais** ou **Partidas**.
- Em **Biblioteca**, escolha uma das duas listas e toque em um item. Clique no título do livro no alto da janela para trocar de livro. Também é possível abrir a lista pelo nome do livro acima do painel de análise.

### Exercícios

| Posição | Teste |
| --- | --- |
| Mate na última fileira | Jogue `Re7` para simular um erro. Depois tente `Re8#`. Use **Tentar novamente** e acerte `Re8#` sem dica para limpar a pendência. |
| Mate abafado | Jogue `Nh6+`, aguarde `Kh8`, jogue `Qg8+`, aguarde `Rxg8` e finalize com `Nf7#`. |
| Garfo com cravada | O tabuleiro começa pelo lado das pretas. Jogue `Nf3+` e, após `Kh1`, capture a dama com `Nxd2`. |

Use **Dica** para realçar a origem da peça. **Ver solução** permite percorrer a sequência pelas setas ou clicar nos lances. Após resolver ou revelar, é possível registrar uma nota pessoal. O controle **Erros para revisar** filtra o livro atual. A fila em **Progresso** reúne todos os livros.

O treino compara o lance legal com as alternativas cadastradas. Uma alternativa boa ausente do gabarito recebe o aviso de que não faz parte da solução. A análise opcional do Stockfish fica disponível após a tentativa. A correção usa o gabarito cadastrado. Nas posições do aluno aceita qualquer ramo cadastrado. Nas do adversário executa a primeira defesa da lista.

### Como interpretar o painel

- **Acessos e datas** contam uma abertura explícita ou a primeira interação no estudo iniciado automaticamente. O status passa de **Não iniciado** para **Em andamento**. Só carregar a página de entrada não renova a data de revisão do capítulo.
- **Linhas concluídas** contam os caminhos diferentes percorridos até a última posição. Uma linha prolongada passa a ter uma nova posição final. A conclusão do capítulo é independente.
- **Exercícios resolvidos** contam posições distintas em que o aluno chegou ao fim. Abrir a solução não soma pontos.
- **Acerto de primeira** é a fração das tentativas concluídas sem erro, ajuda ou revelação. O denominador inclui cada tentativa resolvida, revelada ou com pelo menos um lance legal errado. Erros sucessivos na mesma tentativa contam uma vez no denominador. Uma tentativa incompleta sem erros fica fora da taxa.
- **Fila de revisão** inclui erros e soluções vistas até uma nova resolução limpa. Uma dica, sozinha, não cria pendência. A agenda por data é exclusiva do treino de aberturas.
- **Dias ativos** são datas locais distintas de estudo ou treino. A faixa de atividade representa os últimos 28 dias. Abra **Histórico de respostas** para consultar sequência, erros, uso de dica e horário.

## 4. Livros, PGN, FEN e cópias de segurança

No celular, **Mais** reúne editor de posições, importação, backup, tema e instalação. **Importar** aceita arquivos `.json`, `.pgn` e `.fen` ou texto colado. Se ambos forem informados, o texto tem prioridade. No seletor **Destino**, escolha **Criar outro livro** ou um dos livros existentes para acrescentar o conteúdo. A opção de acrescentar cria itens novos e mantém os anteriores. Importar o mesmo arquivo duas vezes pode duplicar itens. O limite é de 12 MiB por arquivo de conteúdo e 600 meios-lances por linha.

- Cada partida PGN vira um capítulo. Comentários, NAGs, variações aninhadas e posições iniciais personalizadas acompanham o jogo. O seletor de fase vale para PGN e FEN. O Gambito respeita a fase gravada na tag `GambitoCategory` de seus próprios arquivos.
- Uma FEN completa inicia um capítulo de análise livre. Para treinar com correção automática, use o editor de posições ou um livro JSON com a posição e a árvore de soluções.
- **Copiar FEN** copia a posição selecionada, incluindo lado a jogar, roques e contadores. **Exportar PGN** salva o capítulo. **Biblioteca → PGN do livro** reúne todos os capítulos, incluindo as variantes e suas notas. Esses arquivos contêm comentários pessoais legíveis. Confira o conteúdo antes de compartilhar.
- O PGN contém as informações enxadrísticas do repertório. No retorno ao Gambito, as marcações `[%gambito-note …]` e `[%gambito-branch 1]` distinguem notas e ramos particulares. Editores externos podem remover essas marcações e normalizar comentários. O backup é o formato de transferência completa.

### Transferir dados entre aparelhos

1. No aparelho de origem, abra **Backup → Exportar backup (.json)** ou **Mais → Backup e instalação → Exportar backup (.json)**. Salve o arquivo em local privado.
2. Transfira o JSON para o aparelho de destino. Se já houver dados nele, exporte-os antes de continuar.
3. No destino, abra **Importar backup (.json)**, escolha o arquivo, clique em **Validar backup** e confira o número de livros. Só então confirme **Restaurar agora**.
4. A restauração **substitui toda a biblioteca local**. Se você estiver conectado a uma conta, a restauração será sincronizada com os outros aparelhos. Confira uma nota, uma variante e os números do painel antes de excluir qualquer cópia.

O formato de backup é `gambito-backup`, versão 1, com `exportedAt` e `data` contendo `books` e `preferences`. Inclui as notas, identificação dos ramos pessoais, estatísticas, histórico, acessos, datas, progresso, agenda de aberturas por cor, livros vazios, tema e livro selecionado. A sessão interativa é reiniciada ao reabrir. Backups antigos sem histórico preservam os contadores disponíveis, sem recriar eventos ou datas ausentes. Erros ou soluções vistas no histórico agregado antigo entram na fila até a próxima resolução limpa.

O navegador guarda os dados em IndexedDB, com armazenamento local alternativo se a abertura do banco falhar. O cache offline é separado. Limpar os dados do site, remover o perfil ou usar navegação privada pode levar à perda de registros. Se houver pendências, aguarde a sincronização e mantenha uma cópia de segurança antes de alterar a instalação.


## 5. Schema JSON oficial do livro

O contrato completo está em [examples/Gambito-Livro.schema.json](_fonte/examples/Gambito-Livro.schema.json), no padrão JSON Schema 2020-12. O [livro de demonstração](_fonte/examples/Primeiros-Lances.json) inclui uma abertura, variantes, comentários e três exercícios. Ambos podem ser baixados em **Importar**.

| Objeto | Campos obrigatórios | Campos opcionais |
| --- | --- | --- |
| Livro | `format` igual a `gambito-book`, `version` igual a 1 e `title` | `id`, `author`, `description`, `chapters`, `exercises`. Pelo menos uma das listas deve conter um item. |
| Capítulo | `title` | `id`, `category`, `description`, `fen`, `comment`, `startPly`, `moves`, `result` e `tags` |
| Exercício | `title`, `fen`, `prompt`, `solution` com pelo menos um lance | `id`, `theme`, `hint` e `explanation` |
| Lance | `move` em SAN internacional ou UCI | `comment`, `nags` e `children`, uma lista recursiva de lances |

- `moves`, `solution` e `children` listam **alternativas na mesma posição**. A primeira é a principal. Para escrever uma sequência, coloque o próximo lance dentro de `children`. Não repita o mesmo lance na mesma posição.
- `category` aceita `Aberturas`, `Meio-jogo`, `Finais` e `Partidas`. O padrão é `Aberturas`. `startPly` é o número de meios-lances da linha principal exibidos ao entrar no capítulo. O padrão é zero. Quando maior que o comprimento da linha, a navegação para no último lance.
- `comment` no capítulo trata da posição inicial. No lance trata da posição resultante. `nags` é uma lista de códigos PGN distintos como `["$1","$14"]`. `result` admite `*`, `1-0`, `0-1` e `1/2-1/2`. Os valores de `tags` são textos.
- IDs podem usar letras sem acento, números, sublinhado e hífen, com 1 a 100 caracteres. Quando fornecidos, devem ser únicos dentro da respectiva lista. A importação gera um identificador local para a nova cópia do livro.
- Sem `fen`, um capítulo usa a posição inicial do xadrez padrão. Em um exercício, a FEN define a cor do aluno. Informe os seis campos da FEN. A validação semântica adicional usa chess.js para percorrer cada ramo, rejeitar lances ilegais e detectar duplicatas após normalização.

### Exemplo mínimo com dois caminhos

```json
{
  "format": "gambito-book",
  "version": 1,
  "title": "Meu repertório",
  "chapters": [
    {
      "title": "Respostas a 1.e4",
      "category": "Aberturas",
      "comment": "Compare as duas respostas das pretas.",
      "moves": [
        {
          "move": "e4",
          "children": [
            { "move": "c5", "comment": "Defesa Siciliana.", "children": [{ "move": "Nf3" }] },
            { "move": "e5", "comment": "Jogo aberto." }
          ]
        }
      ]
    }
  ],
  "exercises": [
    {
      "title": "Mate em um",
      "theme": "Última fileira",
      "fen": "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
      "prompt": "Encontre o xeque-mate.",
      "hint": "Explore a oitava fileira.",
      "solution": [{ "move": "Re8#" }],
      "explanation": "Os três peões pretos impedem a fuga do rei."
    }
  ]
}
```

## 6. Estrutura do projeto e testes locais

Caminhos relativos a `_fonte/`. O README fica na raiz deste repositório.

| Caminho | Função |
| --- | --- |
| `src/account.js`, `src/cloud-client.js`, `src/cloud-config.js` | Acesso, sessão e configuração pública |
| `src/sync.js`, `src/sync-model.js` | Fila de envio, revisões, reconciliação e tratamento de conflitos |
| `supabase/migrations/` | Esquema, políticas de acesso e funções do PostgreSQL |
| `tests/postgres.mjs`, `tests/postgres.test.js`, `tests/sync-model.test.js`, `tests/cloud.mjs` | Isolamento de contas, concorrência e testes entre dispositivos |
| `index.html`, `vite.config.js` | Entrada da SPA e base relativa `./` |
| `package.json`, `package-lock.json`, `.gitignore` | Scripts, versões das dependências e exclusões |
| `public/manifest.json` | Nome, modo standalone, escopo e entrada relativos |
| `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable.png`, `public/apple-touch-icon.png` | Ícones de instalação |
| `src/main.js`, `src/views.js`, `src/styles.css` | Navegação, ações, telas e estilos responsivos |
| `public/stockfish/` | Engine Stockfish.js Lite Single em JS e WASM e licença GPL v3 |
| `src/engine.js`, `src/lab.js` | Protocolo UCI, avaliação, sugestões, partidas e sessões |
| `src/repertoire.js` | Alternância de respostas e revisão por abertura e cor |
| `src/library.js`, `src/editor.js`, `src/modules.css` | Gestão de livros, editor e estilos dos módulos |
| `src/board.js`, `src/chess-data.js` | Tabuleiro, regras, árvore de lances, JSON, backup, FEN e PGN |
| `src/progress.js`, `src/storage.js` | Datas, sessões, revisões, IndexedDB e aviso de alterações entre abas |
| `src/art.js`, `src/assets/pecas.svg`, `src/assets/walnut.webp` | Ilustrações, peças e fundo local |
| `scripts/service-worker.js`, `scripts/sw-template.js` | Geração de `dist/sw.js` e lista versionada de cache |
| `examples/` | Schema e livro pré-carregado |
| `tests/chess-data.test.js`, `tests/progress.test.js`, `tests/features.test.js` | Testes de regras, importação, árvore e estatísticas |
| `tests/browser.mjs`, `tests/v3.mjs` | Testes com Chromium em um subdiretório, inclusive offline e toque simulado |
| `README.md`, `CREDITOS.md` | Este guia, fontes e licenças. O build também inclui `CREDITOS.txt`. |

Use **Node.js 24** no diretório do código-fonte. Para desenvolver, rode `npm ci` e `npm run dev`. Para testar a instalação offline, use a compilação de produção.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Abra o endereço exibido no terminal, normalmente `http://127.0.0.1:4173/`. O Service Worker só é registrado no build. Abrir `index.html` por duplo clique não fornece o servidor necessário. Se preferir testar a pasta já compilada, extraia o ZIP de publicação e rode `python -m http.server 8080 --bind 127.0.0.1` nela. Abra `http://127.0.0.1:8080/`.

Para o teste automatizado de navegador, depois de `npm run build`, execute `npx playwright-core install chromium` e `npm run test:browser`. Os testes iniciam servidores temporários nas portas 4175, 4176 e 4192 e usam perfis isolados. O segundo testa o Stockfish offline e a restauração da agenda. O terceiro simula a autenticação, intercepta as chamadas ao Supabase e executa as migrações em PostgreSQL local com PGlite. Se já tiver um Chromium compatível, a variável de ambiente `GAMBITO_CHROMIUM` pode apontar para o executável.

O JavaScript e os recursos da interface são empacotados localmente. O Service Worker calcula a versão a partir do conteúdo dos arquivos gerados e remove apenas caches antigos do Gambito dentro do mesmo escopo. O modo offline permite treinar e editar dados já presentes. Um novo dispositivo precisa acessar a publicação com rede pelo menos uma vez.

## Referências de implantação e instalação

- [GitHub Pages e fontes de publicação](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Workflows personalizados do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Chrome no Android](https://support.google.com/chrome/answer/9658361?hl=pt-BR&co=GENIE.Platform%3DAndroid) e [Chrome no computador](https://support.google.com/chrome/answer/9658361?hl=pt-BR&co=GENIE.Platform%3DDesktop)
- [Safari no iPhone](https://support.apple.com/pt-br/guide/iphone/iphea86e5236/ios) e [Safari no Mac](https://support.apple.com/pt-br/104996)

