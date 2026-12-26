{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Telas do app ---------- */
const abas = [...document.querySelectorAll('.telas [role=tab]')];
const abrir = b => {
  abas.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
  $('telaM').srcset = `img/${b.dataset.img}-m.webp`;
  $('telaImg').src = `img/${b.dataset.img}.webp`;
  $('telaImg').alt = `Tela ${b.textContent} do K8sVision`;
  $('telaTxt').textContent = b.dataset.txt;
  $('tela').setAttribute('aria-labelledby', b.id);
};
abas.forEach((b, i) => {
  b.addEventListener('click', () => abrir(b));
  b.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const p = abas[(i + d + abas.length) % abas.length];
    abrir(p); p.focus();
  });
});

/* ---------- Downloads ----------
   A página já traz a 0.4.3. A última release do GitHub atualiza os links, mas só quando
   os três sistemas têm instalador, para não misturar versões. */
const REPO = 'centraldevops/k8sVision';
const TIPOS = {
  win: [['Instalador .exe', /^K8sVision-Setup-[\d.]+\.exe$/]],
  mac: [['Apple Silicon .dmg', /^K8sVision-[\d.]+-arm64\.dmg$/], ['Intel .dmg', /^K8sVision-[\d.]+-x64\.dmg$/]],
  linux: [['AppImage', /^K8sVision-[\d.]+-x86_64\.AppImage$/], ['Pacote .deb', /^K8sVision-[\d.]+-amd64\.deb$/]]
};
const ag = navigator.userAgent;
const meu = /Android|iPhone|iPad/.test(ag) ? '' : /Windows/.test(ag) ? 'win' : /Mac OS X/.test(ag) ? 'mac' : /Linux/.test(ag) ? 'linux' : '';
// No macOS e no Linux há mais de um pacote, então o botão leva à lista.
const topo = () => {
  if (!meu) return;
  const l = document.querySelectorAll(`#so-${meu} a.botao`);
  $(`so-${meu}`).classList.add('meu');
  $('baixarTopo').textContent = `Baixar para ${{ win: 'Windows', mac: 'macOS', linux: 'Linux' }[meu]}`;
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
  topo();
}).catch(() => {});
}
