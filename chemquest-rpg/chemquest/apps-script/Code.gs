/**
 * ChemQuest RPG — servidor de correção (Google Apps Script)
 * ---------------------------------------------------------------
 * Cole este arquivo em Extensões > Apps Script da sua planilha e
 * implante como "App da Web" (veja o README).
 *
 * O jogo (GitHub Pages) NÃO contém gabarito. Tudo que é sigiloso
 * fica aqui: sorteio dos dados de cada matrícula, correção,
 * contagem de tentativas e liberação das fases.
 */

const CFG = {
  MAX_TENTATIVAS: 3,           // envios de laudo permitidos por fase
  TOLERANCIA: 0.01,            // erro relativo aceito nas respostas (1 %)
  LIBERAR_APOS_ESGOTAR: false, // true = libera a próxima fase mesmo sem aprovação
  MM_NAOH: 40.00               // g/mol (valor informado ao aluno no jogo)
};

const ABA_ALUNOS = 'Alunos';
const ABA_TENT = 'Tentativas';
const CAB_ALUNOS = ['Matricula', 'Nome', 'Turma', 'Personagem', 'PIN_hash', 'Criado_em'];
const CAB_TENT = ['Data_Hora', 'Matricula', 'Nome', 'Turma', 'Fase', 'Tentativa', 'Aprovado',
  'Acertos', 'Rigor', 'Nota', 'XP', 'Respostas_Aluno', 'Gabarito', 'Dados_Bancada',
  'Parecer', 'Registro_Bancada'];

/* ========================= ENTRADA HTTP ========================= */

function doGet() {
  return ContentService.createTextOutput('ChemQuest: servidor ativo.');
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    const lock = LockService.getScriptLock();
    lock.waitLock(25000);
    try {
      out = rotear(req);
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    out = { ok: false, erro: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function rotear(req) {
  if (req.acao === 'entrar') return entrar(req);
  if (req.acao === 'iniciar') return iniciar(req);
  if (req.acao === 'enviar') return enviar(req);
  throw new Error('Ação desconhecida.');
}

/* ========================= UTILITÁRIOS ========================= */

function segredo() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('SEGREDO');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('SEGREDO', s);
  }
  return s;
}

function hmac(txt) {
  return Utilities.computeHmacSha256Signature(txt, segredo());
}

function hex(bytes) {
  return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

/** Número pseudoaleatório em [0,1) fixo para cada (matrícula, rótulo). */
function frac(mat, rotulo) {
  const b = hmac(mat + '|' + rotulo);
  let n = 0;
  for (let i = 0; i < 4; i++) n = n * 256 + ((b[i] + 256) % 256);
  return n / 4294967296;
}

function normMat(m) {
  return String(m == null ? '' : m).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function pinHash(mat, pin) {
  return hex(hmac('pin|' + mat + '|' + pin));
}

function agora() {
  return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm:ss');
}

function aba(nome, cab) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.appendRow(cab);
    sh.setFrozenRows(1);
    sh.getRange('A:C').setNumberFormat('@');
  }
  return sh;
}

function texto(v, max) {
  return String(v == null ? '' : v).slice(0, max);
}

/* ========================= ALUNOS / LOGIN ========================= */

function entrar(req) {
  const mat = normMat(req.matricula);
  if (mat.length < 4) throw new Error('Matrícula inválida (mínimo 4 caracteres).');
  const pin = String(req.pin || '');
  if (!/^\d{4,8}$/.test(pin)) throw new Error('O PIN deve ter de 4 a 8 dígitos.');

  const sh = aba(ABA_ALUNOS, CAB_ALUNOS);
  const vals = sh.getDataRange().getValues();
  let linha = -1;
  for (let i = 1; i < vals.length; i++) {
    if (normMat(vals[i][0]) === mat) { linha = i; break; }
  }
  const h = pinHash(mat, pin);
  let aluno, novo = false;

  if (linha < 0) {
    const nome = texto(req.nome, 80).trim();
    if (nome.length < 3) throw new Error('Informe seu nome completo.');
    aluno = { matricula: mat, nome: nome, turma: texto(req.turma, 40), personagem: texto(req.personagem, 20) };
    sh.appendRow([mat, aluno.nome, aluno.turma, aluno.personagem, h, agora()]);
    novo = true;
  } else {
    const salvo = String(vals[linha][4] || '');
    if (!salvo) {
      sh.getRange(linha + 1, 5).setValue(h); // professor apagou o PIN: aluno define outro
    } else if (salvo !== h) {
      throw new Error('PIN incorreto para esta matrícula. Se esqueceu, procure o professor.');
    }
    aluno = { matricula: mat, nome: String(vals[linha][1]), turma: String(vals[linha][2]), personagem: String(vals[linha][3]) };
    const pers = texto(req.personagem, 20);
    if (pers && pers !== aluno.personagem) {
      sh.getRange(linha + 1, 4).setValue(pers);
      aluno.personagem = pers;
    }
  }
  return { ok: true, novo: novo, aluno: aluno, progresso: progresso(mat) };
}

function autenticar(req) {
  const mat = normMat(req.matricula);
  const vals = aba(ABA_ALUNOS, CAB_ALUNOS).getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (normMat(vals[i][0]) === mat) {
      if (String(vals[i][4]) !== pinHash(mat, String(req.pin || ''))) break;
      return { matricula: mat, nome: String(vals[i][1]), turma: String(vals[i][2]) };
    }
  }
  throw new Error('Sessão inválida. Entre novamente com matrícula e PIN.');
}

