// =====================================================================
// CHEMQUEST — MOTOR COMUM (personagens, mapa, diálogo, modal, servidor)
// Este arquivo não contém gabarito: a correção é feita no Apps Script.
// =====================================================================
(function () {
  "use strict";
  const CQ = (window.CQ = { fases: [] });
  const $ = (id) => document.getElementById(id);
  CQ.$ = $;

  // ---------- utilidades ----------
  CQ.num = (s) => {
    const v = parseFloat(String(s).trim().replace(",", "."));
    return isFinite(v) ? v : NaN;
  };
  CQ.fmt = (v, d) => Number(v).toFixed(d).replace(".", ",");
  CQ.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  CQ.el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  CQ.embaralhar = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  CQ.mostrarTela = (id) => {
    ["tela-login", "tela-hub", "tela-jogo"].forEach((t) => $(t).classList.toggle("oculto", t !== id));
    window.scrollTo(0, 0);
  };
  CQ.registrarFase = (f) => {
    CQ.fases.push(f);
    CQ.fases.sort((a, b) => a.id - b.id);
  };

  // ---------- níveis ----------
  CQ.NIVEIS = [
    [0, "Estagiário(a)"], [100, "Técnico(a) de Laboratório"], [220, "Analista Júnior"],
    [360, "Analista Pleno"], [520, "Analista Sênior"], [700, "Químico(a) Responsável"]
  ];
  CQ.nivel = (xp) => {
    let i = 0;
    while (i + 1 < CQ.NIVEIS.length && xp >= CQ.NIVEIS[i + 1][0]) i++;
    const base = CQ.NIVEIS[i][0];
    const prox = i + 1 < CQ.NIVEIS.length ? CQ.NIVEIS[i + 1][0] : null;
    return { n: i + 1, nome: CQ.NIVEIS[i][1], prox, pct: prox ? ((xp - base) / (prox - base)) * 100 : 100 };
  };

  // ---------- servidor ----------
  CQ.sessao = null; // { matricula, pin, nome, turma, personagem, progresso }
  CQ.api = async function (acao, dados) {
    const url = (window.CQ_CONFIG || {}).API_URL;
    if (!url) throw new Error("Servidor não configurado: o professor precisa colar a URL do Apps Script em js/config.js.");
    const corpo = Object.assign({ acao }, CQ.sessao ? { matricula: CQ.sessao.matricula, pin: CQ.sessao.pin } : {}, dados || {});
    $("carregando").classList.remove("oculto");
    try {
      let r;
      try {
        // Sem cabeçalhos: requisição "simples", aceita pelo Apps Script sem preflight de CORS.
        r = await fetch(url, { method: "POST", body: JSON.stringify(corpo), redirect: "follow" });
      } catch (e) {
        throw new Error("Sem conexão com o servidor. Verifique a internet e tente de novo.");
      }
      let j;
      try { j = await r.json(); } catch (e) { throw new Error("Resposta inesperada do servidor. Avise o professor."); }
      if (!j.ok) throw new Error(j.erro || "Erro no servidor.");
      return j;
    } finally {
      $("carregando").classList.add("oculto");
    }
  };

  // ---------- sprites ----------
  CQ.sprite = function (ctx, cls, x, y, escala, frame) {
    frame = frame || 0;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(escala, escala);
    const bob = frame % 2 === 1 ? -1 : 0;
    const r = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
    r("rgba(0,0,0,0.35)", 3, 14, 10, 2);
    if (cls === "pesquisador") {
      r("#451a03", 4, 1 + bob, 8, 3); r("#fed7aa", 4, 3 + bob, 8, 5);
      r("#38bdf8", 4, 4 + bob, 3, 2); r("#38bdf8", 9, 4 + bob, 3, 2); r("#0f172a", 7, 4 + bob, 2, 1);
      r("#f8fafc", 3, 8 + bob, 10, 5); r("#2563eb", 7, 8 + bob, 2, 3);
      r("#1e293b", 4, 13, 3, 2 - (frame % 2)); r("#1e293b", 9, 13, 3, 2 - ((frame + 1) % 2));
    } else if (cls === "pesquisadora") {
      r("#7c2d12", 6, 0 + bob, 4, 2); r("#7c2d12", 4, 2 + bob, 8, 2); r("#fed7aa", 4, 4 + bob, 8, 4);
      r("#0f172a", 5, 5 + bob, 1, 1); r("#0f172a", 10, 5 + bob, 1, 1);
      r("#ffffff", 3, 8 + bob, 10, 5); r("#10b981", 7, 8 + bob, 2, 4);
      r("#334155", 5, 13, 2, 2 - (frame % 2)); r("#334155", 9, 13, 2, 2 - ((frame + 1) % 2));
    } else if (cls === "professor") {
      r("#cbd5e1", 4, 1 + bob, 8, 2); r("#cbd5e1", 3, 3 + bob, 1, 3); r("#cbd5e1", 12, 3 + bob, 1, 3);
      r("#fdba74", 4, 3 + bob, 8, 5); r("#0f172a", 5, 5 + bob, 2, 1); r("#0f172a", 9, 5 + bob, 2, 1);
      r("#e2e8f0", 5, 7 + bob, 6, 1);
      r("#f8fafc", 3, 8 + bob, 10, 5); r("#b91c1c", 7, 8 + bob, 2, 4);
      r("#1e293b", 4, 13, 3, 2); r("#1e293b", 9, 13, 3, 2);
    } else {
      r("#581c87", 5, 0 + bob, 6, 2); r("#581c87", 3, 2 + bob, 10, 3); r("#1e1b4b", 4, 4 + bob, 8, 4);
      r("#facc15", 5, 5 + bob, 2, 1); r("#facc15", 9, 5 + bob, 2, 1);
      r("#6b21a8", 2, 8 + bob, 12, 6); r("#eab308", 7, 8 + bob, 2, 6);
      r("#090d16", 4, 14, 3, 1); r("#090d16", 9, 14, 3, 1);
    }
    ctx.restore();
  };
  CQ.avatar = function (canvasId, cls, escala) {
    const c = $(canvasId), ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    CQ.sprite(ctx, cls, 0, 0, escala, 0);
  };

  // ---------- diálogo, rigor, checklist, caderno ----------
  CQ.falar = function (quem, html, tom) {
    $("dlg-quem").textContent = quem;
    $("dlg-quem").className = tom === "erro" ? "erro" : tom === "ok" ? "ok" : "";
    $("dlg-texto").innerHTML = html;
  };
  CQ.partida = null; // estado da fase em andamento: { rigor, log, feitos }
  CQ.registrar = (evento) => { if (CQ.partida) CQ.partida.log.push(evento); };
  CQ.rigor = function (delta, motivo) {
    const p = CQ.partida;
    p.rigor = Math.max(0, Math.min(100, p.rigor + delta));
    if (motivo) CQ.registrar((delta > 0 ? "+" : "") + delta + " " + motivo);
    const e = $("hud-rigor");
    e.textContent = p.rigor + " pts";
    e.style.color = p.rigor >= 80 ? "var(--verde)" : p.rigor >= 50 ? "var(--ambar)" : "var(--verm)";
  };
  /** Aplica a penalidade só na primeira vez que a chave aparece. */
  CQ.penalizarUmaVez = function (chave, delta, motivo) {
    const p = CQ.partida;
    if (p.penal[chave]) return false;
    p.penal[chave] = true;
    CQ.rigor(delta, motivo);
    return true;
  };
  CQ.checklist = function (itens) {
    const ul = $("checklist");
    ul.innerHTML = "";
    itens.forEach((it) => {
      const li = CQ.el("li", it.ok ? "ok" : "", "<span>" + it.texto + "</span><strong>" + (it.ok ? "✔" : "Pendente") + "</strong>");
      ul.appendChild(li);
    });
  };
  CQ.caderno = function (linhas) {
    $("caderno").innerHTML = linhas.map((l) => "<div>" + l + "</div>").join("");
  };

  // ---------- modal ----------
  let aoFecharModal = null;
  CQ.modal = {
    abrir(opts) {
      $("modal-kicker").textContent = opts.kicker || "";
      $("modal-titulo").textContent = opts.titulo || "";
      $("modal-caixa").classList.toggle("quadro", !!opts.quadro);
      const corpo = $("modal-corpo");
      corpo.innerHTML = "";
      aoFecharModal = opts.aoFechar || null;
      $("modal").classList.remove("oculto");
      $("modal").scrollTop = 0;
      return corpo;
    },
    fechar() {
      if ($("modal").classList.contains("oculto")) return;
      $("modal").classList.add("oculto");
      const f = aoFecharModal;
      aoFecharModal = null;
      if (f) f();
    },
    aberto: () => !$("modal").classList.contains("oculto")
  };
  $("modal-fechar").addEventListener("click", () => CQ.modal.fechar());

  /**
   * Pergunta de múltipla escolha com retorno do professor.
   * opcoes: [{ texto, certo, retorno }]. Resolve quando a opção certa é escolhida.
   * Cada opção errada desconta `penalidade` pontos de rigor (uma vez).
   */
  CQ.escolha = function (cont, cfg) {
    return new Promise((resolve) => {
      cont.innerHTML = "";
      if (cfg.passo) cont.appendChild(CQ.el("div", "passos", cfg.passo));
      cont.appendChild(CQ.el("p", "pergunta", cfg.pergunta));
      const lista = CQ.el("div", "opcoes");
      const retorno = CQ.el("div", "aviso aviso-info oculto");
      const seguir = CQ.el("button", "btn btn-verde oculto", "Continuar ▶");
      seguir.type = "button";
      seguir.addEventListener("click", () => resolve());
      CQ.embaralhar(cfg.opcoes).forEach((op) => {
        const b = CQ.el("button", "btn opcao", op.texto);
        b.type = "button";
        b.addEventListener("click", () => {
          retorno.classList.remove("oculto");
          if (op.certo) {
            b.classList.add("certa");
            lista.querySelectorAll("button").forEach((x) => (x.disabled = true));
            retorno.className = "aviso aviso-ok";
            retorno.innerHTML = "✅ " + op.retorno;
            CQ.registrar("OK: " + cfg.id);
            seguir.classList.remove("oculto");
          } else {
            b.classList.add("errada");
            b.disabled = true;
            const pen = cfg.penalidade || 10;
            CQ.rigor(-pen, "erro em " + cfg.id);
            retorno.className = "aviso aviso-erro";
            retorno.innerHTML = "❌ (−" + pen + " de rigor) " + op.retorno;
          }
        });
        lista.appendChild(b);
      });
      cont.appendChild(lista);
      cont.appendChild(retorno);
      cont.appendChild(seguir);
    });
  };

  // ---------- mundo top-down ----------
  const W = 720, H = 440;
  const mundo = { estacoes: [], aoInteragir: null, rodando: false, teclas: {}, j: { x: 346, y: 240, w: 28, h: 28, vel: 170, frame: 0, t: 0 } };
  const cv = $("mapa-canvas"), ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  function perto() {
    const j = mundo.j, px = j.x + j.w / 2, py = j.y + j.h / 2;
    for (const st of mundo.estacoes) {
      if (Math.abs(px - (st.x + st.w / 2)) < st.w / 2 + 28 && Math.abs(py - (st.y + st.h / 2)) < st.h / 2 + 28) return st;
    }
    return null;
  }
  function colide(nx, ny) {
    const j = mundo.j;
    if (nx < 24 || ny < 56 || nx + j.w > W - 24 || ny + j.h > H - 20) return true;
    return mundo.estacoes.some((st) => nx < st.x + st.w && nx + j.w > st.x && ny < st.y + st.h && ny + j.h > st.y);
  }
  function interagir() {
    if (!mundo.rodando || CQ.modal.aberto()) return;
    const st = perto();
    if (st && mundo.aoInteragir) mundo.aoInteragir(st);
  }

  function icone(st, cx, cy) {
    const r = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
    if (st.icone === "balanca") { r("#e2e8f0", cx - 14, cy - 8, 28, 18); r("#0ea5e9", cx - 10, cy - 5, 20, 9); }
    else if (st.icone === "frasco") { r(st.cor, cx - 8, cy - 10, 16, 20); r("#f8fafc", cx - 5, cy - 4, 10, 6); r("#0f172a", cx - 4, cy - 13, 8, 3); }
    else if (st.icone === "armario") { r("#92400e", cx - 18, cy - 13, 36, 24); r("#b45309", cx - 16, cy - 11, 15, 20); r("#b45309", cx + 1, cy - 11, 15, 20); r("#fde68a", cx - 3, cy - 2, 2, 3); r("#fde68a", cx + 2, cy - 2, 2, 3); }
    else if (st.icone === "quadro") {
      r("#064e3b", cx - 34, cy - 15, 68, 28);
      ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2; ctx.strokeRect(cx - 34, cy - 15, 68, 28);
      ctx.fillStyle = "#ecfdf5"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
      ctx.fillText(st.giz || "C = n / V", cx, cy + 2);
    }
    else if (st.icone === "bancada") { r("#cbd5e1", cx - 24, cy - 16, 3, 30); r("#93c5fd", cx - 6, cy - 2, 14, 14); r("#e2e8f0", cx - 2, cy - 14, 6, 12); r("#38bdf8", cx + 14, cy + 2, 10, 10); }
    else if (st.icone === "terminal") { r("#0f172a", cx - 18, cy - 14, 36, 24); r("#10b981", cx - 14, cy - 10, 28, 16); }
  }

  function desenhar() {
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) {
      ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? "#1e293b" : "#172033";
      ctx.fillRect(x, y, 32, 32);
    }
    ctx.fillStyle = "#334155"; ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 50, W, 4);
    [90, 310, 530].forEach((wx) => {
      ctx.fillStyle = "#0284c7"; ctx.fillRect(wx, 10, 100, 30);
      ctx.fillStyle = "#7dd3fc"; ctx.fillRect(wx + 4, 14, 42, 22); ctx.fillRect(wx + 52, 14, 42, 22);
    });
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, 20, H); ctx.fillRect(W - 20, 0, 20, H); ctx.fillRect(0, H - 16, W, 16);

    const p = perto();
    for (const st of mundo.estacoes) {
      const cx = Math.round(st.x + st.w / 2), cy = Math.round(st.y + st.h / 2);
      if (st.icone === "npc") {
        CQ.sprite(ctx, "professor", st.x + 2, st.y + 4, 2, Math.floor(performance.now() / 600) % 2);
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(st.x + 4, st.y + 6, st.w, st.h);
        ctx.fillStyle = "#475569"; ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.fillStyle = "#64748b"; ctx.fillRect(st.x + 3, st.y + 3, st.w - 6, st.h - 10);
        icone(st, cx, cy);
      }
      if (p && p.id === st.id) {
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3;
        ctx.strokeRect(st.x - 2, st.y - 2, st.w + 4, st.h + 4);
      }
      if (st.feito && st.feito()) {
        ctx.fillStyle = "#10b981"; ctx.fillRect(st.x + st.w - 12, st.y - 4, 14, 14);
        ctx.fillStyle = "#022c22"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("✓", st.x + st.w - 5, st.y + 7);
      }
      ctx.fillStyle = "#f8fafc"; ctx.font = "bold 10px Inter, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(st.tag, cx, st.y + st.h + 12);
    }
    CQ.sprite(ctx, CQ.sessao ? CQ.sessao.personagem : "pesquisador", mundo.j.x - 2, mundo.j.y - 2, 2, mundo.j.frame);

    const dica = $("dica");
    if (p && !CQ.modal.aberto()) {
      dica.textContent = "[ESPAÇO / E] " + p.rotulo;
      dica.classList.remove("oculto");
    } else dica.classList.add("oculto");
  }

  let ultimo = 0;
  function quadro(ts) {
    if (!mundo.rodando) return;
    const dt = Math.min((ts - ultimo) / 1000, 0.1);
    ultimo = ts;
    const k = mundo.teclas, j = mundo.j;
    if (!CQ.modal.aberto()) {
      let vx = 0, vy = 0;
      if (k.w || k.arrowup) vy -= 1;
      if (k.s || k.arrowdown) vy += 1;
      if (k.a || k.arrowleft) vx -= 1;
      if (k.d || k.arrowright) vx += 1;
      if (vx || vy) {
        const len = Math.hypot(vx, vy);
        const nx = j.x + (vx / len) * j.vel * dt, ny = j.y + (vy / len) * j.vel * dt;
        if (!colide(nx, j.y)) j.x = nx;
        if (!colide(j.x, ny)) j.y = ny;
        j.t += dt;
        if (j.t > 0.16) { j.frame = (j.frame + 1) % 2; j.t = 0; }
      } else j.frame = 0;
    }
    desenhar();
    requestAnimationFrame(quadro);
  }

  CQ.mundo = {
    iniciar(estacoes, aoInteragir) {
      mundo.estacoes = estacoes;
      mundo.aoInteragir = aoInteragir;
      mundo.teclas = {};
      mundo.j.x = 346; mundo.j.y = 240;
      if (!mundo.rodando) { mundo.rodando = true; requestAnimationFrame(quadro); }
    },
    parar() { mundo.rodando = false; mundo.teclas = {}; }
  };

  const digitando = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  window.addEventListener("keydown", (e) => {
    if (!mundo.rodando || digitando(e)) return;
    if (e.key === "Escape") { CQ.modal.fechar(); return; }
    if (CQ.modal.aberto()) return;
    const key = e.key.toLowerCase();
    mundo.teclas[key] = true;
    if (key.startsWith("arrow") || key === " ") e.preventDefault();
    if (key === " " || key === "e" || key === "enter") interagir();
  });
  window.addEventListener("keyup", (e) => { mundo.teclas[e.key.toLowerCase()] = false; });
  window.addEventListener("blur", () => { mundo.teclas = {}; });
  document.querySelectorAll(".dpad [data-dir]").forEach((b) => {
    const k = b.dataset.dir;
    const on = (e) => { e.preventDefault(); mundo.teclas[k] = true; };
    const off = (e) => { e.preventDefault(); mundo.teclas[k] = false; };
    b.addEventListener("pointerdown", on);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, off));
  });
  $("btn-acao").addEventListener("click", interagir);
})();
