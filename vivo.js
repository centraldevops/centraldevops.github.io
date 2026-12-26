/* Cluster simulado que dá vida à home: a demonstração do topo e os quadros de
   diagnóstico leem o mesmo estado. Nada aqui se conecta a um cluster de verdade. */
{
const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const por = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const gib = m => m >= 1024 ? `${(m / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GiB` : `${Math.round(m)} MiB`;
const nuc = m => m >= 1000 ? (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : `${Math.round(m)}m`;
const hora = () => new Date().toLocaleTimeString('pt-BR');

/* ---------- Estado ---------- */
// nome, sigla, cor, réplicas, CPU por pod (m), memória por pod (MiB), memória reservada por pod (MiB)
const APPS = [
  ['busca', 'Go', '#2fc0dc', 4, 240, 620, 1024], ['carrinho', 'Nd', '#67a84f', 5, 90, 390, 768], ['catalogo', 'Jv', '#f28a45', 6, 230, 1330, 1280], ['vitrine', 'Wb', '#38b58a', 4, 45, 122, 256],
  ['checkout-api', 'Nd', '#67a84f', 6, 180, 900, 1280], ['antifraude', 'Py', '#5a9bd4', 4, 540, 2600, 3072], ['postgres', 'DB', '#d9a336', 3, 470, 5100, 6144], ['redis', 'DB', '#d9a336', 3, 460, 2100, 3072],
  ['ingress-nginx', 'Go', '#2fc0dc', 3, 160, 410, 512], ['rastreio', 'Py', '#5a9bd4', 3, 95, 340, 512], ['roteirizacao', 'Go', '#2fc0dc', 3, 530, 750, 1024], ['consumidor-pedidos', 'Nd', '#67a84f', 4, 120, 310, 512],
  ['notificador', '.N', '#a071e0', 5, 70, 280, 512], ['relatorios', 'Py', '#5a9bd4', 5, 210, 640, 1024]
].map(([nome, sigla, cor, n, cpu, mem, res]) => ({ nome, sigla, cor, n, cpu, mem, res, onda: Math.random() * 6 }));
const VAGAS = 24, CPU_NO = 16000, MEM_NO = 65536;
const nos = Array.from({ length: 6 }, (_, i) => ({ nome: `worker-0${i + 1}`, vivo: true, sistema: 1500 + i * 210 }));
const sufixo = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.random() * 27 | 0]).join('');
const pods = [];
APPS.forEach(a => { for (let i = 0; i < a.n; i++) pods.push({ app: a, id: sufixo(), no: nos[pods.length % nos.length], estado: 'Running', cpu: a.cpu, mem: a.mem, mudou: 0 }); });
const nomePod = p => `${p.app.nome}-${p.id}`;
const doNo = n => pods.filter(p => p.no === n);
const rodando = () => pods.filter(p => p.estado === 'Running');
const historia = Array.from({ length: 48 }, (_, i) => [14 + Math.sin(i / 5) * 1.2, 18.5 + Math.sin(i / 9) * .6]);
const eventos = [];
let nEventos = 0;
const LOGS = [['INFO', 'GET /api/produtos?pagina=2 200'], ['INFO', 'GET /api/produtos/8841 200'], ['DEBUG', 'cache: 212 chaves válidas'], ['INFO', 'POST /api/busca 200'], ['WARN', 'pool de conexões em 80%'], ['INFO', 'GET /health 200'], ['INFO', 'estoque sincronizado, 1.204 itens']];
let tique = 0;

function evento(nivel, texto) { nEventos++; eventos.unshift({ nivel, texto, h: hora() }); eventos.length = Math.min(eventos.length, 7); }
evento('ok', 'catalogo: 6 de 6 réplicas prontas');
evento('ok', 'worker-04 pronto');
evento('ok', 'Volume de postgres-0 montado');
evento('ok', 'Certificado de vitrine renovado');
evento('ok', 'relatorios: imagem baixada em 2,1 s');
eventos.forEach((e, i) => { e.h = new Date(Date.now() - (i * 47 + 20) * 1000).toLocaleTimeString('pt-BR'); });

