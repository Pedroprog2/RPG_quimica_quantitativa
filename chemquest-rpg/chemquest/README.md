# ChemQuest RPG

RPG de química analítica em fases, hospedado no GitHub Pages, com correção feita por um
Apps Script ligado à planilha do professor. O jogo publicado **não contém gabarito**.

## Estrutura

```
index.html              página única do jogo
css/style.css           visual pixel art
js/config.js            URL do servidor e lista de turmas  (você edita)
js/engine.js            motor comum: mapa, personagens, diálogo, modal, servidor
js/main.js              entrada, mapa de fases, ciclo de cada fase
js/fases/fase1.js       Fase 1: preparo de solução de NaOH
js/fases/fase2.js       Fase 2: padronização (marcador "em construção")
apps-script/Code.gs     servidor: sorteio dos dados, correção, tentativas, liberação
```

## 1. Publicar o servidor (uma vez, ~5 min)

1. Crie uma planilha nova no Google Planilhas (ex.: "ChemQuest - Registros").
2. Menu **Extensões > Apps Script**. Apague o conteúdo do editor e cole todo o `apps-script/Code.gs`. Salve.
3. **Implantar > Nova implantação**. Na engrenagem, escolha **App da Web**.
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Clique em **Implantar** e autorize o acesso à planilha quando o Google pedir.
5. Copie a **URL do app da Web** (termina em `/exec`).
6. Abra `js/config.js` e cole a URL em `API_URL`. Ajuste também `TURMAS`.

As abas `Alunos` e `Tentativas` são criadas sozinhas no primeiro acesso.

Se você alterar o `Code.gs` depois: **Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar**.
Assim a URL continua a mesma. (Criar uma "nova implantação" gera outra URL.)

## 2. Publicar o jogo no GitHub Pages

1. Crie um repositório e envie todos os arquivos desta pasta (a pasta `apps-script` pode ir junto: ela não tem segredo, a chave fica só na sua conta Google).
2. **Settings > Pages > Source: Deploy from a branch > main / (root)**.
3. O jogo fica em `https://SEU_USUARIO.github.io/NOME_DO_REPOSITORIO/`.

## 3. Rotina do professor

| Situação | O que fazer |
|---|---|
| Aluno esqueceu o PIN | Aba `Alunos`: apague a célula `PIN_hash` dele. No próximo acesso ele define outro. |
| Liberar nova tentativa | Aba `Tentativas`: apague as linhas daquela matrícula e fase. |
| Mudar nº de envios, tolerância | Constante `CFG` no início do `Code.gs` (e reimplante como nova versão). |
| Ver notas | Aba `Tentativas`: respostas do aluno, gabarito, rigor, nota, parecer e registro de bancada. |

`LIBERAR_APOS_ESGOTAR: true` libera a fase seguinte para quem esgotou os envios sem aprovação.

## 4. O que está protegido e o que não está

- Os dados de cada aluno saem de uma chave secreta guardada no Apps Script. Não dá para prever os dados de um colega.
- A correção acontece no servidor, que devolve apenas certo/errado por item, com limite de envios.
- A liberação de fase é conferida no servidor a cada pedido; editar o navegador não pula fase.
- O PIN impede que um aluno gaste as tentativas de outro.
- **Não protegido:** o rigor de bancada é calculado no navegador (um aluno habilidoso pode enviar 100), e
  nada impede o aluno de pedir os cálculos a outra pessoa ou a uma IA a partir dos dados que vê na tela.
  Para isso, peça a foto da memória de cálculo manuscrita.

## 5. Criar uma nova fase

1. Copie `js/fases/fase1.js`, troque o `id` e escreva `iniciar(partida)`: estações do mapa, minijogos e laudo.
   Use `CQ.escolha`, `CQ.rigor`, `CQ.modal`, `CQ.falar` e `CQ.enviarLaudo`.
2. Inclua o `<script>` no `index.html`, antes de `js/main.js`.
3. No `Code.gs`, acrescente em `FASES` as funções `params` (dados por matrícula) e `corrigir` (gabarito).
   Nunca coloque o cálculo do gabarito no arquivo da fase.
