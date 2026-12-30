/**
 * GADITAS - Painel Financeiro do Administrador
 * Mostra todos os alunos com faturas vencidas no Asaas.
 * Aparece automaticamente na aba Financeiro quando o admin faz login.
 */

const GaditasPainelAdm = {

    _alunoCobranca: null, // { id, nome, email, asaasId }

    async carregar() {
        const tab = document.getElementById('tab-financeiro');
        if (!tab) return;

        // Data padrão de vencimento: hoje + 3 dias
        const dataVenc = new Date();
        dataVenc.setDate(dataVenc.getDate() + 3);
        const dataVencStr = dataVenc.toISOString().split('T')[0];

        tab.innerHTML = `
            <div class="card" style="text-align: center; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid rgba(59, 130, 246, 0.2);">
                <div style="font-size: 2.2rem; color: #f43f5e; margin-bottom: 8px;"><i class="fas fa-file-invoice-dollar"></i></div>
                <h3 style="margin: 0; font-size: 1.1rem; font-weight: 800; color: #f8fafc;">${i18n.t('adm_fin_title')}</h3>
                <p style="font-size: 0.75rem; color: #94a3b8; margin: 4px 0 0 0;">Gaditas Academy & Lotta</p>
            </div>

            <div id="painel-resumo-mensal" style="margin-top:4px;"></div>

            <div id="painel-novos-cadastros" style="background:#1e293b; border:1px solid #334155; border-radius:12px; padding:15px; margin-top:4px;"></div>

            <div id="painel-config-planos" style="margin-top:4px;"></div>

            <div id="painel-config-landing" style="margin-top:4px;"></div>

            <!-- ══ COBRANÇA AVULSA ══ -->
            <div id="fin-card-avulsa" class="card" style="background:#1e293b; border:1px solid #f59e0b44; padding:15px; border-radius:12px; margin-top:4px;">
                <div class="fin-titulo" style="font-size:0.7rem; font-weight:800; color:#f59e0b; margin-bottom:14px; letter-spacing:0.5px;">
                    <i class="fas fa-bolt"></i> ${i18n.t('adm_generate_charge')}
                </div>

                <!-- Busca de aluno -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_student_lbl')}</small>
                <input type="text" id="cobranca-busca-aluno" placeholder="🔍 Digite o nome do aluno..."
                    oninput="GaditasPainelAdm.buscarAlunoCobranca()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="cobranca-lista-alunos" style="margin-bottom:6px;"></div>
                <div id="cobranca-aluno-selecionado" class="hidden"
                    style="background:#0f172a; border:1px solid #f59e0b; border-radius:8px; padding:10px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
                </div>

                <!-- Descrição -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_description_lbl')}</small>
                <input type="text" id="cobranca-descricao" placeholder="Ex: Taxa de evento, Kimono, Mensalidade extra..."
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:10px; box-sizing:border-box;"/>

                <!-- Valor + Vencimento -->
                <div style="display:flex; gap:10px; margin-bottom:10px;">
                    <div style="flex:1;">
                        <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_value_lbl')}</small>
                        <input type="number" id="cobranca-valor" placeholder="0,00" step="0.01" min="0.01"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.9rem; font-weight:700; box-sizing:border-box;"/>
                    </div>
                    <div style="flex:1;">
                        <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_due_date_lbl')}</small>
                        <input type="date" id="cobranca-vencimento" value="${dataVencStr}"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; box-sizing:border-box;"/>
                    </div>
                </div>

                <!-- Forma de pagamento -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_payment_method_lbl')}</small>
                <select id="cobranca-tipo"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:14px; box-sizing:border-box;">
                    <option value="PIX">⚡ Pix</option>
                    <option value="BOLETO">📄 Boleto</option>
                    <option value="CREDIT_CARD">💳 Cartão de Crédito</option>
                    <option value="UNDEFINED">🔀 Pix, Boleto ou Cartão (aluno escolhe)</option>
                </select>

                <button onclick="GaditasPainelAdm.gerarCobrancaAvulsa()"
                    style="width:100%; padding:13px; background:#f59e0b; border:none; color:#000; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.85rem; letter-spacing:0.3px;">
                    <i class="fas fa-bolt"></i> ${i18n.t('adm_generate_charge_btn')}
                </button>

                <div id="cobranca-resultado" style="margin-top:12px;"></div>
            </div>

            <!-- ══ ENVIAR COBRANÇA VIA WHATSAPP ══ -->
            <div id="fin-card-whats" class="card" style="background:#1e293b; border:1px solid #25d36644; padding:15px; border-radius:12px; margin-top:4px;">
                <div class="fin-titulo" style="font-size:0.7rem; font-weight:800; color:#25d366; margin-bottom:14px; letter-spacing:0.5px;">
                    <i class="fab fa-whatsapp"></i> ${i18n.t('adm_send_charge_wa')}
                </div>

                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_client_lbl')}</small>
                <input type="text" id="wpp-busca-cliente" placeholder="🔍 Buscar no app ou Asaas..."
                    oninput="GaditasPainelAdm.buscarClienteWpp()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="wpp-lista-clientes" style="margin-bottom:6px;"></div>

                <!-- Cliente selecionado + phone + cobranças -->
                <div id="wpp-cliente-painel" class="hidden">
                    <div id="wpp-cliente-info" style="background:#0f172a; border:1px solid #25d36644; border-radius:8px; padding:10px 12px; margin-bottom:10px;"></div>

                    <!-- Telefone -->
                    <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_whatsapp_lbl')}</small>
                    <div style="display:flex; gap:6px; margin-bottom:12px;">
                        <input type="text" id="wpp-telefone" placeholder="Ex: 79999998888" maxlength="13"
                            oninput="this.value=this.value.replace(/\\D/g,'')"
                            style="flex:1; padding:10px 12px; background:#0f172a; border:1px solid #25d366; color:white; border-radius:8px; outline:none; font-size:0.85rem; font-weight:700; box-sizing:border-box;"/>
                        <button onclick="GaditasPainelAdm._salvarTelefoneWpp()"
                            style="background:#25d366; border:none; color:#000; padding:10px 14px; border-radius:8px; font-size:0.7rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            💾 Salvar
                        </button>
                    </div>

                    <!-- Cobranças abertas do cliente -->
                    <div id="wpp-cobrancas-abertas"></div>

                    <!-- Ou gerar nova -->
                    <div style="margin-top:12px; border-top:1px solid #334155; padding-top:12px;">
                        <small style="color:#64748b; font-size:0.6rem; font-weight:800; display:block; margin-bottom:8px; letter-spacing:0.5px;">${i18n.t('adm_new_or_send')}</small>
                        <input type="text" id="wpp-nova-desc" placeholder="Descrição (ex: Mensalidade Julho)"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:8px; box-sizing:border-box;"/>
                        <div style="display:flex; gap:8px; margin-bottom:10px;">
                            <div style="flex:1;">
                                <small style="color:#94a3b8; font-size:0.58rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_value_lbl')}</small>
                                <input type="number" id="wpp-nova-valor" placeholder="0,00" step="0.01"
                                    style="width:100%; padding:10px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.9rem; font-weight:700; box-sizing:border-box;"/>
                            </div>
                            <div style="flex:1;">
                                <small style="color:#94a3b8; font-size:0.58rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_due_date_lbl')}</small>
                                <input type="date" id="wpp-nova-venc" value="${dataVencStr}"
                                    style="width:100%; padding:10px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; box-sizing:border-box;"/>
                            </div>
                        </div>
                        <select id="wpp-nova-tipo" style="width:100%; padding:10px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:10px; box-sizing:border-box;">
                            <option value="PIX">⚡ Pix</option>
                            <option value="BOLETO">📄 Boleto</option>
                            <option value="CREDIT_CARD">💳 Cartão</option>
                            <option value="UNDEFINED">🔀 Pix, Boleto ou Cartão</option>
                        </select>
                        <button onclick="GaditasPainelAdm.gerarEEnviarWpp()"
                            style="width:100%; padding:12px; background:#25d366; border:none; color:#000; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem; letter-spacing:0.3px;">
                            <i class="fab fa-whatsapp"></i> ${i18n.t('adm_gen_send_wa_btn')}
                        </button>
                    </div>
                </div>

                <div id="wpp-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ PUSH INADIMPLÊNCIA ══ -->
            <div class="card" style="background:#1e293b; border:1px solid #f43f5e44; padding:15px; border-radius:12px; margin-top:4px;">
                <div style="font-size:0.7rem; font-weight:800; color:#f43f5e; margin-bottom:10px; letter-spacing:0.5px;">
                    <i class="fas fa-bell"></i> ${i18n.t('adm_notify_overdue_push')}
                </div>
                <p style="font-size:0.7rem; color:#94a3b8; margin:0 0 12px 0;">${i18n.t('adm_notify_overdue_desc')}</p>
                <button onclick="GaditasPainelAdm.enviarPushInadimplentes()" id="btn-push-inadimp"
                    style="width:100%; padding:12px; background:#f43f5e; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem;">
                    ${i18n.t('adm_send_push_now')}
                </button>
                <div id="push-inadimp-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ MIGRAR ASSINATURAS PARA PIX ══ -->
            <div class="card" style="background:#1e293b; border:1px solid #10b98144; padding:15px; border-radius:12px; margin-top:4px;">
                <div style="font-size:0.7rem; font-weight:800; color:#10b981; margin-bottom:8px; letter-spacing:0.5px;">
                    <i class="fas fa-exchange-alt"></i> ${i18n.t('adm_migrate_pix')}
                </div>
                <p style="font-size:0.68rem; color:#94a3b8; margin:0 0 10px 0;">${i18n.t('adm_migrate_pix_desc')}</p>
                <button onclick="GaditasPainelAdm.migrarAssinaturasParaPix()" id="btn-migrar-pix"
                    style="width:100%; padding:12px; background:#10b981; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem;">
                    ${i18n.t('adm_migrate_pix_now')}
                </button>
                <div id="migrar-pix-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ NOTA FISCAL AUTOMÁTICA ══ -->
            <div class="card" style="background:#1e293b; border:1px solid #3b82f644; padding:15px; border-radius:12px; margin-top:4px;">
                <div style="font-size:0.7rem; font-weight:800; color:#60a5fa; margin-bottom:8px; letter-spacing:0.5px;">
                    <i class="fas fa-file-invoice"></i> NOTA FISCAL AUTOMÁTICA
                </div>
                <p style="font-size:0.68rem; color:#94a3b8; margin:0 0 10px 0;">Copia a configuração de nota de um cliente já pronto para as outras assinaturas ativas. Você confere antes de ativar.</p>
                <button onclick="GaditasPainelAdm.ativarNotasAutomaticas()" id="btn-nf-auto"
                    style="width:100%; padding:12px; background:#3b82f6; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem;">
                    ATIVAR NOTA PARA TODOS
                </button>
                <div id="nf-auto-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ CADASTROS PENDENTES ══ -->
            <div class="card" style="background:#1e293b; border:1px solid #f59e0b44; padding:15px; border-radius:12px; margin-top:4px;">
                <div style="font-size:0.7rem; font-weight:800; color:#fbbf24; margin-bottom:8px; letter-spacing:0.5px;">
                    <i class="fas fa-map-marker-alt"></i> CADASTROS PENDENTES (ENDEREÇO)
                </div>
                <p style="font-size:0.68rem; color:#94a3b8; margin:0 0 10px 0;">Toque no nome para enviar pelo WhatsApp o link onde a pessoa completa o endereço.</p>
                <button onclick="GaditasPainelAdm.listarCadastrosPendentes()" id="btn-cad-pend"
                    style="width:100%; padding:12px; background:#f59e0b; border:none; color:#000; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem;">
                    VER PENDENTES
                </button>
                <div id="cad-pend-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ MUDAR PLANO ══ -->
            <div id="fin-card-mudar-plano" class="card" style="background:#1e293b; border:1px solid #8b5cf644; padding:15px; border-radius:12px; margin-top:4px;">
                <div class="fin-titulo" style="font-size:0.7rem; font-weight:800; color:#a78bfa; margin-bottom:14px; letter-spacing:0.5px;">
                    <i class="fas fa-exchange-alt"></i> ${i18n.t('adm_change_student_plan')}
                </div>
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_student_lbl')}</small>
                <input type="text" id="mudar-plano-busca" placeholder="🔍 Digite o nome do aluno..."
                    oninput="GaditasPainelAdm.buscarAlunoMudarPlano()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="mudar-plano-lista" style="margin-bottom:6px;"></div>
                <div id="mudar-plano-aluno-selecionado" class="hidden" style="background:#0f172a; border:1px solid #8b5cf6; border-radius:8px; padding:10px 12px; margin-bottom:12px;"></div>

                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:6px; letter-spacing:0.5px;">${i18n.t('adm_new_plan_lbl')}</small>
                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px; margin-bottom:10px;">
                    <button id="mp-btn-mensal"     onclick="GaditasPainelAdm._selecionarMudarPlano('mensal')"     style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_monthly')}</button>
                    <button id="mp-btn-trimestral" onclick="GaditasPainelAdm._selecionarMudarPlano('trimestral')" style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_quarterly')}</button>
                    <button id="mp-btn-semestral"  onclick="GaditasPainelAdm._selecionarMudarPlano('semestral')"  style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_semiannual')}</button>
                    <button id="mp-btn-anual"      onclick="GaditasPainelAdm._selecionarMudarPlano('anual')"      style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_annual')}</button>
                    <button id="mp-btn-livre"      onclick="GaditasPainelAdm._selecionarMudarPlano('livre')"      style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">🔓 ${i18n.t('adm_plan_free')}</button>
                    <button id="mp-btn-familia"    onclick="GaditasPainelAdm._selecionarMudarPlano('familia')"    style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">👨‍👩‍👧 ${i18n.t('adm_plan_family')}</button>
                </div>
                <div style="display:flex; gap:10px; margin-bottom:14px;">
                    <div style="flex:1;">
                        <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_new_value_lbl')}</small>
                        <input type="number" id="mudar-plano-valor" placeholder="0,00" step="0.01"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #8b5cf6; color:white; border-radius:8px; outline:none; font-size:0.9rem; font-weight:700; box-sizing:border-box;"/>
                    </div>
                </div>
                <button onclick="GaditasPainelAdm.confirmarMudancaPlano()"
                    style="width:100%; padding:12px; background:#8b5cf6; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem;">
                    <i class="fas fa-exchange-alt"></i> ${i18n.t('adm_save_new_plan')}
                </button>
                <small style="color:#475569; font-size:0.58rem; display:block; margin-top:6px; line-height:1.4;">
                    Atualiza apenas o plano no sistema. Para cancelar a assinatura antiga no Asaas, acesse o painel Asaas diretamente.
                </small>
                <div id="mudar-plano-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ VINCULAR DEPENDENTE (PLANO FAMÍLIA) ══ -->
            <div id="fin-card-vincular" class="card" style="background:#1e293b; border:1px solid #f43f5e44; padding:15px; border-radius:12px; margin-top:4px;">
                <div class="fin-titulo" style="font-size:0.7rem; font-weight:800; color:#f43f5e; margin-bottom:4px; letter-spacing:0.5px;">
                    <i class="fas fa-users"></i> ${i18n.t('adm_link_dependent')}
                </div>
                <small style="color:#64748b; font-size:0.58rem; display:block; margin-bottom:12px; line-height:1.4;">
                    ${i18n.t('adm_dependent_hint')}
                </small>

                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_holder_lbl')}</small>
                <input type="text" id="dep-busca-titular" placeholder="🔍 Nome do titular do plano..."
                    oninput="GaditasPainelAdm.buscarTitularFamilia()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="dep-lista-titular" style="margin-bottom:6px;"></div>
                <div id="dep-titular-selecionado" class="hidden" style="background:#0f172a; border:1px solid #10b981; border-radius:8px; padding:10px 12px; margin-bottom:12px;"></div>

                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_dependent_lbl')}</small>
                <input type="text" id="dep-busca-dependente" placeholder="🔍 Nome do dependente..."
                    oninput="GaditasPainelAdm.buscarDependente()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="dep-lista-dependente" style="margin-bottom:6px;"></div>
                <div id="dep-dependente-selecionado" class="hidden" style="background:#0f172a; border:1px solid #f43f5e; border-radius:8px; padding:10px 12px; margin-bottom:12px;"></div>

                <button onclick="GaditasPainelAdm.vincularDependente()"
                    style="width:100%; padding:12px; background:#f43f5e; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.82rem; margin-bottom:8px;">
                    <i class="fas fa-link"></i> ${i18n.t('adm_link_dependent_btn')}
                </button>
                <button onclick="GaditasPainelAdm.desvincularDependente()"
                    style="width:100%; padding:11px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-weight:700; cursor:pointer; font-size:0.78rem;">
                    <i class="fas fa-unlink"></i> ${i18n.t('adm_unlink_btn')}
                </button>
                <div id="dep-resultado" style="margin-top:10px;"></div>
            </div>

            <!-- ══ CRIAR PLANO / ASSINATURA ══ -->
            <div id="fin-card-criar-plano" class="card" style="background:#1e293b; border:1px solid #10b98144; padding:15px; border-radius:12px; margin-top:4px;">
                <div class="fin-titulo" style="font-size:0.7rem; font-weight:800; color:#10b981; margin-bottom:14px; letter-spacing:0.5px;">
                    <i class="fas fa-file-contract"></i> ${i18n.t('adm_create_plan')}
                </div>

                <!-- Busca de aluno -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_student_lbl')}</small>
                <input type="text" id="plano-busca-aluno" placeholder="🔍 Digite o nome do aluno..."
                    oninput="GaditasPainelAdm.buscarAlunoPlano()"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:6px; box-sizing:border-box;"/>
                <div id="plano-lista-alunos" style="margin-bottom:6px;"></div>
                <div id="plano-aluno-selecionado" class="hidden"
                    style="background:#0f172a; border:1px solid #10b981; border-radius:8px; padding:10px 12px; margin-bottom:12px;">
                </div>

                <!-- Tipo de plano -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:6px; letter-spacing:0.5px;">${i18n.t('adm_plan_type_lbl')}</small>
                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px; margin-bottom:12px;">
                    <button id="plano-btn-mensal"      onclick="GaditasPainelAdm._selecionarTipoPlano('mensal')"      style="padding:9px 4px; background:#10b981; border:none; color:white; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_monthly')}</button>
                    <button id="plano-btn-trimestral"  onclick="GaditasPainelAdm._selecionarTipoPlano('trimestral')"  style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_quarterly')}</button>
                    <button id="plano-btn-semestral"   onclick="GaditasPainelAdm._selecionarTipoPlano('semestral')"   style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_semiannual')}</button>
                    <button id="plano-btn-anual"       onclick="GaditasPainelAdm._selecionarTipoPlano('anual')"       style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">📅 ${i18n.t('adm_plan_annual')}</button>
                    <button id="plano-btn-livre"       onclick="GaditasPainelAdm._selecionarTipoPlano('livre')"       style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">🔓 ${i18n.t('adm_plan_free')}</button>
                    <button id="plano-btn-familia"     onclick="GaditasPainelAdm._selecionarTipoPlano('familia')"     style="padding:9px 4px; background:#0f172a; border:1px solid #334155; color:#94a3b8; border-radius:8px; font-size:0.62rem; font-weight:800; cursor:pointer;">👨‍👩‍👧 ${i18n.t('adm_plan_family')}</button>
                </div>

                <!-- Valor + 1º Vencimento -->
                <div style="display:flex; gap:10px; margin-bottom:10px;">
                    <div style="flex:1;">
                        <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_monthly_value_lbl')}</small>
                        <input type="number" id="plano-valor" placeholder="0,00" step="0.01" min="0.01"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #10b981; color:white; border-radius:8px; outline:none; font-size:0.9rem; font-weight:700; box-sizing:border-box;"/>
                    </div>
                    <div style="flex:1;">
                        <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_first_due_lbl')}</small>
                        <input type="date" id="plano-vencimento" value="${dataVencStr}"
                            style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; box-sizing:border-box;"/>
                    </div>
                </div>

                <!-- Forma de pagamento -->
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:4px;">${i18n.t('adm_payment_method_lbl')}</small>
                <select id="plano-tipo"
                    style="width:100%; padding:10px 12px; background:#0f172a; border:1px solid #334155; color:white; border-radius:8px; outline:none; font-size:0.8rem; margin-bottom:14px; box-sizing:border-box;">
                    <option value="PIX">⚡ Pix</option>
                    <option value="BOLETO">📄 Boleto</option>
                    <option value="CREDIT_CARD">💳 Cartão de Crédito</option>
                    <option value="UNDEFINED">🔀 Pix, Boleto ou Cartão (aluno escolhe)</option>
                </select>

                <button onclick="GaditasPainelAdm.criarPlanoAsaas()"
                    style="width:100%; padding:13px; background:#10b981; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.85rem; letter-spacing:0.3px;">
                    <i class="fas fa-file-contract"></i> ${i18n.t('adm_create_plan_btn')}
                </button>

                <div id="plano-resultado" style="margin-top:12px;"></div>
            </div>

            <!-- ══ INADIMPLÊNCIA ══ -->
            <div class="card" style="background:#1e293b; border:1px solid #334155; padding:15px; border-radius:12px; margin-top:4px;">
                <div style="font-size:0.7rem; font-weight:800; color:#f43f5e; margin-bottom:12px; letter-spacing:0.5px;">
                    <i class="fas fa-exclamation-triangle"></i> ${i18n.t('adm_overdue_title')}
                </div>
                <div id="adm-financeiro-loading" style="text-align:center; color:#64748b; font-size:0.85rem; padding:20px;">
                    <i class="fas fa-spinner fa-spin" style="font-size:1.5rem; color:#3b82f6; display:block; margin-bottom:8px;"></i>
                    ${i18n.t('adm_consulting_asaas')}
                </div>
                <div id="adm-financeiro-conteudo" class="hidden"></div>
            </div>
        `;

        this.carregarResumoMensal();
        await this.buscarInadimplentes();

        // Carrega os outros painéis após renderizar (apenas admin, não financeiro)
        if (typeof academia !== 'undefined' && auth.role !== 'financeiro') {
            academia.carregarNovoCadastrosAlerta();
            academia.renderPainelPlanos();
            academia.renderPainelLanding();
        }
        // Oculta seções exclusivas do admin para role financeiro
        if (typeof auth !== 'undefined' && auth.role === 'financeiro') {
            ['painel-novos-cadastros','painel-config-planos','painel-config-landing'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
        }

        // Aplica acordeões nas seções recolhíveis
        setTimeout(() => this._aplicarAcordeoesFinanceiro(), 200);
    },

    _aplicarAcordeoesFinanceiro() {
        const secoes = [
            { id: 'fin-card-whats',        cor: '#25d366' },
            { id: 'fin-card-mudar-plano',  cor: '#8b5cf6' },
            { id: 'fin-card-vincular',     cor: '#f43f5e' },
            { id: 'fin-card-criar-plano',  cor: '#10b981' },
            { id: 'fin-card-avulsa',       cor: '#f59e0b' },
        ];
        secoes.forEach(({ id, cor }) => {
            const card = document.getElementById(id);
            if (!card) return;
            const tituloEl = card.querySelector('.fin-titulo');
            if (!tituloEl) return;

            // Wrap children after título in a body div
            const bodyDiv = document.createElement('div');
            bodyDiv.style.display = 'none'; // começa fechado
            // Move todos os filhos após o tituloEl para bodyDiv
            while (card.lastChild !== tituloEl) {
                bodyDiv.insertBefore(card.lastChild, bodyDiv.firstChild);
            }
            card.appendChild(bodyDiv);

            // Transforma o card em header clicável
            card.style.padding = '0';
            card.style.cursor = 'pointer';

            const header = document.createElement('div');
            header.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:13px 15px; cursor:pointer;';

            const chevron = document.createElement('i');
            chevron.className = 'fas fa-chevron-down';
            chevron.style.cssText = `color:${cor}; font-size:0.8rem; transition:transform 0.25s; flex-shrink:0;`;

            tituloEl.style.marginBottom = '0';

            header.appendChild(tituloEl);
            header.appendChild(chevron);
            card.insertBefore(header, card.firstChild);

            // bodyDiv precisa de padding interno
            bodyDiv.style.padding = '0 15px 15px';

            header.onclick = () => {
                const aberto = bodyDiv.style.display !== 'none';
                bodyDiv.style.display = aberto ? 'none' : 'block';
                chevron.style.transform = aberto ? 'rotate(0deg)' : 'rotate(180deg)';
            };
        });
    },

    // ── BUSCA DE ALUNO PARA COBRANÇA ───────────────────────
    async buscarAlunoCobranca() {
        const termo = document.getElementById('cobranca-busca-aluno').value.trim().toLowerCase();
        const lista = document.getElementById('cobranca-lista-alunos');
        if (!lista) return;
        if (!termo || termo.length < 2) { lista.innerHTML = ''; return; }

        try {
            const snap = await db.collection('alunos').orderBy('nome').get();
            const resultados = snap.docs.filter(doc =>
                doc.data().nome.toLowerCase().includes(termo)
            ).slice(0, 6);

            if (resultados.length === 0) {
                lista.innerHTML = '<small style="color:#64748b; font-size:0.75rem; padding:6px; display:block;">Nenhum aluno encontrado.</small>';
                return;
            }

            lista.innerHTML = resultados.map(doc => {
                const a = doc.data();
                const asaasId = a.asaasId || '';
                return '<div onclick="GaditasPainelAdm.selecionarAlunoCobranca(\'' + doc.id + '\', \'' +
                    a.nome.replace(/'/g, "\\'").replace(/"/g,'&quot;') + '\', \'' + (a.email || '') + '\', \'' + asaasId + '\')" ' +
                    'style="background:#0f172a; border:1px solid #334155; padding:10px 12px; border-radius:8px; ' +
                    'margin-bottom:5px; cursor:pointer; font-size:0.8rem; color:#e2e8f0; font-weight:600;" ' +
                    'onmouseover="this.style.borderColor=\'#f59e0b\'" onmouseout="this.style.borderColor=\'#334155\'">' +
                    '👤 ' + a.nome.toUpperCase() +
                    '<small style="color:#64748b; display:block; font-size:0.6rem; margin-top:2px;">' + (a.email || '') + '</small>' +
                    '</div>';
            }).join('');
        } catch(e) {
            lista.innerHTML = '<small style="color:#f43f5e; font-size:0.7rem;">Erro ao buscar alunos.</small>';
        }
    },

    async selecionarAlunoCobranca(id, nome, email, asaasId) {
        document.getElementById('cobranca-lista-alunos').innerHTML = '';
        document.getElementById('cobranca-busca-aluno').value = '';

        // Busca CPF do aluno no Firestore
        let cpf = '';
        try {
            const doc = await db.collection('alunos').doc(id).get();
            cpf = (doc.data()?.cpf || '').replace(/\D/g, '');
        } catch(e) {}

        this._alunoCobranca = { id, nome, email, asaasId, cpf };

        const div = document.getElementById('cobranca-aluno-selecionado');
        div.classList.remove('hidden');

        // Se não tem CPF, mostra campo para preencher na hora
        const campoCpf = cpf ? '' :
            '<div style="margin-top:10px; padding-top:10px; border-top:1px solid #334155;">' +
                '<small style="color:#f43f5e; font-size:0.6rem; font-weight:800; display:block; margin-bottom:5px;">⚠️ SEM CPF — preencha para cobrar no Asaas:</small>' +
                '<div style="display:flex; gap:6px;">' +
                    '<input type="text" id="cobranca-cpf-inline" maxlength="11" placeholder="Apenas números (11 dígitos)" ' +
                        'style="flex:1; padding:9px; background:#0f172a; border:1px solid #f43f5e; color:white; border-radius:8px; outline:none; font-size:0.8rem; font-weight:700;" ' +
                        'oninput="this.value=this.value.replace(/\\D/g,\'\')"/>' +
                    '<button onclick="GaditasPainelAdm._salvarCpfInline()" ' +
                        'style="background:#f43f5e; border:none; color:white; padding:9px 12px; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.7rem; white-space:nowrap;">SALVAR CPF</button>' +
                '</div>' +
            '</div>';

        div.innerHTML =
            '<div style="width:100%;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center;">' +
                    '<div>' +
                        '<div style="font-size:0.85rem; font-weight:800; color:white;">✅ ' + nome.toUpperCase() + '</div>' +
                        '<div style="font-size:0.6rem; color:#64748b; margin-top:2px;">' + email + '</div>' +
                        (cpf ? '<div style="font-size:0.6rem; color:#10b981; margin-top:2px;">CPF: ' + cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') + '</div>' : '') +
                    '</div>' +
                    '<button onclick="GaditasPainelAdm.limparAlunoCobranca()" ' +
                        'style="background:none; border:none; color:#f43f5e; cursor:pointer; font-size:0.9rem; font-weight:700; padding:4px 8px; flex-shrink:0;">✕</button>' +
                '</div>' +
                campoCpf +
            '</div>';
    },

    async _salvarCpfInline() {
        const cpfInput = document.getElementById('cobranca-cpf-inline');
        const cpf = (cpfInput?.value || '').replace(/\D/g, '');
        if (cpf.length !== 11) { alert('CPF inválido — informe 11 dígitos.'); return; }
        if (!this._alunoCobranca) return;
        try {
            await db.collection('alunos').doc(this._alunoCobranca.id).update({ cpf });
            this._alunoCobranca.cpf = cpf;
            // Atualiza display
            if (cpfInput) cpfInput.closest('div[style*="border-top"]').innerHTML =
                '<div style="font-size:0.65rem; color:#10b981; font-weight:800; margin-top:6px;">✅ CPF salvo: ' +
                cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') + '</div>';
            alert('✅ CPF salvo! Pode gerar a cobrança agora.');
        } catch(e) { alert('Erro ao salvar CPF: ' + e.message); }
    },

    limparAlunoCobranca() {
        this._alunoCobranca = null;
        document.getElementById('cobranca-aluno-selecionado').classList.add('hidden');
        document.getElementById('cobranca-aluno-selecionado').innerHTML = '';
        document.getElementById('cobranca-busca-aluno').value = '';
        document.getElementById('cobranca-lista-alunos').innerHTML = '';
    },

    // ── GERAR COBRANÇA AVULSA NO ASAAS ─────────────────────
    async gerarCobrancaAvulsa() {
        const resultado = document.getElementById('cobranca-resultado');
        if (!this._alunoCobranca) return alert('Selecione um aluno primeiro.');

        const descricao  = document.getElementById('cobranca-descricao').value.trim();
        const valor      = parseFloat(document.getElementById('cobranca-valor').value);
        const vencimento = document.getElementById('cobranca-vencimento').value;
        const tipo       = document.getElementById('cobranca-tipo').value;

        if (!descricao)           return alert('Informe a descrição da cobrança.');
        if (isNaN(valor) || valor <= 0) return alert('Informe um valor válido.');
        if (!vencimento)          return alert('Informe a data de vencimento.');

        const btn = document.querySelector('#cobranca-resultado').parentElement.querySelector('button[onclick*="gerarCobrancaAvulsa"]');
        if (btn) { btn.disabled = true; btn.innerText = '⏳ Gerando...'; }
        if (resultado) resultado.innerHTML = '';

        try {
            const { nome, email, asaasId: asaasIdSalvo, id: alunoFirebaseId, cpf: cpfMemoria } = this._alunoCobranca;

            // Usa CPF já carregado na memória; se não, busca no Firestore
            let cpfAluno = (cpfMemoria || '').replace(/\D/g, '');
            if (!cpfAluno) {
                const alunoDoc = await db.collection('alunos').doc(alunoFirebaseId).get();
                cpfAluno = (alunoDoc.data()?.cpf || '').replace(/\D/g, '');
            }

            if (!cpfAluno || cpfAluno.length !== 11) {
                if (resultado) resultado.innerHTML = '<div style="background:#1c0a00; border:1px solid #f43f5e; border-radius:8px; padding:12px; font-size:0.78rem; color:#f43f5e; font-weight:700;">❌ CPF do aluno não encontrado.<br><small style="font-weight:400; color:#94a3b8;">Preencha o CPF no campo acima e clique em SALVAR CPF antes de gerar a cobrança.</small></div>';
                if (btn) { btn.disabled = false; btn.innerText = '⚡ GERAR COBRANÇA'; }
                return;
            }

            // 1. Garante que o cliente existe no Asaas
            let asaasId = asaasIdSalvo;
            let clienteAsaas = null;

            // Se o aluno não tem e-mail (ex: criança), usa e-mail gerado pelo CPF
            let emailAsaas = (email || '').trim();
            if (!emailAsaas && cpfAluno) emailAsaas = `${cpfAluno}@sem-email.gaditas.com.br`;
            if (!emailAsaas) {
                if (resultado) resultado.innerHTML = '<div style="background:#1c0a00; border:1px solid #f43f5e; border-radius:8px; padding:12px; font-size:0.78rem; color:#f43f5e; font-weight:700;">❌ Aluno sem e-mail cadastrado.<br><small style="font-weight:400; color:#94a3b8;">Cadastre um e-mail no perfil do aluno antes de gerar a cobrança.</small></div>';
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-bolt"></i> GERAR COBRANÇA'; }
                return;
            }

            if (!asaasId) {
                // Tenta buscar pelo e-mail
                const resBusca = await fetch('/api/asaas?endpoint=customers&email=' + encodeURIComponent(emailAsaas));
                const dadosBusca = await resBusca.json();
                if (dadosBusca.data && dadosBusca.data.length > 0) {
                    asaasId = dadosBusca.data[0].id;
                    clienteAsaas = dadosBusca.data[0];
                } else {
                    // Cria o cliente no Asaas já com CPF
                    const bodyCliente = { name: nome, email: emailAsaas };
                    if (cpfAluno.length === 11) bodyCliente.cpfCnpj = cpfAluno;
                    const resCriar = await fetch('/api/asaas?endpoint=customers', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(bodyCliente)
                    });
                    const dadosCriado = await resCriar.json();
                    if (dadosCriado.id) {
                        asaasId = dadosCriado.id;
                        clienteAsaas = dadosCriado;
                        await db.collection('alunos').doc(alunoFirebaseId).update({ asaasId });
                    } else {
                        // Mostra erro específico do Asaas
                        const erroAsaas = dadosCriado.errors ? dadosCriado.errors.map(e => e.description || e.code).join('; ') : JSON.stringify(dadosCriado);
                        throw new Error(`Asaas rejeitou o cadastro do cliente: ${erroAsaas}`);
                    }
                }
            }

            if (!asaasId) throw new Error('Não foi possível localizar ou criar o cliente no Asaas.');

            // 2. Se o cliente não tem CPF no Asaas, atualiza agora
            if (cpfAluno.length === 11) {
                if (!clienteAsaas) {
                    // Busca dados do cliente para checar se tem CPF
                    const resGet = await fetch('/api/asaas?endpoint=customers/' + asaasId);
                    clienteAsaas = await resGet.json();
                }
                const cpfNoAsaas = (clienteAsaas?.cpfCnpj || '').replace(/\D/g, '');
                if (!cpfNoAsaas) {
                    // Atualiza CPF no cliente Asaas
                    await fetch('/api/asaas?endpoint=customers/' + asaasId, {
                        method: 'POST', // Asaas usa POST para update de customer
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: nome, email, cpfCnpj: cpfAluno })
                    });
                }
            } else if (!clienteAsaas?.cpfCnpj) {
                // Sem CPF no Firestore e sem CPF no Asaas — avisa mas não bloqueia
                if (resultado) resultado.innerHTML = '<div style="background:#1c1000; border:1px solid #f59e0b; border-radius:8px; padding:10px; font-size:0.75rem; color:#f59e0b; margin-bottom:8px;">⚠️ Aluno sem CPF cadastrado. Preencha o CPF na ficha do aluno (aba Gestão) para evitar erros no Asaas.</div>';
            }

            // 2. Cria o pagamento avulso
            const resPag = await fetch('/api/asaas?endpoint=payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer:    asaasId,
                    billingType: tipo,
                    value:       valor,
                    dueDate:     vencimento,
                    description: descricao + ' — ' + nome,
                    fine:        { value: 0 },
                    interest:    { value: 0 }
                })
            });
            const dadosPag = await resPag.json();

            if (!dadosPag.id) throw new Error(dadosPag.errors?.[0]?.description || 'Erro ao criar cobrança.');

            // 3. Exibe resultado com link de pagamento
            const linkPag = dadosPag.invoiceUrl || dadosPag.bankSlipUrl || '';
            const valorFmt = valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const vencFmt = vencimento.split('-').reverse().join('/');
            const tipoLabel = { PIX: '⚡ Pix', BOLETO: '📄 Boleto', CREDIT_CARD: '💳 Cartão', UNDEFINED: '🔀 Livre' }[tipo] || tipo;

            resultado.innerHTML =
                '<div style="background:#064e3b; border:1px solid #10b981; border-radius:10px; padding:14px; margin-top:4px;">' +
                    '<div style="font-size:0.7rem; font-weight:800; color:#10b981; margin-bottom:10px;">✅ ' + i18n.t('adm_charge_success') + '</div>' +
                    '<div style="font-size:0.8rem; color:#e2e8f0; margin-bottom:4px;"><strong>' + nome.toUpperCase() + '</strong></div>' +
                    '<div style="font-size:0.75rem; color:#94a3b8; margin-bottom:2px;">' + descricao + '</div>' +
                    '<div style="display:flex; justify-content:space-between; margin:8px 0; font-size:0.8rem;">' +
                        '<span style="color:#94a3b8;">' + i18n.t('adm_value_short') + '</span><strong style="color:#10b981;">' + valorFmt + '</strong>' +
                    '</div>' +
                    '<div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.8rem;">' +
                        '<span style="color:#94a3b8;">' + i18n.t('adm_due_short') + '</span><span style="color:#e2e8f0;">' + vencFmt + '</span>' +
                    '</div>' +
                    '<div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:0.8rem;">' +
                        '<span style="color:#94a3b8;">' + i18n.t('adm_method_short') + '</span><span style="color:#e2e8f0;">' + tipoLabel + '</span>' +
                    '</div>' +
                    (linkPag
                        ? '<button onclick="navigator.clipboard.writeText(\'' + linkPag + '\').then(()=>alert(\'✅ Link copiado!\'))" ' +
                          'style="width:100%; padding:11px; background:#3b82f6; border:none; color:white; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.75rem; margin-bottom:6px;">' +
                          '<i class="fas fa-copy"></i> ' + i18n.t('adm_copy_link') + '</button>' +
                          '<button onclick="window.open(\'' + linkPag + '\', \'_blank\')" ' +
                          'style="width:100%; padding:10px; background:#0f172a; border:1px solid #334155; color:#60a5fa; border-radius:8px; font-weight:700; cursor:pointer; font-size:0.7rem;">' +
                          '<i class="fas fa-external-link-alt"></i> ' + i18n.t('adm_open_link') + '</button>'
                        : '<small style="color:#64748b; font-size:0.65rem;">' + i18n.t('adm_charge_id') + ' ' + dadosPag.id + '</small>'
                    ) +
                '</div>';

            // Limpa o formulário
            document.getElementById('cobranca-descricao').value = '';
            document.getElementById('cobranca-valor').value = '';
            this.limparAlunoCobranca();

        } catch(e) {
            if (resultado) resultado.innerHTML =
                '<div style="background:#4c0519; border:1px solid #f43f5e; border-radius:8px; padding:12px; margin-top:4px;">' +
                '<small style="color:#f43f5e; font-size:0.75rem; font-weight:700;">❌ ' + e.message + '</small></div>';
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-bolt"></i> GERAR COBRANÇA'; }
        }
    },
    
    // ══════════════════════════════════════════════════════════
    // ENVIAR COBRANÇA VIA WHATSAPP
    // ══════════════════════════════════════════════════════════

    _clienteWpp: null, // { id?, nome, telefone, asaasId, origem: 'app'|'asaas' }
    _wppBuscaToken: 0, // evita race condition entre buscas simultâneas

    async buscarClienteWpp() {
        const termo = document.getElementById('wpp-busca-cliente')?.value.trim();
        const lista = document.getElementById('wpp-lista-clientes');
        if (!lista) return;
        if (!termo || termo.length < 2) { lista.innerHTML = ''; return; }

        const token = ++this._wppBuscaToken;
        lista.innerHTML = '<small style="color:#64748b;font-size:0.7rem;padding:4px;display:block;"><i class="fas fa-spinner fa-spin"></i> Buscando...</small>';

        const resultados = [];
        const termoLower = termo.toLowerCase();
        const termoNumerico = termo.replace(/\D/g,'');

        // 1. Busca no Firestore (alunos do app)
        try {
            const snap = await db.collection('alunos').orderBy('nome').get();
            if (token !== this._wppBuscaToken) return; // descarta resultado obsoleto
            snap.docs.filter(d => {
                const a = d.data();
                return a.nome?.toLowerCase().includes(termoLower)
                    || (termoNumerico && a.telefone?.replace(/\D/g,'').includes(termoNumerico))
                    || a.email?.toLowerCase().includes(termoLower);
            }).slice(0, 5).forEach(doc => {
                const a = doc.data();
                resultados.push({ id: doc.id, nome: a.nome, telefone: (a.telefone||'').replace(/\D/g,''), asaasId: a.asaasId||'', email: a.email, origem: 'app' });
            });
        } catch(e) {}

        // 2. Busca no Asaas por nome (se menos de 3 resultados e termo não é número)
        if (resultados.length < 3 && isNaN(termo)) {
            try {
                const res = await fetch('/api/asaas?endpoint=customers&name=' + encodeURIComponent(termo) + '&limit=10');
                if (token !== this._wppBuscaToken) return; // descarta resultado obsoleto
                const data = await res.json();
                (data.data || []).filter(c => c.name?.toLowerCase().includes(termoLower)).forEach(c => {
                    if (!resultados.find(r => r.asaasId === c.id)) {
                        resultados.push({ nome: c.name, telefone: (c.mobilePhone||c.phone||'').replace(/\D/g,''), asaasId: c.id, email: c.email||'', origem: 'asaas' });
                    }
                });
            } catch(e) {}
        }

        if (token !== this._wppBuscaToken) return; // descarta resultado obsoleto

        if (!resultados.length) {
            lista.innerHTML = '<small style="color:#64748b;font-size:0.75rem;padding:6px;display:block;">Nenhum cliente encontrado. Cadastre no Asaas primeiro.</small>';
            return;
        }

        lista.innerHTML = resultados.map((c, i) => `
            <div onclick="GaditasPainelAdm.selecionarClienteWpp(${i})" data-wpp-idx="${i}"
                style="background:#0f172a; border:1px solid #334155; padding:10px 12px; border-radius:8px; margin-bottom:5px; cursor:pointer; font-size:0.8rem; color:#e2e8f0; font-weight:600;"
                onmouseover="this.style.borderColor='#25d366'" onmouseout="this.style.borderColor='#334155'">
                <i class="fab fa-whatsapp" style="color:#25d366; margin-right:6px;"></i> ${c.nome.toUpperCase()}
                <span style="color:#${c.origem==='app'?'3b82f6':'64748b'}; font-size:0.55rem; margin-left:6px;">${c.origem==='app'?'APP':'ASAAS'}</span>
                ${c.telefone ? `<small style="color:#475569; display:block; font-size:0.6rem; margin-top:2px;">📱 (${c.telefone.slice(0,2)}) ${c.telefone.slice(2,7)}-${c.telefone.slice(7)}</small>` : '<small style="color:#f43f5e; display:block; font-size:0.58rem; margin-top:2px;">⚠️ Sem telefone</small>'}
            </div>`).join('');

        this._wppResultados = resultados;
    },

    async selecionarClienteWpp(idx) {
        const c = this._wppResultados?.[idx];
        if (!c) return;
        this._clienteWpp = c;

        document.getElementById('wpp-lista-clientes').innerHTML = '';
        document.getElementById('wpp-busca-cliente').value = '';
        document.getElementById('wpp-cliente-painel').classList.remove('hidden');

        // Preenche info e telefone
        document.getElementById('wpp-cliente-info').innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div style="font-size:0.7rem; font-weight:800; color:#25d366; margin-bottom:2px;"><i class="fab fa-whatsapp"></i> CLIENTE SELECIONADO</div>
                    <div style="font-size:0.88rem; font-weight:800; color:white;">${c.nome.toUpperCase()}</div>
                    <div style="font-size:0.6rem; color:#475569; margin-top:1px;">${c.email || ''} · ${c.origem === 'app' ? '📱 App Gaditas' : '☁️ Asaas'}</div>
                </div>
                <button onclick="GaditasPainelAdm._limparClienteWpp()" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-size:0.9rem;padding:4px;">✕</button>
            </div>`;
        document.getElementById('wpp-telefone').value = c.telefone || '';

        // Busca cobranças abertas
        await this._carregarCobrancasWpp(c);
    },

    async _carregarCobrancasWpp(c) {
        const div = document.getElementById('wpp-cobrancas-abertas');
        if (!div) return;
        if (!c.asaasId) { div.innerHTML = ''; return; }

        div.innerHTML = '<small style="color:#64748b;font-size:0.7rem;"><i class="fas fa-spinner fa-spin"></i> Buscando cobranças abertas...</small>';
        try {
            const [resPend, resOver] = await Promise.all([
                fetch(`/api/asaas?endpoint=payments&customer=${c.asaasId}&status=PENDING&limit=10`),
                fetch(`/api/asaas?endpoint=payments&customer=${c.asaasId}&status=OVERDUE&limit=10`)
            ]);
            const [dp, dov] = await Promise.all([resPend.json(), resOver.json()]);
            const vistas = new Set();
            const cobr = [...(dp.data||[]), ...(dov.data||[])].filter(p => {
                if (vistas.has(p.id)) return false; vistas.add(p.id); return true;
            }).sort((a,b) => new Date(a.dueDate)-new Date(b.dueDate));
            if (!cobr.length) { div.innerHTML = '<small style="color:#64748b;font-size:0.7rem;font-style:italic;">Nenhuma cobrança em aberto no Asaas.</small>'; return; }

            div.innerHTML = `
                <small style="color:#94a3b8; font-size:0.6rem; font-weight:800; display:block; margin-bottom:6px; letter-spacing:0.5px;">COBRANÇAS ABERTAS NO ASAAS (${cobr.length}):</small>
                ${cobr.map(p => {
                    const valor = p.value.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
                    const venc  = p.dueDate.split('-').reverse().join('/');
                    const link  = p.invoiceUrl || p.bankSlipUrl || '';
                    return `
                    <div style="background:#0f172a; border:1px solid #334155; border-radius:10px; padding:10px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:0.75rem; font-weight:800; color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.description || 'Cobrança'}</div>
                            <div style="font-size:0.62rem; color:#64748b; margin-top:2px;">${valor} · vence ${venc}</div>
                        </div>
                        ${link ? `<button onclick="GaditasPainelAdm._enviarLinkWpp('${link}','${p.description||'Cobrança'}','${valor}','${venc}')"
                            style="background:#25d366; border:none; color:#000; padding:8px 12px; border-radius:8px; font-size:0.65rem; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                            <i class="fab fa-whatsapp"></i> ENVIAR
                        </button>` : '<small style="color:#475569;font-size:0.6rem;">Sem link</small>'}
                    </div>`;
                }).join('')}`;
        } catch(e) { div.innerHTML = '<small style="color:#f43f5e;font-size:0.7rem;">Erro ao buscar cobranças.</small>'; }
    },

    _enviarLinkWpp(link, desc, valor, venc) {
        const tel = (document.getElementById('wpp-telefone')?.value || '').replace(/\D/g,'');
        const nome = this._clienteWpp?.nome || '';
        if (!tel || tel.length < 10) { alert('Informe o número de WhatsApp do cliente.'); return; }
        const msg = `Olá *${nome}*! 👋\n\nAqui é a *Gaditas Academy*. Segue o link para o pagamento:\n\n📋 *${desc}*\n💰 Valor: *${valor}*\n📅 Vencimento: *${venc}*\n\n🔗 Link para pagamento:\n${link}\n\nQualquer dúvida, estamos à disposição! 🥋`;
        window.open(`https://wa.me/55${tel}?text=${encodeURIComponent(msg)}`, '_blank');
    },

    async _salvarTelefoneWpp() {
        const tel = (document.getElementById('wpp-telefone')?.value || '').replace(/\D/g,'');
        if (tel.length < 10) { alert('Telefone inválido.'); return; }
        if (this._clienteWpp?.id) {
            await db.collection('alunos').doc(this._clienteWpp.id).update({ telefone: tel });
        }
        if (this._clienteWpp) this._clienteWpp.telefone = tel;
        alert('✅ Telefone salvo!');
    },

    async gerarEEnviarWpp() {
        const resultado = document.getElementById('wpp-resultado');
        if (!this._clienteWpp) return alert('Selecione o cliente primeiro.');
        const tel = (document.getElementById('wpp-telefone')?.value || '').replace(/\D/g,'');
        if (!tel || tel.length < 10) return alert('Informe o WhatsApp do cliente antes de enviar.');

        const desc  = document.getElementById('wpp-nova-desc')?.value.trim();
        const valor = parseFloat(document.getElementById('wpp-nova-valor')?.value);
        const venc  = document.getElementById('wpp-nova-venc')?.value;
        const tipo  = document.getElementById('wpp-nova-tipo')?.value;

        if (!desc) return alert('Informe a descrição da cobrança.');
        if (isNaN(valor) || valor <= 0) return alert('Informe um valor válido.');
        if (!venc) return alert('Informe a data de vencimento.');

        try {
            // Garante asaasId
            let asaasId = this._clienteWpp.asaasId;
            if (!asaasId) {
                const resBusca = await fetch('/api/asaas?endpoint=customers&email=' + encodeURIComponent(this._clienteWpp.email||''));
                const dadosBusca = await resBusca.json();
                asaasId = dadosBusca.data?.[0]?.id;
                if (!asaasId) {
                    // Cria cliente
                    const cpfDoc = this._clienteWpp.id ? (await db.collection('alunos').doc(this._clienteWpp.id).get()).data()?.cpf : '';
                    const body = { name: this._clienteWpp.nome, email: this._clienteWpp.email || '' };
                    if (cpfDoc) body.cpfCnpj = cpfDoc.replace(/\D/g,'');
                    const resCriar = await fetch('/api/asaas?endpoint=customers', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
                    const criado = await resCriar.json();
                    if (!criado.id) throw new Error(criado.errors?.[0]?.description || 'Erro ao criar cliente no Asaas.');
                    asaasId = criado.id;
                    if (this._clienteWpp.id) await db.collection('alunos').doc(this._clienteWpp.id).update({ asaasId });
                }
                this._clienteWpp.asaasId = asaasId;
            }

            // Cria cobrança
            const resPag = await fetch('/api/asaas?endpoint=payments', {
                method: 'POST', headers: {'Content-Type':'application/json'},
                body: JSON.stringify({ customer: asaasId, billingType: tipo, value: valor, dueDate: venc, description: desc + ' — ' + this._clienteWpp.nome })
            });
            const pag = await resPag.json();
            if (!pag.id) throw new Error(pag.errors?.[0]?.description || 'Erro ao gerar cobrança.');

            const link = pag.invoiceUrl || pag.bankSlipUrl || '';
            if (!link) throw new Error('Cobrança gerada mas sem link de pagamento disponível.');

            const valorFmt = valor.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
            const vencFmt  = venc.split('-').reverse().join('/');

            resultado.innerHTML = `<div style="background:#064e3b; border:1px solid #10b981; border-radius:10px; padding:10px; font-size:0.75rem; color:#34d399; font-weight:700; margin-top:4px;">✅ Cobrança gerada! Abrindo WhatsApp...</div>`;

            // Abre WhatsApp
            this._enviarLinkWpp(link, desc, valorFmt, vencFmt);

            // Limpa campos da nova cobrança
            document.getElementById('wpp-nova-desc').value = '';
            document.getElementById('wpp-nova-valor').value = '';

        } catch(e) {
            resultado.innerHTML = `<div style="background:#1c0a00; border:1px solid #f43f5e; border-radius:8px; padding:10px; font-size:0.78rem; color:#f43f5e; font-weight:700;">❌ ${e.message}</div>`;
        }
    },

    _limparClienteWpp() {
        this._clienteWpp = null;
        this._wppResultados = [];
        document.getElementById('wpp-busca-cliente').value = '';
        document.getElementById('wpp-lista-clientes').innerHTML = '';
        document.getElementById('wpp-cliente-painel').classList.add('hidden');
        document.getElementById('wpp-cobrancas-abertas').innerHTML = '';
        document.getElementById('wpp-resultado').innerHTML = '';
        document.getElementById('wpp-nova-desc').value = '';
        document.getElementById('wpp-nova-valor').value = '';
    },

    // ══════════════════════════════════════════════════════════
    // MUDAR PLANO
    // ══════════════════════════════════════════════════════════

    _alunoMudarPlano: null,
    _novoPlanoKey: 'mensal',

    _selecionarMudarPlano(tipo) {
        this._novoPlanoKey = tipo;
        const todos = ['mensal','trimestral','semestral','anual','livre','familia'];
        todos.forEach(t => {
            const btn = document.getElementById('mp-btn-' + t);
            if (!btn) return;
            btn.style.background = t === tipo ? '#8b5cf6' : '#0f172a';
            btn.style.border = t === tipo ? 'none' : '1px solid #334155';
            btn.style.color = t === tipo ? 'white' : '#94a3b8';
        });
        try {
            academia.carregarConfiguracaoPlanos().then(planos => {
                const p = planos[tipo];
                if (p && p.valor > 0) {
                    const inp = document.getElementById('mudar-plano-valor');
                    if (inp) inp.value = p.valor.toFixed(2);
                }
            });
        } catch(e) {}
    },

    async buscarAlunoMudarPlano() {
        const termo = document.getElementById('mudar-plano-busca')?.value.trim().toLowerCase();
        const lista = document.getElementById('mudar-plano-lista');
        if (!lista || !termo || termo.length < 2) { if(lista) lista.innerHTML = ''; return; }
        const snap = await db.collection('alunos').orderBy('nome').get();
        const res = snap.docs.filter(d => d.data().nome.toLowerCase().includes(termo)).slice(0, 6);
        lista.innerHTML = res.map(doc => {
            const a = doc.data();
            const planoLabel = a.plano ? `<span style="color:#a78bfa;font-size:0.58rem;">(${a.plano}${a.planoValor > 0 ? ' — R$ ' + a.planoValor.toFixed(2) : ''})</span>` : '<span style="color:#f59e0b;font-size:0.58rem;">(sem plano)</span>';
            return `<div onclick="GaditasPainelAdm.selecionarAlunoMudarPlano('${doc.id}','${a.nome.replace(/'/g,"\\'").replace(/"/g,'&quot;')}','${a.plano||''}',${a.planoValor||0})"
                style="background:#0f172a;border:1px solid #334155;padding:10px 12px;border-radius:8px;margin-bottom:5px;cursor:pointer;font-size:0.8rem;color:#e2e8f0;font-weight:600;"
                onmouseover="this.style.borderColor='#8b5cf6'" onmouseout="this.style.borderColor='#334155'">
                👤 ${a.nome.toUpperCase()} ${planoLabel}
            </div>`;
        }).join('');
    },

    selecionarAlunoMudarPlano(id, nome, planoAtual, valorAtual) {
        this._alunoMudarPlano = { id, nome };
        document.getElementById('mudar-plano-lista').innerHTML = '';
        document.getElementById('mudar-plano-busca').value = '';
        const div = document.getElementById('mudar-plano-aluno-selecionado');
        div.classList.remove('hidden');
        div.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                    <div style="font-size:0.85rem;font-weight:800;color:white;">${nome.toUpperCase()}</div>
                    <div style="font-size:0.62rem;color:#a78bfa;margin-top:2px;">${i18n.t('adm_current_plan')} ${planoAtual || '—'} ${valorAtual > 0 ? '(R$ ' + valorAtual.toFixed(2) + '/mês)' : ''}</div>
                </div>
                <button onclick="GaditasPainelAdm._limparMudarPlano()" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-size:0.9rem;font-weight:700;padding:4px 8px;">✕</button>
            </div>`;
        if (planoAtual) this._selecionarMudarPlano(planoAtual);
        if (valorAtual > 0) { const inp = document.getElementById('mudar-plano-valor'); if(inp) inp.value = valorAtual.toFixed(2); }
    },

    _limparMudarPlano() {
        this._alunoMudarPlano = null;
        document.getElementById('mudar-plano-aluno-selecionado').classList.add('hidden');
        document.getElementById('mudar-plano-aluno-selecionado').innerHTML = '';
        document.getElementById('mudar-plano-busca').value = '';
        document.getElementById('mudar-plano-lista').innerHTML = '';
        document.getElementById('mudar-plano-resultado').innerHTML = '';
        document.getElementById('mudar-plano-valor').value = '';
    },

    async confirmarMudancaPlano() {
        if (!this._alunoMudarPlano) return alert('Selecione um aluno.');
        const novoValor = parseFloat(document.getElementById('mudar-plano-valor')?.value);
        const planoKey = this._novoPlanoKey;
        const labelMap = { mensal:'Plano Mensal', trimestral:'Plano Trimestral', semestral:'Plano Semestral', anual:'Plano Anual', livre:'Plano Livre', familia:'Plano Família' };
        const resultado = document.getElementById('mudar-plano-resultado');

        if (isNaN(novoValor) || novoValor <= 0) return alert('Informe o valor do novo plano.');
        if (!confirm(`Mudar plano de ${this._alunoMudarPlano.nome} para ${labelMap[planoKey]} — R$ ${novoValor.toFixed(2)}/mês?\n\nAtenção: isso atualiza apenas o sistema. Cancele a assinatura antiga no Asaas manualmente se necessário.`)) return;

        try {
            await db.collection('alunos').doc(this._alunoMudarPlano.id).update({
                plano: planoKey,
                planoLabel: labelMap[planoKey],
                planoValor: novoValor,
            });
            resultado.innerHTML = `<div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;font-size:0.78rem;color:#34d399;font-weight:700;margin-top:4px;">✅ Plano de ${this._alunoMudarPlano.nome} atualizado para ${labelMap[planoKey]} — R$ ${novoValor.toFixed(2)}/mês</div>`;
            this._limparMudarPlano();
        } catch(e) { resultado.innerHTML = `<div style="background:#1c0a00;border:1px solid #f43f5e;border-radius:8px;padding:10px;font-size:0.78rem;color:#f43f5e;font-weight:700;">❌ ${e.message}</div>`; }
    },

    // ══════════════════════════════════════════════════════════
    // VINCULAR DEPENDENTE — PLANO FAMÍLIA
    // ══════════════════════════════════════════════════════════

    _titular: null,
    _dependente: null,

    async buscarTitularFamilia() {
        const termo = document.getElementById('dep-busca-titular')?.value.trim().toLowerCase();
        const lista = document.getElementById('dep-lista-titular');
        if (!lista || !termo || termo.length < 2) { if(lista) lista.innerHTML = ''; return; }
        const snap = await db.collection('alunos').orderBy('nome').get();
        const res = snap.docs.filter(d => d.data().nome.toLowerCase().includes(termo)).slice(0, 6);
        lista.innerHTML = res.map(doc => {
            const a = doc.data();
            return `<div onclick="GaditasPainelAdm.selecionarTitular('${doc.id}','${a.nome.replace(/'/g,"\\'").replace(/"/g,'&quot;')}')"
                style="background:#0f172a;border:1px solid #334155;padding:10px 12px;border-radius:8px;margin-bottom:5px;cursor:pointer;font-size:0.8rem;color:#e2e8f0;font-weight:600;"
                onmouseover="this.style.borderColor='#10b981'" onmouseout="this.style.borderColor='#334155'">
                👤 ${a.nome.toUpperCase()} <span style="color:#64748b;font-size:0.58rem;">(${a.plano || 'sem plano'})</span>
            </div>`;
        }).join('');
    },

    async selecionarTitular(id, nome) {
        this._titular = { id, nome };
        document.getElementById('dep-lista-titular').innerHTML = '';
        document.getElementById('dep-busca-titular').value = '';
        await this._renderTitularCard();
    },

    async _renderTitularCard() {
        const { id, nome } = this._titular;
        const div = document.getElementById('dep-titular-selecionado');
        div.classList.remove('hidden');

        // Busca dependentes já vinculados
        const snap = await db.collection('alunos').where('responsavelId', '==', id).get();
        const dependentesAtuais = snap.docs.map(d => ({ id: d.id, nome: d.data().nome }));

        const listaDeps = dependentesAtuais.length
            ? dependentesAtuais.map((dep, i) => `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;
                    background:#0f172a; border:1px solid #334155; border-left:3px solid #f43f5e;
                    border-radius:12px; padding:10px 12px; margin-top:8px;">
                    <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                        <div style="background:#f43f5e22; border-radius:50%; width:30px; height:30px; flex-shrink:0;
                            display:flex; align-items:center; justify-content:center; font-size:0.75rem; font-weight:800; color:#f43f5e;">
                            ${i + 1}
                        </div>
                        <div style="min-width:0;">
                            <div style="font-size:0.8rem; font-weight:800; color:#f1f5f9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${dep.nome.toUpperCase()}
                            </div>
                            <div style="font-size:0.55rem; color:#64748b; font-weight:700; margin-top:1px;">DEPENDENTE</div>
                        </div>
                    </div>
                    <button onclick="GaditasPainelAdm._removerVinculoLista('${dep.id}','${dep.nome.replace(/'/g,"\\'")}')"
                        style="background:#2a0808; border:1px solid #f43f5e44; color:#f43f5e; cursor:pointer;
                        font-size:0.6rem; font-weight:800; padding:5px 10px; border-radius:8px; white-space:nowrap; flex-shrink:0;">
                        ✕ REMOVER
                    </button>
                </div>`).join('')
            : `<div style="background:#0f172a; border:1px dashed #334155; border-radius:12px; padding:14px;
                margin-top:8px; text-align:center; color:#475569; font-size:0.7rem; font-style:italic;">
                Nenhum dependente vinculado ainda.<br>
                <span style="font-size:0.62rem; color:#334155;">Busque abaixo para adicionar.</span>
               </div>`;

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <div>
                    <div style="font-size:0.6rem; font-weight:800; color:#10b981; letter-spacing:0.8px; margin-bottom:2px;">💳 TITULAR — QUEM PAGA</div>
                    <div style="font-size:0.95rem; font-weight:800; color:white;">${nome.toUpperCase()}</div>
                </div>
                <button onclick="GaditasPainelAdm._limparTitular()" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-size:0.9rem;padding:4px 8px; flex-shrink:0;">✕</button>
            </div>
            <div style="display:flex; align-items:center; gap:6px; margin-top:8px; margin-bottom:2px;">
                <div style="flex:1; height:1px; background:#334155;"></div>
                <span style="font-size:0.55rem; font-weight:800; color:${dependentesAtuais.length ? '#f43f5e' : '#475569'}; letter-spacing:0.8px; white-space:nowrap;">
                    👨‍👩‍👧 ${dependentesAtuais.length} DEPENDENTE${dependentesAtuais.length !== 1 ? 'S' : ''} VINCULADO${dependentesAtuais.length !== 1 ? 'S' : ''}
                </span>
                <div style="flex:1; height:1px; background:#334155;"></div>
            </div>
            ${listaDeps}`;
    },

    async _removerVinculoLista(depId, depNome) {
        if (!confirm(`Remover vínculo de ${depNome}?`)) return;
        try {
            await db.collection('alunos').doc(depId).update({
                responsavelId:   firebase.firestore.FieldValue.delete(),
                responsavelNome: firebase.firestore.FieldValue.delete(),
            });
            // Atualiza o card do titular sem precisar reselecionar
            await this._renderTitularCard();
            document.getElementById('dep-resultado').innerHTML =
                `<div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:8px 10px;font-size:0.75rem;color:#34d399;font-weight:700;">✅ ${depNome} desvinculado.</div>`;
        } catch(e) { alert('Erro: ' + e.message); }
    },

    _limparTitular() {
        this._titular = null;
        document.getElementById('dep-titular-selecionado').classList.add('hidden');
        document.getElementById('dep-titular-selecionado').innerHTML = '';
        document.getElementById('dep-busca-titular').value = '';
        document.getElementById('dep-lista-titular').innerHTML = '';
    },

    async buscarDependente() {
        const termo = document.getElementById('dep-busca-dependente')?.value.trim().toLowerCase();
        const lista = document.getElementById('dep-lista-dependente');
        if (!lista || !termo || termo.length < 2) { if(lista) lista.innerHTML = ''; return; }
        const snap = await db.collection('alunos').orderBy('nome').get();
        const res = snap.docs.filter(d => d.data().nome.toLowerCase().includes(termo)).slice(0, 6);
        lista.innerHTML = res.map(doc => {
            const a = doc.data();
            const vinculo = a.responsavelId ? `<span style="color:#f59e0b;font-size:0.58rem;">(já vinculado)</span>` : '';
            return `<div onclick="GaditasPainelAdm.selecionarDependente('${doc.id}','${a.nome.replace(/'/g,"\\'").replace(/"/g,'&quot;')}','${a.responsavelId||''}')"
                style="background:#0f172a;border:1px solid #334155;padding:10px 12px;border-radius:8px;margin-bottom:5px;cursor:pointer;font-size:0.8rem;color:#e2e8f0;font-weight:600;"
                onmouseover="this.style.borderColor='#f43f5e'" onmouseout="this.style.borderColor='#334155'">
                👤 ${a.nome.toUpperCase()} ${vinculo}
            </div>`;
        }).join('');
    },

    selecionarDependente(id, nome, responsavelIdAtual) {
        this._dependente = { id, nome };
        document.getElementById('dep-lista-dependente').innerHTML = '';
        document.getElementById('dep-busca-dependente').value = '';
        const div = document.getElementById('dep-dependente-selecionado');
        div.classList.remove('hidden');
        div.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                    <div style="font-size:0.7rem;font-weight:800;color:#f43f5e;">👤 DEPENDENTE</div>
                    <div style="font-size:0.85rem;font-weight:800;color:white;margin-top:2px;">${nome.toUpperCase()}</div>
                    ${responsavelIdAtual ? '<div style="font-size:0.58rem;color:#f59e0b;margin-top:2px;">⚠️ Já possui vínculo — será substituído</div>' : ''}
                </div>
                <button onclick="GaditasPainelAdm._limparDependente()" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-size:0.9rem;padding:4px 8px;">✕</button>
            </div>`;
    },

    _limparDependente() {
        this._dependente = null;
        document.getElementById('dep-dependente-selecionado').classList.add('hidden');
        document.getElementById('dep-dependente-selecionado').innerHTML = '';
        document.getElementById('dep-busca-dependente').value = '';
        document.getElementById('dep-lista-dependente').innerHTML = '';
    },

    async vincularDependente() {
        const resultado = document.getElementById('dep-resultado');
        if (!this._titular) return alert('Selecione o titular.');
        if (!this._dependente) return alert('Selecione o dependente.');
        if (this._titular.id === this._dependente.id) return alert('Titular e dependente não podem ser o mesmo aluno.');

        if (!confirm(`Vincular ${this._dependente.nome} como dependente de ${this._titular.nome}?\n\n• O dependente NÃO verá a aba Financeiro\n• O pagamento fica com o titular`)) return;

        try {
            await db.collection('alunos').doc(this._dependente.id).update({
                responsavelId:    this._titular.id,
                responsavelNome:  this._titular.nome,
                plano:            'familia',
                planoLabel:       'Plano Família',
            });
            resultado.innerHTML = `<div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;font-size:0.78rem;color:#34d399;font-weight:700;">✅ ${this._dependente.nome} vinculado! Adicione mais dependentes abaixo.</div>`;
            // Limpa só o dependente — titular fica selecionado para adicionar mais
            this._limparDependente();
            // Atualiza a lista de dependentes do titular
            await this._renderTitularCard();
        } catch(e) { resultado.innerHTML = `<div style="background:#1c0a00;border:1px solid #f43f5e;border-radius:8px;padding:10px;font-size:0.78rem;color:#f43f5e;font-weight:700;">❌ ${e.message}</div>`; }
    },

    async desvincularDependente() {
        const resultado = document.getElementById('dep-resultado');
        if (!this._dependente) return alert('Selecione o dependente a desvincular na lista acima.');
        if (!confirm(`Desvincular ${this._dependente.nome}?\n\nEle voltará a ser um aluno independente e verá o Financeiro normalmente.`)) return;
        try {
            await db.collection('alunos').doc(this._dependente.id).update({
                responsavelId:   firebase.firestore.FieldValue.delete(),
                responsavelNome: firebase.firestore.FieldValue.delete(),
            });
            resultado.innerHTML = `<div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;font-size:0.78rem;color:#34d399;font-weight:700;">✅ ${this._dependente.nome} desvinculado com sucesso!</div>`;
            this._limparDependente();
            if (this._titular) await this._renderTitularCard();
        } catch(e) { resultado.innerHTML = `<div style="background:#1c0a00;border:1px solid #f43f5e;border-radius:8px;padding:10px;font-size:0.78rem;color:#f43f5e;font-weight:700;">❌ ${e.message}</div>`; }
    },

    // ══════════════════════════════════════════════════════════
    // CRIAR PLANO / ASSINATURA RECORRENTE
    // ══════════════════════════════════════════════════════════

    _tipoPlanoAtual: 'mensal',

    _selecionarTipoPlano(tipo) {
        this._tipoPlanoAtual = tipo;
        const todos = ['mensal','trimestral','semestral','anual','livre','familia'];
        todos.forEach(t => {
            const btn = document.getElementById('plano-btn-' + t);
            if (!btn) return;
            if (t === tipo) {
                btn.style.background = '#10b981';
                btn.style.border = 'none';
                btn.style.color = 'white';
            } else {
                btn.style.background = '#0f172a';
                btn.style.border = '1px solid #334155';
                btn.style.color = '#94a3b8';
            }
        });
        // Preenche valor e forma de pagamento configurados para o plano
        try {
            academia.carregarConfiguracaoPlanos().then(planos => {
                const p = planos[tipo];
                if (p && p.valor > 0) {
                    const input = document.getElementById('plano-valor');
                    if (input && !input.value) input.value = p.valor.toFixed(2);
                }
                if (p && p.billingType) {
                    const sel = document.getElementById('plano-tipo');
                    if (sel) sel.value = p.billingType;
                }
            });
        } catch(e) {}
    },

    async buscarAlunoPlano() {
        const termo = document.getElementById('plano-busca-aluno')?.value.trim().toLowerCase();
        const lista = document.getElementById('plano-lista-alunos');
        if (!lista) return;
        if (!termo || termo.length < 2) { lista.innerHTML = ''; return; }
        try {
            const snap = await db.collection('alunos').orderBy('nome').get();
            const resultados = snap.docs.filter(d => d.data().nome.toLowerCase().includes(termo)).slice(0, 6);
            if (!resultados.length) { lista.innerHTML = '<small style="color:#64748b;font-size:0.75rem;padding:6px;display:block;">Nenhum aluno encontrado.</small>'; return; }
            lista.innerHTML = resultados.map(doc => {
                const a = doc.data();
                const planoAtual = a.plano ? ` <span style="color:#10b981;font-size:0.58rem;">(${a.plano})</span>` : ' <span style="color:#f59e0b;font-size:0.58rem;">(sem plano)</span>';
                return `<div onclick="GaditasPainelAdm.selecionarAlunoPlano('${doc.id}','${a.nome.replace(/'/g,"\\'").replace(/"/g,'&quot;')}','${a.email||''}','${a.asaasId||''}','${(a.cpf||'').replace(/\D/g,'')}')"
                    style="background:#0f172a;border:1px solid #334155;padding:10px 12px;border-radius:8px;margin-bottom:5px;cursor:pointer;font-size:0.8rem;color:#e2e8f0;font-weight:600;"
                    onmouseover="this.style.borderColor='#10b981'" onmouseout="this.style.borderColor='#334155'">
                    👤 ${a.nome.toUpperCase()}${planoAtual}
                    <small style="color:#64748b;display:block;font-size:0.6rem;margin-top:2px;">${a.email||''}</small>
                </div>`;
            }).join('');
        } catch(e) { lista.innerHTML = '<small style="color:#f43f5e;font-size:0.7rem;">Erro ao buscar.</small>'; }
    },

    async selecionarAlunoPlano(id, nome, email, asaasId, cpf) {
        document.getElementById('plano-lista-alunos').innerHTML = '';
        document.getElementById('plano-busca-aluno').value = '';

        // Busca dados completos do aluno
        let cpfFinal = cpf || '';
        let planoAtual = '';
        try {
            const doc = await db.collection('alunos').doc(id).get();
            const d = doc.data() || {};
            cpfFinal = (d.cpf || '').replace(/\D/g, '');
            planoAtual = d.plano || '';
            if (d.planoValor > 0) {
                const inp = document.getElementById('plano-valor');
                if (inp) inp.value = d.planoValor.toFixed(2);
            }
            if (planoAtual) this._selecionarTipoPlano(planoAtual);
        } catch(e) {}

        this._alunoPlano = { id, nome, email, asaasId, cpf: cpfFinal };

        const div = document.getElementById('plano-aluno-selecionado');
        div.classList.remove('hidden');

        const semCpf = !cpfFinal || cpfFinal.length !== 11;
        div.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                    <div style="font-size:0.85rem;font-weight:800;color:white;">✅ ${nome.toUpperCase()}</div>
                    <div style="font-size:0.6rem;color:#64748b;margin-top:2px;">${email}</div>
                    ${cpfFinal ? `<div style="font-size:0.6rem;color:#10b981;margin-top:2px;">CPF: ${cpfFinal.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4')}</div>` : ''}
                    ${planoAtual ? `<div style="font-size:0.6rem;color:#f59e0b;margin-top:2px;">${i18n.t('adm_current_plan')} ${planoAtual}</div>` : `<div style="font-size:0.6rem;color:#f43f5e;margin-top:2px;">⚠️ ${i18n.t('adm_no_plan')}</div>`}
                </div>
                <button onclick="GaditasPainelAdm._limparAlunoPlano()" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-size:0.9rem;font-weight:700;padding:4px 8px;">✕</button>
            </div>
            ${semCpf ? `
            <div style="margin-top:10px;padding-top:10px;border-top:1px solid #334155;">
                <small style="color:#f43f5e;font-size:0.6rem;font-weight:800;display:block;margin-bottom:5px;">⚠️ SEM CPF — necessário para criar plano no Asaas:</small>
                <div style="display:flex;gap:6px;">
                    <input type="text" id="plano-cpf-inline" maxlength="11" placeholder="11 dígitos sem pontos"
                        style="flex:1;padding:9px;background:#1e293b;border:1px solid #f43f5e;color:white;border-radius:8px;outline:none;font-size:0.8rem;font-weight:700;"
                        oninput="this.value=this.value.replace(/\\D/g,'')"/>
                    <button onclick="GaditasPainelAdm._salvarCpfPlano()"
                        style="background:#f43f5e;border:none;color:white;padding:9px 12px;border-radius:8px;font-weight:800;cursor:pointer;font-size:0.7rem;white-space:nowrap;">SALVAR CPF</button>
                </div>
            </div>` : ''}`;
    },

    async _salvarCpfPlano() {
        const cpf = (document.getElementById('plano-cpf-inline')?.value || '').replace(/\D/g, '');
        if (cpf.length !== 11) { alert('CPF inválido.'); return; }
        if (!this._alunoPlano) return;
        await db.collection('alunos').doc(this._alunoPlano.id).update({ cpf });
        this._alunoPlano.cpf = cpf;
        const div = document.getElementById('plano-aluno-selecionado').querySelector('div[style*="border-top"]');
        if (div) div.innerHTML = `<div style="font-size:0.65rem;color:#10b981;font-weight:800;margin-top:6px;">✅ CPF salvo: ${cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4')}</div>`;
        alert('✅ CPF salvo!');
    },

    _limparAlunoPlano() {
        this._alunoPlano = null;
        this._tipoPlanoAtual = 'mensal';
        document.getElementById('plano-aluno-selecionado').classList.add('hidden');
        document.getElementById('plano-aluno-selecionado').innerHTML = '';
        document.getElementById('plano-busca-aluno').value = '';
        document.getElementById('plano-lista-alunos').innerHTML = '';
        document.getElementById('plano-valor').value = '';
        document.getElementById('plano-resultado').innerHTML = '';
    },

    async criarPlanoAsaas() {
        const resultado = document.getElementById('plano-resultado');
        if (!this._alunoPlano) return alert('Selecione um aluno primeiro.');

        const valor      = parseFloat(document.getElementById('plano-valor')?.value);
        const vencimento = document.getElementById('plano-vencimento')?.value;
        const tipo       = document.getElementById('plano-tipo')?.value;
        const planoKey   = this._tipoPlanoAtual || 'mensal';

        if (isNaN(valor) || valor <= 0) return alert('Informe o valor do plano.');
        if (!vencimento) return alert('Informe a data do 1º vencimento.');

        const cpfAluno = (this._alunoPlano.cpf || '').replace(/\D/g, '');
        if (!cpfAluno || cpfAluno.length !== 11) {
            if (resultado) resultado.innerHTML = '<div style="background:#1c0a00;border:1px solid #f43f5e;border-radius:8px;padding:10px;font-size:0.75rem;color:#f43f5e;font-weight:700;">❌ Preencha e salve o CPF do aluno primeiro.</div>';
            return;
        }

        const cicloMap = { mensal:'MONTHLY', trimestral:'QUARTERLY', semestral:'SEMIANNUALLY', anual:'YEARLY', livre:'MONTHLY', familia:'MONTHLY' };
        const labelMap = { mensal:'Plano Mensal', trimestral:'Plano Trimestral', semestral:'Plano Semestral', anual:'Plano Anual', livre:'Plano Livre', familia:'Plano Família' };
        const ciclo = cicloMap[planoKey] || 'MONTHLY';
        const label = labelMap[planoKey] || 'Plano Mensal';

        const btn = document.querySelector('[onclick="GaditasPainelAdm.criarPlanoAsaas()"]');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Criando...'; }
        if (resultado) resultado.innerHTML = '';

        try {
            const { nome, email, id: alunoId, asaasId: asaasIdSalvo } = this._alunoPlano;

            // 1. Garante cliente no Asaas
            let asaasId = asaasIdSalvo;
            if (!asaasId) {
                const resBusca = await fetch('/api/asaas?endpoint=customers&email=' + encodeURIComponent(email));
                const dadosBusca = await resBusca.json();
                if (dadosBusca.data?.length > 0) {
                    asaasId = dadosBusca.data[0].id;
                    const cpfNoAsaas = (dadosBusca.data[0].cpfCnpj || '').replace(/\D/g,'');
                    if (!cpfNoAsaas) {
                        await fetch('/api/asaas?endpoint=customers/' + asaasId, {
                            method: 'PUT', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ name: nome, email, cpfCnpj: cpfAluno })
                        });
                    }
                } else {
                    const resCriar = await fetch('/api/asaas?endpoint=customers', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: nome, email, cpfCnpj: cpfAluno })
                    });
                    const criado = await resCriar.json();
                    if (!criado.id) throw new Error(criado.errors?.[0]?.description || 'Erro ao criar cliente.');
                    asaasId = criado.id;
                }
                await db.collection('alunos').doc(alunoId).update({ asaasId });
            }

            // 2. Cria assinatura recorrente no Asaas
            const resAssin = await fetch('/api/asaas?endpoint=subscriptions', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer:    asaasId,
                    billingType: tipo,
                    value:       valor,
                    nextDueDate: vencimento,
                    cycle:       ciclo,
                    description: label + ' — Gaditas Academy'
                })
            });
            const assin = await resAssin.json();
            if (!assin.id) throw new Error(assin.errors?.[0]?.description || 'Erro ao criar assinatura.');

            // 3. Salva no Firestore do aluno
            await db.collection('alunos').doc(alunoId).update({
                plano:           planoKey,
                planoLabel:      label,
                planoValor:      valor,
                asaasId:         asaasId,
                subscriptionId:  assin.id,
            });

            const valorFmt = valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const vencFmt  = vencimento.split('-').reverse().join('/');

            resultado.innerHTML = `
                <div style="background:#064e3b;border:1px solid #10b981;border-radius:12px;padding:14px;margin-top:4px;">
                    <div style="font-size:0.7rem;font-weight:800;color:#10b981;margin-bottom:10px;">✅ PLANO CRIADO COM SUCESSO!</div>
                    <div style="font-size:0.85rem;font-weight:800;color:white;margin-bottom:4px;">${nome.toUpperCase()}</div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">
                        <span style="color:#94a3b8;">${i18n.t('adm_plan_lbl_short')}</span><strong style="color:#10b981;">${label}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">
                        <span style="color:#94a3b8;">${i18n.t('adm_monthly_value_short')}</span><strong style="color:#10b981;">${valorFmt}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">
                        <span style="color:#94a3b8;">1º vencimento:</span><span style="color:#e2e8f0;">${vencFmt}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:12px;">
                        <span style="color:#94a3b8;">Recorrência:</span><span style="color:#e2e8f0;">${ciclo}</span>
                    </div>
                    <div style="font-size:0.6rem;color:#6ee7b7;padding-top:8px;border-top:1px solid #10b98133;">
                        Assinatura Asaas: ${assin.id}<br>
                        O aluno já pode pagar via link gerado automaticamente pelo Asaas.
                    </div>
                </div>`;

            this._limparAlunoPlano();
        } catch(e) {
            if (resultado) resultado.innerHTML = `<div style="background:#1c0a00;border:1px solid #f43f5e;border-radius:8px;padding:12px;font-size:0.8rem;color:#f43f5e;font-weight:700;">❌ ${e.message}</div>`;
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-file-contract"></i> CRIAR PLANO E GERAR 1ª COBRANÇA'; }
        }
    },

    // ── RESUMO FINANCEIRO DO MÊS ─────────────────────────────
    async carregarResumoMensal() {
        const container = document.getElementById('painel-resumo-mensal');
        if (!container) return;
        container.innerHTML = `<div style="text-align:center; padding:12px; color:#64748b; font-size:0.75rem;"><i class="fas fa-spinner fa-spin"></i> ${i18n.t('adm_fin_calculating')}</div>`;

        try {
            const agora = new Date();
            const anoMes = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`;
            const locale = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[i18n._lang] || 'pt-BR';
            const mesNome = agora.toLocaleDateString(locale, { month: 'long', year: 'numeric' });

            const [resRecebidos, resOverdue] = await Promise.all([
                fetch(`/api/asaas?endpoint=payments&status=RECEIVED&limit=200`),
                fetch(`/api/asaas?endpoint=payments&status=OVERDUE&limit=200`)
            ]);

            const recebidos = await resRecebidos.json();
            const overdue   = await resOverdue.json();

            // Filtra recebidos no mês atual pela paymentDate ou dueDate
            const pagosEsteMes = (recebidos.data || []).filter(p =>
                (p.paymentDate || p.dueDate || '').startsWith(anoMes)
            );

            const totalRecebido = pagosEsteMes.reduce((s, p) => s + p.value, 0);
            const totalOverdue  = (overdue.data  || []).reduce((s, p) => s + p.value, 0);
            const totalGeral    = totalRecebido + totalOverdue;
            const pct           = totalGeral > 0 ? Math.round((totalRecebido / totalGeral) * 100) : 100;
            const corPct        = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#f43f5e';

            container.innerHTML = `
                <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px;">
                    <div style="font-size:0.65rem; font-weight:800; color:#94a3b8; margin-bottom:10px; letter-spacing:0.5px;">
                        📊 ${i18n.t('adm_fin_summary')} — ${mesNome.toUpperCase()}
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-bottom:10px;">
                        <div style="background:#064e3b22; border:1px solid #10b98133; border-radius:8px; padding:10px; text-align:center;">
                            <span style="font-size:0.5rem; color:#34d399; font-weight:800; display:block; margin-bottom:3px;">✅ ${i18n.t('adm_fin_received')}</span>
                            <span style="font-size:0.75rem; font-weight:900; color:#10b981;">${totalRecebido.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</span>
                            <span style="font-size:0.5rem; color:#64748b; display:block;">${pagosEsteMes.length} ${i18n.t('adm_fin_payments')}</span>
                        </div>
                        <div style="background:#4c051922; border:1px solid #f43f5e33; border-radius:8px; padding:10px; text-align:center;">
                            <span style="font-size:0.5rem; color:#f43f5e; font-weight:800; display:block; margin-bottom:3px;">⚠️ ${i18n.t('adm_fin_overdue')}</span>
                            <span style="font-size:0.75rem; font-weight:900; color:#f43f5e;">${totalOverdue.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</span>
                            <span style="font-size:0.5rem; color:#64748b; display:block;">${(overdue.data||[]).length} ${i18n.t('adm_fin_invoices')}</span>
                        </div>
                        <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:10px; text-align:center;">
                            <span style="font-size:0.5rem; color:#94a3b8; font-weight:800; display:block; margin-bottom:3px;">📈 ${i18n.t('adm_fin_compliance')}</span>
                            <span style="font-size:1.2rem; font-weight:900; color:${corPct};">${pct}%</span>
                        </div>
                    </div>
                    <div style="background:#1e293b; border-radius:6px; height:7px; overflow:hidden;">
                        <div style="height:100%; width:${pct}%; background:${corPct}; border-radius:6px;"></div>
                    </div>
                </div>`;
        } catch(e) {
            const container = document.getElementById('painel-resumo-mensal');
            if (container) container.innerHTML = `<div style="color:#f43f5e; text-align:center; font-size:0.75rem; padding:8px;">Erro no resumo: ${e.message}</div>`;
        }
    },

    // ── CANCELAR ASSINATURA PELO ADMIN ────────────────────────
    async cancelarAssinaturaAdmin(subscriptionId, nomeAluno) {
        if (!confirm(`Cancelar assinatura recorrente de ${nomeAluno}?\n\nO Asaas para de cobrar automaticamente. As faturas já existentes não são removidas.`)) return;
        try {
            const r = await fetch(`/api/asaas?endpoint=subscriptions/${encodeURIComponent(subscriptionId)}`, { method: 'DELETE' });
            const d = await r.json();
            if (d.deleted === true || d.id) {
                alert(`✅ Assinatura de ${nomeAluno} cancelada com sucesso.`);
            } else {
                throw new Error(d.errors?.[0]?.description || JSON.stringify(d));
            }
        } catch(e) {
            alert('❌ Erro ao cancelar assinatura: ' + e.message);
        }
    },

    async buscarInadimplentes() {
        const loading = document.getElementById('adm-financeiro-loading');
        const conteudo = document.getElementById('adm-financeiro-conteudo');
        
        // Timeout de 15 segundos
        const timeoutId = setTimeout(() => {
            if (loading) loading.classList.add('hidden');
            if (conteudo) {
                conteudo.classList.remove('hidden');
                conteudo.innerHTML = `<p style="color:#f43f5e; text-align:center; margin-bottom:10px;">⏱️ ${i18n.t('adm_fin_error_timeout')}</p>
                <button onclick="GaditasPainelAdm.buscarInadimplentes()" style="width:100%; padding:10px; background:#3b82f6; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer;">${i18n.t('adm_fin_retry')}</button>`;
            }
        }, 15000);
        
        try {
            const resp = await fetch(`/api/asaas?endpoint=payments&status=OVERDUE&limit=100`);
            clearTimeout(timeoutId);

            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

            const dados = await resp.json();
            if (dados.errors) throw new Error(dados.errors[0]?.description || 'Erro Asaas');

            if (loading) loading.classList.add('hidden');
            if (conteudo) conteudo.classList.remove('hidden');

            if (!dados.data || dados.data.length === 0) {
                conteudo.innerHTML = `
                    <div style="text-align:center; padding:20px; background:#064e3b; border:1px solid #10b981; border-radius:12px;">
                        <i class="fas fa-check-circle" style="color:#10b981; font-size:2rem; display:block; margin-bottom:8px;"></i>
                        <h4 style="margin:0; color:#fff; font-size:0.95rem;">${i18n.t('adm_fin_no_overdue')}</h4>
                        <p style="color:#94a3b8; font-size:0.75rem; margin:4px 0 0 0;">${i18n.t('adm_fin_all_ok')}</p>
                    </div>`;
                return;
            }

            // Agrupa por cliente
            const porCliente = {};
            const dataHoje = new Date();
            dataHoje.setHours(0, 0, 0, 0);

            dados.data.forEach(fatura => {
                const clienteId = fatura.customer;
                if (!porCliente[clienteId]) {
                    porCliente[clienteId] = {
                        asaasId: clienteId,
                        nome: fatura.customerName || '',
                        email: fatura.customerEmail || '',
                        faturas: []
                    };
                }

                const vencimento = new Date(fatura.dueDate + 'T00:00:00');
                vencimento.setHours(0, 0, 0, 0);
                const diasAtraso = Math.floor((dataHoje - vencimento) / (1000 * 60 * 60 * 24));

                porCliente[clienteId].faturas.push({
                    id: fatura.id,
                    valor: fatura.value,
                    vencimento: fatura.dueDate.split('-').reverse().join('/'),
                    diasAtraso,
                    link: fatura.invoiceUrl || fatura.bankSlipUrl || '',
                    desc: fatura.description || 'Mensalidade'
                });
            });

            // Busca nome/email/telefone dos clientes no Asaas
            await Promise.all(Object.keys(porCliente).map(async (id) => {
                try {
                    const rc = await fetch(`/api/asaas?endpoint=customers/${encodeURIComponent(id)}`);
                    const dc = await rc.json();
                    if (dc.name) porCliente[id].nome  = dc.name;
                    if (dc.email) porCliente[id].email = dc.email;
                    porCliente[id].telefone = (dc.mobilePhone || dc.phone || '').replace(/\D/g,'');
                } catch (_) {
                    if (!porCliente[id].nome) porCliente[id].nome = 'Nome não encontrado';
                }
            }));

            // Calcula totais
            const clientes = Object.values(porCliente);
            const totalAlunos = clientes.length;
            const totalValor = dados.data.reduce((s, f) => s + f.value, 0);
            const bloqueados = clientes.filter(c => c.faturas.some(f => f.diasAtraso > 5)).length;

            // Resumo geral
            let html = `
                <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-bottom:16px;">
                    <div style="background:#0f172a; border:1px solid #334155; border-radius:10px; padding:12px; text-align:center;">
                        <span style="font-size:0.55rem; color:#94a3b8; font-weight:800; display:block;">${i18n.t('adm_fin_inadimplentes')}</span>
                        <span style="font-size:1.4rem; font-weight:900; color:#f43f5e;">${totalAlunos}</span>
                    </div>
                    <div style="background:#0f172a; border:1px solid #334155; border-radius:10px; padding:12px; text-align:center;">
                        <span style="font-size:0.55rem; color:#94a3b8; font-weight:800; display:block;">${i18n.t('adm_fin_blocked')}</span>
                        <span style="font-size:1.4rem; font-weight:900; color:#f59e0b;">${bloqueados}</span>
                    </div>
                    <div style="background:#0f172a; border:1px solid #334155; border-radius:10px; padding:12px; text-align:center;">
                        <span style="font-size:0.55rem; color:#94a3b8; font-weight:800; display:block;">${i18n.t('adm_fin_total')}</span>
                        <span style="font-size:0.85rem; font-weight:900; color:#10b981;">${totalValor.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</span>
                    </div>
                </div>

                <button onclick="GaditasPainelAdm.buscarInadimplentes()" style="width:100%; background:#1e293b; border:1px solid #334155; color:#94a3b8; padding:10px; border-radius:8px; font-size:0.75rem; font-weight:700; cursor:pointer; margin-bottom:16px;">
                    <i class="fas fa-sync-alt"></i> ${i18n.t('adm_fin_refresh')}
                </button>

                <div id="adm-lista-inadimplentes">
            `;

            // Lista de alunos ordenada por maior atraso
            clientes
                .sort((a, b) => Math.max(...b.faturas.map(f => f.diasAtraso)) - Math.max(...a.faturas.map(f => f.diasAtraso)))
                .forEach(cliente => {
                    const maiorAtraso = Math.max(...cliente.faturas.map(f => f.diasAtraso));
                    const totalDevido = cliente.faturas.reduce((s, f) => s + f.valor, 0);
                    const bloqueado = maiorAtraso > 5;
                    const corBorda = bloqueado ? '#f43f5e' : '#f59e0b';
                    const corTag   = corBorda;
                    const _daysLabel = {'pt':'dias','en':'days','es':'días'}[i18n._lang]||'dias';
                    const tagTexto = bloqueado ? `🔒 ${i18n.t('adm_fin_blocked_tag')} (${maiorAtraso} ${_daysLabel})` : `⚠️ ${maiorAtraso} ${i18n.t('adm_fin_days_overdue')}`;
                    
                    const faturasHtml = cliente.faturas.map(f => `
                        <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:8px 10px; border-radius:8px; margin-top:6px; gap:6px;">
                            <span style="font-size:0.7rem; color:#94a3b8; flex:1;">${i18n.t('adm_fin_due')} ${f.vencimento}</span>
                            <span style="font-size:0.75rem; font-weight:700; color:#fff;">${f.valor.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</span>
                            <span style="font-size:0.6rem; color:#f43f5e; font-weight:700; min-width:28px; text-align:right;">${f.diasAtraso}d</span>
                            <button onclick="GaditasPainelAdm.cancelarFatura('${f.id}')" title="Cancelar fatura no Asaas" style="background:#1e293b; border:1px solid #f43f5e; color:#f43f5e; border-radius:6px; padding:3px 7px; font-size:0.65rem; cursor:pointer; line-height:1;">🗑️</button>
                        </div>`).join('');
                    
                    // Monta JSON seguro para passar via onclick
                    const clienteJson = JSON.stringify({ nome: cliente.nome, email: cliente.email, asaasId: cliente.asaasId, telefone: cliente.telefone || '', faturas: cliente.faturas }).replace(/'/g,'&apos;');

                    html += `
                        <div style="background:#1a0a00; border:1px solid ${corBorda}; border-radius:12px; padding:14px; margin-bottom:12px;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                                <div style="flex:1; min-width:0;">
                                    <span style="font-size:0.65rem; font-weight:800; color:${corTag}; display:block;">${tagTexto}</span>
                                    <span style="font-size:0.9rem; font-weight:800; color:#fff; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${cliente.nome.toUpperCase()}</span>
                                    <span style="font-size:0.65rem; color:#64748b; display:block;">${cliente.email}</span>
                                </div>
                                <div style="text-align:right; flex-shrink:0; margin-left:10px;">
                                    <span style="font-size:0.55rem; color:#94a3b8; display:block;">${i18n.t('adm_fin_total_owed')}</span>
                                    <span style="font-size:1rem; font-weight:900; color:${corTag};">${totalDevido.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</span>
                                </div>
                            </div>
                            ${faturasHtml}
                            <button onclick="GaditasPainelAdm._enviarInadWpp('${cliente.asaasId}','${cliente.nome.replace(/'/g,"\\'")}','${(cliente.telefone||'').replace(/'/g,"\\'")}')"
                                style="width:100%; margin-top:10px; padding:10px; background:#25d366; border:none; color:#000; border-radius:8px; font-weight:800; cursor:pointer; font-size:0.78rem; letter-spacing:0.3px;">
                                <i class="fab fa-whatsapp"></i> ${i18n.t('adm_fin_send_wpp')}
                            </button>
                        </div>`;
                });
            
            html += `</div>`;
            conteudo.innerHTML = html;
            
        } catch (e) {
            clearTimeout(timeoutId);
            if (loading) loading.classList.add('hidden');
            if (conteudo) {
                conteudo.classList.remove('hidden');
                conteudo.innerHTML = `
                    <p style="color:#f43f5e; text-align:center; font-size:0.85rem; margin-bottom:10px;">❌ Erro: ${e.message}</p>
                    <button onclick="GaditasPainelAdm.buscarInadimplentes()" style="width:100%; padding:10px; background:#3b82f6; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer;">${i18n.t('adm_fin_retry')}</button>`;
            }
        }
    },

    // ── ENVIAR INADIMPLÊNCIA VIA WHATSAPP ───────────────────────
    async _enviarInadWpp(asaasId, nome, telefoneAsaas) {
        // Telefone: usa o do Asaas, ou pede manualmente
        let tel = (telefoneAsaas || '').replace(/\D/g,'');

        if (!tel || tel.length < 10) {
            // Tenta buscar no Firestore do app
            try {
                const snap = await db.collection('alunos').where('asaasId','==',asaasId).limit(1).get();
                if (!snap.empty) tel = (snap.docs[0].data().telefone || '').replace(/\D/g,'');
            } catch(e) {}
        }

        if (!tel || tel.length < 10) {
            const digitado = prompt(`📱 WhatsApp de ${nome}\n\nInforme o número (com DDD, só números):`);
            if (!digitado) return;
            tel = digitado.replace(/\D/g,'');
            if (tel.length < 10) { alert('Número inválido.'); return; }
        }

        // Busca cobranças VENCIDAS
        let linhasFaturas = '';
        let totalDevido = 0;
        try {
            const hoje = new Date(); hoje.setHours(0,0,0,0);

            const resOver = await fetch(`/api/asaas?endpoint=payments&customer=${asaasId}&status=OVERDUE&limit=20`);
            const dataOver = await resOver.json();

            const vencidas = (dataOver.data || [])
                .sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate)); // mais antiga primeiro

            vencidas.forEach(p => {
                const valor = p.value.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
                const venc  = p.dueDate.split('-').reverse().join('/');
                const link  = p.invoiceUrl || p.bankSlipUrl || '';
                const diasAtr = Math.floor((hoje - new Date(p.dueDate+'T00:00:00')) / 86400000);
                totalDevido += p.value;
                linhasFaturas += `\n📋 ${p.description || 'Mensalidade'} *(venceu há ${diasAtr} dias)*\n💰 ${valor} · Venceu em ${venc}${link ? '\n🔗 ' + link : ''}\n`;
            });
        } catch(e) {
            alert('Erro ao buscar cobranças: ' + e.message); return;
        }

        if (!linhasFaturas) { alert('Nenhuma cobrança VENCIDA encontrada. As cobranças futuras não são enviadas.'); return; }

        const totalFmt = totalDevido.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
        const msg = `Olá *${nome}*! 👋\n\nAqui é a *Gaditas Academy*.\n\nIdentificamos que você possui mensalidade(s) *VENCIDA(S)* totalizando *${totalFmt}*.\n\nPor favor, regularize para continuar treinando:\n${linhasFaturas}\n⚠️ Após 3 dias de atraso o acesso ao check-in é bloqueado.\n\nQualquer dúvida, fale conosco. OSS! 🥋`;

        window.open(`https://wa.me/55${tel}?text=${encodeURIComponent(msg)}`, '_blank');
    },

    // ── CANCELAR FATURA INDIVIDUAL NO ASAAS ─────────────────────
    async cancelarFatura(faturaId) {
        if (!confirm('Excluir esta fatura no Asaas?\n\nEsta ação não pode ser desfeita.')) return;
        try {
            const r = await fetch(`/api/asaas?endpoint=payments/${encodeURIComponent(faturaId)}`, {
                method: 'DELETE'
            });
            const d = await r.json();
            if (d.deleted === true || d.success === true) {
                alert('✅ Fatura excluída com sucesso!');
                await this.buscarInadimplentes();
            } else {
                throw new Error(d.errors?.[0]?.description || JSON.stringify(d));
            }
        } catch (e) {
            alert('❌ Erro ao excluir fatura: ' + e.message);
        }
    },

    async migrarAssinaturasParaPix() {
        const btn = document.getElementById('btn-migrar-pix');
        const res = document.getElementById('migrar-pix-resultado');
        if (btn) { btn.disabled = true; btn.innerText = '⏳ Migrando...'; }
        if (res) res.innerHTML = '<small style="color:#94a3b8;">⏳ Buscando assinaturas ativas no Asaas...</small>';

        try {
            // Busca todas as assinaturas ativas (até 100)
            let offset = 0; const limit = 100;
            let todasAssinaturas = [];
            while (true) {
                const r = await fetch(`/api/asaas?endpoint=subscriptions&status=ACTIVE&limit=${limit}&offset=${offset}`);
                const d = await r.json();
                if (!d.data || d.data.length === 0) break;
                todasAssinaturas = todasAssinaturas.concat(d.data);
                if (d.data.length < limit) break;
                offset += limit;
            }

            const paraAtualizar = todasAssinaturas.filter(s => s.billingType === 'UNDEFINED');
            if (paraAtualizar.length === 0) {
                if (res) res.innerHTML = '<div style="background:#064e3b; border:1px solid #10b981; border-radius:8px; padding:10px; font-size:0.75rem; color:#34d399;">✅ Todas as assinaturas já estão configuradas corretamente.</div>';
                if (btn) { btn.disabled = false; btn.innerHTML = '⚡ MIGRAR ASSINATURAS PARA PIX AGORA'; }
                return;
            }

            if (res) res.innerHTML = `<small style="color:#94a3b8;">⏳ Atualizando ${paraAtualizar.length} assinatura(s)...</small>`;

            let ok = 0; let erros = [];
            for (const assin of paraAtualizar) {
                try {
                    const upd = await fetch(`/api/asaas?endpoint=subscriptions/${assin.id}`, {
                        method: 'POST', // Asaas usa POST para update de subscription
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ billingType: 'PIX' })
                    });
                    const d = await upd.json();
                    if (d.id) ok++;
                    else erros.push(`${assin.id}: ${d.errors?.[0]?.description || JSON.stringify(d)}`);
                } catch(e) { erros.push(`${assin.id}: ${e.message}`); }
            }

            let html = `<div style="background:#064e3b; border:1px solid #10b981; border-radius:8px; padding:10px; margin-bottom:6px; font-size:0.75rem; color:#34d399;">✅ ${ok} de ${paraAtualizar.length} assinatura(s) migrada(s) para PIX.</div>`;
            if (erros.length > 0) html += `<div style="background:#4c0519; border:1px solid #f43f5e; border-radius:8px; padding:10px; font-size:0.65rem; color:#fda4af;">⚠️ ${erros.length} erro(s):<br>${erros.join('<br>')}</div>`;
            if (res) res.innerHTML = html;

        } catch(e) {
            if (res) res.innerHTML = `<div style="background:#4c0519; border:1px solid #f43f5e; border-radius:8px; padding:10px; font-size:0.75rem; color:#f43f5e;">❌ Erro: ${e.message}</div>`;
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '⚡ MIGRAR ASSINATURAS PARA PIX AGORA'; }
        }
    },

    // ── NOTA FISCAL AUTOMÁTICA: copia a configuração de uma assinatura já pronta para as demais ──
    async ativarNotasAutomaticas() {
        const btn = document.getElementById('btn-nf-auto');
        const res = document.getElementById('nf-auto-resultado');
        const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
        const aviso = t => { if (res) res.innerHTML = `<small style="color:#94a3b8;">${t}</small>`; };
        const api = async (rota, opcoes) => {
            const r = await fetch(`/api/asaas?endpoint=${rota}`, opcoes);
            const d = await r.json().catch(() => ({}));
            return { status: r.status, ok: r.ok, d, erro: d.errors?.[0]?.description || d.error || `erro ${r.status}` };
        };
        const nomes = {};
        const nomeDe = async id => nomes[id] || (nomes[id] = (await api(`customers/${id}`)).d.name || id);
        if (btn) btn.disabled = true;

        try {
            aviso('⏳ Buscando assinaturas ativas...');
            const assinaturas = [];
            for (let offset = 0; ; offset += 100) {
                const r = await api(`subscriptions&status=ACTIVE&limit=100&offset=${offset}`);
                if (!r.ok) throw new Error(r.erro);
                assinaturas.push(...(r.d.data || []));
                if (!r.d.hasMore) break;
            }

            const prontas = [], faltam = [], falhas = [];
            for (let i = 0; i < assinaturas.length; i++) {
                aviso(`⏳ Verificando notas: ${i + 1} de ${assinaturas.length}...`);
                const s = assinaturas[i];
                const r = await api(`subscriptions/${s.id}/invoiceSettings`);
                if (r.ok) prontas.push({ s, cfg: r.d });
                else if (r.status === 404) faltam.push(s);
                else falhas.push({ s, erro: r.erro });
            }

            if (!prontas.length) { aviso('⚠️ Nenhuma assinatura está configurada. Configure um cliente no Asaas e toque no botão de novo.'); return; }
            if (!faltam.length) { aviso(`✅ Nada a fazer: ${prontas.length} já configurada(s)${falhas.length ? `, ${falhas.length} não puderam ser verificadas` : ''}.`); return; }

            // Modelos diferentes entre si: o admin escolhe qual copiar
            const modelos = new Map();
            prontas.forEach(p => {
                const corpo = this._corpoNota(p.cfg);
                const chave = JSON.stringify(corpo);
                if (!modelos.has(chave)) modelos.set(chave, { corpo, s: p.s, qtd: 0 });
                modelos.get(chave).qtd++;
            });
            const lista = [...modelos.values()].sort((a, b) => b.qtd - a.qtd);
            let modelo = lista[0];
            if (lista.length > 1) {
                const linhas = [];
                for (let i = 0; i < lista.length; i++) {
                    const m = lista[i];
                    linhas.push(`${i + 1}. ${await nomeDe(m.s.customer)} — ${m.corpo.municipalServiceName || m.corpo.municipalServiceCode || 'serviço'}, ISS ${m.corpo.taxes?.iss}% (${m.qtd} assinatura(s))`);
                }
                const n = parseInt(prompt(`Há configurações diferentes. Qual copiar?\n\n${linhas.join('\n')}`, '1'));
                modelo = lista[n - 1];
                if (!modelo) { aviso('Cancelado. Nada foi alterado.'); return; }
            }

            const c = modelo.corpo;
            const quando = {
                ON_PAYMENT_CONFIRMATION: 'quando o pagamento for confirmado',
                ON_PAYMENT_DUE_DATE: 'no vencimento',
                BEFORE_PAYMENT_DUE_DATE: `${c.daysBeforeDueDate} dias antes do vencimento`,
                ON_DUE_DATE_MONTH: 'no 1º dia do mês do vencimento',
                ON_NEXT_MONTH: 'no 1º dia do mês seguinte'
            }[c.effectiveDatePeriod] || c.effectiveDatePeriod;

            const ok = confirm(
                `MODELO: ${await nomeDe(modelo.s.customer)}\n` +
                `Serviço: ${c.municipalServiceName || c.municipalServiceCode || c.municipalServiceId}\n` +
                `ISS: ${c.taxes?.iss}%${c.taxes?.retainIss ? ' (retido)' : ''}\n` +
                `Emissão: ${quando}\n\n` +
                `Já configuradas: ${prontas.length}\n` +
                `Vão receber esta configuração: ${faltam.length}\n\nAtivar agora?`);
            if (!ok) { aviso('Cancelado. Nada foi alterado.'); return; }

            let feitas = 0;
            for (let i = 0; i < faltam.length; i++) {
                aviso(`⏳ Ativando: ${i + 1} de ${faltam.length}...`);
                const s = faltam[i];
                const r = await api(`subscriptions/${s.id}/invoiceSettings`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c)
                });
                if (r.ok) feitas++;
                else {
                    falhas.push({ s, erro: r.erro });
                    // Cadastro do cliente com problema (endereço, CEP, CPF): pula e segue para o próximo.
                    // Outro erro antes de qualquer sucesso costuma ser do modelo ou da conta: não insiste nas demais
                    if (!feitas && !/cliente|endere[cç]o|\bcep\b|\bcpf\b/i.test(r.erro)) break;
                }
            }

            let html = `<div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;font-size:0.75rem;color:#34d399;">✅ Nota automática ativada em ${feitas} de ${faltam.length} assinatura(s).</div>`;
            if (falhas.length) {
                const linhas = [];
                for (const f of falhas) linhas.push(`${esc(await nomeDe(f.s.customer))}: ${esc(f.erro)}`);
                html += `<div style="background:#4c0519;border:1px solid #f43f5e;border-radius:8px;padding:10px;margin-top:6px;font-size:0.65rem;color:#fda4af;">⚠️ Com erro:<br>${linhas.join('<br>')}</div>`;
            }
            if (res) res.innerHTML = html;
        } catch (e) {
            aviso(`❌ Erro: ${esc(e.message)}`);
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    // Converte a resposta da consulta no formato que o Asaas aceita na gravação
    _corpoNota(cfg) {
        const limpo = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
        const taxes = { ...(cfg.taxes || {}) };
        ['pisCofinsRetentionType', 'stateIbs', 'stateIbsValue', 'municipalIbs', 'municipalIbsValue', 'cbs', 'cbsValue'].forEach(k => delete taxes[k]);
        const periodo = cfg.effectiveDatePeriod || cfg.invoiceCreationPeriod;
        return limpo({
            municipalServiceId: cfg.municipalServiceId,
            municipalServiceCode: cfg.municipalServiceId ? null : cfg.municipalServiceCode,
            municipalServiceName: cfg.municipalServiceName,
            effectiveDatePeriod: periodo,
            daysBeforeDueDate: periodo === 'BEFORE_PAYMENT_DUE_DATE' ? cfg.daysBeforeDueDate : null,
            receivedOnly: cfg.receivedOnly,
            deductions: cfg.deductions,
            observations: cfg.observations,
            taxes: limpo(taxes)
        });
    },

    // ── CADASTROS COM ENDEREÇO PENDENTE: envia link para o próprio aluno completar ──
    _pendentes: [],

    async listarCadastrosPendentes() {
        const btn = document.getElementById('btn-cad-pend');
        const res = document.getElementById('cad-pend-resultado');
        const aviso = t => { if (res) res.innerHTML = `<small style="color:#94a3b8;">${t}</small>`; };
        const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
        const paginas = async rota => {
            const tudo = [];
            for (let offset = 0; ; offset += 100) {
                const r = await fetch(`/api/asaas?endpoint=${rota}&limit=100&offset=${offset}`);
                const d = await r.json();
                if (!r.ok) throw new Error(d.errors?.[0]?.description || d.error || `erro ${r.status}`);
                tudo.push(...(d.data || []));
                if (!d.hasMore) return tudo;
            }
        };
        if (btn) btn.disabled = true;
        try {
            aviso('⏳ Verificando os cadastros...');
            const [assinaturas, clientes, snapAlunos, snapPedidos] = await Promise.all([
                paginas('subscriptions&status=ACTIVE'), paginas('customers'),
                db.collection('alunos').get(), db.collection('atualizacao_cadastro').get()
            ]);
            const comAssinatura = new Set(assinaturas.map(s => s.customer));
            const alunos = snapAlunos.docs.map(d => ({ id: d.id, ...d.data() }));
            const pedidos = {};
            snapPedidos.docs.forEach(d => { pedidos[d.data().asaasId] = { token: d.id, ...d.data() }; });

            const ceps = {};
            const cepInvalido = async valor => {
                const cep = String(valor || '').replace(/\D/g, '');
                if (cep.length !== 8) return true;
                if (!(cep in ceps)) {
                    try { ceps[cep] = !!(await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json()).erro; }
                    catch (e) { ceps[cep] = false; } // sem resposta da consulta: não acusa
                }
                return ceps[cep];
            };

            const lista = [];
            for (const c of clientes.filter(c => comAssinatura.has(c.id))) {
                const faltas = [];
                if (!c.address || !c.addressNumber || !c.province) faltas.push('🏠 Endereço incompleto');
                if (await cepInvalido(c.postalCode)) faltas.push('📍 CEP inválido');
                const pedido = pedidos[c.id];
                if (!faltas.length && !pedido?.concluidoEm) continue;
                const email = (c.email || '').trim().toLowerCase();
                const aluno = alunos.find(a => a.asaasId === c.id)
                    || alunos.find(a => email && (a.email || '').trim().toLowerCase() === email && (a.nome || '').trim().toLowerCase() === (c.name || '').trim().toLowerCase())
                    || alunos.find(a => email && (a.email || '').trim().toLowerCase() === email);
                lista.push({
                    asaasId: c.id, nome: c.name, faltas, pedido,
                    alunoId: aluno?.id || '',
                    telefone: String(c.mobilePhone || c.phone || aluno?.telefone || '').replace(/\D/g, '')
                });
            }
            lista.sort((a, b) => a.faltas.length === 0 ? 1 : b.faltas.length === 0 ? -1 : a.nome.localeCompare(b.nome));
            this._pendentes = lista;

            const abertos = lista.filter(p => p.faltas.length).length;
            res.innerHTML = `<div style="font-size:0.72rem;color:#fbbf24;font-weight:800;margin-bottom:8px;">${abertos} cadastro(s) pendente(s)</div>` + lista.map((p, i) => {
                const feito = !p.faltas.length;
                const situacao = feito ? '✅ Atualizado pelo aluno' : p.faltas.join(' · ');
                const marca = !feito && p.pedido ? this._marcaEnvio(p.pedido) : '';
                return `<button id="cad-pend-${i}" ${feito ? 'disabled' : `onclick="GaditasPainelAdm.enviarLinkCadastro(${i})"`} style="display:block;width:100%;text-align:left;margin-bottom:6px;padding:10px;background:${marca ? '#172554' : '#0f172a'};border:1px solid ${feito ? '#10b98155' : marca ? '#3b82f6' : '#334155'};border-radius:8px;cursor:${feito ? 'default' : 'pointer'};">
                    <span style="display:block;color:#e2e8f0;font-size:0.78rem;font-weight:700;">${esc(p.nome)}</span>
                    <span style="display:block;color:${feito ? '#34d399' : '#94a3b8'};font-size:0.62rem;">${situacao}</span><span class="cad-marca" style="display:block;color:#60a5fa;font-size:0.65rem;font-weight:800;">${marca}</span></button>`;
            }).join('');
        } catch (e) {
            aviso(`❌ Erro: ${esc(e.message)}`);
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    _marcaEnvio(pedido) {
        const quando = new Date(pedido.enviadoEm || pedido.criadoEm);
        return `📤 Enviado em ${quando.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    },

    async enviarLinkCadastro(i) {
        const p = this._pendentes[i];
        if (!p) return;
        if (p.telefone.length < 10) return alert(`${p.nome} está sem telefone no cadastro.`);
        // Abre a janela já no clique, senão o navegador bloqueia
        const janela = window.open('', '_blank');
        try {
            if (!p.pedido || p.pedido.concluidoEm) {
                const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
                const dados = { asaasId: p.asaasId, alunoId: p.alunoId, nome: p.nome, criadoEm: Date.now() };
                await db.collection('atualizacao_cadastro').doc(token).set(dados);
                p.pedido = { token, ...dados };
            }
            const link = `${location.origin}/atualizar-cadastro.html?t=${p.pedido.token}`;
            const texto = `Olá, ${p.nome.split(' ')[0]}! Aqui é da Gaditas Academy 🦁\n\nSeu endereço no nosso cadastro está incompleto. Toque no link e complete, leva um minuto:\n${link}\n\nOSS!`;
            const fone = p.telefone.length <= 11 ? '55' + p.telefone : p.telefone;
            const url = `https://wa.me/${fone}?text=${encodeURIComponent(texto)}`;
            if (janela) janela.location.href = url; else location.href = url;

            // Marca para o admin saber em quem já tocou
            p.pedido.enviadoEm = Date.now();
            const item = document.getElementById(`cad-pend-${i}`);
            if (item) {
                item.style.background = '#172554';
                item.style.borderColor = '#3b82f6';
                item.querySelector('.cad-marca').textContent = this._marcaEnvio(p.pedido);
            }
            await db.collection('atualizacao_cadastro').doc(p.pedido.token).update({ enviadoEm: p.pedido.enviadoEm });
        } catch (e) {
            janela?.close();
            alert('Erro ao gerar o link: ' + e.message);
        }
    },

    async enviarPushInadimplentes() {
        const btn = document.getElementById('btn-push-inadimp');
        const res = document.getElementById('push-inadimp-resultado');
        if (btn) btn.disabled = true;
        if (res) res.innerHTML = '<small style="color:#94a3b8;">⏳ Buscando alunos com fatura vencida...</small>';

        try {
            const hoje = new Date(); hoje.setHours(0,0,0,0);
            const snap = await db.collection('alunos').get();
            const tokens = [];
            const nomes = [];

            for (const doc of snap.docs) {
                const a = doc.data();
                if (!a.fcmToken || !a.email) continue;
                // Verifica se tem fatura vencida no Asaas
                try {
                    const asaasUrl = window._asaasBaseUrl || '/api/asaas';
                    const resp = await fetch(`${asaasUrl}?endpoint=customers&email=${encodeURIComponent(a.email)}`);
                    const dados = await resp.json();
                    if (!dados.data || dados.data.length === 0) continue;
                    const customerId = dados.data[0].id;
                    const faturas = await fetch(`${asaasUrl}?endpoint=payments&customer=${customerId}&status=OVERDUE&limit=5`);
                    const fatDados = await faturas.json();
                    if (!fatDados.data || fatDados.data.length === 0) continue;
                    // Verifica se tem pelo menos 1 dia de atraso
                    const temAtraso = fatDados.data.some(f => {
                        const venc = new Date(f.dueDate + 'T00:00:00'); venc.setHours(0,0,0,0);
                        return Math.floor((hoje - venc) / 86400000) >= 1;
                    });
                    if (temAtraso) { tokens.push(a.fcmToken); nomes.push(a.nome || a.email); }
                } catch(e) { /* pula este aluno */ }
            }

            if (tokens.length === 0) {
                if (res) res.innerHTML = '<small style="color:#10b981;">✅ Nenhum inadimplente com token FCM encontrado.</small>';
                return;
            }

            if (res) res.innerHTML = `<small style="color:#94a3b8;">📤 Enviando para ${tokens.length} aluno(s)...</small>`;

            const r = await fetch('/api/push-comunicado', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tokens,
                    title: '⚠️ Fatura em atraso — Gaditas Academy',
                    body: 'Você tem uma mensalidade vencida. Acesse o app para regularizar e continuar treinando. OSS!'
                })
            });
            const rDados = await r.json();
            if (res) res.innerHTML = `<small style="color:#10b981;">✅ ${i18n.t('adm_push_sent')} ${rDados.sucesso || tokens.length} ${i18n.t('adm_students_lbl')}<br><span style="color:#64748b;">${i18n.t('adm_students_names')} ${nomes.join(', ')}</span></small>`;
        } catch(e) {
            if (res) res.innerHTML = `<small style="color:#f43f5e;">❌ Erro: ${e.message}</small>`;
        } finally {
            if (btn) btn.disabled = false;
        }
    }
};

// Integrado via GaditasFiltros.init()