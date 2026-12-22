{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nf = (n, d = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: d });
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Porto: simulador de queda de nó ---------- */
const VAGAS = 12, NOS = 4;
const CORES = ['#f0532d', '#f7b92e', '#ffffff', '#2f7fd0', '#6b4fa0'];
const frota = $('frota'), cais = $('cais');
let nos = [];

function montar() {
  frota.innerHTML = Array.from({ length: NOS }, (_, i) => `
    <button type="button" class="navio" aria-pressed="false" data-n="${i}">
      <span class="corpo"><span class="carga">${'<span class="vaga"></span>'.repeat(VAGAS)}</span>
      <svg class="casco" viewBox="0 0 280 92" aria-hidden="true">
        <path d="M226 34V-8h34v42z" fill="#fff"/><path d="M226-8h34v8h-34z" fill="#c93a16"/><path d="M231 6h24v8h-24z" fill="#06323a"/><path d="M250 0h10v34h-10z" fill="#0002"/><path d="M238-24h8V-8h-8z" fill="#06323a"/>
        <path d="M4 34h270l-10 52H34Q12 70 4 34z" fill="#06323a"/><path d="M4 34h270l-2 9H7z" fill="#fff"/><path d="M19 68h249l-4 18H34Q25 80 19 68z" fill="#c93a16"/>
        <path d="M0 88q17-9 35 0t35 0 35 0 35 0 35 0 35 0 35 0 35 0" fill="none" stroke="#a9dcda" stroke-width="4" stroke-linecap="round"/>
      </svg></span>
      <b>no-0${i + 1}</b><span></span>
    </button>`).join('');
  cais.textContent = '';
  nos = [...frota.children].map(el => ({ el, vivo: true, vagas: [...el.querySelectorAll('.vaga')].reverse() }));
  for (let i = 0; i < 33; i++) {
    const c = document.createElement('span');
    c.className = 'c';
    c.style.setProperty('--c', CORES[i % CORES.length]);
    livre(nos[i % NOS]).append(c);
  }
  atualizar();
}
const livre = n => n.vagas.find(v => !v.firstChild);
const carga = n => n.vagas.filter(v => v.firstChild).length;
// Como o agendador: escolhe, entre os nós prontos com espaço, o menos carregado.
const destino = () => nos.filter(n => n.vivo && livre(n)).sort((a, b) => carga(a) - carga(b))[0];