function verificacoes() {
  const vivos = nos.filter(n => n.vivo), pend = pods.filter(p => !p.no).length, cargas = vivos.map(n => doNo(n).length);
  const total = pods.length, foraNo = nos.length - vivos.length;
  const cpu = rodando().reduce((s, p) => s + p.cpu, 0) / (Math.max(vivos.length, 1) * CPU_NO) * 100;
  const mem = (rodando().reduce((s, p) => s + p.mem, 0) + vivos.reduce((s, n) => s + n.sistema, 0)) / (Math.max(vivos.length, 1) * MEM_NO) * 100;
  const n1 = !pend && (vivos.length - 1) * VAGAS >= total;
  const dif = cargas.length ? Math.max(...cargas) - Math.min(...cargas) : 0;
  const reserva = 27 * nos.length / Math.max(vivos.length, 1);
  const l = [
    ['Todos os nós prontos', !foraNo, `${vivos.length}/${nos.length} prontos`],
    ['Sem pressão de memória/disco', true, 'nenhuma pressão'],
    ['Reserva de CPU e memória', reserva < 80, `maior reserva ${Math.min(100, Math.round(reserva))}%`],
    ['Uso real dentro do limite', true, `CPU ${Math.round(cpu)}% · RAM ${Math.round(mem)}%`],
    ['Limite de pods', true, `${Math.round(total / 1.1 / Math.max(vivos.length, 1))}% usado`],
    ['Pods agendados', !pend, pend ? por(pend, 'pendente', 'pendentes') : 'nenhum pendente'],
    ['Uso dentro do reservado', true, 'nenhum nó acima'],
    ['Longe do limit', true, 'nenhum pod acima de 85%'],
    ['Reservas sem desperdício', true, 'reservas próximas do uso'],
    ['Aguenta perder 1 nó', n1, n1 ? 'sim' : 'não'],
    ['Nós equilibrados', dif <= 6, dif <= 6 ? 'carga distribuída' : `diferença de ${dif} pods`]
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
  evento('erro', `${n.nome} saiu do ar`);
  if (l.length) evento('alerta', `${por(l.length, 'pod pendente', 'pods pendentes')}, buscando outro nó`);
  desenhar();
}
function religar(n) { n.vivo = true; evento('ok', `${n.nome} pronto`); desenhar(); }
function agendar() {
  pods.filter(p => p.estado === 'ContainerCreating').slice(0, 2).forEach(p => { p.estado = 'Running'; p.mudou = ++tique; if (!pods.some(x => x.estado !== 'Running')) evento('ok', 'Todos os pods em execução'); });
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
  if (n) evento('ok', `Rollout distribuiu ${n} pods entre os nós`);
}
function pulsar() {
  tique++;
  const t = tique / 14;
  for (const a of APPS) {
    a.fator = 1 + Math.sin(t + a.onda) * .16;
    a.fmem = 1 + Math.sin(t / 2 + a.onda) * (a.nome === 'catalogo' ? .1 : .05);
  }
  for (const p of pods) { p.cpu = p.app.cpu * p.app.fator * (.8 + Math.random() * .4); p.mem = p.app.mem * p.app.fmem * (.97 + Math.random() * .06); }
  agendar();
  const v = verificacoes();
  historia.push([v.cpu, v.mem]); historia.shift();
  desenhar(v);
}

/* ---------- Demonstração do topo ---------- */
const demo = $('demo');
demo.innerHTML = `
  <div class="lado">
    <div class="d-marca"><img src="img/k8svision.svg" alt="" width="24" height="24"><b>K8sVision</b></div>
    <div class="d-cluster"><i>PD</i><span>producao-demo<small>Conectado</small></span></div>
    <div class="d-menu" role="tablist" aria-label="Telas da demonstração">
      ${[['geral', 'Visão geral'], ['apps', 'Aplicações'], ['pods', 'Pods'], ['logs', 'Logs']].map(([i, r], n) => `<button type="button" role="tab" id="d-${i}" aria-controls="v-${i}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${r}</button>`).join('')}
    </div>
  </div>
  <div class="d-corpo">
    <div class="d-topo"><span id="dRecado" class="d-recado">Clique num nó para derrubá-lo e veja o cluster reagir.</span><button type="button" id="dPausa">Pausar</button></div>
    <div class="d-vista" id="v-geral" role="tabpanel" aria-labelledby="d-geral">
      <dl class="d-kpi"><div><dt>Saúde</dt><dd id="kSaude"></dd></div><div><dt>Nós prontos</dt><dd id="kNos"></dd></div><div><dt>Pods em execução</dt><dd id="kPods"></dd></div><div><dt>Pendentes</dt><dd id="kPend"></dd></div></dl>
      <div class="d-grade">
        <div class="d-bloco d-nos"><h3>Nós</h3><div id="dNos"></div><div class="d-fila"><span>Pendentes</span><div id="dFila"></div></div></div>
        <div class="d-bloco d-graf"><h3>Uso do cluster <span><i class="c1"></i>CPU <b id="gCpu"></b></span><span><i class="c2"></i>Memória <b id="gMem"></b></span></h3>
          <svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path id="aMem"/><path id="aCpu"/><path id="lMem"/><path id="lCpu"/></svg></div>
        <div class="d-bloco d-ev"><h3>Eventos</h3><ul id="dEventos"></ul></div>
      </div>
    </div>
    <div class="d-vista d-apps" id="v-apps" role="tabpanel" aria-labelledby="d-apps" hidden></div>
    <div class="d-vista" id="v-pods" role="tabpanel" aria-labelledby="d-pods" hidden><table><thead><tr><th>Nome</th><th>Nó</th><th>Status</th><th>CPU</th><th>Memória</th></tr></thead><tbody id="dPods"></tbody></table></div>
    <div class="d-vista" id="v-logs" role="tabpanel" aria-labelledby="d-logs" hidden><p class="d-pod" id="dLogPod"></p><div id="dLogs"></div></div>
  </div>
  <svg class="d-mouse" id="dMouse" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5v17l4.6-4.3 3 6.6 3-1.4-3-6.4h6.3z" fill="#fff" stroke="#0f1419" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

for (const n of nos) {
  const b = el('button', 'd-no'); b.type = 'button';
  b.append(n.rot = el('span', 'd-nome', n.nome), n.est = el('span', 'd-est'), n.caixa = el('span', 'd-pods'));
  b.addEventListener('click', e => { if (e.isTrusted) assumir(); n.vivo ? derrubar(n) : religar(n); if (e.isTrusted) narrar(n); });
  $('dNos').append(n.b = b);
}
function posicionar(p) { (p.no ? p.no.caixa : $('dFila')).append(p.ponto); }
pods.forEach(p => { p.ponto = el('i'); posicionar(p); });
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

const linha = i => historia.map((h, x) => `${x ? 'L' : 'M'}${(x * 300 / 47).toFixed(1)} ${Math.max(4, 88 - (h[i] - 8) * 3.4).toFixed(1)}`).join('');
function desenhar(v = verificacoes()) {
  const bom = v.ok === 11, k = $('kSaude');
  k.textContent = `${v.ok}/11`; k.className = bom ? 'ok' : v.ok > 8 ? 'av' : 'er';
  $('kNos').textContent = `${v.vivos}/${nos.length}`; $('kNos').className = v.vivos < nos.length ? 'er' : '';
  $('kPods').textContent = rodando().length;
  $('kPend').textContent = v.pend; $('kPend').className = v.pend ? 'av' : '';
  for (const n of nos) {
    const q = doNo(n).length;
    n.b.classList.toggle('fora', !n.vivo); n.b.setAttribute('aria-label', n.vivo ? `Derrubar ${n.nome}, com ${por(q, 'pod', 'pods')}` : `Religar ${n.nome}`);
    n.est.textContent = n.vivo ? por(q, 'pod', 'pods') : 'Caiu';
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
    c.sub.textContent = `${up.length}/${c.a.n} prontos`; c.sub.className = up.length < c.a.n ? 'av' : '';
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
    l.append(el('time', '', new Date(agora - n * 1300).toLocaleTimeString('pt-BR')), el('b', '', nv), el('span', '', nv === 'INFO' && /200/.test(t) ? `${t} ${8 + Math.random() * 60 | 0} ms` : t));
    c.append(l);
  }
  while (c.children.length > 15) c.firstChild.remove();
}
const narrar = n => {
  const v = verificacoes();
  $('dRecado').textContent = n.vivo ? `${n.nome} voltou. Os pods que já rodam continuam onde estão.` : v.vivos ? `${n.nome} caiu. O cluster recria os pods nos nós que sobraram.` : 'Nenhum nó sobrou. Clique num deles para religar.';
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
let piloto = !calmo, pausado = calmo, passo = 0, espera = 4;
const vistos = new Set();
const botao = $('dPausa');
const rotulo = () => { botao.textContent = pausado ? 'Continuar' : piloto ? 'Pausar' : 'Ver sozinho'; };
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
  [4, () => { if ($('v-geral').hidden) tela('geral'); if (nos.some(n => !n.vivo)) nos.forEach(n => n.vivo || religar(n)); dizer('Tudo certo: 11 de 11 verificações aprovadas.'); }],
  [7, () => apontar(vitima.b, () => { if (vitima.vivo) derrubar(vitima); dizer(`${vitima.nome} caiu. O cluster recria os pods em outros nós.`); })],
  [5, () => apontar($('d-pods'), () => { tela('pods'); dizer('Acompanhe cada pod voltar, com nó, status e consumo.'); })],
  [5, () => apontar($('d-logs'), () => { tela('logs'); dizer('Leia os logs em tempo real, sem sair do app.'); })],
  [5, () => apontar($('d-apps'), () => { tela('apps'); dizer('Compare o consumo de cada aplicação com o que ela reservou.'); })],
  [4, () => apontar($('d-geral'), () => { tela('geral'); dizer('De volta à visão geral.'); })],
  [4, () => apontar(vitima.b, () => { if (!vitima.vivo) religar(vitima); dizer(`${vitima.nome} voltou, ainda sem pods.`); })],
  [6, () => { equilibrar(); dizer('Um rollout distribui a carga outra vez.'); }]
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
nos.forEach((n, i) => {
  const b = el('button', '', n.nome); b.type = 'button'; b.setAttribute('aria-pressed', !i);
  b.addEventListener('click', () => { noAtual = n; [...$('qNos').children].forEach(x => x.setAttribute('aria-pressed', x === b)); desenhar(); });
  $('qNos').append(b);
});
const fatias = Array.from({ length: 6 }, () => { const l = el('li'); l.append(l.n = el('span'), l.t = el('u'), l.v = el('b')); l.t.append(l.f = el('i')); $('qMem').append(l); return l; });
function quadros(v) {
  v.l.forEach(([, ok, txt], i) => { checks[i].className = ok ? '' : 'mal'; checks[i].v.textContent = txt; });
  $('qNota').textContent = `${v.ok}/11`; $('qAnel').style.strokeDashoffset = 100 - v.ok / 11 * 100; $('qAnel').parentNode.classList.toggle('av', v.ok < 11);
  $('qTexto').textContent = v.ok === 11 ? 'Saudável. Aguenta perder um nó.' : v.vivos < nos.length ? `${por(nos.length - v.vivos, 'nó', 'nós')} fora do ar. ${v.pend ? por(v.pend, 'pod sem nó', 'pods sem nó') + '.' : 'Pods recriados nos outros.'}` : 'Nós prontos, com carga desigual.';
  $('qQueda').textContent = v.vivos < nos.length ? 'Religar o nó' : 'Derrubar um nó';
  const l = doNo(noAtual).filter(p => p.estado === 'Running').sort((a, b) => b.mem - a.mem), cinco = l.slice(0, 5);
  const linhas = noAtual.vivo ? [...cinco.map(p => [nomePod(p), p.mem]), ['Fora dos pods', noAtual.sistema, 1]] : [];
  const max = Math.max(...linhas.map(x => x[1]), 1);
  fatias.forEach((f, i) => { const x = linhas[i]; f.style.visibility = x ? '' : 'hidden'; if (!x) return; f.n.textContent = x[0]; f.f.style.width = `${x[1] / max * 100}%`; f.v.textContent = gib(x[1]); f.className = x[2] ? 'fora' : ''; });
  const soma = l.reduce((s, p) => s + p.mem, 0) + noAtual.sistema;
  $('qTotal').textContent = noAtual.vivo ? `${gib(soma)} em uso de 64 GiB, com ${por(l.length, 'pod', 'pods')}` : 'Nó fora do ar';
}

/* ---------- Conversa com o assistente ---------- */
const falas = [...document.querySelectorAll('#papo > *')];
let rodada = 0;
async function conversar() {
  const eu = ++rodada, dormir = ms => new Promise(r => setTimeout(r, ms));
  falas.forEach(f => f.classList.add('oculta'));
  await dormir(500);
  for (const f of falas) {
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
  const falar = new IntersectionObserver(es => { if (es[0].isIntersecting) { falar.disconnect(); conversar(); } }, { threshold: .5 });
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
