// =====================================================================
// FASE 2 — PADRONIZAÇÃO DO NaOH COM BIFTALATO DE POTÁSSIO (KHP)
// A concentração real da solução e os pontos finais vêm do servidor.
// Aqui ficam só as regras de bancada; o laudo é corrigido no Apps Script.
// =====================================================================
(function () {
  "use strict";
  const CQ = window.CQ, fmt = CQ.fmt;
  let P, e;

  const estacoes = [
    { id: "epi", tag: "EPIs", rotulo: "Armário de EPIs", x: 52, y: 76, w: 88, h: 52, icone: "armario", feito: () => e.epi },
    { id: "khp", tag: "Biftalato", rotulo: "Padrão primário: biftalato de potássio", x: 170, y: 76, w: 88, h: 52, icone: "frasco", cor: "#e2e8f0", feito: () => e.khp },
    { id: "prof", tag: "Professor", rotulo: "Falar com o professor", x: 306, y: 84, w: 36, h: 44, icone: "npc" },
    { id: "ind", tag: "Indicadores", rotulo: "Prateleira de indicadores", x: 400, y: 76, w: 100, h: 52, icone: "frasco", cor: "#f472b6", feito: () => e.ind },
    { id: "quadro", tag: "Quadro", rotulo: "Quadro: padronização ácido-base", x: 538, y: 76, w: 124, h: 52, icone: "quadro", giz: "n(KHP)=n(OH⁻)" },
    { id: "bal", tag: "Balança", rotulo: "Balança analítica", x: 52, y: 210, w: 72, h: 80, icone: "balanca", feito: () => pesou() },
    { id: "bur", tag: "Bureta", rotulo: "Preparar a bureta", x: 596, y: 210, w: 72, h: 80, icone: "armario", feito: () => e.bureta },
    { id: "tit", tag: "Titulação", rotulo: "Bancada de titulação", x: 230, y: 318, w: 120, h: 64, icone: "bancada", feito: () => titulou() },
    { id: "laudo", tag: "Laudo", rotulo: "Terminal de laudo", x: 410, y: 318, w: 120, h: 64, icone: "terminal", feito: () => e.aprovado }
  ];
  const pesou = () => e.massas.every((m) => m !== null);
  const titulou = () => e.volumes.every((v) => v !== null);

  function missaoTexto() {
    return "Padronize sua solução de NaOH (concentração nominal <strong>" + fmt(P.concNominal, 4) +
      " mol/L</strong>) com <strong>biftalato de potássio</strong>, em triplicata. Pese de <strong>" +
      fmt(P.massaMin, 2) + " a " + fmt(P.massaMax, 2) + " g</strong> do padrão em cada erlenmeyer.";
  }

  function painel() {
    CQ.checklist([
      { texto: "1. Vestir os EPIs", ok: e.epi },
      { texto: "2. Pegar o padrão primário", ok: e.khp },
      { texto: "3. Escolher o indicador", ok: e.ind },
      { texto: "4. Preparar a bureta", ok: e.bureta },
      { texto: "5. Pesar 3 porções de KHP", ok: pesou() },
      { texto: "6. Titular em triplicata", ok: titulou() },
      { texto: "7. Emitir o laudo", ok: e.aprovado }
    ]);
    const linha = (i) => "R" + (i + 1) + ": <strong>" + (e.massas[i] === null ? "—" : fmt(e.massas[i], 4) + " g") +
      "</strong> · <strong style='color:var(--verde)'>" + (e.volumes[i] === null ? "—" : fmt(e.volumes[i], 2) + " mL") + "</strong>";
    CQ.caderno([
      "NaOH nominal: <strong>" + fmt(P.concNominal, 4) + " mol/L</strong>",
      "MM (KHC<sub>8</sub>H<sub>4</sub>O<sub>4</sub>): <strong>" + fmt(P.mmKHP, 2) + " g/mol</strong>",
      "Faixa de massa: <strong>" + fmt(P.massaMin, 2) + " a " + fmt(P.massaMax, 2) + " g</strong>",
      "Estequiometria: <strong>1 KHP : 1 NaOH</strong>",
      "<span style='color:var(--txt3)'>Massa KHP · Volume NaOH</span>", linha(0), linha(1), linha(2)
    ]);
  }

  function iniciar(partida) {
    P = partida.params;
    e = { epi: false, khp: false, ind: false, bureta: false, massas: [null, null, null], pfs: null, atual: [0, 0, 0], volumes: [null, null, null], rep: 0, aprovado: false };
    painel();
    CQ.falar("PROFESSOR", "Lembra que a concentração da sua solução era só <em>nominal</em>? Hoje vamos descobrir a real. " + missaoTexto() +
      " Passe pelo quadro se precisar revisar a teoria.");
    CQ.mundo.iniciar(estacoes, interagir);
  }

  function semEPI() {
    if (e.epi) return false;
    const pen = CQ.penalizarUmaVez("semEPI", -15, "manuseou reagente sem EPI");
    CQ.falar("PROFESSOR" + (pen ? " (−15 DE RIGOR)" : ""), "De novo sem EPI? Jaleco, óculos e luvas antes de tocar em qualquer reagente.", "erro");
    return true;
  }

  function interagir(st) {
    if (st.id === "prof") return professor();
    if (st.id === "quadro") return quadro();
    if (st.id === "epi") {
      if (!e.epi) { e.epi = true; painel(); CQ.registrar("OK: EPI"); }
      return CQ.falar("ARMÁRIO DE EPIs", "Jaleco fechado, óculos de segurança e luvas: você já conhece o procedimento.", "ok");
    }
    if (st.id === "khp") return padrao();
    if (st.id === "ind") return indicador();
    if (st.id === "bur") return bureta();
    if (st.id === "bal") {
      if (!e.khp) return CQ.falar("BALANÇA ANALÍTICA", "Pegue primeiro o padrão primário.", "erro");
      return balanca();
    }
    if (st.id === "tit") {
      if (!pesou() || !e.ind || !e.bureta) return CQ.falar("BANCADA BLOQUEADA", "Para titular você precisa das 3 porções de biftalato pesadas, do indicador e da bureta preparada.", "erro");
      return titulacao();
    }
    if (st.id === "laudo") {
      if (!titulou()) return CQ.falar("TERMINAL BLOQUEADO", "Registre os volumes das 3 replicatas antes de emitir o laudo.", "erro");
      return laudo();
    }
  }

  function professor() {
    let dica;
    if (!e.epi) dica = "Comece pelos EPIs.";
    else if (!e.khp) dica = "Busque o biftalato de potássio. Pense: de onde se retira um padrão primário?";
    else if (!e.ind) dica = "Escolha o indicador. O ponto de equivalência de ácido fraco com base forte fica em pH básico.";
    else if (!e.bureta) dica = "Prepare a bureta com a sua solução de NaOH.";
    else if (!pesou()) dica = "Pese as três porções de biftalato dentro da faixa e anote as 4 casas decimais.";
    else if (!titulou()) dica = "Titule devagar perto da viragem: o ponto final é o primeiro rosa-claro que persiste por 30 s.";
    else dica = "Calcule a concentração em cada replicata, a média, o desvio padrão, o DPR e o fator de correção (C<sub>real</sub> / C<sub>nominal</sub>).";
    CQ.falar("PROFESSOR", "Missão: " + missaoTexto() + " <br><strong>Dica:</strong> " + dica);
  }

  function quadro() {
    const c = CQ.modal.abrir({ kicker: "MURAL DO LABORATÓRIO", titulo: "PADRONIZAÇÃO COM PADRÃO PRIMÁRIO", quadro: true });
    c.innerHTML =
      '<div class="formula">KHC<sub>8</sub>H<sub>4</sub>O<sub>4</sub> + NaOH → KNaC<sub>8</sub>H<sub>4</sub>O<sub>4</sub> + H<sub>2</sub>O</div>' +
      '<div class="formula">C<sub>NaOH</sub> = m<sub>KHP</sub> / (MM<sub>KHP</sub> × V<sub>NaOH (L)</sub>) &nbsp;|&nbsp; f = C<sub>real</sub> / C<sub>nominal</sub></div>' +
      '<div class="formula">s = √[ Σ(x<sub>i</sub> − x̄)² / (n − 1) ] &nbsp;|&nbsp; DPR = (s / x̄) × 100</div>' +
      "<ul>" +
      "<li><strong>Padrão primário:</strong> alta pureza, estável ao ar, não higroscópico, massa molar elevada (menor erro relativo de pesagem). O biftalato de potássio atende a tudo isso; o NaOH, a nada disso.</li>" +
      "<li><strong>Estequiometria 1:1:</strong> o biftalato tem um único hidrogênio ácido.</li>" +
      "<li><strong>Indicador:</strong> ácido fraco + base forte tem ponto de equivalência em pH ≈ 8–9, dentro da faixa de viragem da fenolftaleína (8,2–10,0).</li>" +
      "<li><strong>Ponto final:</strong> primeira coloração rosa-clara que persiste por cerca de 30 s. O rosa some depois porque a solução absorve CO<sub>2</sub> do ar.</li>" +
      "</ul>";
  }

  function padrao() {
    if (e.khp) return CQ.falar("PADRÃO PRIMÁRIO", "O biftalato seco já está com você, em pesa-filtro fechado.");
    if (semEPI()) return;
    const c = CQ.modal.abrir({ kicker: "PADRÃO PRIMÁRIO", titulo: "BIFTALATO DE POTÁSSIO" });
    CQ.escolha(c, {
      id: "padrão primário", pergunta: "De onde você retira o biftalato de potássio para a pesagem?",
      opcoes: [
        { texto: "Do dessecador, onde esfriou após secagem em estufa a 110 °C", certo: true, retorno: "Correto. A secagem remove a umidade adsorvida e o dessecador evita que ele a reabsorva ao esfriar." },
        { texto: "Direto do frasco na prateleira, sem secar", retorno: "Mesmo um padrão primário adsorve um pouco de umidade superficial. Sem secagem, parte da massa pesada seria água." },
        { texto: "Da estufa, ainda quente, direto para a balança", retorno: "Objeto quente cria correntes de convecção no prato da balança e a leitura fica menor que a massa real." }
      ]
    }).then(() => {
      e.khp = true; painel(); CQ.modal.fechar();
      CQ.falar("PADRÃO COLETADO", "Biftalato de potássio seco, em pesa-filtro. MM = " + fmt(P.mmKHP, 2) + " g/mol.", "ok");
    });
  }

  function indicador() {
    if (e.ind) return CQ.falar("INDICADORES", "A fenolftaleína já está na sua bancada.");
    if (semEPI()) return;
    const c = CQ.modal.abrir({ kicker: "PRATELEIRA", titulo: "ESCOLHA O INDICADOR" });
    CQ.escolha(c, {
      id: "indicador", pergunta: "Qual indicador usar na titulação do biftalato (ácido fraco) com NaOH (base forte)?",
      opcoes: [
        { texto: "Fenolftaleína (viragem em pH 8,2–10,0: incolor → rosa)", certo: true, retorno: "Isso. A faixa de viragem contém o pH do ponto de equivalência (≈ 8–9)." },
        { texto: "Alaranjado de metila (viragem em pH 3,1–4,4)", retorno: "Ele viraria muito antes do ponto de equivalência, com o biftalato ainda pela metade: erro negativo grande no volume." },
        { texto: "Nenhum: a própria solução indica o ponto final", retorno: "Biftalato e NaOH são incolores. Autoindicação é característica do permanganato, não desta titulação." },
        { texto: "Amido (azul com iodo)", retorno: "O amido é indicador específico para iodo, usado em iodometria." }
      ]
    }).then(() => {
      e.ind = true; painel(); CQ.modal.fechar();
      CQ.falar("INDICADOR COLETADO", "Fenolftaleína na bancada: 2 a 3 gotas em cada erlenmeyer.", "ok");
    });
  }

  async function bureta() {
    if (e.bureta) return CQ.falar("BURETA", "A bureta já está ambientada, sem bolhas e zerada com a sua solução de NaOH.");
    if (semEPI()) return;
    const c = CQ.modal.abrir({ kicker: "VIDRARIA", titulo: "PREPARO DA BURETA" });
    await CQ.escolha(c, {
      id: "ambientação da bureta", passo: "Etapa 1 de 2 · Limpeza", pergunta: "A bureta está limpa, mas molhada de água destilada. O que fazer antes de enchê-la com o NaOH?",
      opcoes: [
        { texto: "Ambientar: enxaguar 3 vezes com pequenas porções da própria solução de NaOH e descartar", certo: true, retorno: "Correto. Assim a água das paredes não dilui o titulante." },
        { texto: "Encher direto: a água destilada não interfere", retorno: "A água aderida às paredes dilui o titulante: a concentração dentro da bureta deixa de ser a do frasco." },
        { texto: "Secar a bureta na estufa", retorno: "Vidraria volumétrica não vai à estufa: o aquecimento pode alterar a calibração." }
      ]
    });
    await CQ.escolha(c, {
      id: "bolha na bureta", passo: "Etapa 2 de 2 · Ajuste do zero", pergunta: "Você encheu a bureta e notou uma bolha de ar na ponta, abaixo da torneira.",
      opcoes: [
        { texto: "Abrir totalmente a torneira por um instante para expulsar a bolha e só então acertar o zero", certo: true, retorno: "Isso. Se a bolha sair durante a titulação, o volume lido será maior que o realmente escoado." },
        { texto: "Ignorar: a bolha é pequena", retorno: "Se a bolha escapar no meio da titulação, o espaço dela é preenchido por titulante que foi lido como escoado: erro positivo." },
        { texto: "Acertar o zero e bater na ponta durante a titulação", retorno: "A bolha precisa sair antes de zerar. Depois, qualquer volume que ocupe o lugar dela entra como erro." }
      ]
    });
    e.bureta = true; painel(); CQ.modal.fechar();
    CQ.falar("BURETA PRONTA", "Bureta de 50 mL ambientada, sem bolhas e zerada com a sua solução de NaOH.", "ok");
  }

  // ---------------- pesagem das 3 porções ----------------
  function balanca() {
    if (pesou()) {
      if (e.pfs) return CQ.falar("BALANÇA ANALÍTICA", "As três porções já foram pesadas e a titulação já começou.");
      e.massas = [null, null, null]; // permite refazer antes de titular
      painel();
    }
    let i = e.massas.findIndex((m) => m === null), massa = 0;
    const c = CQ.modal.abrir({ kicker: "PESAGEM", titulo: "BALANÇA ANALÍTICA" });
    const titulo = CQ.el("p", "pergunta");
    c.appendChild(titulo);
    const visor = CQ.el("div", "visor", "0,0000 g");
    c.appendChild(visor);
    const botoes = CQ.el("div", "botoes");
    [["+ espátula cheia", 0.08, 0.12, "btn-roxo"], ["+ ponta de espátula", 0.012, 0.03, "btn-roxo"],
      ["+ alguns cristais", 0.001, 0.004, "btn-rosa"], ["− retirar um pouco", -0.02, -0.008, ""], ["🔄 esvaziar", 0, 0, ""]
    ].forEach(([t, a, b, cls]) => {
      const bt = CQ.el("button", "btn " + cls, t);
      bt.type = "button";
      bt.addEventListener("click", () => {
        massa = a === 0 && b === 0 ? 0 : Math.max(0, massa + a + Math.random() * (b - a));
        visor.textContent = fmt(massa, 4) + " g";
      });
      botoes.appendChild(bt);
    });
    c.appendChild(botoes);
    const reg = CQ.el("button", "btn btn-verde btn-grande", "✔ REGISTRAR MASSA");
    reg.type = "button";
    reg.addEventListener("click", () => {
      if (massa <= 0) return;
      e.massas[i] = Number(massa.toFixed(4));
      CQ.registrar("KHP R" + (i + 1) + ": " + e.massas[i] + " g");
      painel();
      i++; massa = 0;
      if (i >= 3) {
        CQ.modal.fechar();
        return CQ.falar("PESAGENS REGISTRADAS", "Três porções de biftalato nos erlenmeyers. Dissolva cada uma em cerca de 50 mL de água destilada na bancada de titulação.", "ok");
      }
      rotulo();
    });
    c.appendChild(reg);
    function rotulo() {
      visor.textContent = "0,0000 g";
      titulo.innerHTML = "<strong>Replicata " + (i + 1) + " de 3.</strong> Erlenmeyer tarado sobre o prato. Pese de <strong>" +
        fmt(P.massaMin, 2) + " a " + fmt(P.massaMax, 2) + " g</strong> de biftalato. Não precisa ser um valor exato: precisa ser <em>conhecido</em> com 4 casas.";
    }
    rotulo();
  }

  // ---------------- titulação ----------------
  async function titulacao() {
    if (!e.pfs) {
      try {
        const r = await CQ.api("consultar", { fase: 2, dados: { massas: e.massas } });
        e.pfs = r.dados.pontosFinais;
      } catch (x) {
        return CQ.falar("BANCADA DE TITULAÇÃO", CQ.esc(x.message), "erro");
      }
    }
    const c = CQ.modal.abrir({ kicker: "BANCADA EXPERIMENTAL", titulo: "PADRONIZAÇÃO EM TRIPLICATA" });
    const abas = CQ.el("div", "grade3");
    c.appendChild(abas);
    const linha = CQ.el("div", "duas-col");
    const esq = CQ.el("div");
    const cv = document.createElement("canvas");
    cv.width = 220; cv.height = 280; cv.style.width = "200px"; cv.style.height = "255px";
    esq.appendChild(cv);
    const selo = CQ.el("div", "aviso aviso-info");
    esq.appendChild(selo);
    linha.appendChild(esq);
    const dir = CQ.el("div", "pilha");
    const leitura = CQ.el("div", "aviso aviso-info");
    dir.appendChild(leitura);
    const botoes = CQ.el("div", "botoes");
    [["+ 1,00 mL", 1], ["+ 0,10 mL", 0.1], ["💧 gota (0,02 mL)", 0.02]].forEach(([t, v]) => {
      const b = CQ.el("button", "btn btn-roxo", t);
      b.type = "button";
      b.addEventListener("click", () => {
        if (e.volumes[e.rep] !== null) return;
        e.atual[e.rep] = Number(Math.min(50, e.atual[e.rep] + v).toFixed(2));
        atualizar();
      });
      botoes.appendChild(b);
    });
    const zerar = CQ.el("button", "btn", "🔄 Descartar e refazer");
    zerar.type = "button";
    zerar.addEventListener("click", () => {
      if (e.volumes[e.rep] !== null) return;
      if (e.atual[e.rep] > 0) CQ.rigor(-5, "refez a replicata " + (e.rep + 1));
      e.atual[e.rep] = 0;
      atualizar();
    });
    botoes.appendChild(zerar);
    dir.appendChild(botoes);
    dir.appendChild(CQ.el("div", "aviso aviso-info", "Erlenmeyer: biftalato dissolvido em ~50 mL de água destilada + 3 gotas de fenolftaleína, sobre fundo branco e sob agitação. “Descartar e refazer” custa 5 pontos de rigor: na bancada real, significaria pesar outra porção."));
    const reg = CQ.el("button", "btn btn-verde btn-grande", "✔ REGISTRAR VOLUME DESTA REPLICATA");
    reg.type = "button";
    reg.addEventListener("click", () => {
      if (e.volumes[e.rep] !== null || e.atual[e.rep] <= 0) return;
      e.volumes[e.rep] = e.atual[e.rep];
      CQ.registrar("NaOH R" + (e.rep + 1) + ": " + e.volumes[e.rep] + " mL");
      painel();
      const prox = e.volumes.findIndex((v) => v === null);
      if (prox === -1) {
        CQ.modal.fechar();
        return CQ.falar("TRIPLICATA CONCLUÍDA!", "Volumes registrados. Vá ao <strong>terminal de laudo</strong> calcular a concentração real da sua solução.", "ok");
      }
      e.rep = prox;
      atualizar();
    });
    dir.appendChild(reg);
    linha.appendChild(dir);
    c.appendChild(linha);

    function atualizar() {
      abas.innerHTML = "";
      [0, 1, 2].forEach((i) => {
        const b = CQ.el("button", "btn " + (i === e.rep ? "btn-ambar" : e.volumes[i] !== null ? "btn-verde" : ""), "Replicata " + (i + 1) + (e.volumes[i] !== null ? " ✔" : ""));
        b.type = "button";
        b.addEventListener("click", () => { e.rep = i; atualizar(); });
        abas.appendChild(b);
      });
      const v = e.atual[e.rep], pf = e.pfs[e.rep], feito = e.volumes[e.rep] !== null;
      leitura.innerHTML = "Massa de KHP: <strong>" + fmt(e.massas[e.rep], 4) + " g</strong> · Volume escoado: <strong style='color:var(--ambar);font-size:16px'>" +
        fmt(v, 2) + " mL</strong>" + (feito ? " (registrado)" : "");
      reg.disabled = feito;
      let cor = "#eef6fb", txt = "Solução incolor.", cls = "aviso aviso-info";
      if (v > 0 && v < pf - 0.15) txt = "Incolor. O rosa que surge onde a gota cai some na hora com a agitação.";
      else if (v >= pf - 0.15 && v < pf) { cor = "#fdf2f8"; txt = "O rosa demora alguns segundos para desaparecer…"; }
      else if (v >= pf && v <= pf + 0.1) { cor = "#f9a8d4"; txt = "Rosa-claro que persiste por 30 s."; cls = "aviso aviso-ok"; }
      else if (v > pf + 0.1) { cor = "#db2777"; txt = "Rosa intenso (magenta): há excesso de NaOH."; cls = "aviso aviso-erro"; }
      selo.className = cls;
      selo.textContent = txt;
      desenhar(v, cor);
    }
    function desenhar(vol, cor) {
      const g = cv.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, 220, 280);
      const r = (c2, a, b, w, h) => { g.fillStyle = c2; g.fillRect(a, b, w, h); };
      r("#475569", 35, 255, 150, 12); r("#94a3b8", 50, 20, 8, 235); r("#64748b", 58, 75, 52, 6);
      r("rgba(226,232,240,0.25)", 104, 18, 16, 145);
      g.strokeStyle = "#cbd5e1"; g.lineWidth = 2; g.strokeRect(104, 18, 16, 145);
      const h = Math.round(138 * Math.max(0.03, 1 - vol / 50));
      r("#bae6fd", 106, 22 + (138 - h), 12, h);
      for (let y = 28; y <= 154; y += 12) r("#f8fafc", 105, y, 5, 1);
      r("#38bdf8", 98, 166, 28, 6); r("#cbd5e1", 110, 172, 4, 14);
      g.fillStyle = cor;
      g.beginPath(); g.moveTo(96, 215); g.lineTo(128, 215); g.lineTo(148, 250); g.lineTo(76, 250); g.closePath(); g.fill();
      g.strokeStyle = "#e2e8f0"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(103, 192); g.lineTo(121, 192); g.lineTo(121, 206); g.lineTo(149, 251); g.lineTo(75, 251); g.lineTo(103, 206); g.closePath(); g.stroke();
    }
    atualizar();
  }

  // ---------------- laudo ----------------
  function laudo() {
    const pt = CQ.partida;
    const c = CQ.modal.abrir({ kicker: "TERMINAL ANALÍTICO", titulo: "LAUDO DE PADRONIZAÇÃO" });
    if (e.aprovado) { c.appendChild(CQ.el("div", "aviso aviso-ok", "Laudo já aprovado nesta fase.")); return; }
    c.appendChild(CQ.el("div", "aviso aviso-info",
      "<strong>Dados:</strong> MM(KHP) = " + fmt(P.mmKHP, 2) + " g/mol · C nominal = " + fmt(P.concNominal, 4) + " mol/L<br>" +
      [0, 1, 2].map((i) => "R" + (i + 1) + ": " + fmt(e.massas[i], 4) + " g → " + fmt(e.volumes[i], 2) + " mL").join(" &nbsp;|&nbsp; ") +
      "<br>Trabalhe com pelo menos 4 algarismos significativos nas concentrações."));

    const campos = [
      ["c1", "Concentração R1 (mol/L)"], ["c2", "Concentração R2 (mol/L)"], ["c3", "Concentração R3 (mol/L)"],
      ["media", "Média (mol/L)"], ["dp", "Desvio padrão s (mol/L)"], ["dpr", "DPR / CV (%)"],
      ["fator", "Fator de correção f = C real / C nominal"]
    ];
    const form = CQ.el("form", "pilha");
    const grade = CQ.el("div", "grade3");
    const entradas = {}, marcas = {};
    campos.forEach(([id, rot]) => {
      const d = CQ.el("div");
      d.appendChild(CQ.el("label", "rot", rot));
      const i = CQ.el("input", "campo");
      i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.placeholder = id === "dpr" ? "Ex.: 0,25" : id === "fator" ? "Ex.: 0,9650" : "Ex.: 0,09650";
      entradas[id] = i; d.appendChild(i);
      marcas[id] = CQ.el("div", "item-res"); d.appendChild(marcas[id]);
      grade.appendChild(d);
    });
    form.appendChild(grade);
    const dp = CQ.el("div");
    dp.appendChild(CQ.el("label", "rot", "Parecer: por que a concentração real difere da nominal? A precisão da triplicata é aceitável? Qual concentração deve ir para o rótulo?"));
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
        if (!isFinite(resp[id]) || resp[id] < 0) return erro("Preencha todos os campos com valores numéricos.");
      }
      if (parecer.value.trim().length < 20) return erro("Escreva um parecer um pouco mais completo (mínimo de 20 caracteres).");
      enviar.disabled = true;
      let r;
      try {
        r = await CQ.enviarLaudo(resp, { massas: e.massas, volumes: e.volumes }, parecer.value.trim());
      } catch (x) {
        enviar.disabled = false;
        return erro(x.message);
      }
      r.itens.forEach((it) => {
        marcas[it.id].className = "item-res " + (it.certo ? "c" : "e");
        marcas[it.id].textContent = it.certo ? "✔ Correto" : "✘ Revise";
      });
      const avisos = (r.avisos || []).map((a) => "<br>⚠️ " + CQ.esc(a)).join("");
      if (r.aprovado) {
        e.aprovado = true; painel();
        fb.className = "aviso aviso-ok";
        fb.innerHTML = "✅ <strong>Laudo aprovado e registrado na planilha do professor!</strong> Rigor: " + r.rigor +
          "/100 · Nota: " + r.nota + "/100 · <strong>+" + r.xp + " XP</strong>." + avisos;
        enviar.classList.add("oculto"); sair.classList.remove("oculto");
        CQ.falar("PROFESSOR", "Agora sim: sua solução de NaOH tem concentração conhecida e pode ser usada como titulante. Atualize o rótulo do frasco!", "ok");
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
      CQ.abrirHub(e.aprovado ? "🎉 Fase 2 concluída! Sua solução de NaOH está padronizada." : null);
    });
  }

  CQ.registrarFase({
    id: 2,
    titulo: "PADRONIZAÇÃO DO NaOH",
    descricao: "Sua solução ainda não é confiável. Titule-a em triplicata contra o biftalato de potássio (padrão primário) e descubra a concentração real.",
    iniciar
  });
})();
