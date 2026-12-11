// =====================================================================
// FASE 3 — ACIDEZ DO VINAGRE COM O NaOH PADRONIZADO
// O teor real do vinagre e os pontos finais ficam no servidor.
// Aqui ficam só as regras de bancada; o laudo é corrigido no Apps Script.
// =====================================================================
(function () {
  "use strict";
  const CQ = window.CQ, fmt = CQ.fmt;
  let P, e;

  const estacoes = [
    { id: "epi", tag: "EPIs", rotulo: "Armário de EPIs", x: 52, y: 76, w: 88, h: 52, icone: "armario", feito: () => e.epi },
    { id: "am", tag: "Amostra", rotulo: "Amostra de vinagre", x: 170, y: 76, w: 88, h: 52, icone: "frasco", cor: "#fde68a", feito: () => e.amostra },
    { id: "prof", tag: "Professor", rotulo: "Falar com o professor", x: 306, y: 84, w: 36, h: 44, icone: "npc" },
    { id: "vid", tag: "Vidrarias", rotulo: "Armário de vidrarias", x: 400, y: 76, w: 100, h: 52, icone: "armario", feito: () => e.vid },
    { id: "quadro", tag: "Quadro", rotulo: "Quadro: diluição e acidez", x: 538, y: 76, w: 124, h: 52, icone: "quadro", giz: "C₁V₁ = C₂V₂" },
    { id: "dil", tag: "Diluição", rotulo: "Bancada de diluição da amostra", x: 52, y: 210, w: 72, h: 80, icone: "bancada", feito: () => e.dil },
    { id: "bur", tag: "Bureta", rotulo: "Preparar a bureta", x: 596, y: 210, w: 72, h: 80, icone: "armario", feito: () => e.bureta },
    { id: "tit", tag: "Titulação", rotulo: "Bancada de titulação", x: 230, y: 318, w: 120, h: 64, icone: "bancada", feito: () => titulou() },
    { id: "laudo", tag: "Laudo", rotulo: "Terminal de laudo", x: 410, y: 318, w: 120, h: 64, icone: "terminal", feito: () => e.aprovado }
  ];
  const titulou = () => e.volumes.every((v) => v !== null);

  function missaoTexto() {
    return "Determine a acidez do vinagre do lote <strong>" + P.lote + "</strong>, em % (m/v) de ácido acético. Dilua <strong>" +
      P.volAmostra_mL + " mL</strong> da amostra em balão de <strong>" + P.volBalao_mL + " mL</strong> e titule alíquotas de <strong>" +
      P.volAliquota_mL + " mL</strong> da solução diluída, em triplicata, com o seu NaOH padronizado (<strong>" + fmt(P.concNaOH, 4) + " mol/L</strong>).";
  }

  function painel() {
    CQ.checklist([
      { texto: "1. Vestir os EPIs", ok: e.epi },
      { texto: "2. Coletar a amostra", ok: e.amostra },
      { texto: "3. Escolher as vidrarias", ok: e.vid },
      { texto: "4. Diluir a amostra", ok: e.dil },
      { texto: "5. Preparar a bureta", ok: e.bureta },
      { texto: "6. Titular em triplicata", ok: titulou() },
      { texto: "7. Emitir o laudo", ok: e.aprovado }
    ]);
    CQ.caderno([
      "Lote: <strong>" + P.lote + "</strong>",
      "NaOH padronizado: <strong>" + fmt(P.concNaOH, 4) + " mol/L</strong>",
      "Diluição: <strong>" + P.volAmostra_mL + " mL → " + P.volBalao_mL + " mL</strong>",
      "Alíquota titulada: <strong>" + P.volAliquota_mL + " mL</strong>",
      "MM (CH<sub>3</sub>COOH): <strong>" + fmt(P.mmHAc, 2) + " g/mol</strong>",
      "Acidez mínima: <strong>" + fmt(P.acidezMinima, 2) + " g/100 mL</strong>",
      "Volumes de NaOH: " + [0, 1, 2].map((i) => "<strong style='color:var(--verde)'>" + (e.volumes[i] === null ? "—" : fmt(e.volumes[i], 2)) + "</strong>").join(" · ") + " mL"
    ]);
  }

  function iniciar(partida) {
    P = partida.params;
    e = { epi: false, amostra: false, vid: false, dil: false, bureta: false, pfs: null, atual: [0, 0, 0], volumes: [null, null, null], rep: 0, aprovado: false };
    painel();
    CQ.falar("PROFESSOR", "Chegou trabalho de verdade: o controle de qualidade pediu um laudo. " + missaoTexto() +
      " O vinagre só é aprovado com pelo menos " + fmt(P.acidezMinima, 2) + " g de ácido acético por 100 mL.");
    CQ.mundo.iniciar(estacoes, interagir);
  }

  function semEPI() {
    if (e.epi) return false;
    const pen = CQ.penalizarUmaVez("semEPI", -15, "manuseou amostra/reagente sem EPI");
    CQ.falar("PROFESSOR" + (pen ? " (−15 DE RIGOR)" : ""), "Terceira fase e ainda sem EPI? Jaleco, óculos e luvas primeiro.", "erro");
    return true;
  }

  function interagir(st) {
    if (st.id === "prof") return professor();
    if (st.id === "quadro") return quadro();
    if (st.id === "epi") {
      if (!e.epi) { e.epi = true; painel(); CQ.registrar("OK: EPI"); }
      return CQ.falar("ARMÁRIO DE EPIs", "EPIs vestidos.", "ok");
    }
    if (st.id === "am") {
      if (e.amostra) return CQ.falar("AMOSTRA", "O frasco do lote " + P.lote + " já está na sua bancada.");
      if (semEPI()) return;
      e.amostra = true; painel(); CQ.registrar("OK: amostra");
      return CQ.falar("AMOSTRA COLETADA", "Vinagre de álcool, lote " + P.lote + ". Você homogeneizou o frasco por inversão antes de abrir.", "ok");
    }
    if (st.id === "vid") return vidrarias();
    if (st.id === "dil") {
      if (!e.amostra || !e.vid) return CQ.falar("BANCADA DE DILUIÇÃO", "Traga a amostra de vinagre e as vidrarias corretas para diluir.", "erro");
      if (e.dil) return CQ.falar("BANCADA DE DILUIÇÃO", "A amostra já está diluída e as três alíquotas de " + P.volAliquota_mL + " mL estão nos erlenmeyers.");
      return diluicao();
    }
    if (st.id === "bur") return bureta();
    if (st.id === "tit") {
      if (!e.dil || !e.bureta) return CQ.falar("BANCADA BLOQUEADA", "Para titular você precisa das alíquotas da amostra diluída e da bureta preparada.", "erro");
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
    else if (!e.amostra) dica = "Pegue o frasco de vinagre do lote a analisar.";
    else if (!e.vid) dica = "Escolha vidrarias de transferência e de diluição com exatidão volumétrica.";
    else if (!e.dil) dica = "Faça a diluição na bancada da esquerda. Atenção ao menisco da pipeta.";
    else if (!e.bureta) dica = "Prepare a bureta. Qual solução é o titulante?";
    else if (!titulou()) dica = "Titule as três alíquotas até o primeiro rosa-claro persistente.";
    else dica = "No laudo: volume médio → concentração na solução diluída → concentração no vinagre (fator de diluição) → % (m/v). E conclua: o lote atende ao mínimo?";
    CQ.falar("PROFESSOR", "Missão: " + missaoTexto() + " <br><strong>Dica:</strong> " + dica);
  }

  function quadro() {
    const c = CQ.modal.abrir({ kicker: "MURAL DO LABORATÓRIO", titulo: "ACIDEZ DO VINAGRE", quadro: true });
    c.innerHTML =
      '<div class="formula">CH<sub>3</sub>COOH + NaOH → CH<sub>3</sub>COONa + H<sub>2</sub>O &nbsp;(1 : 1)</div>' +
      '<div class="formula">C<sub>diluída</sub> = C<sub>NaOH</sub> × V<sub>NaOH</sub> / V<sub>alíquota</sub></div>' +
      '<div class="formula">C<sub>vinagre</sub> = C<sub>diluída</sub> × (V<sub>balão</sub> / V<sub>amostra</sub>)</div>' +
      '<div class="formula">% (m/v) = C<sub>vinagre</sub> (mol/L) × MM (g/mol) / 10</div>' +
      "<ul>" +
      "<li><strong>Por que diluir:</strong> o vinagre tem cerca de 0,7 mol/L de ácido acético. A diluição leva o gasto de titulante para a faixa confortável da bureta e permite várias alíquotas da mesma solução.</li>" +
      "<li><strong>Fator de diluição:</strong> V<sub>balão</sub> / V<sub>amostra</sub>. A quantidade de ácido não muda ao adicionar água; só a concentração.</li>" +
      "<li><strong>Pipeta volumétrica:</strong> calibrada para <em>escoar</em> (TD) o volume nominal. A gota que fica na ponta já foi considerada: não se sopra.</li>" +
      "<li><strong>% (m/v):</strong> gramas de ácido acético em 100 mL de vinagre.</li>" +
      "</ul>";
  }

  function vidrarias() {
    if (e.vid) return CQ.falar("ARMÁRIO DE VIDRARIAS", "Pipetas volumétricas e balão de " + P.volBalao_mL + " mL já separados.");
    const c = CQ.modal.abrir({ kicker: "ARMÁRIO", titulo: "ESCOLHA AS VIDRARIAS" });
    const V = P.volAmostra_mL;
    CQ.escolha(c, {
      id: "vidraria de transferência", pergunta: "Com o que medir os " + V + " mL de vinagre que irão para o balão de " + P.volBalao_mL + " mL?",
      opcoes: [
        { texto: "Pipeta volumétrica de " + V + " mL", certo: true, retorno: "Correto: é a vidraria de transferência mais exata para um volume fixo." },
        { texto: "Proveta de " + V + " mL", retorno: "A proveta tem erro bem maior que a pipeta volumétrica, e ele seria multiplicado pelo fator de diluição no resultado." },
        { texto: "Pipeta graduada de " + V + " mL", retorno: "Serve para volumes variáveis, mas é menos exata que a volumétrica para um volume fixo." },
        { texto: "Béquer, pela marcação lateral", retorno: "A graduação do béquer é apenas aproximada (cerca de 5 %)." }
      ]
    }).then(() => {
      e.vid = true; painel(); CQ.modal.fechar();
      CQ.falar("VIDRARIAS SEPARADAS", "Pipetas volumétricas de " + V + " mL e de " + P.volAliquota_mL + " mL, balão volumétrico de " + P.volBalao_mL + " mL e pera de sucção.", "ok");
    });
  }

  // ---------------- diluição ----------------
  async function diluicao() {
    const c = CQ.modal.abrir({ kicker: "BANCADA", titulo: "DILUIÇÃO DA AMOSTRA" });
    await CQ.escolha(c, {
      id: "motivo da diluição", passo: "Etapa 1 de 6 · Planejamento", pergunta: "Por que diluir o vinagre antes de titular?",
      opcoes: [
        { texto: "Porque ele é concentrado demais (≈ 0,7 mol/L): a diluição leva o gasto de NaOH para a faixa adequada da bureta", certo: true, retorno: "Isso. Titular o vinagre puro exigiria alíquotas muito pequenas (erro relativo alto) ou mais de uma bureta de titulante." },
        { texto: "Porque a água neutraliza parte do ácido e facilita a viragem", retorno: "Água não neutraliza o ácido: a quantidade de matéria de ácido acético é a mesma antes e depois da diluição." },
        { texto: "Porque a fenolftaleína não funciona em soluções concentradas", retorno: "O indicador responde ao pH, não à diluição em si. O motivo é o volume de titulante." }
      ]
    });
    await CQ.escolha(c, {
      id: "ambientação da pipeta", passo: "Etapa 2 de 6 · Pipeta", pergunta: "A pipeta volumétrica está limpa, mas molhada de água destilada. Como proceder?",
      opcoes: [
        { texto: "Ambientar: aspirar um pouco do vinagre (de um béquer, não do frasco), molhar as paredes e descartar", certo: true, retorno: "Correto. E pipetar de um béquer evita contaminar o frasco da amostra." },
        { texto: "Pipetar direto: a água destilada não interfere", retorno: "A água aderida dilui a amostra dentro da pipeta: menos ácido é transferido do que o volume nominal indica." },
        { texto: "Aspirar com a boca para controlar melhor o menisco", retorno: "Nunca se pipeta com a boca. Use sempre pera ou pipetador." }
      ]
    });
    await pipeta(c);
    await CQ.escolha(c, {
      id: "escoamento da pipeta", passo: "Etapa 4 de 6 · Transferência", pergunta: "Menisco acertado. Como transferir o vinagre para o balão?",
      opcoes: [
        { texto: "Escoar livremente, com a ponta encostada na parede interna do balão, sem soprar a última gota", certo: true, retorno: "Isso. A pipeta volumétrica é calibrada considerando o líquido que fica retido na ponta." },
        { texto: "Soprar com a pera para expulsar a última gota", retorno: "A gota retida já está descontada na calibração (pipeta TD). Soprar transfere volume a mais." },
        { texto: "Escoar e sacudir a pipeta dentro do balão", retorno: "Sacudir transfere um volume indefinido. Basta encostar a ponta na parede e aguardar alguns segundos." }
      ]
    });
    await CQ.escolha(c, {
      id: "completar e homogeneizar", passo: "Etapa 5 de 6 · Balão volumétrico", pergunta: "O vinagre está no balão de " + P.volBalao_mL + " mL. E agora?",
      opcoes: [
        { texto: "Completar com água destilada até a marca, tampar e inverter de 10 a 15 vezes", certo: true, retorno: "Correto. Sem homogeneizar, as alíquotas retiradas teriam concentrações diferentes." },
        { texto: "Completar até a marca e já retirar as alíquotas", retorno: "Sem homogeneização, o líquido do colo é quase só água: as alíquotas não representariam a solução." },
        { texto: "Completar com mais vinagre até a marca", retorno: "Isso não é diluir: o balão ficaria com vinagre puro e o fator de diluição não existiria." }
      ]
    });
    await CQ.escolha(c, {
      id: "alíquotas", passo: "Etapa 6 de 6 · Alíquotas", pergunta: "Como retirar as três alíquotas de " + P.volAliquota_mL + " mL para os erlenmeyers?",
      opcoes: [
        { texto: "Com pipeta volumétrica de " + P.volAliquota_mL + " mL, ambientada com a própria solução diluída", certo: true, retorno: "Perfeito. Três alíquotas da mesma solução permitem avaliar a precisão." },
        { texto: "Com a mesma pipeta usada no vinagre puro, sem ambientar", retorno: "O resíduo de vinagre concentrado na pipeta contaminaria a primeira alíquota, que gastaria mais NaOH." },
        { texto: "Com uma proveta, para ser mais rápido", retorno: "A alíquota entra direto no cálculo: precisa de vidraria volumétrica." }
      ]
    });
    e.dil = true; painel(); CQ.modal.fechar();
    CQ.falar("AMOSTRA DILUÍDA", "Três erlenmeyers com " + P.volAliquota_mL + " mL da solução diluída, cada um com cerca de 50 mL de água destilada e 3 gotas de fenolftaleína.", "ok");
  }

  /** Minijogo: aspirar acima da marca e descer o menisco até ela. */
  function pipeta(c) {
    return new Promise((resolve) => {
      let nivel = 0; // 100 = marca de aferição
      c.innerHTML = "";
      c.appendChild(CQ.el("div", "passos", "Etapa 3 de 6 · Acerto do menisco da pipeta"));
      c.appendChild(CQ.el("p", "pergunta", "Aspire o vinagre com a pera até <strong>acima</strong> da marca e depois deixe escoar devagar até a <strong>parte inferior do menisco</strong> tangenciar a marca."));
      const linha = CQ.el("div", "duas-col");
      const cv = document.createElement("canvas");
      cv.width = 220; cv.height = 270; cv.style.width = "220px"; cv.style.height = "270px";
      linha.appendChild(cv);
      const lado = CQ.el("div", "pilha");
      const botoes = CQ.el("div", "botoes");
      [["⬆ aspirar forte", 38], ["⬆ aspirar leve", 4], ["⬇ escoar um fio", -1], ["💧 escoar gota", -0.1]].forEach(([t, v]) => {
        const b = CQ.el("button", "btn " + (v > 0 ? "btn-roxo" : "btn-rosa"), t);
        b.type = "button";
        b.addEventListener("click", () => {
          nivel = Math.max(0, Number((nivel + v).toFixed(2)));
          if (nivel > 112) {
            CQ.rigor(-10, "líquido entrou na pera");
            msg.className = "aviso aviso-erro";
            msg.innerHTML = "❌ (−10 de rigor) O vinagre entrou na pera de sucção! Ela ficou contaminada e a pipeta precisou ser lavada. Aspire com mais controle.";
            nivel = 0;
          } else {
            msg.className = "aviso aviso-info";
            msg.textContent = nivel > 100 ? "Há líquido acima da marca: escoe devagar até o menisco tangenciá-la." : "Continue aspirando até passar da marca.";
          }
          desenhar();
        });
        botoes.appendChild(b);
      });
      lado.appendChild(botoes);
      const msg = CQ.el("div", "aviso aviso-info", "Pipeta vazia, com a ponta mergulhada no vinagre.");
      lado.appendChild(msg);
      const ok = CQ.el("button", "btn btn-verde btn-grande", "✔ MENISCO NA MARCA");
      ok.type = "button";
      ok.addEventListener("click", () => {
        if (Math.abs(nivel - 100) <= 0.15) { CQ.registrar("OK: menisco da pipeta"); return resolve(); }
        msg.className = "aviso aviso-info";
        msg.textContent = nivel > 100 ? "Ainda há líquido acima da marca: continue escoando com cuidado."
          : "O menisco está abaixo da marca: falta volume. Aspire de novo até acima da marca e desça outra vez.";
      });
      lado.appendChild(ok);
      linha.appendChild(lado);
      c.appendChild(linha);

      function desenhar() {
        const g = cv.getContext("2d");
        g.clearRect(0, 0, 220, 270);
        const y = (p) => 255 - ((p - 94) / 14) * 240; // janela ampliada: 94 a 108
        g.fillStyle = "rgba(226,232,240,0.12)"; g.fillRect(95, 15, 30, 240);
        if (nivel >= 94) {
          const yl = Math.max(15, y(nivel));
          g.fillStyle = "#fde68a";
          g.beginPath();
          g.moveTo(95, 255); g.lineTo(95, yl - 4);
          g.quadraticCurveTo(110, yl + 4, 125, yl - 4);
          g.lineTo(125, 255); g.closePath(); g.fill();
        } else {
          g.fillStyle = "#94a3b8"; g.font = "11px Inter, sans-serif"; g.textAlign = "center";
          g.fillText(nivel === 0 ? "pipeta vazia" : "nível abaixo", 110, 150);
          if (nivel > 0) { g.fillText("da região da marca", 110, 166); g.fillText("(~" + Math.floor(nivel) + " %)", 110, 186); }
        }
        g.strokeStyle = "#e2e8f0"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(95, 15); g.lineTo(95, 255); g.moveTo(125, 15); g.lineTo(125, 255); g.stroke();
        g.strokeStyle = "#f8fafc"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(87, y(100)); g.lineTo(133, y(100)); g.stroke();
        g.fillStyle = "#fbbf24"; g.font = "bold 11px Inter, sans-serif"; g.textAlign = "left";
        g.fillText("◀ marca", 137, y(100) + 4);
        g.fillStyle = "#94a3b8"; g.font = "10px Inter, sans-serif"; g.textAlign = "center";
        g.fillText("haste da pipeta (ampliada)", 110, 268);
      }
      desenhar();
    });
  }

  async function bureta() {
    if (e.bureta) return CQ.falar("BURETA", "Bureta ambientada, sem bolhas e zerada com o NaOH " + fmt(P.concNaOH, 4) + " mol/L.");
    if (semEPI()) return;
    const c = CQ.modal.abrir({ kicker: "VIDRARIA", titulo: "PREPARO DA BURETA" });
    await CQ.escolha(c, {
      id: "titulante", passo: "Etapa 1 de 2 · Titulante", pergunta: "O que vai dentro da bureta?",
      opcoes: [
        { texto: "O NaOH que você padronizou (" + fmt(P.concNaOH, 4) + " mol/L), em bureta ambientada e zerada", certo: true, retorno: "Correto: o titulante é a solução de concentração conhecida com exatidão." },
        { texto: "NaOH recém-preparado, usando a concentração nominal", retorno: "Você viu na fase 2 que a concentração nominal do NaOH não é confiável. Sem padronizar, o erro vai direto para o laudo." },
        { texto: "A solução diluída de vinagre", retorno: "A amostra já foi medida com pipeta volumétrica e está nos erlenmeyers. Na bureta vai a solução padrão." }
      ]
    });
    await CQ.escolha(c, {
      id: "indicador", passo: "Etapa 2 de 2 · Indicador", pergunta: "Ácido acético (fraco) com NaOH (forte). Qual indicador?",
      opcoes: [
        { texto: "Fenolftaleína (pH 8,2–10,0)", certo: true, retorno: "Isso. No ponto de equivalência há acetato de sódio, cuja hidrólise deixa o pH em torno de 8,7." },
        { texto: "Alaranjado de metila (pH 3,1–4,4)", retorno: "Viraria logo no início da titulação, ainda na região tampão ácido acético/acetato." },
        { texto: "Azul de bromotimol (pH 6,0–7,6)", retorno: "O ponto de equivalência não é em pH 7: o acetato formado é uma base fraca. A viragem ocorreria antes do ponto de equivalência." }
      ]
    });
    e.bureta = true; painel(); CQ.modal.fechar();
    CQ.falar("BURETA PRONTA", "Bureta de 50 mL com o seu NaOH padronizado, ambientada, sem bolhas e zerada.", "ok");
  }

  // ---------------- titulação ----------------
  async function titulacao() {
    if (!e.pfs) {
      try {
        e.pfs = (await CQ.api("consultar", { fase: 3 })).dados.pontosFinais;
      } catch (x) {
        return CQ.falar("BANCADA DE TITULAÇÃO", CQ.esc(x.message), "erro");
      }
    }
    const c = CQ.modal.abrir({ kicker: "BANCADA EXPERIMENTAL", titulo: "ACIDEZ DO VINAGRE EM TRIPLICATA" });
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
    dir.appendChild(CQ.el("div", "aviso aviso-info", "Erlenmeyer: " + P.volAliquota_mL + " mL da solução diluída de vinagre + água destilada + 3 gotas de fenolftaleína. “Descartar e refazer” custa 5 pontos de rigor (nova alíquota)."));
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
        return CQ.falar("TRIPLICATA CONCLUÍDA!", "Volumes registrados. Vá ao <strong>terminal de laudo</strong> calcular a acidez do lote " + P.lote + ".", "ok");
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
      leitura.innerHTML = "Alíquota: <strong>" + P.volAliquota_mL + " mL</strong> · Volume escoado: <strong style='color:var(--ambar);font-size:16px'>" +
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
    const c = CQ.modal.abrir({ kicker: "TERMINAL ANALÍTICO", titulo: "LAUDO DE ACIDEZ — LOTE " + P.lote });
    if (e.aprovado) { c.appendChild(CQ.el("div", "aviso aviso-ok", "Laudo já aprovado nesta fase.")); return; }
    c.appendChild(CQ.el("div", "aviso aviso-info",
      "<strong>Dados:</strong> NaOH " + fmt(P.concNaOH, 4) + " mol/L · diluição " + P.volAmostra_mL + " mL → " + P.volBalao_mL +
      " mL · alíquota " + P.volAliquota_mL + " mL · MM(CH<sub>3</sub>COOH) = " + fmt(P.mmHAc, 2) + " g/mol<br>Volumes de NaOH: " +
      e.volumes.map((v) => fmt(v, 2) + " mL").join(" · ")));

    const campos = [
      ["vmedio", "1. Volume médio de NaOH (mL)", "Ex.: 21,35"],
      ["cdil", "2. Concentração de ácido acético na solução diluída (mol/L)", "Ex.: 0,07412"],
      ["cvin", "3. Concentração de ácido acético no vinagre (mol/L)", "Ex.: 0,7412"],
      ["teor", "4. Acidez do vinagre, em % (m/v) de ácido acético", "Ex.: 4,45"]
    ];
    const form = CQ.el("form", "pilha");
    const grade = CQ.el("div", "grade2");
    const entradas = {}, marcas = {};
    campos.forEach(([id, rot, ph]) => {
      const d = CQ.el("div");
      d.appendChild(CQ.el("label", "rot", rot));
      const i = CQ.el("input", "campo");
      i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.placeholder = ph;
      entradas[id] = i; d.appendChild(i);
      marcas[id] = CQ.el("div", "item-res"); d.appendChild(marcas[id]);
      grade.appendChild(d);
    });
    form.appendChild(grade);
    const dc = CQ.el("div");
    dc.appendChild(CQ.el("label", "rot", "5. Conclusão: o lote atende ao mínimo de " + fmt(P.acidezMinima, 2) + " g/100 mL?"));
    const sel = CQ.el("select", "campo", '<option value="">Selecione…</option><option value="sim">Conforme: atende ao mínimo</option><option value="nao">Não conforme: abaixo do mínimo</option>');
    dc.appendChild(sel);
    marcas.conforme = CQ.el("div", "item-res"); dc.appendChild(marcas.conforme);
    form.appendChild(dc);
    const dp = CQ.el("div");
    dp.appendChild(CQ.el("label", "rot", "6. Parecer: justifique a conclusão e explique como a diluição entrou no cálculo."));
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
        if (!isFinite(resp[id]) || resp[id] <= 0) return erro("Preencha os quatro cálculos com valores numéricos positivos.");
      }
      if (!sel.value) return erro("Selecione a conclusão sobre a conformidade do lote.");
      resp.conforme = sel.value;
      if (parecer.value.trim().length < 20) return erro("Escreva um parecer um pouco mais completo (mínimo de 20 caracteres).");
      enviar.disabled = true;
      let r;
      try {
        r = await CQ.enviarLaudo(resp, { volumes: e.volumes }, parecer.value.trim());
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
        CQ.falar("PROFESSOR", "Seu primeiro laudo de controle de qualidade! Repare no caminho: você preparou o titulante, padronizou e só então analisou uma amostra real.", "ok");
      } else if (r.restantes > 0) {
        fb.className = "aviso aviso-erro";
        fb.innerHTML = "Há itens incorretos (marcados acima). Refaça as contas no caderno e envie de novo. <strong>Envios restantes: " + r.restantes + ".</strong>" + avisos;
        enviar.disabled = false; rotuloEnvio();
      } else {
        fb.className = "aviso aviso-erro";
        fb.innerHTML = "Você usou todos os envios desta fase. O resultado foi registrado; procure o professor para rever os cálculos e liberar nova tentativa." + avisos;
        enviar.classList.add("oculto"); sair.classList.remove("oculto");
      }
    });
    sair.addEventListener("click", () => {
      CQ.modal.fechar();
      CQ.abrirHub(e.aprovado ? "🎉 Fase 3 concluída! Laudo de acidez do lote " + P.lote + " emitido." : null);
    });
  }

  CQ.registrarFase({
    id: 3,
    titulo: "ACIDEZ DO VINAGRE",
    descricao: "Use o seu NaOH padronizado em uma análise real: dilua a amostra de vinagre, titule em triplicata e decida se o lote atende à acidez mínima.",
    iniciar
  });
})();
