{
const $ = id => document.getElementById(id);
// Textos em outros idiomas vêm de textos.js. Em português, a própria frase é o texto.
const LINGUA = document.documentElement.lang, RAIZ = document.documentElement.dataset.raiz || '';
const T = (s, ...v) => ((window.TEXTOS || {})[s] ?? s).replace(/\{(\d)\}/g, (_, i) => v[i]);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

document.addEventListener('click', e => { const m = document.querySelector('.idioma'); if (!m.contains(e.target)) m.open = false; });
{
  const b = document.querySelector('.abre'), n = $('menu'), por = s => { b.setAttribute('aria-expanded', s); n.classList.toggle('aberto', s); };
  b.addEventListener('click', () => por(b.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!b.contains(e.target)) por(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && n.classList.contains('aberto')) { por(false); b.focus(); } });
}

/* ---------- Telas do app ---------- */
const abas = [...document.querySelectorAll('.telas [role=tab]')];
const abrir = b => {
  abas.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
  $('telaM').srcset = `${RAIZ}img/${b.dataset.img}-m.webp`;
  $('telaImg').src = `${RAIZ}img/${b.dataset.img}.webp`;
  $('telaImg').alt = T('Tela {0} do K8sVision', b.textContent);
  $('telaTxt').textContent = b.dataset.txt;
  $('tela').setAttribute('aria-labelledby', b.id);
  $('telaImg').style.animation = 'none'; void $('telaImg').offsetWidth; $('telaImg').style.animation = '';
};
abas.forEach((b, i) => {
  b.addEventListener('click', () => { parar(); abrir(b); });
  b.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    parar();
    const p = abas[(i + d + abas.length) % abas.length];
    abrir(p); p.focus();
  });
});

// As telas passam sozinhas enquanto a seção está à vista. Qualquer interação interrompe.
const telas = document.querySelector('.telas');
let giro;
const parar = () => { telas.classList.remove('gira'); clearInterval(giro); vigia.disconnect(); };
const vigia = new IntersectionObserver(([e]) => {
  clearInterval(giro);
  telas.classList.toggle('gira', e.isIntersecting);
  if (e.isIntersecting) giro = setInterval(() => abrir(abas[(abas.findIndex(x => x.getAttribute('aria-selected') === 'true') + 1) % abas.length]), 6000);
}, { threshold: .4 });
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) vigia.observe(telas);
telas.addEventListener('pointerdown', parar);
telas.addEventListener('focusin', parar);

/* ---------- Versão e novidades, lidas do GitHub ---------- */
const lancada = (versao, dia) => {
  const n = Math.max(0, Math.floor((Date.now() - new Date(dia)) / 864e5));
  $('lancada').textContent = n > 1 ? T('Versão {0}, lançada há {1} dias.', versao, n) : n ? T('Versão {0}, lançada ontem.', versao) : T('Versão {0}, lançada hoje.', versao);
};
lancada('0.4.3', $('lancada').dataset.dia);
// O histórico do app só existe em português.
if (LINGUA === 'pt-BR') fetch('https://raw.githubusercontent.com/centraldevops/k8sVision/HEAD/CHANGELOG.md').then(r => r.ok ? r.text() : Promise.reject()).then(t => {
  const l = [...t.matchAll(/^## (\d+\.\d+\.\d+) — (\S+)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)].slice(0, 3).map(([, v, d, c]) => [v, d, [...c.matchAll(/^- (.+)$/gm)].map(x => x[1].replace(/[*`]/g, '')).filter(x => !/\blens\b/i.test(x))]);
  if (l.length < 3 || l.some(x => !x[2].length)) return;
  const novo = (tag, txt) => { const e = document.createElement(tag); e.textContent = txt; return e; };
  // Só troca quando há versão mais nova que as escritas na página.
  if (l[0][0] === $('notas').querySelector('h3').textContent) return;
  $('notas').replaceChildren(...l.map(([v, d, itens]) => { const a = document.createElement('article'), u = document.createElement('ul'); u.append(...itens.slice(0, 3).map(x => novo('li', x))); a.append(novo('h3', v), novo('time', d), u); return a; }));
}).catch(() => {});

/* ---------- Downloads ----------
   A página já traz a 0.4.3. A última release do GitHub atualiza os links, mas só quando
   os três sistemas têm instalador, para não misturar versões. */
const REPO = 'centraldevops/k8sVision';
const TIPOS = {
  win: [[T('Instalador .exe'), /^K8sVision-Setup-[\d.]+\.exe$/]],
  mac: [['Apple Silicon .dmg', /^K8sVision-[\d.]+-arm64\.dmg$/], ['Intel .dmg', /^K8sVision-[\d.]+-x64\.dmg$/]],
  linux: [['AppImage', /^K8sVision-[\d.]+-x86_64\.AppImage$/], [T('Pacote .deb'), /^K8sVision-[\d.]+-amd64\.deb$/]]
};
const ag = navigator.userAgent;
const meu = /Android|iPhone|iPad/.test(ag) ? '' : /Windows/.test(ag) ? 'win' : /Mac OS X/.test(ag) ? 'mac' : /Linux/.test(ag) ? 'linux' : '';
// No macOS e no Linux há mais de um pacote, então o botão leva à lista.
const topo = () => {
  if (!meu) return;
  const l = document.querySelectorAll(`#so-${meu} a.botao`);
  $(`so-${meu}`).classList.add('meu');
  $('baixarTopo').textContent = T('Baixar para {0}', { win: 'Windows', mac: 'macOS', linux: 'Linux' }[meu]);
  $('baixarTopo').href = l.length === 1 ? l[0].href : '#baixar';
};
topo();
fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then(r => r.ok ? r.json() : Promise.reject()).then(v => {
  const novo = Object.entries(TIPOS).map(([so, tipos]) => [so, tipos.map(([nome, re]) => {
    const a = v.assets.find(x => re.test(x.name)), sha = a?.digest?.match(/^sha256:([0-9a-f]{64})$/);
    if (!sha || !a.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) return null;
    return { nome, url: a.browser_download_url, mb: Math.round(a.size / 1e6), sha: sha[1] };
  })]);
  if (novo.some(([, l]) => l.includes(null))) return;
  for (const [so, l] of novo) {
    $(`so-${so}`).querySelector('.arqs').innerHTML = l.map(x => `<a class="botao" href="${esc(x.url)}">${x.nome}, ${x.mb} MB</a>`).join('');
    $(`so-${so}`).querySelectorAll('details p').forEach((p, i) => { p.querySelector('code').textContent = l[i].sha; });
  }
  $('versao').textContent = v.tag_name.replace(/^v/, '');
  lancada(v.tag_name.replace(/^v/, ''), v.published_at);
  topo();
}).catch(() => {});
}
