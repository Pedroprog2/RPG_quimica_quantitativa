// =====================================================================
// CHEMQUEST — ENTRADA, MAPA DE FASES E CICLO DE CADA FASE
// =====================================================================
(function () {
  "use strict";
  const CQ = window.CQ, $ = CQ.$;
  let classe = "pesquisador";

  // ---------- tela de entrada ----------
  ["pesquisador", "pesquisadora", "alquimista"].forEach((c) => CQ.avatar("prev-" + c, c, 4));
  (window.CQ_CONFIG.TURMAS || []).forEach((t) => {
    const o = document.createElement("option");
    o.textContent = t;
    $("in-turma").appendChild(o);
  });
  function selecionarClasse(c) {
    classe = c;
    document.querySelectorAll(".cartao-classe").forEach((b) => b.classList.toggle("sel", b.dataset.classe === c));
  }
  document.querySelectorAll(".cartao-classe").forEach((b) => b.addEventListener("click", () => selecionarClasse(b.dataset.classe)));

  try {
    const salvo = JSON.parse(localStorage.getItem("chemquest_id") || "null");
    if (salvo) {
      $("in-nome").value = salvo.nome || "";
      $("in-mat").value = salvo.matricula || "";
      if (salvo.turma) $("in-turma").value = salvo.turma;
      if (salvo.personagem) selecionarClasse(salvo.personagem);
    }
  } catch (e) { /* armazenamento indisponível: segue sem preencher */ }

  function erroLogin(msg) {
    $("login-erro").textContent = msg;
    $("login-erro").classList.remove("oculto");
  }

  $("btn-entrar").addEventListener("click", async () => {
    const nome = $("in-nome").value.trim(), matricula = $("in-mat").value.trim();
    const pin = $("in-pin").value.trim(), turma = $("in-turma").value;
    if (nome.length < 3 || matricula.length < 4) return erroLogin("Preencha seu nome completo e uma matrícula válida (mínimo 4 caracteres).");
    if (!/^\d{4,8}$/.test(pin)) return erroLogin("O PIN deve ter de 4 a 8 dígitos numéricos.");
    $("login-erro").classList.add("oculto");
    try {
      CQ.sessao = null;
      const r = await CQ.api("entrar", { nome, matricula, pin, turma, personagem: classe });
      CQ.sessao = { matricula: r.aluno.matricula, pin, nome: r.aluno.nome, turma: r.aluno.turma, personagem: r.aluno.personagem || classe, progresso: r.progresso };
      try {
        localStorage.setItem("chemquest_id", JSON.stringify({ nome: CQ.sessao.nome, matricula, turma: CQ.sessao.turma, personagem: CQ.sessao.personagem }));
      } catch (e) { /* ignora */ }
      $("in-pin").value = "";
      CQ.abrirHub(r.novo ? "Cadastro criado! Guarde seu PIN: ele será pedido nos próximos acessos." : null);
    } catch (e) {
      erroLogin(e.message);
    }
  });

  $("btn-sair").addEventListener("click", () => {
    CQ.sessao = null;
    CQ.mostrarTela("tela-login");
  });

  // ---------- mapa de fases ----------
  function situacao(fase) {
    const prog = CQ.sessao.progresso, st = prog.fases[String(fase.id)] || { tentativas: 0, aprovado: false };
    const ant = fase.id === 1 ? { aprovado: true } : prog.fases[String(fase.id - 1)] || {};
    return { st, liberada: !!ant.aprovado, esgotada: !st.aprovado && st.tentativas >= prog.maxTentativas };
  }

  CQ.abrirHub = function (msg) {
    const s = CQ.sessao, nv = CQ.nivel(s.progresso.xp);
    CQ.mundo.parar();
    CQ.partida = null;
    CQ.avatar("hub-avatar", s.personagem, 2);
    $("hub-nome").textContent = s.nome;
    $("hub-meta").textContent = "Matrícula: " + s.matricula + (s.turma ? " · " + s.turma : "");
    $("hub-nivel").textContent = nv.n + " — " + nv.nome;
    $("hub-xp").textContent = s.progresso.xp + " XP" + (nv.prox ? " (próximo nível: " + nv.prox + ")" : "");
    $("hub-barra").style.width = nv.pct + "%";

    const trilha = $("trilha");
    trilha.innerHTML = "";
    CQ.fases.forEach((f) => {
      const { st, liberada, esgotada } = situacao(f);
      const card = CQ.el("button", "caixa fase-card " + (st.aprovado ? "feita" : liberada ? "aberta" : "bloq"));
      card.type = "button";
      let status;
      if (st.aprovado) status = '<span class="fase-status" style="color:var(--verde)">✔ Concluída · nota ' + st.nota + "</span>";
      else if (!liberada) status = '<span class="fase-status" style="color:var(--txt3)">🔒 Conclua a fase anterior</span>';
      else if (f.emBreve) status = '<span class="fase-status" style="color:var(--ciano)">🚧 Liberada · em construção</span>';
      else if (esgotada) status = '<span class="fase-status" style="color:var(--verm)">Envios esgotados · procure o professor</span>';
      else status = '<span class="fase-status" style="color:var(--ambar)">▶ Disponível · envios usados: ' + st.tentativas + "/" + CQ.sessao.progresso.maxTentativas + "</span>";
      card.innerHTML = '<span class="selo pixel">FASE ' + f.id + "</span><h3>" + f.titulo + "</h3><p>" + f.descricao + "</p>" + status;
      card.addEventListener("click", () => {
        if (!liberada) return avisoHub("Fase bloqueada: conclua a fase " + (f.id - 1) + " para liberar esta.");
        if (f.emBreve) return avisoHub(f.recado);
        if (st.aprovado) return avisoHub("Você já concluiu esta fase com nota " + st.nota + ". Siga para a próxima!");
        if (esgotada) return avisoHub("Você usou todos os envios desta fase. Procure o professor para liberar uma nova tentativa.");
        iniciarFase(f);
      });
      trilha.appendChild(card);
    });
    avisoHub(msg);
    CQ.mostrarTela("tela-hub");
  };

  function avisoHub(msg) {
    $("hub-msg").innerHTML = msg || "";
    $("hub-msg").classList.toggle("oculto", !msg);
  }

  // ---------- ciclo de uma fase ----------
  async function iniciarFase(fase) {
    let r;
    try {
      r = await CQ.api("iniciar", { fase: fase.id });
    } catch (e) {
      return avisoHub("⚠️ " + CQ.esc(e.message));
    }
    CQ.partida = { fase, params: r.params, rigor: 100, log: [], penal: {}, tentativas: r.tentativas, max: r.maxTentativas };
    CQ.avatar("hud-avatar", CQ.sessao.personagem, 2);
    $("hud-nome").textContent = CQ.sessao.nome;
    $("hud-fase").textContent = "Fase " + fase.id + " — " + fase.titulo;
    CQ.rigor(0);
    CQ.atualizarTentativas();
    CQ.mostrarTela("tela-jogo");
    fase.iniciar(CQ.partida);
  }

  CQ.atualizarTentativas = function () {
    $("hud-tent").textContent = CQ.partida.tentativas + " / " + CQ.partida.max;
  };

  /** Envia o laudo ao servidor; quem corrige e registra é o Apps Script. */
  CQ.enviarLaudo = async function (respostas, dados, parecer) {
    const p = CQ.partida;
    const r = await CQ.api("enviar", { fase: p.fase.id, respostas, dados, parecer, rigor: p.rigor, log: p.log });
    p.tentativas = r.tentativa;
    CQ.sessao.progresso = r.progresso;
    CQ.atualizarTentativas();
    return r;
  };

  $("btn-mapa").addEventListener("click", () => {
    CQ.modal.fechar();
    CQ.abrirHub("Você saiu da fase. O progresso de bancada desta partida não é salvo: só o laudo enviado conta.");
  });
})();
