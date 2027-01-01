// ── MENSAGEM PUSH AOS ALUNOS ────────────────────────────────────────────────
// Usado nas configurações do app (main.js) e na recepção (recepcao.html).
const pushMensagem = (() => {
    const FRASES = [
        'Tudo posso naquele que me fortalece. (Filipenses 4:13)',
        'O Senhor é o meu pastor; nada me faltará. (Salmos 23:1)',
        'Esforça-te, e tem bom ânimo. (Josué 1:9)',
        'Entrega o teu caminho ao Senhor; confia nele. (Salmos 37:5)',
        'Disciplina é fazer mesmo sem vontade. Bora treinar! OSS!'
    ];
    const campo = 'width:100%;box-sizing:border-box;padding:10px;margin-bottom:8px;background:transparent;color:inherit;border:1px solid #94a3b866;border-radius:8px;font-family:inherit;font-size:0.8rem;';
    const opcao = 'color:#0f172a;background:#fff;';

    const noPublico = (a, publico) => {
        const idade = a.nascimento ? new Date().getFullYear() - new Date(a.nascimento).getFullYear() : 99;
        if (publico === 'adulto') return idade > 15;
        if (publico === 'kids') return idade <= 15;
        if (publico === 'muaythai') return ['muaythai', 'ambos'].includes(a.modalidade);
        return true;
    };

    return {
        html() {
            return `<div class="push-msg">
                <input type="text" class="push-titulo" maxlength="50" value="📖 Mensagem do dia" aria-label="Título" style="${campo}">
                <select aria-label="Escolher uma frase pronta" style="${campo}" onchange="pushMensagem.usar(this)">
                    <option value="" style="${opcao}">Frases prontas (opcional)</option>
                    ${FRASES.map(f => `<option style="${opcao}">${f}</option>`).join('')}
                </select>
                <textarea class="push-texto" rows="3" maxlength="160" placeholder="Escreva uma mensagem curta" aria-label="Mensagem" oninput="pushMensagem.contar(this)" style="${campo}resize:vertical;margin-bottom:2px;"></textarea>
                <div class="push-conta" style="font-size:0.65rem;opacity:.6;text-align:right;margin-bottom:8px;">0/160</div>
                <select class="push-publico" aria-label="Quem recebe" style="${campo}" onchange="pushMensagem.publico(this)">
                    <option value="todos" style="${opcao}">Todos os alunos</option>
                    <option value="adulto" style="${opcao}">Adultos</option>
                    <option value="kids" style="${opcao}">Kids (até 15 anos)</option>
                    <option value="muaythai" style="${opcao}">Muay Thai</option>
                    <option value="individual" style="${opcao}">Um aluno específico</option>
                </select>
                <div class="push-individual" style="display:none;">
                    <input type="search" class="push-busca" placeholder="Digite o nome do aluno" aria-label="Nome do aluno" autocomplete="off" oninput="pushMensagem.buscar(this)" style="${campo}">
                    <div class="push-lista" style="max-height:180px;overflow-y:auto;margin-bottom:8px;"></div>
                </div>
                <button type="button" onclick="pushMensagem.enviar(this)" style="width:100%;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:800;font-size:0.8rem;cursor:pointer;">📣 ENVIAR NOTIFICAÇÃO</button>
                <div class="push-status" role="status" style="font-size:0.72rem;margin-top:8px;text-align:center;"></div>
            </div>`;
        },

        usar(sel) {
            if (!sel.value) return;
            const texto = sel.closest('.push-msg').querySelector('.push-texto');
            texto.value = sel.value;
            this.contar(texto);
        },

        contar(texto) {
            texto.closest('.push-msg').querySelector('.push-conta').textContent = `${texto.value.length}/160`;
        },

        publico(sel) {
            sel.closest('.push-msg').querySelector('.push-individual').style.display = sel.value === 'individual' ? 'block' : 'none';
        },

        async buscar(campoBusca) {
            const caixa = campoBusca.closest('.push-msg');
            const lista = caixa.querySelector('.push-lista');
            delete caixa.dataset.aluno;
            const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
            const termo = semAcento(campoBusca.value);
            if (termo.length < 2) { lista.textContent = ''; return; }
            try {
                // Carrega os alunos uma vez por tela aberta
                caixa._alunos ||= db.collection('alunos').get().then(s => s.docs.map(d => ({ id: d.id, ...d.data() })));
                const alunos = await caixa._alunos;
                if (semAcento(campoBusca.value) !== termo) return;
                const achados = alunos.filter(a => semAcento(a.nome).includes(termo))
                    .sort((a, b) => a.nome.localeCompare(b.nome)).slice(0, 20);
                lista.textContent = achados.length ? '' : 'Nenhum aluno encontrado.';
                achados.forEach(a => {
                    const item = document.createElement('button');
                    item.type = 'button';
                    item.textContent = a.nome + (a.fcmToken ? '' : ' — sem notificações ativadas');
                    item.disabled = !a.fcmToken;
                    item.style.cssText = `display:block;width:100%;text-align:left;padding:9px 10px;margin-bottom:4px;background:transparent;color:inherit;border:1px solid #94a3b866;border-radius:8px;font-family:inherit;font-size:0.75rem;cursor:pointer;opacity:${a.fcmToken ? 1 : .5};`;
                    item.onclick = () => {
                        caixa.dataset.aluno = a.id;
                        campoBusca.value = a.nome;
                        lista.textContent = '✔ Selecionado';
                    };
                    lista.appendChild(item);
                });
            } catch (e) {
                delete caixa._alunos;
                lista.textContent = 'Erro ao buscar: ' + e.message;
            }
        },

        async enviar(botao) {
            const caixa = botao.closest('.push-msg');
            const title = caixa.querySelector('.push-titulo').value.trim() || 'Gaditas';
            const body = caixa.querySelector('.push-texto').value.trim();
            const publico = caixa.querySelector('.push-publico');
            const status = caixa.querySelector('.push-status');
            if (!body) { status.textContent = 'Escreva a mensagem antes de enviar.'; return; }
            const individual = publico.value === 'individual';
            if (individual && !caixa.dataset.aluno) { status.textContent = 'Busque o aluno e toque no nome dele.'; return; }

            botao.disabled = true;
            status.textContent = 'Preparando...';
            try {
                const snap = await db.collection('alunos').get();
                const tokens = new Set();
                snap.forEach(doc => {
                    const a = doc.data();
                    if (individual) { if (doc.id === caixa.dataset.aluno && a.fcmToken) tokens.add(a.fcmToken); return; }
                    if (a.fcmToken && !['trancado', 'inativo'].includes(a.status) && noPublico(a, publico.value)) tokens.add(a.fcmToken);
                });
                if (!tokens.size) { status.textContent = individual ? 'Esse aluno não ativou as notificações.' : 'Ninguém desse grupo ativou as notificações.'; return; }
                if (!confirm(`Enviar para ${tokens.size} aparelho(s) — ${individual ? caixa.querySelector('.push-busca').value : publico.selectedOptions[0].text}?\n\n${title}\n${body}\n\nDepois de enviada, não dá para desfazer.`)) { status.textContent = ''; return; }

                status.textContent = 'Enviando...';
                const r = await fetch('/api/push-comunicado', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tokens: [...tokens], title, body })
                });
                const res = await r.json();
                if (!r.ok) throw new Error(res.error || r.status);
                status.textContent = `✅ Enviada para ${res.sucesso} aparelho(s)${res.falha ? `; ${res.falha} não receberam` : ''}.`;
                caixa.querySelector('.push-texto').value = '';
                this.contar(caixa.querySelector('.push-texto'));
            } catch (e) {
                status.textContent = 'Erro ao enviar: ' + e.message;
            } finally {
                botao.disabled = false;
            }
        }
    };
})();
