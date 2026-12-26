/* Cluster simulado que dá vida à home: a demonstração do topo e os quadros de
   diagnóstico leem o mesmo estado. Nada aqui se conecta a um cluster de verdade. */
{
const $ = id => document.getElementById(id);
// Textos em outros idiomas vêm de textos.js. Em português, a própria frase é o texto.
const LINGUA = document.documentElement.lang, RAIZ = document.documentElement.dataset.raiz || '';
const T = (s, ...v) => ((window.TEXTOS || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[i]);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const por = (n, s, p) => `${n} ${T(n === 1 ? s : p)}`;
const gib = m => m >= 1024 ? `${(m / 1024).toLocaleString(LINGUA, { maximumFractionDigits: 1 })} GiB` : `${Math.round(m)} MiB`;
const nuc = m => m >= 1000 ? (m / 1000).toLocaleString(LINGUA, { maximumFractionDigits: 2 }) : `${Math.round(m)}m`;
const hora = () => new Date().toLocaleTimeString(LINGUA);

/* ---------- Estado ---------- */
// nome, sigla, cor, réplicas, CPU por pod (m), memória por pod (MiB), memória reservada por pod (MiB)
const APPS = [
  ['busca', 'Go', '#2fc0dc', 4, 240, 620, 1024], ['carrinho', 'Nd', '#67a84f', 5, 90, 390, 768], ['catalogo', 'Jv', '#f28a45', 6, 230, 1330, 1280], ['vitrine', 'Wb', '#38b58a', 4, 45, 122, 256],
  ['checkout-api', 'Nd', '#67a84f', 6, 180, 900, 1280], ['antifraude', 'Py', '#5a9bd4', 4, 540, 2600, 3072], ['postgres', 'DB', '#d9a336', 3, 470, 5100, 6144], ['redis', 'DB', '#d9a336', 3, 460, 2100, 3072],
  ['ingress-nginx', 'Go', '#2fc0dc', 3, 160, 410, 512], ['rastreio', 'Py', '#5a9bd4', 3, 95, 340, 512], ['roteirizacao', 'Go', '#2fc0dc', 3, 530, 750, 1024], ['consumidor-pedidos', 'Nd', '#67a84f', 4, 120, 310, 512],
  ['notificador', '.N', '#a071e0', 5, 70, 280, 512], ['relatorios', 'Py', '#5a9bd4', 5, 210, 640, 1024]
].map(([nome, sigla, cor, n, cpu, mem, res]) => ({ nome, sigla, cor, n, cheio: n, cpu, mem, res, onda: Math.random() * 6 }));
// nome, sigla, cor, quantos nós e que fração das réplicas de produção
const CLUSTERS = [['producao-demo', 'PD', '#7d5a2c', 6, 1], ['desenvol-demo', 'DD', '#2c5f8f', 3, .3], ['homologacao-demo', 'HD', '#6a4796', 4, .6]].map(([nome, sigla, cor, nos, parte]) => ({ nome, sigla, cor, nos, parte }));
let atual = CLUSTERS[0];
const VAGAS = 24, CPU_NO = 5000, MEM_NO = 32768;
const TODOS = Array.from({ length: 6 }, (_, i) => ({ nome: `worker-0${i + 1}`, vivo: true, sistema: 1500 + i * 210 }));
const nos = [...TODOS];
const sufixo = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.random() * 27 | 0]).join('');
const pods = [];
const criarPods = () => APPS.forEach(a => { for (let i = 0; i < a.n; i++) pods.push({ app: a, id: sufixo(), no: nos[pods.length % nos.length], estado: 'Running', cpu: a.cpu, mem: a.mem, mudou: 0 }); });
criarPods();
const nomePod = p => `${p.app.nome}-${p.id}`;
const doNo = n => pods.filter(p => p.no === n);
const rodando = () => pods.filter(p => p.estado === 'Running');
const historia = Array.from({ length: 48 }, (_, i) => [44 + Math.sin(i / 4) * 4 + Math.random() * 2, 37 + Math.sin(i / 9) * 1.2]);
const eventos = [];
let nEventos = 0;
const LOGS = [['INFO', 'GET /api/produtos?pagina=2 200'], ['INFO', 'GET /api/produtos/8841 200'], ['DEBUG', T('cache: 212 chaves válidas')], ['INFO', 'POST /api/busca 200'], ['WARN', T('pool de conexões em 80%')], ['INFO', 'GET /health 200'], ['INFO', T('estoque sincronizado, 1.204 itens')]];
let tique = 0;

