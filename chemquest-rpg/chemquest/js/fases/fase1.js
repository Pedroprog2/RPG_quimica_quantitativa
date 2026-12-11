// =====================================================================
// FASE 1 — PREPARO DE SOLUÇÃO DE NaOH
// Os dados da missão (volume, concentração) vêm do servidor, por matrícula.
// Aqui ficam só as regras de bancada (com retorno do professor);
// os cálculos do laudo são corrigidos no Apps Script.
// =====================================================================
(function () {
  "use strict";
  const CQ = window.CQ, fmt = CQ.fmt;
  let P, e; // parâmetros da missão e estado da bancada

  const estacoes = [
    { id: "epi", tag: "EPIs", rotulo: "Armário de EPIs", x: 52, y: 76, w: 88, h: 52, icone: "armario", feito: () => e.epi },
    { id: "reag", tag: "Reagentes", rotulo: "Prateleira de reagentes", x: 170, y: 76, w: 88, h: 52, icone: "frasco", cor: "#f87171", feito: () => e.naoh },
    { id: "prof", tag: "Professor", rotulo: "Falar com o professor", x: 306, y: 84, w: 36, h: 44, icone: "npc" },
    { id: "vid", tag: "Vidrarias", rotulo: "Armário de vidrarias", x: 400, y: 76, w: 100, h: 52, icone: "armario", feito: () => e.balao },
    { id: "quadro", tag: "Quadro", rotulo: "Quadro: fórmulas de soluções", x: 538, y: 76, w: 124, h: 52, icone: "quadro", giz: "C = n / V" },
    { id: "bal", tag: "Balança", rotulo: "Balança analítica", x: 52, y: 210, w: 72, h: 80, icone: "balanca", feito: () => e.massa !== null },
    { id: "prep", tag: "Preparo", rotulo: "Bancada de preparo da solução", x: 230, y: 318, w: 120, h: 64, icone: "bancada", feito: () => e.preparo },
    { id: "laudo", tag: "Laudo", rotulo: "Terminal de laudo", x: 410, y: 318, w: 120, h: 64, icone: "terminal", feito: () => e.aprovado }
  ];

  function missaoTexto() {
    return "Prepare <strong>" + P.volumeBalao_mL + " mL</strong> de solução de <strong>NaOH " + fmt(P.concAlvo, 3) +
      " mol/L</strong>. Depois, calcule que volume dela é preciso pipetar para preparar <strong>" + P.dilVol_mL +
      " mL</strong> de solução <strong>" + fmt(P.dilConc, 3) + " mol/L</strong>.";
  }

  function painel() {
    CQ.checklist([
      { texto: "1. Vestir os EPIs", ok: e.epi },
      { texto: "2. Pegar o reagente", ok: e.naoh },
      { texto: "3. Escolher a vidraria", ok: e.balao },
      { texto: "4. Pesar o NaOH", ok: e.massa !== null },
      { texto: "5. Preparar a solução", ok: e.preparo },
      { texto: "6. Emitir o laudo", ok: e.aprovado }
    ]);
    CQ.caderno([
      "Volume a preparar: <strong>" + P.volumeBalao_mL + " mL</strong>",
      "Concentração desejada: <strong>" + fmt(P.concAlvo, 3) + " mol/L</strong>",
      "MM (NaOH): <strong>" + fmt(P.mmNaOH, 2) + " g/mol</strong>",
      "Massa pesada: <strong style='color:var(--verde)'>" + (e.massa === null ? "—" : fmt(e.massa, 4) + " g") + "</strong>",
      "Diluição pedida: <strong>" + P.dilVol_mL + " mL a " + fmt(P.dilConc, 3) + " mol/L</strong>"
    ]);
  }

  function iniciar(partida) {
    P = partida.params;
    e = { epi: false, naoh: false, balao: false, massa: null, preparo: false, aprovado: false };
    painel();
    CQ.falar("PROFESSOR", "Bem-vindo(a) ao laboratório! Sua primeira missão: " + missaoTexto() +
      " Calcule a massa necessária no seu caderno (à mão!), vista os EPIs e mãos à obra. Em caso de dúvida, consulte o quadro ou fale comigo.");
    CQ.mundo.iniciar(estacoes, interagir);
  }

  // ---------------- interações ----------------
  function interagir(st) {
    if (st.id === "prof") return professor();
    if (st.id === "quadro") return quadro();
    if (st.id === "epi") return epi();
    if (st.id === "reag") return reagente();
    if (st.id === "vid") return vidraria();
    if (st.id === "bal") {
      if (!e.naoh) return CQ.falar("BALANÇA ANALÍTICA", "Não há nada para pesar: pegue primeiro o reagente na prateleira.", "erro");
      return balanca();
    }
    if (st.id === "prep") {
      if (e.massa === null || !e.balao) return CQ.falar("BANCADA DE PREPARO", "Você precisa da massa de NaOH já pesada e da vidraria correta para preparar a solução.", "erro");
      if (e.preparo) return CQ.falar("BANCADA DE PREPARO", "Sua solução já está pronta, homogeneizada e rotulada. Vá ao terminal emitir o laudo.");
      return preparo();
    }
    if (st.id === "laudo") {
      if (!e.preparo) return CQ.falar("TERMINAL BLOQUEADO", "Conclua o preparo da solução antes de emitir o laudo.", "erro");
      return laudo();
    }
  }

  function professor() {
    let dica;
    if (!e.epi) dica = "Antes de tocar em qualquer reagente, passe no armário de EPIs.";
    else if (!e.naoh) dica = "Pegue o reagente certo na prateleira. Leia os rótulos com atenção.";
    else if (!e.balao) dica = "Escolha no armário a vidraria adequada para preparar uma solução de concentração exata.";
    else if (e.massa === null) dica = "Calcule a massa (n = C × V; m = n × MM) e vá à balança. NaOH é higroscópico: pese rápido!";
    else if (!e.preparo) dica = "Agora dissolva, transfira e acerte o menisco na bancada de preparo.";
    else dica = "Solução pronta! Emita o laudo no terminal. Atenção: a concentração nominal é calculada com a massa que você <em>realmente pesou</em>.";
    CQ.falar("PROFESSOR", "Missão: " + missaoTexto() + " <br><strong>Dica:</strong> " + dica);
  }

  function quadro() {
    const c = CQ.modal.abrir({ kicker: "MURAL DO LABORATÓRIO", titulo: "PREPARO DE SOLUÇÕES", quadro: true });
    c.innerHTML =
      '<div class="formula">n = m / MM &nbsp;&nbsp;|&nbsp;&nbsp; C = n / V<sub>(L)</sub> &nbsp;&nbsp;|&nbsp;&nbsp; C<sub>1</sub>·V<sub>1</sub> = C<sub>2</sub>·V<sub>2</sub></div>' +
      "<ul>" +
      "<li><strong>Balão volumétrico:</strong> vidraria de volume exato (TC), calibrada para conter o volume nominal a 20 °C. Béquer e proveta não servem para acertar o volume final.</li>" +
      "<li><strong>Menisco:</strong> a parte inferior da curva deve tangenciar a marca, com os olhos na altura dela (evita erro de paralaxe).</li>" +
      "<li><strong>NaOH:</strong> sólido corrosivo, higroscópico e que absorve CO<sub>2</sub> do ar. A dissolução é exotérmica.</li>" +
      "<li><strong>Por isso</strong> o NaOH <em>não</em> é padrão primário: a concentração calculada pela massa é apenas <em>nominal</em> e precisa ser confirmada por padronização (fase 2).</li>" +
      "</ul>";
  }

  function epi() {
    if (e.epi) return CQ.falar("ARMÁRIO DE EPIs", "Você já está com jaleco, óculos e luvas.");
    const c = CQ.modal.abrir({ kicker: "SEGURANÇA", titulo: "ARMÁRIO DE EPIs" });
    CQ.escolha(c, {
      id: "EPI", pergunta: "Você vai manusear NaOH sólido. O que vestir?",
      opcoes: [
        { texto: "Jaleco fechado, óculos de segurança e luvas", certo: true, retorno: "Isso! O NaOH é corrosivo: causa queimaduras na pele e lesões graves nos olhos." },
        { texto: "Só o jaleco: é apenas uma base", retorno: "NaOH é uma base forte e corrosiva. Respingos nos olhos podem causar lesão permanente." },
        { texto: "Luvas apenas, para não demorar", retorno: "Sem óculos e jaleco, olhos e braços ficam expostos a respingos durante a dissolução." }
      ]
    }).then(() => {
      e.epi = true; painel(); CQ.modal.fechar();
      CQ.falar("ARMÁRIO DE EPIs", "EPIs vestidos. Agora sim você pode manusear os reagentes.", "ok");
    });
  }

  function reagente() {
    if (e.naoh) return CQ.falar("PRATELEIRA", "O frasco de NaOH em pastilhas já está com você.");
    if (!e.epi) {
      const pen = CQ.penalizarUmaVez("semEPI", -15, "abriu reagente sem EPI");
      CQ.falar("PROFESSOR" + (pen ? " (−15 DE RIGOR)" : ""), "Pare! Não se abre frasco de reagente sem EPI. Vista jaleco, óculos e luvas antes de continuar.", "erro");
      return;
    }
    const c = CQ.modal.abrir({ kicker: "PRATELEIRA", titulo: "ESCOLHA O REAGENTE" });
    CQ.escolha(c, {
      id: "reagente", pergunta: "Qual frasco você leva para a bancada?",
      opcoes: [
        { texto: "NaOH — hidróxido de sódio em pastilhas (P.A.)", certo: true, retorno: "Reagente correto. Mantenha o frasco fechado: as pastilhas absorvem umidade e CO<sub>2</sub> do ar." },
        { texto: "Na<sub>2</sub>CO<sub>3</sub> — carbonato de sódio anidro", retorno: "Também é alcalino, mas é outra substância (uma base fraca diprótica). A missão pede NaOH." },
        { texto: "NaCl — cloreto de sódio", retorno: "NaCl é um sal neutro: não fornece OH<sup>−</sup>." },
        { texto: "NaHCO<sub>3</sub> — bicarbonato de sódio", retorno: "Bicarbonato é um sal anfótero, não uma base forte." }
      ]
    }).then(() => {
      e.naoh = true; painel(); CQ.modal.fechar();
      CQ.falar("REAGENTE COLETADO", "NaOH em pastilhas no kit. MM = " + fmt(P.mmNaOH, 2) + " g/mol.", "ok");
    });
  }

  function vidraria() {
    if (e.balao) return CQ.falar("ARMÁRIO DE VIDRARIAS", "Você já separou o balão volumétrico de " + P.volumeBalao_mL + " mL.");
    const V = P.volumeBalao_mL;
    const baloes = [100, 250, 500].map((v) => ({
      texto: "Balão volumétrico de " + v + " mL", certo: v === V,
      retorno: v === V ? "Perfeito: o balão volumétrico é calibrado para conter exatamente " + V + " mL até a marca."
        : "É a vidraria certa, mas a capacidade não corresponde ao volume pedido na missão. Balão volumétrico só tem uma marca."
    }));
    const c = CQ.modal.abrir({ kicker: "ARMÁRIO", titulo: "ESCOLHA A VIDRARIA" });
    CQ.escolha(c, {
      id: "vidraria", pergunta: "Em qual vidraria você vai acertar o volume final da solução?",
      opcoes: baloes.concat([
        { texto: "Béquer de " + V + " mL", retorno: "A graduação do béquer é só aproximada (erro de cerca de 5 %). Serve para dissolver, não para acertar o volume." },
        { texto: "Proveta de " + V + " mL", retorno: "A proveta mede volumes com exatidão moderada, mas não é feita para preparar soluções de concentração exata." }
      ])
    }).then(() => {
      e.balao = true; painel(); CQ.modal.fechar();
      CQ.falar("VIDRARIA SEPARADA", "Balão volumétrico de " + V + " mL separado, limpo e enxaguado com água destilada.", "ok");
    });
  }

  // ---------------- balança ----------------
  function balanca() {
    let massa = 0, segundos = 0;
    const timer = setInterval(() => {
      if (massa <= 0) return;
      segundos++;
      massa += 0.0001 + Math.random() * 0.0002; // absorção de umidade/CO2
      if (segundos === 12) aviso.classList.remove("oculto");
      if (segundos === 45 && CQ.penalizarUmaVez("pesagemLenta", -5, "pesagem demorada")) {
        aviso.className = "aviso aviso-erro";
        aviso.innerHTML = "❌ (−5 de rigor) Você demorou demais: o NaOH está absorvendo água e CO<sub>2</sub>, e a massa lida já não é só de NaOH. Pese com agilidade.";
      }
      mostrar();
    }, 1000);

    const c = CQ.modal.abrir({ kicker: "PESAGEM", titulo: "BALANÇA ANALÍTICA", aoFechar: () => clearInterval(timer) });
    c.appendChild(CQ.el("p", "pergunta", "Béquer tarado sobre o prato. Adicione NaOH até a massa que <strong>você calculou</strong> para a missão e registre o valor <em>lido</em>, com as 4 casas decimais."));
    const visor = CQ.el("div", "visor", "0,0000 g");
    c.appendChild(visor);
    const aviso = CQ.el("div", "aviso aviso-info oculto", "👀 Repare: a leitura sobe sozinha. As pastilhas estão absorvendo umidade do ar.");
    const botoes = CQ.el("div", "botoes");
    const acoes = [
      ["+ pastilha", 0.085, 0.125, "btn-roxo"], ["+ meia pastilha", 0.035, 0.06, "btn-roxo"],
      ["+ fragmento", 0.008, 0.02, "btn-rosa"], ["+ raspa", 0.001, 0.004, "btn-rosa"],
      ["− retirar um pouco", -0.02, -0.008, ""], ["🔄 esvaziar béquer", 0, 0, ""]
    ];
    acoes.forEach(([txt, a, b, cls]) => {
      const bt = CQ.el("button", "btn " + cls, txt);
      bt.type = "button";
      bt.addEventListener("click", () => {
        if (a === 0 && b === 0) { massa = 0; segundos = 0; }
        else massa = Math.max(0, massa + a + Math.random() * (b - a));
        mostrar();
      });
      botoes.appendChild(bt);
    });
    c.appendChild(botoes);
    c.appendChild(aviso);
    const reg = CQ.el("button", "btn btn-verde btn-grande", "✔ REGISTRAR MASSA PESADA");
    reg.type = "button";
    reg.addEventListener("click", () => {
      if (massa <= 0) return;
      e.massa = Number(massa.toFixed(4));
      e.preparo = false; // nova pesagem exige novo preparo
      CQ.registrar("massa registrada: " + e.massa + " g em " + segundos + " s");
      painel();
      CQ.modal.fechar();
      CQ.falar("MASSA REGISTRADA", "Você anotou <strong>" + fmt(e.massa, 4) + " g</strong> de NaOH. Leve o béquer à bancada de preparo. (Se errou a mão, pode pesar de novo.)", "ok");
    });
    c.appendChild(reg);
    function mostrar() { visor.textContent = fmt(massa, 4) + " g"; }
  }

  // ---------------- preparo ----------------
  async function preparo() {
    const c = CQ.modal.abrir({ kicker: "BANCADA", titulo: "PREPARO DA SOLUÇÃO" });
    const V = P.volumeBalao_mL;
    await CQ.escolha(c, {
      id: "dissolução", passo: "Etapa 1 de 6 · Dissolução", pergunta: "Onde e como dissolver as pastilhas de NaOH?",
      opcoes: [
        { texto: "No béquer, com água destilada (cerca de 1/3 do volume final), agitando com bastão", certo: true, retorno: "Correto. A dissolução é feita fora do balão, com pouco solvente." },
        { texto: "Direto no balão volumétrico, já completando com água até a marca", retorno: "A dissolução do NaOH é exotérmica: vidraria volumétrica não deve ser aquecida e o volume mudaria ao esfriar. Além disso, pastilhas não passam bem pelo colo." },
        { texto: "No béquer, com água da torneira", retorno: "Água da torneira contém íons (Ca<sup>2+</sup>, Mg<sup>2+</sup>, Cl<sup>−</sup>, carbonatos) que contaminam a solução. Use água destilada." }
      ]
    });
    await CQ.escolha(c, {
      id: "resfriamento", passo: "Etapa 2 de 6 · Temperatura", pergunta: "O béquer esquentou bastante durante a dissolução. E agora?",
      opcoes: [
        { texto: "Aguardar a solução voltar à temperatura ambiente antes de transferir", certo: true, retorno: "Isso. O balão é calibrado a 20 °C: líquido quente se contrai ao esfriar e o volume final ficaria abaixo da marca." },
        { texto: "Transferir quente mesmo, para ganhar tempo", retorno: "Líquido quente ocupa mais volume. Ao esfriar, o nível cai abaixo da marca e a concentração fica maior que a calculada." },
        { texto: "Jogar cubos de gelo comum para esfriar", retorno: "O gelo comum contamina a solução e adiciona um volume de água sem controle." }
      ]
    });
    await CQ.escolha(c, {
      id: "transferência", passo: "Etapa 3 de 6 · Transferência quantitativa", pergunta: "Como passar a solução do béquer para o balão de " + V + " mL?",
      opcoes: [
        { texto: "Com funil e bastão; depois lavar béquer, bastão e funil 3 vezes com água destilada, juntando as lavagens no balão", certo: true, retorno: "Transferência quantitativa: todo o NaOH pesado precisa chegar ao balão." },
        { texto: "Verter de uma vez e descartar o que ficar no béquer", retorno: "O filme que fica nas paredes do béquer contém NaOH. Sem lavar, parte do soluto pesado se perde." },
        { texto: "Verter e lavar o béquer na pia depois", retorno: "As águas de lavagem contêm soluto: devem ir para o balão, não para a pia." }
      ]
    });
    await menisco(c);
    await CQ.escolha(c, {
      id: "homogeneização", passo: "Etapa 5 de 6 · Homogeneização", pergunta: "Menisco acertado. Como homogeneizar?",
      opcoes: [
        { texto: "Tampar o balão e invertê-lo de 10 a 15 vezes", certo: true, retorno: "Correto. Sem inverter, a solução do colo fica mais diluída que a do bojo." },
        { texto: "Agitar com o bastão de vidro dentro do balão", retorno: "O bastão não alcança o bojo de forma eficiente e retira líquido ao sair, alterando o volume." },
        { texto: "Não precisa: a água adicionada já misturou tudo", retorno: "A água adicionada por último fica no colo. A solução precisa ser homogeneizada por inversão." }
      ]
    });
    await CQ.escolha(c, {
      id: "armazenamento", passo: "Etapa 6 de 6 · Armazenamento", pergunta: "Onde guardar a solução de NaOH até a próxima aula?",
      opcoes: [
        { texto: "Em frasco de polietileno bem fechado e rotulado (substância, concentração nominal, data, responsável)", certo: true, retorno: "Perfeito. Plástico resiste ao NaOH e o frasco fechado limita a absorção de CO<sub>2</sub>." },
        { texto: "Em frasco de vidro com tampa esmerilhada", retorno: "O NaOH ataca lentamente o vidro (forma silicatos) e “solda” tampas esmerilhadas." },
        { texto: "No próprio balão volumétrico, aberto, na bancada", retorno: "Balão não é frasco de estoque, e aberto a solução absorve CO<sub>2</sub>, formando carbonato." }
      ]
    });
    e.preparo = true;
    painel();
    CQ.modal.fechar();
    CQ.falar("SOLUÇÃO PREPARADA!", "Sua solução está pronta e rotulada. Vá ao <strong>terminal de laudo</strong> (verde) para registrar os cálculos.", "ok");
  }

  function menisco(c) {
    return new Promise((resolve) => {
      let nivel; // % do volume do balão
      const reiniciar = () => { nivel = 60 + Math.random() * 3; };
      reiniciar();
      c.innerHTML = "";
      c.appendChild(CQ.el("div", "passos", "Etapa 4 de 6 · Acerto do menisco"));
      c.appendChild(CQ.el("p", "pergunta", "Complete com água destilada até que a <strong>parte inferior do menisco</strong> tangencie a marca do balão. Perto do colo, troque a pisseta pelo conta-gotas."));
      const linha = CQ.el("div", "duas-col");
      const cv = document.createElement("canvas");
      cv.width = 220; cv.height = 270; cv.style.width = "220px"; cv.style.height = "270px";
      linha.appendChild(cv);
      const lado = CQ.el("div", "pilha");
      const botoes = CQ.el("div", "botoes");
      [["🚿 jato da pisseta", 6], ["💦 fio de água", 0.5], ["💧 gota", 0.05]].forEach(([t, v]) => {
        const b = CQ.el("button", "btn btn-roxo", t);
        b.type = "button";
        b.addEventListener("click", () => {
          nivel = Number((nivel + v).toFixed(2));
          if (nivel > 101.4) return passou();
          desenhar();
        });
        botoes.appendChild(b);
      });
      lado.appendChild(botoes);
      const msg = CQ.el("div", "aviso aviso-info", "Nível inicial após a transferência e as lavagens.");
      lado.appendChild(msg);
      const ok = CQ.el("button", "btn btn-verde btn-grande", "✔ MENISCO NA MARCA");
      ok.type = "button";
      ok.addEventListener("click", () => {
        if (nivel > 100.08) return passou();
        if (nivel < 99.92) {
          msg.className = "aviso aviso-info";
          msg.textContent = "Ainda não: o fundo do menisco está abaixo da marca. Continue adicionando com cuidado.";
          return;
        }
        CQ.registrar("OK: menisco");
        resolve();
      });
      lado.appendChild(ok);
      linha.appendChild(lado);
      c.appendChild(linha);

      function passou() {
        CQ.rigor(-15, "ultrapassou o menisco");
        msg.className = "aviso aviso-erro";
        msg.innerHTML = "❌ (−15 de rigor) Você passou da marca! Não se retira o excesso: a quantidade de soluto por volume já mudou. A solução foi descartada e você refez a transferência.";
        reiniciar();
        desenhar();
      }
      function desenhar() {
        const g = cv.getContext("2d");
        g.clearRect(0, 0, 220, 270);
        const y = (p) => 255 - ((p - 97) / 4.5) * 240;
        g.fillStyle = "rgba(226,232,240,0.12)"; g.fillRect(80, 15, 60, 240);
        if (nivel >= 97) {
          const yl = y(nivel);
          g.fillStyle = "#7dd3fc";
          g.beginPath();
          g.moveTo(80, 255); g.lineTo(80, yl - 5);
          g.quadraticCurveTo(110, yl + 5, 140, yl - 5);
          g.lineTo(140, 255); g.closePath(); g.fill();
        } else {
          g.fillStyle = "#94a3b8"; g.font = "11px Inter, sans-serif"; g.textAlign = "center";
          g.fillText("nível ainda", 110, 150); g.fillText("no bojo do balão", 110, 166);
          g.fillText("(~" + Math.floor(nivel) + " % cheio)", 110, 186);
        }
        g.strokeStyle = "#e2e8f0"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(80, 15); g.lineTo(80, 255); g.moveTo(140, 15); g.lineTo(140, 255); g.stroke();
        g.strokeStyle = "#f8fafc"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(72, y(100)); g.lineTo(148, y(100)); g.stroke();
        g.fillStyle = "#fbbf24"; g.font = "bold 11px Inter, sans-serif"; g.textAlign = "left";
        g.fillText("◀ marca", 152, y(100) + 4);
        g.fillStyle = "#94a3b8"; g.font = "10px Inter, sans-serif"; g.textAlign = "center";
        g.fillText("colo do balão (ampliado)", 110, 268);
      }
      desenhar();
    });
  }

  // ---------------- laudo ----------------
  function laudo() {
    const pt = CQ.partida;
    const c = CQ.modal.abrir({ kicker: "TERMINAL ANALÍTICO", titulo: "LAUDO DE PREPARO DA SOLUÇÃO" });
    if (e.aprovado) { c.appendChild(CQ.el("div", "aviso aviso-ok", "Laudo já aprovado nesta fase.")); return; }
    c.appendChild(CQ.el("div", "aviso aviso-info",
      "<strong>Dados:</strong> balão de " + P.volumeBalao_mL + " mL · concentração desejada " + fmt(P.concAlvo, 3) +
      " mol/L · MM(NaOH) = " + fmt(P.mmNaOH, 2) + " g/mol · massa pesada = <strong>" + fmt(e.massa, 4) + " g</strong>"));

    const campos = [
      ["massaTeorica", "1. Massa de NaOH necessária para a missão (g)", "Ex.: 1,0000"],
      ["concNominal", "2. Concentração nominal da solução, pela massa que você realmente pesou (mol/L)", "Ex.: 0,1021"],
      ["volAliquota", "3. Volume da sua solução para preparar " + P.dilVol_mL + " mL a " + fmt(P.dilConc, 3) + " mol/L (mL)", "Ex.: 12,35"]
    ];
    const form = CQ.el("form", "pilha");
    const entradas = {}, marcas = {};
    campos.forEach(([id, rot, ph]) => {
      const d = CQ.el("div");
      d.appendChild(CQ.el("label", "rot", rot));
      const i = CQ.el("input", "campo");
      i.type = "text"; i.inputMode = "decimal"; i.placeholder = ph; i.autocomplete = "off";
      entradas[id] = i; d.appendChild(i);
      marcas[id] = CQ.el("div", "item-res"); d.appendChild(marcas[id]);
      form.appendChild(d);
    });
    const dp = CQ.el("div");
    dp.appendChild(CQ.el("label", "rot", "4. Parecer: por que a concentração calculada é apenas “nominal”? O que será preciso fazer antes de usar esta solução em uma análise?"));
    const parecer = CQ.el("textarea", "campo"); parecer.rows = 3; parecer.maxLength = 3000;
    dp.appendChild(parecer); form.appendChild(dp);
    const fb = CQ.el("div", "aviso oculto"); form.appendChild(fb);
    const enviar = CQ.el("button", "btn btn-verde btn-grande", "");
    enviar.type = "submit"; form.appendChild(enviar);
    const sair = CQ.el("button", "btn btn-ambar btn-grande oculto", "🗺️ VOLTAR AO MAPA DE FASES");
    sair.type = "button"; form.appendChild(sair);
    c.appendChild(form);

    const rotuloEnvio = () => { enviar.textContent = "📜 ENVIAR LAUDO AO PROFESSOR (envio " + (pt.tentativas + 1) + " de " + pt.max + ")"; };
    rotuloEnvio();
    const erro = (m) => { fb.className = "aviso aviso-erro"; fb.textContent = m; };

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const resp = {};
      for (const [id] of campos) {
        resp[id] = CQ.num(entradas[id].value);
        if (!isFinite(resp[id]) || resp[id] <= 0) return erro("Preencha os três cálculos com valores numéricos positivos.");
      }
      if (parecer.value.trim().length < 20) return erro("Escreva um parecer um pouco mais completo (mínimo de 20 caracteres).");
      enviar.disabled = true;
      let r;
      try {
        r = await CQ.enviarLaudo(resp, { massa: e.massa }, parecer.value.trim());
      } catch (x) {
        enviar.disabled = false;
        return erro(x.message);
      }
      r.itens.forEach((it) => {
        marcas[it.id].className = "item-res " + (it.certo ? "c" : "e");
        marcas[it.id].textContent = it.certo ? "✔ Correto" : "✘ Revise este cálculo";
      });
      const avisos = (r.avisos || []).map((a) => "<br>⚠️ " + CQ.esc(a)).join("");
      if (r.aprovado) {
        e.aprovado = true; painel();
        fb.className = "aviso aviso-ok";
        fb.innerHTML = "✅ <strong>Laudo aprovado e registrado na planilha do professor!</strong> Rigor: " + r.rigor +
          "/100 · Nota: " + r.nota + "/100 · <strong>+" + r.xp + " XP</strong>. A fase 2 foi liberada." + avisos;
        enviar.classList.add("oculto"); sair.classList.remove("oculto");
        CQ.falar("PROFESSOR", "Excelente trabalho! Sua solução de NaOH está pronta — mas lembre: a concentração é só nominal. Na próxima fase, vamos padronizá-la.", "ok");
      } else if (r.restantes > 0) {
        fb.className = "aviso aviso-erro";
        fb.innerHTML = "Há cálculos incorretos (marcados acima). Refaça as contas no caderno e envie de novo. <strong>Envios restantes: " + r.restantes + ".</strong>" + avisos;
        enviar.disabled = false; rotuloEnvio();
      } else {
        fb.className = "aviso aviso-erro";
        fb.innerHTML = "Você usou todos os envios desta fase. O resultado foi registrado; procure o professor para rever os cálculos e liberar nova tentativa." + avisos;
        enviar.classList.add("oculto"); sair.classList.remove("oculto");
      }
    });
    sair.addEventListener("click", () => {
      CQ.modal.fechar();
      CQ.abrirHub(e.aprovado ? "🎉 Fase 1 concluída! Uma nova fase foi liberada no mapa." : null);
    });
  }

  CQ.registrarFase({
    id: 1,
    titulo: "PREPARO DE SOLUÇÃO",
    descricao: "Aprenda o básico da bancada: EPIs, pesagem, balão volumétrico, menisco e cálculo de concentração preparando uma solução de NaOH.",
    iniciar
  });
})();
