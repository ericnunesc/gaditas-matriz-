// ── CARTÃO "ATIVAR NOTIFICAÇÕES" NO PERFIL DO ALUNO ─────────────────────────
// Fica acima do card do aluno enquanto este aparelho não estiver recebendo notificações.
const notificacaoPerfil = (() => {
    const ID = 'card-ativar-notificacoes';
    let registrar, lerToken;

    const permissao = () => ('Notification' in window ? Notification.permission : 'indisponivel');

    const desenhar = (card, texto, comBotao) => {
        card.innerHTML = `
            <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:1.8rem;flex-shrink:0;">🔔</span>
                <div style="flex:1;min-width:0;">
                    <div style="font-size:0.75rem;font-weight:800;color:#f59e0b;">ATIVAR NOTIFICAÇÕES</div>
                    <div role="status" style="font-size:0.68rem;color:#cbd5e1;line-height:1.4;">${texto}</div>
                </div>
            </div>
            ${comBotao ? '<button type="button" onclick="notificacaoPerfil.ativar(this)" style="width:100%;margin-top:10px;padding:12px;background:#f59e0b;color:#1c1000;border:none;border-radius:8px;font-weight:800;font-size:0.8rem;cursor:pointer;">🔔 ATIVAR AGORA</button>' : ''}`;
    };

    const bloqueado = 'As notificações estão bloqueadas neste aparelho. Toque e segure o ícone do app, abra Informações do app → Notificações, permita e volte aqui.';

    return {
        // opcoes: temToken (salvo no cadastro), registrar() grava o token, lerToken() relê do banco
        mostrar(ancora, opcoes) {
            ({ registrar, lerToken } = opcoes);
            let card = document.getElementById(ID);
            if (permissao() === 'granted' && opcoes.temToken) { card?.remove(); return; }
            if (!card) {
                card = document.createElement('div');
                card.id = ID;
                card.style.cssText = 'background:#1e293b;border:1px solid #f59e0b;border-radius:12px;padding:14px;margin-bottom:12px;';
                ancora.before(card);
            }
            if (permissao() === 'indisponivel') desenhar(card, 'Para receber os avisos no iPhone, toque em Compartilhar → Adicionar à Tela de Início e abra o app por esse ícone.', false);
            else if (permissao() === 'denied') desenhar(card, bloqueado, true);
            else desenhar(card, 'Receba avisos de aulas, eventos e mensagens no seu celular.', true);
        },

        async ativar(botao) {
            const card = document.getElementById(ID);
            botao.disabled = true;
            botao.textContent = 'Ativando...';
            try {
                // O pedido precisa sair direto do toque no botão
                const resposta = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
                if (resposta === 'denied') return desenhar(card, bloqueado, true);
                if (resposta !== 'granted') return desenhar(card, 'Toque no botão e escolha "Permitir".', true);
                await registrar();
                if (!await lerToken()) return desenhar(card, 'Não consegui ativar agora. Feche o app, abra de novo e tente outra vez.', true);
                desenhar(card, '✅ Pronto! Você vai receber os avisos neste celular.', false);
                setTimeout(() => card.remove(), 5000);
            } catch (e) {
                console.warn('Ativar notificações:', e);
                desenhar(card, 'Não consegui ativar agora. Tente novamente.', true);
            }
        }
    };
})();