function evento(nivel, texto) { nEventos++; eventos.unshift({ nivel, texto, h: hora() }); eventos.length = Math.min(eventos.length, 7); }
evento('ok', T('catalogo: 6 de 6 réplicas prontas'));
evento('ok', T('{0} pronto', 'worker-04'));
evento('ok', T('Volume de postgres-0 montado'));
evento('ok', T('Certificado de vitrine renovado'));
evento('ok', T('relatorios: imagem baixada em 2,1 s'));
eventos.forEach((e, i) => { e.h = new Date(Date.now() - (i * 47 + 20) * 1000).toLocaleTimeString(LINGUA); });

function verificacoes() {
  const vivos = nos.filter(n => n.vivo), pend = pods.filter(p => !p.no).length, cargas = vivos.map(n => doNo(n).length);
  const total = pods.length, foraNo = nos.length - vivos.length;
  const cpu = rodando().reduce((s, p) => s + p.cpu, 0) / (Math.max(vivos.length, 1) * CPU_NO) * 100;
  const mem = (rodando().reduce((s, p) => s + p.mem, 0) + vivos.reduce((s, n) => s + n.sistema, 0)) / (Math.max(vivos.length, 1) * MEM_NO) * 100;
  const n1 = !pend && (vivos.length - 1) * VAGAS >= total;
  const dif = cargas.length ? Math.max(...cargas) - Math.min(...cargas) : 0;
  const reserva = 52 * nos.length / Math.max(vivos.length, 1);
  const l = [
    [T('Todos os nós prontos'), !foraNo, T('{0}/{1} prontos', vivos.length, nos.length)],
    [T('Sem pressão de memória/disco'), true, T('nenhuma pressão')],
    [T('Reserva de CPU e memória'), reserva < 80, T('maior reserva {0}%', Math.min(100, Math.round(reserva)))],
    [T('Uso real dentro do limite'), true, `CPU ${Math.round(cpu)}% · RAM ${Math.round(mem)}%`],
    [T('Limite de pods'), true, T('{0}% usado', Math.round(total / 1.1 / Math.max(vivos.length, 1)))],
    [T('Pods agendados'), !pend, pend ? por(pend, 'pendente', 'pendentes') : T('nenhum pendente')],
    [T('Uso dentro do reservado'), true, T('nenhum nó acima')],
    [T('Longe do limit'), true, T('nenhum pod acima de 85%')],
    [T('Reservas sem desperdício'), true, T('reservas próximas do uso')],
    [T('Aguenta perder 1 nó'), n1, n1 ? T('sim') : T('não')],
    [T('Nós equilibrados'), dif <= 6, dif <= 6 ? T('carga distribuída') : T('diferença de {0} pods', dif)]
  ];
  return { l, ok: l.filter(x => x[1]).length, vivos: vivos.length, pend, cpu, mem };
}