function mover(lista) {
  const antes = lista.map(c => c.getBoundingClientRect());
  let ficaram = 0;
  for (const c of lista) {
    const n = destino();
    if (n) livre(n).append(c); else { cais.append(c); ficaram++; }
  }
  if (!calmo.matches) lista.forEach((c, i) => {
    const d = c.getBoundingClientRect(), a = antes[i], x = a.left - d.left, y = a.top - d.top;
    c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x * .55}px,${Math.min(y, 0) - 70}px)`, offset: .45 }, { transform: 'none' }],
      { duration: 750, delay: i * 55, easing: 'ease-in-out', fill: 'backwards' });
  });
  return ficaram;
}
function atualizar() {
  const vivos = nos.filter(n => n.vivo), pend = cais.children.length;
  const rodando = vivos.reduce((s, n) => s + carga(n), 0);
  const folga = vivos.length > 1 && !pend && rodando <= (vivos.length - 1) * VAGAS;
  $('nNos').textContent = `${vivos.length} de ${NOS}`;
  $('nPods').textContent = rodando;
  $('nPend').textContent = pend;
  $('nPend').className = pend ? 'mal' : '';
  $('nFolga').textContent = folga ? 'Sim' : 'Não';
  $('nFolga').className = folga ? '' : 'mal';
  nos.forEach((n, i) => {
    n.el.setAttribute('aria-pressed', !n.vivo);
    n.el.setAttribute('aria-label', n.vivo ? `Derrubar no-0${i + 1}, com ${carga(n)} pods` : `Religar no-0${i + 1}`);
    n.el.lastElementChild.textContent = n.vivo ? `${carga(n)} de ${VAGAS} vagas` : 'Fora do ar';
  });
}
frota.addEventListener('click', e => {
  const b = e.target.closest('.navio');
  if (!b) return;
  const n = nos[b.dataset.n], nome = `no-0${+b.dataset.n + 1}`;
  n.vivo = !n.vivo;
  if (!n.vivo) {
    const pods = n.vagas.map(v => v.firstChild).filter(Boolean);
    const f = mover(pods);
    $('recado').textContent = !pods.length ? `${nome} caiu sem nenhum pod a bordo.` : f
      ? `${nome} caiu. ${pods.length - f} de ${pods.length} pods acharam lugar, e ${f} ${f > 1 ? 'esperam' : 'espera'} no cais.`
      : `${nome} caiu e os ${pods.length} pods foram recriados nos outros nós. Tente derrubar mais um.`;
  } else {
    const esperando = [...cais.children];
    const f = mover(esperando), ok = esperando.length - f;
    $('recado').textContent = ok
      ? `${nome} voltou e recebeu ${ok} ${ok > 1 ? 'pods pendentes' : 'pod pendente'}. Os que já rodavam ficam onde estão.`
      : `${nome} voltou vazio: o Kubernetes não move sozinho os pods que já estão rodando.`;
  }
  atualizar();
});
$('reiniciar').addEventListener('click', () => { montar(); $('recado').textContent = 'Cada navio é um nó e cada contêiner é um pod. Clique num navio para derrubar o nó.'; });
montar();

/* ---------- Abas ---------- */
function abas(lista, aoTrocar) {
  const bs = [...lista.querySelectorAll('[role=tab]')];
  const ir = b => { bs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; }); aoTrocar(b, bs); };
  bs.forEach((b, i) => {
    b.addEventListener('click', () => ir(b));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const p = bs[(i + d + bs.length) % bs.length];
      ir(p); p.focus();
    });
  });
}
abas(document.querySelector('.telas .abas'), b => {
  $('telaImg').src = `img/${b.dataset.img}.jpg`;
  $('telaImg').alt = `Tela ${b.textContent} do K8sVision`;
  $('telaTxt').textContent = b.dataset.txt;
  $('tela').setAttribute('aria-labelledby', b.id);
});
abas(document.querySelector('.oficina .abas'), (b, bs) => bs.forEach(x => { $(x.getAttribute('aria-controls')).hidden = x !== b; }));

/* ---------- Calculadoras ---------- */
const itens = l => `<ul>${l.map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join('')}</ul>`;
const erro = m => `<p class="erro">${esc(m)}</p>`;
const ligar = (ids, fn) => { ids.forEach(i => $(i).addEventListener('input', fn)); fn(); };
document.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => e.preventDefault()));

ligar(['cPods', 'cCpu', 'cMem', 'cNCpu', 'cNMem', 'cSis', 'cFalha', 'cMax'], () => {
  const [pods, cpu, mem, ncpu, nmem, sis, falha, max] = ['cPods', 'cCpu', 'cMem', 'cNCpu', 'cNMem', 'cSis', 'cFalha', 'cMax'].map(i => $(i).valueAsNumber);
  const r = $('cRes');
  if (![pods, cpu, mem, ncpu, nmem, max].every(v => v > 0) || !(sis >= 0 && sis < 100) || !(falha >= 0)) return void (r.innerHTML = erro('Preencha todos os campos com valores maiores que zero.'));
  const util = (100 - sis) / 100, ac = ncpu * 1000 * util, am = nmem * 1024 * util;
  const lim = [['CPU', Math.floor(ac / cpu + 1e-9)], ['memória', Math.floor(am / mem + 1e-9)], ['máximo de pods', Math.floor(max)]].sort((a, b) => a[1] - b[1])[0];
  if (lim[1] < 1) return void (r.innerHTML = erro(`Um pod não cabe neste nó por falta de ${lim[0]}. Use um nó maior.`));
  const base = Math.ceil(pods / lim[1]), total = base + Math.ceil(falha);
  r.innerHTML = `<strong>${nf(total)} ${total > 1 ? 'nós' : 'nó'}</strong>` + itens([
    ['Para rodar os pods', `${nf(base)} ${base > 1 ? 'nós' : 'nó'}`], ['Pods que cabem por nó', nf(lim[1])], ['O que limita', lim[0]],
    ['CPU reservada com todos de pé', `${nf(pods * cpu / (total * ac) * 100)}%`], ['Memória reservada com todos de pé', `${nf(pods * mem / (total * am) * 100)}%`]]);
});

const ipTxt = n => [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
ligar(['rRede', 'rDiv'], () => {
  const r = $('rRes'), m = $('rRede').value.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  if (!m || m.slice(1, 5).some(o => +o > 255) || +m[5] > 32) return void (r.innerHTML = erro('Escreva a rede como 10.20.0.0/16.'));
  const p = +m[5], tam = 2 ** (32 - p), ip = m.slice(1, 5).reduce((s, o) => s * 256 + +o, 0), rede = Math.floor(ip / tam) * tam, fim = rede + tam - 1;
  const uteis = p >= 31 ? tam : tam - 2;
  let h = `<strong>${ipTxt(rede)}/${p}</strong>` + itens([
    ['Endereços', nf(tam)], ['Hosts utilizáveis', nf(uteis)], ['Máscara', ipTxt(2 ** 32 - tam)],
    ['Primeiro host', ipTxt(p >= 31 ? rede : rede + 1)], ['Último host', ipTxt(p >= 31 ? fim : fim - 1)], [p >= 31 ? 'Último endereço' : 'Broadcast', ipTxt(fim)]]);
  const d = $('rDiv').valueAsNumber;
  if (Number.isInteger(d) && d <= 32 && d > p) {
    const qtd = 2 ** (d - p), st = 2 ** (32 - d), mostra = Math.min(qtd, 8);
    h += itens([['Sub-redes /' + d, `${nf(qtd)} com ${nf(st)} ${st > 1 ? 'endereços' : 'endereço'} cada`],
      ...Array.from({ length: mostra }, (_, i) => [`Sub-rede ${i + 1}`, `${ipTxt(rede + i * st)}/${d}`]), ...(qtd > mostra ? [['Última', `${ipTxt(rede + (qtd - 1) * st)}/${d}`]] : [])]);
  } else h += `<p class="nota">Para dividir, use um prefixo entre /${Math.min(p + 1, 32)} e /32.</p>`;
  r.innerHTML = h;
});

const MES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], SEM = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const APELIDO = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
const CAMPOS = [['minuto', 0, 59], ['hora', 0, 23], ['dia do mês', 1, 31], ['mês', 1, 12, MES], ['dia da semana', 0, 7, SEM]];
function campo(txt, [nome, min, max, nomes]) {
  const falha = () => { throw new Error(`Campo ${nome} inválido: ${txt}. Use valores de ${min} a ${max}.`); };
  const num = s => { const i = nomes ? nomes.indexOf(s.toLowerCase()) : -1; if (i >= 0) return i + (nomes === MES ? 1 : 0); if (!/^\d+$/.test(s)) falha(); return +s; };
  const set = new Set();
  for (const parte of txt.split(',')) {
    const [faixa, passo, extra] = parte.split('/');
    if (extra !== undefined || (passo !== undefined && !/^[1-9]\d*$/.test(passo))) falha();
    let a, b;
    if (faixa === '*' || faixa === '?') { a = min; b = nome === 'dia da semana' ? 6 : max; }
    else { const q = faixa.split('-'); if (q.length > 2) falha(); a = num(q[0]); b = q[1] !== undefined ? num(q[1]) : passo ? max : a; }
    if (a < min || b > max || a > b) falha();
    for (let v = a; v <= b; v += +(passo || 1)) set.add(nome === 'dia da semana' ? v % 7 : v);
  }
  return set;
}
function proximas(exp, qtd, agora = new Date()) {
  const p = (APELIDO[exp.trim().toLowerCase()] || exp.trim()).split(/\s+/);
  if (p.length !== 5) throw new Error('A expressão precisa de 5 campos: minuto, hora, dia do mês, mês e dia da semana.');
  const [mi, ho, dm, me, ds] = p.map((t, i) => campo(t, CAMPOS[i]));
  const livreDm = /^[*?]/.test(p[2]), livreDs = /^[*?]/.test(p[4]), out = [];
  const horas = [...ho].sort((a, b) => a - b), mins = [...mi].sort((a, b) => a - b);
  // Regra do cron: com dia do mês e dia da semana restritos, basta um dos dois bater.
  for (let k = 0; k < 366 * 8 + 3 && out.length < qtd; k++) {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + k);
    if (!me.has(d.getMonth() + 1)) continue;
    const a = dm.has(d.getDate()), b = ds.has(d.getDay());
    if (!(livreDm || livreDs ? a && b : a || b)) continue;
    for (const h of horas) for (const m of mins) {
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
      if (t > agora && t.getHours() === h && out.length < qtd) out.push(t);
    }
  }
  return out;
}
const rCron = () => {
  try {
    const l = proximas($('kExp').value, 6);
    if (!l.length) throw new Error('Esta agenda nunca roda: a data pedida não existe.');
    const f = d => d.toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    $('kRes').innerHTML = `<strong>${esc(l[0].toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</strong>` + itens(l.slice(1).map((d, i) => [i ? 'Depois' : 'Em seguida', f(d)]));
  } catch (e) { $('kRes').innerHTML = erro(e.message); }
};
ligar(['kExp'], rCron);
$('kEx').addEventListener('change', e => { if (e.target.value) { $('kExp').value = e.target.value; rCron(); } });

const b64 = s => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b); };
ligar(['sNome', 'sKv'], () => {
  const nome = $('sNome').value.trim(), linhas = $('sKv').value.split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim());
  const ruim = linhas.find(l => !/^\s*[-._a-zA-Z0-9]+=/.test(l));
  const ok = /^[a-z0-9]([-a-z0-9.]*[a-z0-9])?$/.test(nome);
  $('sCopiar').hidden = !!ruim || !ok;
  $('sYaml').textContent = !ok ? 'O nome aceita letras minúsculas, números, hífen e ponto.' : ruim ? `Linha sem CHAVE=valor válido: ${ruim}`
    : `apiVersion: v1\nkind: Secret\nmetadata:\n  name: ${nome}\ntype: Opaque\ndata:${linhas.length ? '' : ' {}'}\n` + linhas.map(l => { const i = l.indexOf('='); return `  ${l.slice(0, i).trim()}: ${b64(l.slice(i + 1)) || '""'}`; }).join('\n');
});
$('sCopiar').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText($('sYaml').textContent); b.textContent = 'Copiado'; } catch { b.textContent = 'Selecione e copie'; }
  setTimeout(() => { b.textContent = 'Copiar'; }, 1800);
});
ligar(['sB64'], () => {
  const t = $('sB64').value.replace(/\s/g, '');
  try { $('sRes').innerHTML = t ? `<strong>${esc(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t), c => c.charCodeAt(0))))}</strong>` : ''; }
  catch { $('sRes').innerHTML = erro('Isto não é um texto em base64 válido.'); }
});

const dur = s => { if (s < 1) return `${nf(s * 1000)} ms`; if (s < 60) return `${nf(s, 1)} s`; const t = Math.round(s), d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60); return [[d, 'd'], [h, 'h'], [m, 'min'], [t % 60, 's']].filter(x => x[0]).slice(0, 3).map(x => x.join(' ')).join(' '); };
ligar(['aPct', 'aN'], () => {
  const p = Number($('aPct').value.trim().replace(',', '.').replace('%', '') || NaN), n = $('aN').valueAsNumber;
  if (!(p > 0 && p <= 100) || !(n >= 1)) return void ($('aRes').innerHTML = erro('Informe uma porcentagem entre 0 e 100.'));
  const f = (p / 100) ** n, q = 1 - f, z = x => q ? dur(x * q) : 'nenhum';
  $('aRes').innerHTML = `<strong>${z(30 * 86400)} por mês</strong>` + itens([['Por dia', z(86400)], ['Por semana', z(604800)], ['Por ano', z(365 * 86400)], ['Disponibilidade total', `${nf(f * 100, 4)}%`]]);
});

/* ---------- Downloads ----------
   A página já traz a 0.4.1. A última release do GitHub atualiza os links, mas só quando
   os três sistemas têm instalador, para não misturar versões. */
const REPO = 'centraldevops/k8sVision';
const TIPOS = {
  win: [['Instalador .exe', /^K8sVision-Setup-[\d.]+\.exe$/]],
  mac: [['Apple Silicon .dmg', /^K8sVision-[\d.]+-arm64\.dmg$/], ['Intel .dmg', /^K8sVision-[\d.]+-x64\.dmg$/]],
  linux: [['AppImage', /^K8sVision-[\d.]+-x86_64\.AppImage$/], ['Pacote .deb', /^K8sVision-[\d.]+-amd64\.deb$/]]
};
const ag = navigator.userAgent;
const meu = /Android|iPhone|iPad/.test(ag) ? '' : /Windows/.test(ag) ? 'win' : /Mac OS X/.test(ag) ? 'mac' : /Linux/.test(ag) ? 'linux' : '';
// No macOS o navegador não informa se o chip é Apple ou Intel, então o botão leva à lista.
const topo = () => {
  const l = document.querySelectorAll(`#so-${meu || 'x'} a.botao`);
  if (!l.length) return;
  $('baixarTopo').textContent = `Baixar K8sVision para ${{ win: 'Windows', mac: 'macOS', linux: 'Linux' }[meu]}`;
  $('baixarTopo').href = l.length === 1 ? l[0].href : '#baixar';
};
topo();
fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then(r => r.ok ? r.json() : Promise.reject()).then(v => {
  const novo = Object.entries(TIPOS).map(([so, tipos]) => [so, tipos.map(([nome, re]) => {
    const a = v.assets.find(x => re.test(x.name)), sha = a?.digest?.match(/^sha256:([0-9a-f]{64})$/);
    if (!sha || !a.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) return '';
    return `<a class="botao" href="${esc(a.browser_download_url)}">${nome}, ${nf(a.size / 1e6)} MB</a><p class="sha">SHA-256 <code>${sha[1]}</code></p>`;
  })]);
  if (novo.some(([, l]) => l.includes(''))) return;
  for (const [so, l] of novo) document.querySelector(`#so-${so} .arqs`).innerHTML = l.join('');
  $('versao').textContent = v.tag_name.replace(/^v/, '');
  topo();
}).catch(() => {});
}