function progresso(mat) {
  const vals = aba(ABA_TENT, CAB_TENT).getDataRange().getValues();
  const fases = {};
  let xp = 0;
  for (let i = 1; i < vals.length; i++) {
    if (normMat(vals[i][1]) !== mat) continue;
    const f = String(vals[i][4]);
    if (!fases[f]) fases[f] = { tentativas: 0, aprovado: false, nota: 0 };
    fases[f].tentativas++;
    if (String(vals[i][6]) === 'SIM') {
      fases[f].aprovado = true;
      fases[f].nota = Number(vals[i][9]) || 0;
      xp += Number(vals[i][10]) || 0;
    }
  }
  return { xp: xp, maxTentativas: CFG.MAX_TENTATIVAS, fases: fases };
}

function faseLiberada(prog, fase) {
  if (fase === 1) return true;
  const ant = prog.fases[String(fase - 1)];
  if (!ant) return false;
  return ant.aprovado || (CFG.LIBERAR_APOS_ESGOTAR && ant.tentativas >= CFG.MAX_TENTATIVAS);
}

/* ========================= FASES ========================= */

const FASES = {
  1: { params: paramsFase1, corrigir: corrigirFase1 }
  // 2: { params: paramsFase2, corrigir: corrigirFase2 }  (padronização com biftalato)
};

function iniciar(req) {
  const al = autenticar(req);
  const fase = Number(req.fase);
  const def = FASES[fase];
  if (!def) throw new Error('Esta fase ainda não está disponível.');
  const prog = progresso(al.matricula);
  if (!faseLiberada(prog, fase)) throw new Error('Fase bloqueada: conclua a fase anterior primeiro.');
  const st = prog.fases[String(fase)] || { tentativas: 0, aprovado: false };
  return {
    ok: true, fase: fase, params: def.params(al.matricula),
    tentativas: st.tentativas, maxTentativas: CFG.MAX_TENTATIVAS, aprovado: st.aprovado
  };
}