/* ---------- Ações no cluster ---------- */
function mover(p, no, estado) {
  const de = p.ponto?.getBoundingClientRect();
  p.no = no; p.estado = estado; p.mudou = ++tique;
  posicionar(p);
  if (calmo || !de?.width) return;
  const a = p.ponto.getBoundingClientRect();
  if (!a.width) return;
  p.ponto.animate([{ transform: `translate(${de.left - a.left}px,${de.top - a.top}px) scale(1.5)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.8,.3,1)' });
}
const vagaLivre = () => nos.filter(n => n.vivo && doNo(n).length < VAGAS).sort((a, b) => doNo(a).length - doNo(b).length)[0];
function derrubar(n) {
  n.vivo = false;
  const l = doNo(n);
  l.forEach(p => { p.id = sufixo(); mover(p, null, 'Pending'); });
  evento('erro', T('{0} saiu do ar', n.nome));
  if (l.length) evento('alerta', T('{0}, buscando outro nó', por(l.length, 'pod pendente', 'pods pendentes')));
  desenhar();
}
function religar(n) { n.vivo = true; evento('ok', T('{0} pronto', n.nome)); desenhar(); }
function agendar() {
  pods.filter(p => p.estado === 'ContainerCreating').slice(0, 2).forEach(p => { p.estado = 'Running'; p.mudou = ++tique; if (!pods.some(x => x.estado !== 'Running')) evento('ok', T('Todos os pods em execução')); });
  pods.filter(p => !p.no).slice(0, 2).forEach(p => { const n = vagaLivre(); if (n) mover(p, n, 'ContainerCreating'); });
}
function equilibrar() {
  const alvo = nos.filter(n => n.vivo).sort((a, b) => doNo(a).length - doNo(b).length), vazio = alvo[0];
  if (alvo.length < 2) return;
  let n = 0;
  while (doNo(alvo.at(-1)).length - doNo(vazio).length > 1 && n < 30) {
    const p = doNo(alvo.at(-1))[0]; p.id = sufixo(); mover(p, vazio, 'ContainerCreating'); n++;
    alvo.sort((a, b) => doNo(a).length - doNo(b).length); alvo.splice(alvo.indexOf(vazio), 1); alvo.unshift(vazio);
  }
  if (n) evento('ok', T('Rollout distribuiu {0} pods entre os nós', n));
}
function pulsar() {
  tique++;
  const t = tique / 14;
  for (const a of APPS) {
    a.fator = 1 + Math.sin(t + a.onda) * .16;
    a.fmem = 1 + Math.sin(t / 2 + a.onda) * (a.nome === 'catalogo' ? .1 : .05);
  }
  const onda = 1 + Math.sin(tique / 4) * .1;
  for (const p of pods) { p.cpu = p.app.cpu * p.app.fator * onda * (.8 + Math.random() * .4); p.mem = p.app.mem * p.app.fmem * (.97 + Math.random() * .06); }
  agendar();
  const v = verificacoes();
  historia.push([v.cpu, v.mem]); historia.shift();
  desenhar(v);
}

/* ---------- Demonstração do topo ---------- */
const demo = $('demo');
demo.innerHTML = `
  <div class="lado">
    <div class="d-marca"><img src="${RAIZ}img/k8svision.svg" alt="" width="24" height="24"><b>K8sVision</b></div>
    <div class="d-clusters" id="dClusters" role="group" aria-label="Clusters"></div>
    <div class="d-menu" role="tablist" aria-label="${T('Telas da demonstração')}">
      ${[['geral', T('Visão geral')], ['apps', T('Aplicações')], ['pods', 'Pods'], ['logs', 'Logs']].map(([i, r], n) => `<button type="button" role="tab" id="d-${i}" aria-controls="v-${i}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${r}</button>`).join('')}
    </div>
  </div>
  <div class="d-corpo">
    <div class="d-topo"><span id="dRecado" class="d-recado">${T('Clique num nó para derrubá-lo e veja o cluster reagir.')}</span><button type="button" id="dPausa">${T('Pausar')}</button></div>
    <div class="d-vista" id="v-geral" role="tabpanel" aria-labelledby="d-geral">
      <dl class="d-kpi"><div><dt>${T('Saúde')}</dt><dd id="kSaude"></dd></div><div><dt>${T('Nós prontos')}</dt><dd id="kNos"></dd></div><div><dt>${T('Pods em execução')}</dt><dd id="kPods"></dd></div><div><dt>${T('Pendentes')}</dt><dd id="kPend"></dd></div></dl>
      <div class="d-grade">
        <div class="d-bloco d-nos"><h3>${T('Nós')}</h3><div id="dNos"></div><div class="d-fila"><span>${T('Pendentes')}</span><div id="dFila"></div></div></div>
        <div class="d-bloco d-graf"><h3>${T('Uso do cluster')} <span><i class="c1"></i>CPU <b id="gCpu"></b></span><span><i class="c2"></i>${T('Memória')} <b id="gMem"></b></span></h3>
          <svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path id="aMem"/><path id="aCpu"/><path id="lMem"/><path id="lCpu"/></svg></div>
        <div class="d-bloco d-ev"><h3>${T('Eventos')}</h3><ul id="dEventos"></ul></div>
      </div>
    </div>
    <div class="d-vista d-apps" id="v-apps" role="tabpanel" aria-labelledby="d-apps" hidden></div>
    <div class="d-vista" id="v-pods" role="tabpanel" aria-labelledby="d-pods" hidden><table><thead><tr><th>${T('Nome')}</th><th>${T('Nó')}</th><th>Status</th><th>CPU</th><th>${T('Memória')}</th></tr></thead><tbody id="dPods"></tbody></table></div>
    <div class="d-vista" id="v-logs" role="tabpanel" aria-labelledby="d-logs" hidden><p class="d-pod" id="dLogPod"></p><div id="dLogs"></div></div>
  </div>
  <svg class="d-mouse" id="dMouse" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5v17l4.6-4.3 3 6.6 3-1.4-3-6.4h6.3z" fill="#fff" stroke="#0f1419" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

for (const n of TODOS) {
  const b = el('button', 'd-no'); b.type = 'button';
  b.append(n.rot = el('span', 'd-nome', n.nome), n.est = el('span', 'd-est'), n.caixa = el('span', 'd-pods'));
  b.addEventListener('click', e => { if (e.isTrusted) assumir(); n.vivo ? derrubar(n) : religar(n); if (e.isTrusted) narrar(n); });
  $('dNos').append(n.b = b);
}
function posicionar(p) { (p.no ? p.no.caixa : $('dFila')).append(p.ponto); }
const pontos = () => pods.forEach(p => { p.ponto = el('i'); posicionar(p); });
pontos();
CLUSTERS.forEach(c => {
  c.b = el('button', 'd-cluster'); c.b.type = 'button';
  const s = el('i', '', c.sigla), t = el('span', '', c.nome); s.style.background = c.cor; t.append(c.sub = el('small'));
  c.b.append(s, t); $('dClusters').append(c.b);
  c.b.addEventListener('click', e => { if (e.isTrusted) assumir(); conectar(c); if (e.isTrusted) dizer(T('Conectado a {0}.', c.nome)); });
});
function marcarClusters() { CLUSTERS.forEach(c => { c.b.setAttribute('aria-pressed', c === atual); c.b.setAttribute('aria-label', c.nome); c.sub.textContent = c === atual ? T('Conectado') : por(c.nos, 'nó', 'nós'); }); }
marcarClusters();
function conectar(c) {
  if (c === atual) return;
  atual = c;
  APPS.forEach(a => { a.n = Math.max(1, Math.round(a.cheio * c.parte)); });
  nos.splice(0, nos.length, ...TODOS.slice(0, c.nos));
  TODOS.forEach((n, i) => { n.vivo = true; n.b.hidden = n.q.hidden = i >= c.nos; });
  if (!nos.includes(noAtual)) escolherNo(nos[0]);
  pods.forEach(p => p.ponto.remove()); pods.length = 0; criarPods(); pontos();
  eventos.length = 0; $('dLogs').replaceChildren();
  evento('ok', T('{0} pronto', nos.at(-1).nome)); evento('ok', T('{0} pods em execução', pods.length)); evento('ok', T('Conectado a {0}', c.nome));
  const v = verificacoes(); historia.forEach((h, i) => { h[0] = v.cpu + Math.sin(i / 4) * 4 + Math.random() * 2; h[1] = v.mem + Math.sin(i / 9) * 1.2; });
  marcarClusters();
  if (!$('v-logs').hidden) logar(9);
  pulsar();
}
const cartoes = alvo => APPS.slice(0, 12).map(a => {
  const c = el('div', 'd-app'); c.a = a;
  const s = el('i', '', a.sigla); s.style.color = a.cor;
  const t = el('span', 'd-anome', a.nome); t.append(c.sub = el('small'));
  const bar = r => { const l = el('span', 'd-barra'); l.append(el('em', '', r), l.v = el('u'), l.x = el('b')); l.v.append(l.f = el('i')); return l; };
  c.append(s, t, c.cpu = bar('CPU'), c.mem = bar('RAM')); c.mem.v.append(el('s'));
  alvo.append(c); return c;
});
const listas = [cartoes($('v-apps')), cartoes($('qApps'))];
// No quadro da seção entram só quatro aplicações.
listas[1] = listas[1].filter(c => ['catalogo', 'antifraude', 'busca', 'carrinho'].includes(c.a.nome) || (c.remove(), false));

const linha = i => historia.map((h, x) => `${x ? 'L' : 'M'}${(x * 300 / 47).toFixed(1)} ${Math.max(4, 88 - h[i] * 1.25).toFixed(1)}`).join('');
function desenhar(v = verificacoes()) {
  const bom = v.ok === 11, k = $('kSaude');
  k.textContent = `${v.ok}/11`; k.className = bom ? 'ok' : v.ok > 8 ? 'av' : 'er';
  $('kNos').textContent = `${v.vivos}/${nos.length}`; $('kNos').className = v.vivos < nos.length ? 'er' : '';
  $('kPods').textContent = rodando().length;
  $('kPend').textContent = v.pend; $('kPend').className = v.pend ? 'av' : '';
  for (const n of nos) {
    const q = doNo(n).length;
    n.b.classList.toggle('fora', !n.vivo); n.b.setAttribute('aria-label', n.vivo ? T('Derrubar {0}, com {1}', n.nome, por(q, 'pod', 'pods')) : T('Religar {0}', n.nome));
    n.est.textContent = n.vivo ? por(q, 'pod', 'pods') : T('Caiu');
  }
  for (const p of pods) { p.ponto.className = p.estado === 'Running' ? '' : 'cr'; p.ponto.style.opacity = p.estado === 'Running' ? Math.min(1, .42 + p.cpu / 620).toFixed(2) : 1; }
  $('lCpu').setAttribute('d', linha(0)); $('lMem').setAttribute('d', linha(1));
  $('aCpu').setAttribute('d', linha(0) + 'L300 90L0 90Z'); $('aMem').setAttribute('d', linha(1) + 'L300 90L0 90Z');
  $('gCpu').textContent = `${Math.round(v.cpu)}%`; $('gMem').textContent = `${Math.round(v.mem)}%`;
  if (+$('dEventos').dataset.u !== nEventos) {
    $('dEventos').dataset.u = nEventos;
    $('dEventos').replaceChildren(...eventos.map(e => { const l = el('li', e.nivel); l.append(el('time', '', e.h), el('span', '', e.texto)); return l; }));
  }
  for (const c of listas.flat()) {
    const meus = pods.filter(p => p.app === c.a), up = meus.filter(p => p.estado === 'Running'), cpu = up.reduce((s, p) => s + p.cpu, 0), mem = up.reduce((s, p) => s + p.mem, 0), res = c.a.res * c.a.n;
    c.sub.textContent = T('{0}/{1} prontos', up.length, c.a.n); c.sub.className = up.length < c.a.n ? 'av' : '';
    c.cpu.f.style.width = `${Math.min(100, cpu / (c.a.cpu * c.a.n) * 48)}%`; c.cpu.x.textContent = nuc(cpu);
    c.mem.f.style.width = `${Math.min(100, mem / res * 62)}%`; c.mem.x.textContent = gib(mem);
    c.mem.classList.toggle('acima', mem > res);
  }
  if (!$('v-pods').hidden) {
    const l = [...pods].sort((a, b) => b.mudou - a.mudou).slice(0, 13);
    $('dPods').replaceChildren(...l.map(p => { const r = el('tr'); [nomePod(p), p.no?.nome ?? '–', p.estado, p.no ? nuc(p.cpu) : '–', p.no ? gib(p.mem) : '–'].forEach((t, i) => r.append(el('td', i === 2 ? (p.estado === 'Running' ? 'ok' : 'av') : '', t))); return r; }));
  }
  if (!$('v-logs').hidden) logar();
  quadros(v);
}
function logar(n = 1) {
  const agora = Date.now();
  const p = pods.find(x => x.app.nome === 'catalogo' && x.estado === 'Running'), c = $('dLogs');
  $('dLogPod').textContent = p ? nomePod(p) : 'catalogo';
  if (!p) return;
  while (n--) {
    const [nv, t] = LOGS[Math.random() * LOGS.length | 0], l = el('div', nv === 'WARN' ? 'av' : '');
    l.append(el('time', '', new Date(agora - n * 1300).toLocaleTimeString(LINGUA)), el('b', '', nv), el('span', '', nv === 'INFO' && /200/.test(t) ? `${t} ${8 + Math.random() * 60 | 0} ms` : t));
    c.append(l);
  }
  while (c.children.length > 15) c.firstChild.remove();
}
const narrar = n => {
  const v = verificacoes();
  $('dRecado').textContent = n.vivo ? T('{0} voltou. Os pods que já rodam continuam onde estão.', n.nome) : v.vivos ? T('{0} caiu. O cluster recria os pods nos nós que sobraram.', n.nome) : T('Nenhum nó sobrou. Clique num deles para religar.');
};

/* ---------- Telas, piloto automático e pausa ---------- */
const abasD = [...demo.querySelectorAll('[role=tab]')];
function tela(i) {
  abasD.forEach(b => { const s = b.id === `d-${i}`; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !s; });
  if (i === 'logs' && !$('dLogs').children.length) logar(9);
  desenhar();
}
abasD.forEach((b, i) => {
  b.addEventListener('click', e => { if (e.isTrusted) assumir(); tela(b.id.slice(2)); });
  b.addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); assumir();
    const p = abasD[(i + d + 4) % 4]; tela(p.id.slice(2)); p.focus();
  });
});
let piloto = !calmo, pausado = calmo, passo = 1, espera = 2; // começa derrubando um nó
const vistos = new Set();
const botao = $('dPausa');
const rotulo = () => { botao.textContent = pausado ? T('Continuar') : piloto ? T('Pausar') : T('Ver sozinho'); };
function assumir() { piloto = false; pausado = false; demo.classList.remove('auto'); $('dRecado').setAttribute('aria-live', 'polite'); rotulo(); }
botao.addEventListener('click', () => {
  if (pausado || !piloto) { pausado = false; piloto = true; passo = 0; espera = 1; $('dRecado').removeAttribute('aria-live'); }
  else { pausado = true; demo.classList.remove('auto'); }
  rotulo();
});
rotulo();
function apontar(alvo, fazer) {
  const d = demo.getBoundingClientRect(), a = alvo.getBoundingClientRect(), m = $('dMouse');
  demo.classList.add('auto');
  m.style.transform = `translate(${a.left - d.left + Math.min(a.width * .6, 110)}px,${a.top - d.top + a.height * .55}px)`;
  setTimeout(() => { if (!piloto || pausado) return; alvo.animate([{ transform: 'scale(1)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], 220); fazer(); }, 900);
}
const vitima = nos[1];
const dizer = t => { $('dRecado').textContent = t; };
const ROTEIRO = [
  [4, () => { if ($('v-geral').hidden) tela('geral'); if (nos.some(n => !n.vivo)) nos.forEach(n => n.vivo || religar(n)); dizer(T('Tudo certo: 11 de 11 verificações aprovadas.')); }],
  [7, () => apontar(vitima.b, () => { if (vitima.vivo) derrubar(vitima); dizer(T('{0} caiu. O cluster recria os pods em outros nós.', vitima.nome)); })],
  [5, () => apontar($('d-pods'), () => { tela('pods'); dizer(T('Acompanhe cada pod voltar, com nó, status e consumo.')); })],
  [5, () => apontar($('d-logs'), () => { tela('logs'); dizer(T('Leia os logs em tempo real, sem sair do app.')); })],
  [5, () => apontar($('d-apps'), () => { tela('apps'); dizer(T('Compare o consumo de cada aplicação com o que ela reservou.')); })],
  [4, () => apontar($('d-geral'), () => { tela('geral'); dizer(T('De volta à visão geral.')); })],
  [4, () => apontar(vitima.b, () => { if (!vitima.vivo) religar(vitima); dizer(T('{0} voltou, ainda sem pods.', vitima.nome)); })],
  [6, () => { equilibrar(); dizer(T('Um rollout distribui a carga outra vez.')); }],
  [5, () => { const c = CLUSTERS[(CLUSTERS.indexOf(atual) + 1) % CLUSTERS.length]; apontar(c.b, () => { conectar(c); dizer(T('Outro cluster, na mesma janela: {0}.', c.nome)); }); }]
];
function relogio() {
  if (document.hidden || pausado || !vistos.size) return;
  pulsar();
  if (piloto && vistos.has(demo) && --espera <= 0) { const [s, f] = ROTEIRO[passo]; f(); espera = s; passo = (passo + 1) % ROTEIRO.length; }
}

/* ---------- Quadros da seção de diagnóstico ---------- */
const checks = verificacoes().l.map(([r]) => { const l = el('li'); l.append(el('i'), el('span', '', r), l.v = el('small')); $('qChecks').append(l); return l; });
$('qQueda').addEventListener('click', () => {
  if (pausado) { pausado = false; }
  piloto = false; demo.classList.remove('auto'); rotulo();
  const caido = nos.find(n => !n.vivo);
  if (caido) nos.forEach(n => n.vivo || religar(n)), equilibrar(); else derrubar(nos[2]);
  desenhar();
});
let noAtual = nos[0];
const escolherNo = n => { noAtual = n; TODOS.forEach(x => x.q.setAttribute('aria-pressed', x === n)); };
TODOS.forEach(n => {
  const b = n.q = el('button', '', n.nome); b.type = 'button';
  b.addEventListener('click', () => { escolherNo(n); desenhar(); });
  $('qNos').append(b);
});
escolherNo(noAtual);
const fatias = Array.from({ length: 6 }, () => { const l = el('li'); l.append(l.n = el('span'), l.t = el('u'), l.v = el('b')); l.t.append(l.f = el('i')); $('qMem').append(l); return l; });
function quadros(v) {
  v.l.forEach(([, ok, txt], i) => { checks[i].className = ok ? '' : 'mal'; checks[i].v.textContent = txt; });
  $('qNota').textContent = `${v.ok}/11`; $('qAnel').style.strokeDashoffset = 100 - v.ok / 11 * 100; $('qAnel').parentNode.classList.toggle('av', v.ok < 11);
  $('qTexto').textContent = v.ok === 11 ? T('Saudável. Aguenta perder um nó.') : v.vivos < nos.length ? T('{0} fora do ar. {1}', por(nos.length - v.vivos, 'nó', 'nós'), v.pend ? por(v.pend, 'pod sem nó', 'pods sem nó') + '.' : T('Pods recriados nos outros.')) : T('Nós prontos, com carga desigual.');
  $('qQueda').textContent = v.vivos < nos.length ? T('Religar o nó') : T('Derrubar um nó');
  const l = doNo(noAtual).filter(p => p.estado === 'Running').sort((a, b) => b.mem - a.mem), cinco = l.slice(0, 5);
  const linhas = noAtual.vivo ? [...cinco.map(p => [nomePod(p), p.mem]), [T('Fora dos pods'), noAtual.sistema, 1]] : [];
  const max = Math.max(...linhas.map(x => x[1]), 1);
  fatias.forEach((f, i) => { const x = linhas[i]; f.style.visibility = x ? '' : 'hidden'; if (!x) return; f.n.textContent = x[0]; f.f.style.width = `${x[1] / max * 100}%`; f.v.textContent = gib(x[1]); f.className = x[2] ? 'fora' : ''; });
  const soma = l.reduce((s, p) => s + p.mem, 0) + noAtual.sistema;
  $('qTotal').textContent = noAtual.vivo ? T('{0} em uso de 32 GiB, com {1}', gib(soma), por(l.length, 'pod', 'pods')) : T('Nó fora do ar');
}

/* ---------- Conversa com o assistente ---------- */
const falas = [...document.querySelectorAll('#papo > *')];
let rodada = 0;
// Na primeira vez a pergunta e as consultas já estão na tela, e só a resposta aparece aos poucos.
const resposta = falas.slice(-2);
async function conversar(primeira) {
  const eu = ++rodada, dormir = ms => new Promise(r => setTimeout(r, ms));
  const partes = primeira ? resposta : falas;
  partes.forEach(f => f.classList.add('oculta'));
  await dormir(500);
  for (const f of partes) {
    if (eu !== rodada) return;
    f.classList.remove('oculta');
    const alvo = f.querySelector('[data-digita]');
    if (alvo) { const t = alvo.dataset.digita; for (let i = 1; i <= t.length; i++) { if (eu !== rodada) return; alvo.textContent = t.slice(0, i); await dormir(32); } }
    await dormir(700);
  }
}
$('repetir').addEventListener('click', () => { if (!calmo) conversar(); });

/* ---------- O que aparece ao rolar ---------- */
const olho = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target); }), { threshold: .15 });
[demo, ...document.querySelectorAll('.causa .quadro')].forEach(x => olho.observe(x));
if (!calmo) {
  const falar = new IntersectionObserver(es => { if (es[0].isIntersecting) { falar.disconnect(); conversar(true); } }, { threshold: .5 });
  resposta.forEach(f => f.classList.add('oculta'));
  falar.observe($('papo'));
  const surgir = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('espera'); surgir.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.causa article>div,.ia .faixa>div,.lista>div,.telas,.notas>article,.sistemas>div,.duvidas details').forEach(x => {
    if (x.getBoundingClientRect().top < innerHeight) return;
    x.classList.add('espera'); surgir.observe(x);
  });
}
pulsar();
setInterval(relogio, 1000);
}
