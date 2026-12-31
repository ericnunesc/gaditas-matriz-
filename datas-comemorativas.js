// ── DATAS COMEMORATIVAS ─────────────────────────────────────────────────────
// Enfeita a logo do cabeçalho e mostra uma faixa com mensagem, conforme a data.
// Configuração em configuracoes/admin_config.datasComemorativas:
//   { modo: 'auto' | 'desligado' | <chave do tema>, desligadas: [chaves], mensagens: { chave: texto } }
// O modo luto tem prioridade: enquanto estiver ligado, nada disto aparece.
const datasComemorativas = (() => {
    const dia = (ano, mes, d) => new Date(ano, mes - 1, d);
    const soma = (data, n) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + n);
    // Domingo de Páscoa (algoritmo de Meeus)
    const pascoa = ano => {
        const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
        const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        const n = h + l - 7 * m + 114;
        return dia(ano, Math.floor(n / 31), (n % 31) + 1);
    };
    const segundoDomingo = (ano, mes) => dia(ano, mes, 1 + (7 - dia(ano, mes, 1).getDay()) % 7 + 7);

    // Os enfeites são desenhados sobre a logo, nas coordenadas dela (1181 x 1001)
    const laco = (cor, escuro) => `<g transform="translate(1010 175) rotate(8)" stroke="#fff" stroke-width="22" stroke-linejoin="round" paint-order="stroke">
        <path d="M-95 330 C-40 160 105 40 60 -90 C40 -150 -40 -150 -60 -90 C-105 40 40 160 95 330 L25 355 C-10 240 -145 60 -120 -95 C-95 -235 95 -235 120 -95 C145 60 10 240 -25 355 Z" fill="${cor}"/>
        <path d="M-120 -95 C-145 60 -10 240 25 355 L95 330 C40 160 -105 40 -60 -90 Z" fill="${escuro}" stroke="none" opacity=".55"/></g>`;
    const flor = (x, y, r, cor, miolo) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(g => `<circle cx="0" cy="${-r}" r="${r * .78}" fill="${cor}" stroke="#fff" stroke-width="10" transform="rotate(${g})"/>`).join('')}<circle r="${r * .62}" fill="${miolo}"/></g>`;
    const coracao = (x, y, s, cor) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 40 C-70 -10 -50 -65 -20 -60 C-5 -58 0 -45 0 -38 C0 -45 5 -58 20 -60 C50 -65 70 -10 0 40Z" fill="${cor}" stroke="#fff" stroke-width="7"/>`;
    const estrela = (x, y, r, cor) => `<path transform="translate(${x} ${y}) scale(${r / 50})" d="M0 -50 L13 -15 L50 -12 L21 11 L31 47 L0 26 L-31 47 L-21 11 L-50 -12 L-13 -15Z" fill="${cor}"/>`;
    // Fogo de artifício: raios com uma faísca na ponta
    const fogo = (x, y, r, cor) => `<g transform="translate(${x} ${y})" stroke="${cor}" stroke-width="${r * .11}" stroke-linecap="round" fill="${cor}">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(g => `<g transform="rotate(${g})"><path d="M0 ${-r * .32}V${-r * .72}"/><circle cy="${-r}" r="${r * .09}" stroke="none"/></g>`).join('')}</g>`;

    const TEMAS = [
        { chave: 'ano_novo', nome: 'Ano Novo', icone: '🎆', iconeFim: '🥂', fundo: 'linear-gradient(90deg,#1e1b4b,#713f12)', cor: '#fde68a',
          periodos: a => [[dia(a, 12, 26), dia(a, 12, 31)], [dia(a, 1, 1), dia(a, 1, 6)]],
          msg: 'Feliz Ano Novo! Que venham muitos treinos e conquistas.',
          arte: `${fogo(90, 60, 165, '#facc15')}${fogo(1095, 40, 175, '#f472b6')}${fogo(600, -235, 120, '#22d3ee')}${fogo(230, -150, 90, '#f472b6')}${fogo(970, -165, 95, '#facc15')}<text x="590" y="-10" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="165" fill="#fde047" stroke="#1e1b4b" stroke-width="34" stroke-linejoin="round" paint-order="stroke">FELIZ</text><text x="590" y="150" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="165" fill="#fde047" stroke="#1e1b4b" stroke-width="34" stroke-linejoin="round" paint-order="stroke">ANO NOVO</text>` },
        { chave: 'carnaval', nome: 'Carnaval', icone: '🎭', fundo: 'linear-gradient(90deg,#6b21a8,#be185d,#b45309)', cor: '#fff',
          periodos: a => [[soma(pascoa(a), -51), soma(pascoa(a), -47)]],
          msg: 'Bom Carnaval! Divirta-se com responsabilidade.',
          arte: `<path d="M440 210 Q330 40 390 -130 Q480 20 510 190Z" fill="#22c55e" stroke="#fff" stroke-width="12"/><path d="M560 180 Q520 -60 610 -220 Q690 -50 650 180Z" fill="#facc15" stroke="#fff" stroke-width="12"/><path d="M700 190 Q730 20 830 -130 Q880 50 770 215Z" fill="#06b6d4" stroke="#fff" stroke-width="12"/><path d="M365 225 Q600 150 835 225 Q860 400 720 410 Q640 405 600 345 Q560 405 480 410 Q340 400 365 225Z" fill="#d946ef" stroke="#fff" stroke-width="16"/><ellipse cx="490" cy="308" rx="62" ry="38" fill="#111"/><ellipse cx="710" cy="308" rx="62" ry="38" fill="#111"/><circle cx="600" cy="225" r="30" fill="#facc15"/><circle cx="170" cy="150" r="38" fill="#facc15"/><circle cx="260" cy="290" r="28" fill="#22d3ee"/><circle cx="1010" cy="130" r="36" fill="#22c55e"/><circle cx="960" cy="300" r="28" fill="#f43f5e"/>` },
        { chave: 'mulher', nome: 'Dia da Mulher', icone: '🌷', fundo: 'linear-gradient(90deg,#581c87,#9d174d)', cor: '#fce7f3',
          periodos: a => [[dia(a, 3, 5), dia(a, 3, 8)]],
          msg: 'Feliz Dia da Mulher às guerreiras do nosso tatame!',
          arte: `${flor(850, 130, 78, '#d946ef', '#fde047')}${flor(1010, 260, 62, '#f472b6', '#fde047')}${flor(340, 170, 58, '#a855f7', '#fde047')}` },
        { chave: 'semana_santa', nome: 'Semana Santa', icone: '✝️', fundo: 'linear-gradient(90deg,#3b0764,#4c1d95)', cor: '#ede9fe',
          periodos: a => [[soma(pascoa(a), -7), soma(pascoa(a), -1)]],
          msg: 'Semana Santa: tempo de fé, reflexão e união.',
          arte: `<g stroke="#fff" stroke-width="16" paint-order="stroke" stroke-linejoin="round"><path d="M975 -110 H1045 V30 H1160 V100 H1045 V400 H975 V100 H860 V30 H975Z" fill="#b7791f"/></g><path d="M1000 125 Q880 165 850 110 M1000 125 Q1130 180 1175 115 L1150 235 Q1080 180 1035 175 L985 175 Q930 190 880 235Z" fill="#7c3aed" stroke="#fff" stroke-width="8"/><g fill="none" stroke="#22c55e" stroke-width="26" stroke-linecap="round"><path d="M300 400 Q170 230 210 -40"/><path d="M270 330 L120 290 M235 240 L90 170 M213 150 L90 50 M205 60 L130 -50 M270 330 L340 210 M235 240 L320 120 M213 150 L310 30 M205 60 L280 -60"/></g>` },
        { chave: 'pascoa', nome: 'Páscoa', icone: '✝️', fundo: 'linear-gradient(90deg,#92400e,#ca8a04,#92400e)', cor: '#fff',
          periodos: a => [[pascoa(a), soma(pascoa(a), 1)]],
          msg: 'Ele ressuscitou! Feliz Páscoa para você e sua família.',
          // Ressurreição: túmulo aberto e cruz vazia com o manto branco
          arte: `<circle cx="1003" cy="65" r="165" fill="#fde68a"/><g stroke="#facc15" stroke-width="20" stroke-linecap="round"><path d="M1153 65 L1238 65"/><path d="M1142 122 L1257 170"/><path d="M1109 171 L1169 231"/><path d="M1060 204 L1108 319"/><path d="M1003 215 L1003 300"/><path d="M946 204 L898 319"/><path d="M897 171 L837 231"/><path d="M864 122 L749 170"/><path d="M853 65 L768 65"/><path d="M864 8 L749 -40"/><path d="M897 -41 L837 -101"/><path d="M946 -74 L898 -189"/><path d="M1003 -85 L1003 -170"/><path d="M1060 -74 L1108 -189"/><path d="M1109 -41 L1169 -101"/><path d="M1142 8 L1257 -40"/></g><path d="M968 -110 H1038 V30 H1150 V100 H1038 V400 H968 V100 H856 V30 H968Z" fill="#92400e" stroke="#fff" stroke-width="16" paint-order="stroke" stroke-linejoin="round"/><path d="M872 20 Q1003 95 1134 20 L1150 215 Q1118 235 1098 205 L1088 105 Q1003 150 918 105 L908 205 Q888 235 856 215Z" fill="#fff" stroke="#cbd5e1" stroke-width="8" stroke-linejoin="round"/><path d="M10 400 Q0 130 190 110 Q385 125 385 400Z" fill="#a8a29e" stroke="#fff" stroke-width="14" stroke-linejoin="round"/><path d="M110 400 V290 Q115 195 205 192 Q295 195 300 290 V400Z" fill="#fde047"/><path d="M155 400 V300 Q160 245 205 243 Q250 245 255 300 V400Z" fill="#fffbeb"/><circle cx="45" cy="335" r="88" fill="#78716c" stroke="#fff" stroke-width="14"/><path d="M5 310 Q35 275 75 290" fill="none" stroke="#d6d3d1" stroke-width="12" stroke-linecap="round"/>` },
        { chave: 'maes', nome: 'Dia das Mães', icone: '💐', fundo: 'linear-gradient(90deg,#9f1239,#be185d)', cor: '#ffe4e6',
          periodos: a => [[soma(segundoDomingo(a, 5), -6), segundoDomingo(a, 5)]],
          msg: 'Feliz Dia das Mães! Obrigado por todo o amor e apoio.',
          arte: `${coracao(960, 170, 2.5, '#e11d48')}${coracao(240, 190, 1.7, '#f472b6')}${flor(600, 40, 62, '#fb7185', '#fde047')}${flor(440, 110, 50, '#f9a8d4', '#fde047')}${flor(760, 100, 50, '#f9a8d4', '#fde047')}` },
        { chave: 'junina', nome: 'Festas Juninas', icone: '🌽', fundo: 'linear-gradient(90deg,#9a3412,#a16207)', cor: '#fef3c7',
          periodos: a => [[dia(a, 6, 1), dia(a, 6, 30)]],
          msg: 'É São João! Boas festas juninas a todos.',
          arte: `<g stroke="#78350f" stroke-width="12" stroke-linejoin="round"><path d="M250 175 Q600 60 950 175 Q900 265 600 255 Q300 265 250 175Z" fill="#fbbf24"/><path d="M410 150 Q420 -110 600 -115 Q780 -110 790 150 Q600 205 410 150Z" fill="#fcd34d"/></g><path d="M408 95 Q600 150 792 95 L790 152 Q600 205 410 152Z" fill="#dc2626"/><path d="M-20 -60 Q150 60 300 -20" fill="none" stroke="#fff" stroke-width="10"/><path d="M900 -20 Q1050 60 1200 -60" fill="none" stroke="#fff" stroke-width="10"/><path d="M20 -35 h85 v120 l-42 -38 -43 38Z" fill="#22c55e"/><path d="M165 10 h85 v120 l-42 -38 -43 38Z" fill="#3b82f6"/><path d="M940 10 h85 v120 l-42 -38 -43 38Z" fill="#f472b6"/><path d="M1080 -25 h85 v120 l-42 -38 -43 38Z" fill="#facc15"/>` },
        { chave: 'pais', nome: 'Dia dos Pais', icone: '👔', fundo: 'linear-gradient(90deg,#1e3a8a,#0f766e)', cor: '#dbeafe',
          periodos: a => [[soma(segundoDomingo(a, 8), -6), segundoDomingo(a, 8)]],
          msg: 'Feliz Dia dos Pais! Obrigado pelo exemplo dentro e fora do tatame.',
          arte: `<g stroke="#fff" stroke-width="14" stroke-linejoin="round"><path d="M300 140 Q600 215 900 140 L900 195 Q600 275 300 195Z" fill="#1d4ed8"/><path d="M420 155 L395 -170 Q600 -110 805 -170 L780 155 Q600 200 420 155Z" fill="#1d4ed8"/></g><path d="M413 70 Q600 125 787 70 L781 152 Q600 200 420 152Z" fill="#facc15"/>${coracao(1010, 240, 1.7, '#ef4444')}` },
        { chave: 'independencia', nome: 'Independência do Brasil', icone: '🇧🇷', fundo: 'linear-gradient(90deg,#166534,#a16207)', cor: '#fef9c3',
          periodos: a => [[dia(a, 9, 1), dia(a, 9, 7)]],
          msg: '7 de Setembro: orgulho de ser brasileiro!',
          arte: `<path d="M850 -120 V420" stroke="#e5e7eb" stroke-width="26" stroke-linecap="round"/><path d="M862 -110 Q1000 -170 1110 -105 T1330 -110 V170 Q1220 230 1110 170 T862 170Z" fill="#16a34a" stroke="#fff" stroke-width="12"/><path d="M1095 -85 L1290 30 L1095 150 L905 30Z" fill="#facc15"/><circle cx="1096" cy="32" r="68" fill="#1e3a8a"/><path d="M1033 18 Q1100 5 1160 52" stroke="#fff" stroke-width="13" fill="none"/>` },
        { chave: 'setembro_amarelo', nome: 'Setembro Amarelo', icone: '💛', fundo: 'linear-gradient(90deg,#a16207,#ca8a04)', cor: '#fff',
          periodos: a => [[dia(a, 9, 8), dia(a, 9, 30)]],
          msg: 'Setembro Amarelo: sua vida importa. Se precisar conversar, ligue 188 (CVV).',
          arte: laco('#facc15', '#ca8a04') },
        { chave: 'criancas', nome: 'Dia das Crianças', icone: '🎈', fundo: 'linear-gradient(90deg,#0369a1,#7e22ce)', cor: '#fff',
          periodos: a => [[dia(a, 10, 9), dia(a, 10, 12)]],
          msg: 'Feliz Dia das Crianças aos nossos pequenos guerreiros!',
          arte: `<g fill="none" stroke="#e5e7eb" stroke-width="9"><path d="M960 120 Q940 290 900 420"/><path d="M1110 200 Q1050 320 910 420"/><path d="M200 160 Q230 300 290 420"/></g><g stroke="#fff" stroke-width="12"><ellipse cx="960" cy="0" rx="105" ry="128" fill="#ef4444"/><ellipse cx="1115" cy="110" rx="95" ry="115" fill="#3b82f6"/><ellipse cx="200" cy="50" rx="100" ry="122" fill="#22c55e"/><path d="M410 170 Q420 -30 600 -35 Q780 -30 790 170 Q600 220 410 170Z" fill="#facc15"/></g><path d="M530 195 Q520 40 600 -35 Q680 40 670 195Z" fill="#ef4444"/><path d="M600 -45 V-95" stroke="#fff" stroke-width="16"/><ellipse cx="535" cy="-100" rx="72" ry="24" fill="#22d3ee"/><ellipse cx="665" cy="-100" rx="72" ry="24" fill="#f472b6"/>` },
        { chave: 'outubro_rosa', nome: 'Outubro Rosa', icone: '🎀', fundo: 'linear-gradient(90deg,#9d174d,#db2777)', cor: '#fff',
          periodos: a => [[dia(a, 10, 1), dia(a, 10, 31)]],
          msg: 'Outubro Rosa: cuide-se! Prevenção é um ato de amor.',
          arte: laco('#ec4899', '#9d174d') },
        { chave: 'novembro_azul', nome: 'Novembro Azul', icone: '💙', fundo: 'linear-gradient(90deg,#1e3a8a,#0284c7)', cor: '#fff',
          periodos: a => [[dia(a, 11, 1), dia(a, 11, 30)]],
          msg: 'Novembro Azul: homem que é forte também se cuida.',
          arte: laco('#38bdf8', '#1d4ed8') },
        { chave: 'natal', nome: 'Natal', icone: '🎄', fundo: 'linear-gradient(90deg,#991b1b,#166534)', cor: '#fff',
          periodos: a => [[dia(a, 12, 1), dia(a, 12, 25)]],
          msg: 'Feliz Natal para você e sua família!',
          arte: `<path d="M385 150 Q440 -170 660 -190 Q880 -180 950 80 Q860 30 790 -10 Q815 80 815 150 Q600 80 385 150Z" fill="#dc2626" stroke="#991b1b" stroke-width="12"/><path d="M360 130 Q600 45 835 130 Q880 185 830 222 Q600 145 370 222 Q315 180 360 130Z" fill="#fff" stroke="#cbd5e1" stroke-width="10"/><circle cx="955" cy="110" r="68" fill="#fff" stroke="#cbd5e1" stroke-width="10"/>` }
    ];

    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const config = () => ({ modo: 'auto', desligadas: [], mensagens: {}, ...(auth.adminCreds?.datasComemorativas || {}) });
    const svg = (tema, estilo) => `<svg viewBox="0 0 1181 1001" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;${estilo || ''}">${tema.arte}</svg>`;
    const mensagem = (tema, c) => (c.mensagens?.[tema.chave] || '').trim() || tema.msg;

    return {
        TEMAS,

        // Tema do dia, ou null. Em dias com mais de um, vale o primeiro da lista (as datas curtas vêm antes das de mês inteiro)
        doDia(c = config(), hoje = new Date()) {
            if (c.modo === 'desligado') return null;
            if (c.modo !== 'auto') return TEMAS.find(t => t.chave === c.modo) || null;
            const d = dia(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate());
            return TEMAS.find(t => !(c.desligadas || []).includes(t.chave) && t.periodos(d.getFullYear()).some(([i, f]) => d >= i && d <= f)) || null;
        },

        render() {
            document.getElementById('banner-data-comemorativa')?.remove();
            const logo = document.querySelector('.header-logo');
            const antigo = document.getElementById('logo-comemorativa');
            if (antigo && logo) { antigo.replaceWith(logo); logo.style.removeProperty('height'); }

            const luto = auth.adminCreds?.lutoAtivo && auth.adminCreds?.lutoNome;
            const c = config(), tema = luto ? null : this.doDia(c);
            if (!tema) return;

            if (logo) {
                const caixa = document.createElement('span');
                caixa.id = 'logo-comemorativa';
                caixa.style.cssText = 'position:relative;display:inline-block;line-height:0;flex-shrink:0;margin:6px 6px 0 6px;';
                logo.replaceWith(caixa);
                caixa.appendChild(logo);
                logo.style.setProperty('height', '46px', 'important');
                caixa.insertAdjacentHTML('beforeend', svg(tema));
            }
            const header = document.querySelector('.app-header');
            header?.insertAdjacentHTML('afterend', `<div id="banner-data-comemorativa" style="background:${tema.fundo};color:${tema.cor};padding:9px 16px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:0.74rem;font-weight:700;text-align:center;line-height:1.35;">
                <span style="font-size:1.15rem;">${tema.icone}</span><span>${esc(mensagem(tema, c))}</span><span style="font-size:1.15rem;">${tema.iconeFim || tema.icone}</span></div>`);
        },

        // ── Tela de configurações do admin ──
        htmlConfig() {
            const c = config(), hoje = new Date(), ano = hoje.getFullYear();
            const f = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            // Próxima ocorrência (o Ano Novo atravessa a virada)
            const quando = t => {
                if (t.chave === 'ano_novo') return '26/12 a 06/01';
                const [i, fim] = [...t.periodos(ano), ...t.periodos(ano + 1)].find(p => soma(p[1], 1) > hoje);
                return `${f(i)} a ${f(fim)}/${fim.getFullYear()}`;
            };
            return `
            <div style="background:#0f172a;border:1px solid #f59e0b44;border-radius:10px;padding:14px;margin-top:12px;">
                <div style="font-size:0.75rem;font-weight:800;color:#e2e8f0;">🎉 DATAS COMEMORATIVAS</div>
                <div style="font-size:0.62rem;color:#64748b;margin:2px 0 10px;">Enfeita a logo e mostra uma mensagem para todos os alunos. No primeiro dia, envia também uma notificação às 8h (Ano Novo: em 01/01). Com o modo luto ligado, não aparece.</div>
                <select id="cfg-datas-modo" onchange="datasComemorativas.previa(this.value)" style="width:100%;padding:10px;background:#1e293b;border:1px solid #334155;color:white;border-radius:8px;font-size:0.8rem;box-sizing:border-box;">
                    <option value="auto" ${c.modo === 'auto' ? 'selected' : ''}>📅 Automático, conforme a data</option>
                    <option value="desligado" ${c.modo === 'desligado' ? 'selected' : ''}>🚫 Desligado</option>
                    <optgroup label="Deixar fixo agora">${TEMAS.map(t => `<option value="${t.chave}" ${c.modo === t.chave ? 'selected' : ''}>${t.icone} ${t.nome}</option>`).join('')}</optgroup>
                </select>
                <div id="cfg-datas-previa"></div>
                <details style="margin-top:10px;">
                    <summary style="cursor:pointer;font-size:0.7rem;font-weight:800;color:#f59e0b;padding:6px 0;">Escolher datas e mudar mensagens</summary>
                    ${TEMAS.map(t => `
                    <div style="border-top:1px solid #1e293b;padding:10px 0;">
                        <div style="display:flex;align-items:center;gap:8px;">
                            <input type="checkbox" class="cfg-data-ativa" id="cfg-data-${t.chave}" value="${t.chave}" ${(c.desligadas || []).includes(t.chave) ? '' : 'checked'} style="width:18px;height:18px;flex-shrink:0;margin:0;"/>
                            <label for="cfg-data-${t.chave}" style="flex:1;min-width:0;cursor:pointer;"><span style="display:block;font-size:0.74rem;font-weight:700;color:#e2e8f0;">${t.icone} ${t.nome}</span><span style="display:block;font-size:0.6rem;color:#64748b;">${quando(t)}</span></label>
                            <button type="button" onclick="datasComemorativas.previa('${t.chave}')" style="background:#334155;border:none;color:white;border-radius:6px;padding:7px 12px;font-size:0.65rem;font-weight:800;cursor:pointer;">Ver</button>
                        </div>
                        <input type="text" class="cfg-data-msg" data-chave="${t.chave}" maxlength="120" value="${esc(c.mensagens?.[t.chave] || '')}" placeholder="${esc(t.msg)}" style="width:100%;margin-top:8px;padding:9px;background:#1e293b;border:1px solid #334155;color:white;border-radius:8px;font-size:0.72rem;box-sizing:border-box;"/>
                    </div>`).join('')}
                </details>
            </div>`;
        },

        previa(chave) {
            const el = document.getElementById('cfg-datas-previa');
            if (!el) return;
            const c = this.lerConfig(), t = chave === 'auto' ? this.doDia({ ...c, modo: 'auto' }) : TEMAS.find(x => x.chave === chave);
            el.innerHTML = !t ? (chave === 'auto' ? '<div style="font-size:0.65rem;color:#94a3b8;margin-top:8px;">Hoje não há data comemorativa.</div>' : '') : `
                <div style="margin-top:10px;border-radius:10px;overflow:hidden;border:1px solid #334155;">
                    <div style="background:#1a2540;padding:34px 0 14px;text-align:center;"><span style="position:relative;display:inline-block;line-height:0;"><img src="gaditasstore.png" alt="" style="height:100px;width:auto;"/>${svg(t)}</span></div>
                    <div style="background:${t.fundo};color:${t.cor};padding:9px 12px;font-size:0.72rem;font-weight:700;text-align:center;">${t.icone} ${esc(mensagem(t, c))} ${t.iconeFim || t.icone}</div>
                </div>`;
            el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        },

        lerConfig() {
            const mensagens = {};
            document.querySelectorAll('.cfg-data-msg').forEach(i => { mensagens[i.dataset.chave] = i.value.trim(); });
            return {
                modo: document.getElementById('cfg-datas-modo')?.value || 'auto',
                desligadas: [...document.querySelectorAll('.cfg-data-ativa')].filter(i => !i.checked).map(i => i.value),
                mensagens
            };
        }
    };
})();
// Usado também pelo aviso diário (api/notificacoes-comemorativas.js)
globalThis.datasComemorativas = datasComemorativas;
