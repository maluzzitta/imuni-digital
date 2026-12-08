'use strict';
// Preferências locais, sem envio para um servidor.
const settings = { font: 100, palette: 'normal', reading: false, motion: false, links: false };
try { const saved = JSON.parse(readPref('hoc-a11y') || '{}'); for (const k of Object.keys(settings)) if (typeof saved[k] === typeof settings[k]) settings[k] = saved[k]; } catch {}
settings.font = Math.max(100, Math.min(150, settings.font || 100));
const panel = document.createElement('details'); panel.className = 'a11y-panel';
panel.innerHTML = `<summary>Acessibilidade</summary><div class="a11y-content"><h2>Preferências de leitura</h2><div class="a11y-font"><button type="button" id="font-down" aria-label="Diminuir fonte">A−</button><output id="font-value" aria-live="polite"></output><button type="button" id="font-up" aria-label="Aumentar fonte">A+</button></div><label for="palette">Cores e contraste</label><select id="palette"><option value="normal">Padrão</option><option value="rg">Vermelho/verde (paleta alternativa)</option><option value="by">Azul/amarelo (paleta alternativa)</option><option value="contrast">Alto contraste</option></select><label><input type="checkbox" id="reading"> Leitura facilitada (dislexia)</label><label><input type="checkbox" id="motion"> Reduzir movimento</label><label><input type="checkbox" id="links"> Destacar links</label><button type="button" id="speak">Ler conteúdo em voz alta</button><button type="button" id="stop-speech">Parar leitura</button><p id="speech-status" role="status"></p><button type="button" id="reset-a11y">Restaurar preferências</button><a href="https://www.gov.br/governodigital/pt-br/acessibilidade-e-usuario/vlibras" target="_blank" rel="noopener noreferrer">Sobre o VLibras</a></div>`;
document.body.append(panel);
const $ = id => document.getElementById(id);
function apply() {
    const fonteBase = 112.5;
    document.documentElement.style.fontSize = (fonteBase * settings.font / 100) + '%';
    body.dataset.palette = settings.palette;
    for (const k of ['reading','motion','links']) { body.classList.toggle('a11y-'+k, settings[k]); $(k).checked = settings[k]; }
    $('palette').value = settings.palette; $('font-value').textContent = settings.font + '%';
    $('font-down').disabled = settings.font <= 100; $('font-up').disabled = settings.font >= 200;
    savePref('hoc-a11y', JSON.stringify(settings)); window.dispatchEvent(new Event('hoc-motion'));
}
$('font-up').onclick = () => { settings.font = Math.min(150, settings.font+10); apply(); };
$('font-down').onclick = () => { settings.font = Math.max(100, settings.font-10); apply(); };
$('palette').onchange = e => { settings.palette = e.target.value; apply(); };
for (const k of ['reading','motion','links']) $(k).onchange = e => { settings[k] = e.target.checked; apply(); };
$('reset-a11y').onclick = () => { Object.assign(settings,{font:100,palette:'normal',reading:false,motion:false,links:false}); apply(); };
if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
 $('speak').onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(document.querySelector('main').innerText); u.lang='pt-BR'; u.onerror=()=>{$('speech-status').textContent='Leitura indisponível neste navegador.';}; speechSynthesis.speak(u); };
 $('stop-speech').onclick = () => speechSynthesis.cancel();
} else { $('speak').disabled = $('stop-speech').disabled = true; $('speech-status').textContent='Leitura por voz não disponível neste navegador.'; }
panel.addEventListener('keydown', e => { if(e.key==='Escape') { panel.open=false; panel.querySelector('summary').focus(); } });
apply();

// VLibras 

const vl = document.createElement('div');

vl.setAttribute('vw', '');
vl.className = 'enabled';

vl.innerHTML = `
    <div vw-access-button class="active"></div>

    <div vw-plugin-wrapper>
        <div class="vw-plugin-top-wrapper"></div>
    </div>
`;

document.body.appendChild(vl);

const vlibrasScript = document.createElement('script');

vlibrasScript.src =
    'https://vlibras.gov.br/app/vlibras-plugin.js';

vlibrasScript.async = true;

vlibrasScript.onload = () => {
    try {
        new window.VLibras.Widget(
            'https://vlibras.gov.br/app'
        );
    } catch (error) {
        vl.remove();
        console.warn('VLibras indisponível.');
    }
};

vlibrasScript.onerror = () => {
    vl.remove();
    console.warn('Não foi possível carregar o VLibras.');
};

document.body.appendChild(vlibrasScript);