function enviar(req) {
  const al = autenticar(req);
  const fase = Number(req.fase);
  const def = FASES[fase];
  if (!def) throw new Error('Esta fase ainda não está disponível.');
  let prog = progresso(al.matricula);
  if (!faseLiberada(prog, fase)) throw new Error('Fase bloqueada: conclua a fase anterior primeiro.');
  const st = prog.fases[String(fase)] || { tentativas: 0, aprovado: false };
  if (st.aprovado) throw new Error('Você já foi aprovado(a) nesta fase.');
  if (st.tentativas >= CFG.MAX_TENTATIVAS) throw new Error('Tentativas esgotadas nesta fase. Procure o professor.');

  const c = def.corrigir(al.matricula, req.respostas || {}, req.dados || {});
  let rigor = Math.round(Number(req.rigor));
  if (!isFinite(rigor)) rigor = 0;
  rigor = Math.max(0, Math.min(100, rigor) + c.ajusteRigor);

  const acertos = c.itens.filter(function (i) { return i.certo; }).length;
  const aprovado = acertos === c.itens.length;
  const nota = Math.round(rigor * 0.4 + (acertos / c.itens.length) * 100 * 0.6);
  const tentativa = st.tentativas + 1;
  const xp = aprovado ? nota + (tentativa === 1 ? 20 : 0) : 0;

  aba(ABA_TENT, CAB_TENT).appendRow([
    agora(), al.matricula, al.nome, al.turma, fase, tentativa, aprovado ? 'SIM' : 'NÃO',
    acertos + '/' + c.itens.length, rigor, nota, xp,
    JSON.stringify(c.respostas), JSON.stringify(c.gabarito), JSON.stringify(c.dados),
    texto(req.parecer, 3000), texto(JSON.stringify(req.log || []), 8000)
  ]);

  prog = progresso(al.matricula);
  return {
    ok: true, aprovado: aprovado,
    itens: c.itens.map(function (i) { return { id: i.id, certo: i.certo }; }), // nunca devolve o valor correto
    avisos: c.avisos, tentativa: tentativa, restantes: CFG.MAX_TENTATIVAS - tentativa,
    rigor: rigor, nota: nota, xp: xp, progresso: prog
  };
}

function confere(valor, esperado) {
  return isFinite(valor) && Math.abs(valor - esperado) <= Math.abs(esperado) * CFG.TOLERANCIA;
}

/* ---------- Fase 1: preparo de solução de NaOH ---------- */

function paramsFase1(mat) {
  return {
    volumeBalao_mL: [100, 250, 500][Math.floor(frac(mat, 'f1V') * 3)],
    concAlvo: (80 + 5 * Math.floor(frac(mat, 'f1C') * 9)) / 1000,     // 0,080 a 0,120 mol/L
    dilVol_mL: [50, 100][Math.floor(frac(mat, 'f1V2') * 2)],
    dilConc: (10 + 5 * Math.floor(frac(mat, 'f1C2') * 4)) / 1000,     // 0,010 a 0,025 mol/L
    mmNaOH: CFG.MM_NAOH
  };
}

function corrigirFase1(mat, r, d) {
  const p = paramsFase1(mat);
  const massa = Number(d.massa);
  if (!isFinite(massa) || massa <= 0 || massa > 50) throw new Error('Massa pesada inválida. Refaça a pesagem.');
  const VL = p.volumeBalao_mL / 1000;
  const g = {
    massaTeorica_g: p.concAlvo * VL * CFG.MM_NAOH,
    concNominal_molL: massa / (CFG.MM_NAOH * VL)
  };
  g.volAliquota_mL = p.dilConc * p.dilVol_mL / g.concNominal_molL;

  const resp = {
    massaTeorica_g: Number(r.massaTeorica),
    concNominal_molL: Number(r.concNominal),
    volAliquota_mL: Number(r.volAliquota)
  };
  const itens = [
    { id: 'massaTeorica', certo: confere(resp.massaTeorica_g, g.massaTeorica_g) },
    { id: 'concNominal', certo: confere(resp.concNominal_molL, g.concNominal_molL) },
    { id: 'volAliquota', certo: confere(resp.volAliquota_mL, g.volAliquota_mL) }
  ];
  let ajuste = 0;
  const avisos = [];
  if (Math.abs(massa - g.massaTeorica_g) > 0.05 * g.massaTeorica_g) {
    ajuste = -10;
    avisos.push('A massa pesada na balança difere em mais de 5 % da massa necessária para a missão (-10 de rigor).');
  }
  Object.keys(g).forEach(function (k) { g[k] = Number(g[k].toFixed(5)); });
  return {
    itens: itens, gabarito: g, respostas: resp, ajusteRigor: ajuste, avisos: avisos,
    dados: { massaPesada_g: massa, volumeBalao_mL: p.volumeBalao_mL, concAlvo: p.concAlvo,
      dilVol_mL: p.dilVol_mL, dilConc: p.dilConc }
  };
}
