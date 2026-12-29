/**
 * GADITAS MATRIZ - Extensão Unificada V14: Multi-Faturas Asaas & Suporte a Complemento/Edifício
 * Sincronizado para gerenciar endereço completo com CEP e Complemento (Apt, Bloco, Prédio) no Firebase e Asaas.
 * ORDENAÇÃO: Faturas ordenadas da mais antiga/vencida para a mais nova no topo.
 * SEGURANÇA: Bloqueio automático de check-in para inadimplência superior a 3 dias.
 */

const GaditasFiltros = {
    faixaFiltroAtual: "all",
    asaasUrl: "/api/asaas", 
    cobrancasAbertas: [],
    statusBloqueado: false, // 🆕 Rastreia se o aluno atual está travado por débito

    init() {
        if (typeof ui !== 'undefined' && ui.showTab) {
            const originalShowTab = ui.showTab;
            ui.showTab = function(id) {
                document.querySelectorAll('.nav-item').forEach(btn => {
                    btn.classList.remove('active');
                    btn.style.color = "var(--text-muted)";
                });
                const btnFin = document.getElementById('nav-financeiro');
                
                if (id === 'tab-financeiro') {
                    document.querySelectorAll('.tab-content, .container').forEach(c => {
                        if(c.id !== 'screen-dashboard') c.classList.add('hidden');
                    });

                    if (typeof auth !== 'undefined' && (auth.role === 'admin' || auth.role === 'financeiro') && typeof GaditasPainelAdm !== 'undefined') {
                        // Admin vê painel de inadimplência
                        let tabFin = document.getElementById('tab-financeiro');
                        if (!tabFin) {
                            tabFin = document.createElement('div');
                            tabFin.id = 'tab-financeiro';
                            tabFin.className = 'tab-content';
                            tabFin.style.cssText = 'padding:15px; padding-bottom:120px;';
                            document.getElementById('screen-dashboard').appendChild(tabFin);
                        }
                        tabFin.classList.remove('hidden');
                        if (btnFin) { btnFin.classList.add('active'); btnFin.style.color = "#3b82f6"; }
                        GaditasPainelAdm.carregar();
                    } else {
                        // Aluno vê suas faturas (ou card de dependente)
                        let tabFin = document.getElementById('tab-financeiro');
                        if (!tabFin) tabFin = GaditasFiltros.criarTelaFinanceiraMovel();
                        tabFin.classList.remove('hidden');
                        if (btnFin) { btnFin.classList.add('active'); btnFin.style.color = "#3b82f6"; }

                        // Dependente de plano família — não tem financeiro próprio
                        if (auth.currentUser?.responsavelId) {
                            GaditasFiltros.renderTelaFinanceiroDependente();
                        } else {
                            GaditasFiltros.carregarDadosFinanceirosReal();
                        }
                    }
                } else {
                    const tabFin = document.getElementById('tab-financeiro');
                    if (tabFin) tabFin.classList.add('hidden');
                    originalShowTab.apply(this, arguments);
                    setTimeout(() => {
                        const activeNav = document.querySelector('.nav-item.active');
                        if (activeNav) activeNav.style.color = "#3b82f6";
                    }, 50);
                }
                if (id === 'tab-alunos') GaditasFiltros.injetarElementosVisuais();
            };
        }

        setInterval(() => {
            const wrapper = document.getElementById('wrapper-perfil-proprio');
            if (wrapper && typeof auth !== 'undefined' && auth.currentUser) {
                if (auth.role === 'admin') {
                    wrapper.classList.add('hidden');
                } else {
                    wrapper.classList.remove('hidden');
                }
            }
            GaditasFiltros.injetarBotaoRodapeNativo();
        }, 1000);

        if (typeof academia !== 'undefined') {
            const originalSalvarAluno = academia.salvarAluno;
            academia.salvarAluno = async function() {
                const id = document.getElementById('edit-aluno-id').value;
                const cpfValue = document.getElementById('cpf-aluno') ? document.getElementById('cpf-aluno').value.replace(/\D/g, '') : "";
                const telValue = document.getElementById('telefone-aluno') ? document.getElementById('telefone-aluno').value.replace(/\D/g, '') : "";
                const cepValue = document.getElementById('cep-aluno') ? document.getElementById('cep-aluno').value.replace(/\D/g, '') : "";
                const ruaValue = document.getElementById('rua-aluno') ? document.getElementById('rua-aluno').value.trim() : "";
                const numValue = document.getElementById('numero-aluno') ? document.getElementById('numero-aluno').value.trim() : "";
                const compValue = document.getElementById('complemento-aluno') ? document.getElementById('complemento-aluno').value.trim() : "";
                const baiValue = document.getElementById('bairro-aluno') ? document.getElementById('bairro-aluno').value.trim() : "";
                const cidValue = document.getElementById('cidade-aluno') ? document.getElementById('cidade-aluno').value.trim() : "";
                const estValue = document.getElementById('estado-aluno') ? document.getElementById('estado-aluno').value.trim().toUpperCase() : "";

                const antes = id ? (await db.collection("alunos").doc(id).get().catch(() => null))?.data() : null;
                await originalSalvarAluno.apply(this, arguments);

                const upData = {};
                if (cpfValue) upData.cpf = cpfValue;
                if (telValue) upData.telefone = telValue;
                if (cepValue) upData.cep = cepValue;
                if (ruaValue) upData.rua = ruaValue;
                if (numValue) upData.numero = numValue;
                if (compValue) upData.complemento = compValue;
                if (baiValue) upData.bairro = baiValue;
                if (cidValue) upData.cidade = cidValue;
                if (estValue) upData.estado = estValue;

                if (Object.keys(upData).length > 0) {
                    if (id) {
                        await db.collection("alunos").doc(id).update(upData);
                    }
                }
                if (antes) {
                    const depois = (await db.collection("alunos").doc(id).get()).data();
                    if (GaditasFiltros.enderecoMudou(antes, depois)) alert(await GaditasFiltros.avisoEnderecoAsaas(id));
                }
            };

            const originalEditarAluno = academia.editarAluno;
            academia.editarAluno = async function(id) {
                await originalEditarAluno.apply(this, arguments);
                const campos = ['cpf-aluno', 'telefone-aluno', 'cep-aluno', 'rua-aluno', 'numero-aluno', 'complemento-aluno', 'bairro-aluno', 'cidade-aluno', 'estado-aluno'];
                campos.forEach(c => { if(document.getElementById(c)) document.getElementById(c).value = ""; });

                const doc = await db.collection("alunos").doc(id).get();
                if (doc.exists) {
                    const d = doc.data();
                    if (d.cpf && document.getElementById('cpf-aluno')) document.getElementById('cpf-aluno').value = d.cpf;
                    if (d.telefone && document.getElementById('telefone-aluno')) document.getElementById('telefone-aluno').value = d.telefone;
                    if (d.cep && document.getElementById('cep-aluno')) document.getElementById('cep-aluno').value = d.cep;
                    if (d.rua && document.getElementById('rua-aluno')) document.getElementById('rua-aluno').value = d.rua;
                    if (d.numero && document.getElementById('numero-aluno')) document.getElementById('numero-aluno').value = d.numero;
                    if (d.complemento && document.getElementById('complemento-aluno')) document.getElementById('complemento-aluno').value = d.complemento;
                    if (d.bairro && document.getElementById('bairro-aluno')) document.getElementById('bairro-aluno').value = d.bairro;
                    if (d.cidade && document.getElementById('cidade-aluno')) document.getElementById('cidade-aluno').value = d.cidade;
                    if (d.estado && document.getElementById('estado-aluno')) document.getElementById('estado-aluno').value = d.estado;
                }
            };
        }
    },

    async buscarCEPAdmin(valor) {
        const cep = valor.replace(/\D/g, "");
        if (cep.length !== 8) return;

        try {
            const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const data = await response.json();
            
            if (!data.erro) {
                if (document.getElementById('rua-aluno')) document.getElementById('rua-aluno').value = data.logradouro;
                if (document.getElementById('bairro-aluno')) document.getElementById('bairro-aluno').value = data.bairro;
                if (document.getElementById('cidade-aluno')) document.getElementById('cidade-aluno').value = data.localidade;
                if (document.getElementById('estado-aluno')) document.getElementById('estado-aluno').value = data.uf;
                if (document.getElementById('numero-aluno')) document.getElementById('numero-aluno').focus();
            }
        } catch (err) {
            console.error("Erro ao buscar CEP", err);
        }
    },

    injetarBotaoRodapeNativo() {
        if (document.getElementById('nav-financeiro')) return;
        // Professor não vê o financeiro
        if (typeof auth !== 'undefined' && auth.role === 'professor') return;
        // Financeiro: só mostra o botão do financeiro (se tiver acesso)
        if (typeof auth !== 'undefined' && auth.role === 'financeiro' && auth.podeFin()) {
            const nav = document.querySelector('.bottom-nav');
            if (!nav) return;
            const btn = document.createElement('button');
            btn.id = 'nav-financeiro'; btn.className = 'nav-item active';
            btn.style = 'background:transparent;border:none;color:#3b82f6;display:flex;flex-direction:column;align-items:center;font-size:0.65rem;cursor:pointer;flex:1;';
            btn.setAttribute('onclick', "ui.showTab('tab-financeiro')");
            btn.innerHTML = `<i class="fas fa-dollar-sign" style="font-size:1.2rem;margin-bottom:4px;"></i><span>FINANCEIRO</span>`;
            nav.innerHTML = '';
            nav.appendChild(btn);
            return;
        }
        const nav = document.querySelector('.bottom-nav');
        if (nav) {
            const btn = document.createElement('button');
            btn.id = 'nav-financeiro'; btn.className = 'nav-item';
            btn.style = 'background: transparent; border: none; color: #94a3b8; display: flex; flex-direction: column; align-items: center; font-size: 0.65rem; cursor: pointer; flex: 1;';
            btn.setAttribute('onclick', "ui.showTab('tab-financeiro')");
            btn.innerHTML = `<i class="fas fa-dollar-sign" style="font-size: 1.2rem; margin-bottom: 4px;"></i><span>FINANCEIRO</span>`;
            nav.insertBefore(btn, nav.children[2]);
        }
    },

    redimensionarImagem(file, maxSize = 400) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let w = img.width, h = img.height;
                    if (w > h) { if (w > maxSize) { h = Math.round(h * maxSize / w); w = maxSize; } }
                    else { if (h > maxSize) { w = Math.round(w * maxSize / h); h = maxSize; } }
                    canvas.width = w; canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    canvas.toBlob(resolve, 'image/jpeg', 0.8);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    },

    _fotoCropBlob: null,

    abrirCropFoto(file, onConfirm) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const srcImg = new Image();
            srcImg.onload = () => {
                // ── Modal ──────────────────────────────────────────
                const SIZE = 300; // diâmetro da área de recorte
                let scale = 1, minScale = 0.5;
                let ox = 0, oy = 0; // offset do centro da imagem relativo ao canvas
                let dragging = false, lastX = 0, lastY = 0;
                // Calcular escala inicial para cobrir o círculo
                const fitScale = Math.max(SIZE / srcImg.width, SIZE / srcImg.height);
                scale = fitScale;
                minScale = fitScale * 0.5;

                const overlay = document.createElement('div');
                overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.85);display:flex;flex-direction:column;align-items:center;justify-content:center;';
                overlay.innerHTML = `
                    <div style="color:#fff;font-size:0.75rem;font-weight:800;margin-bottom:10px;letter-spacing:0.5px;opacity:0.7;">ARRASTE E FAÇA ZOOM PARA AJUSTAR</div>
                    <div style="position:relative;width:${SIZE}px;height:${SIZE}px;border-radius:50%;overflow:hidden;border:3px solid #3b82f6;cursor:grab;touch-action:none;">
                        <canvas id="crop-canvas" width="${SIZE}" height="${SIZE}" style="display:block;"></canvas>
                    </div>
                    <div style="display:flex;gap:10px;margin-top:18px;">
                        <button id="crop-cancel" style="padding:11px 28px;background:#334155;border:none;color:#94a3b8;border-radius:10px;font-size:0.8rem;font-weight:700;cursor:pointer;">✕ Cancelar</button>
                        <button id="crop-ok" style="padding:11px 28px;background:#3b82f6;border:none;color:#fff;border-radius:10px;font-size:0.8rem;font-weight:800;cursor:pointer;">✅ Usar esta foto</button>
                    </div>`;
                document.body.appendChild(overlay);

                const canvas = document.getElementById('crop-canvas');
                const ctx = canvas.getContext('2d');

                const draw = () => {
                    ctx.clearRect(0, 0, SIZE, SIZE);
                    const w = srcImg.width * scale;
                    const h = srcImg.height * scale;
                    ctx.drawImage(srcImg, SIZE/2 - w/2 + ox, SIZE/2 - h/2 + oy, w, h);
                };
                draw();

                // Arraste (mouse)
                canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.style.cursor = 'grabbing'; });
                window.addEventListener('mousemove', e => {
                    if (!dragging) return;
                    ox += e.clientX - lastX; oy += e.clientY - lastY;
                    lastX = e.clientX; lastY = e.clientY; draw();
                });
                window.addEventListener('mouseup', () => { dragging = false; canvas.style.cursor = 'grab'; });

                // Arraste (touch)
                let lastTouchDist = null;
                canvas.addEventListener('touchstart', e => {
                    e.preventDefault();
                    if (e.touches.length === 1) { dragging = true; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; }
                    else if (e.touches.length === 2) { lastTouchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }
                }, { passive: false });
                canvas.addEventListener('touchmove', e => {
                    e.preventDefault();
                    if (e.touches.length === 1 && dragging) {
                        ox += e.touches[0].clientX - lastX; oy += e.touches[0].clientY - lastY;
                        lastX = e.touches[0].clientX; lastY = e.touches[0].clientY; draw();
                    } else if (e.touches.length === 2) {
                        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
                        if (lastTouchDist) { scale = Math.max(minScale, scale * (dist / lastTouchDist)); draw(); }
                        lastTouchDist = dist;
                    }
                }, { passive: false });
                canvas.addEventListener('touchend', () => { dragging = false; lastTouchDist = null; });

                // Scroll = zoom (desktop)
                canvas.addEventListener('wheel', e => {
                    e.preventDefault();
                    scale = Math.max(minScale, scale * (e.deltaY < 0 ? 1.08 : 0.93));
                    draw();
                }, { passive: false });

                // Confirmar
                document.getElementById('crop-ok').addEventListener('click', () => {
                    // Gera canvas final 400×400 para upload
                    const out = document.createElement('canvas');
                    out.width = 400; out.height = 400;
                    const ratio = 400 / SIZE;
                    const octx = out.getContext('2d');
                    // Recorte circular
                    octx.beginPath(); octx.arc(200, 200, 200, 0, Math.PI * 2); octx.clip();
                    const w = srcImg.width * scale * ratio;
                    const h = srcImg.height * scale * ratio;
                    octx.drawImage(srcImg, 200 - w/2 + ox * ratio, 200 - h/2 + oy * ratio, w, h);
                    out.toBlob(blob => {
                        const dataUrl = out.toDataURL('image/jpeg', 0.88);
                        overlay.remove();
                        onConfirm(blob, dataUrl);
                    }, 'image/jpeg', 0.88);
                });

                document.getElementById('crop-cancel').addEventListener('click', () => overlay.remove());
            };
            srcImg.src = e.target.result;
        };
        reader.readAsDataURL(file);
    },

    async uploadFotoPerfil(alunoId) {
        const blob = this._fotoCropBlob;
        if (!blob) return alert("Nenhuma foto selecionada. Escolha e ajuste a foto antes de enviar.");
        const btnUpload = document.getElementById('btn-upload-foto');
        if (btnUpload) { btnUpload.innerText = "Enviando..."; btnUpload.disabled = true; }
        try {
            if (typeof firebase.storage !== 'function') return alert("Firebase Storage não carregado.");
            const storage = firebase.storage();
            const storageRef = storage.ref().child(`fotos_perfil/${alunoId}.jpg`);
            const snapshot = await storageRef.put(blob, { contentType: 'image/jpeg' });
            const url = await snapshot.ref.getDownloadURL();
            await db.collection("alunos").doc(alunoId).update({ fotoPerfil: url });
            const imgEl = document.getElementById('foto-perfil-preview');
            if (imgEl) imgEl.src = url;
            GaditasFiltros.atualizarFotoHeader(url);
            this._fotoCropBlob = null;
            alert("✅ Foto atualizada com sucesso! OSS!");
        } catch (e) {
            alert("Erro ao enviar foto: " + e.message);
        } finally {
            if (btnUpload) { btnUpload.innerText = "ENVIAR FOTO"; btnUpload.disabled = false; }
        }
    },

    atualizarFotoHeader(url) {
        if (!url) return;
        const headerUser = document.querySelector('.header-user');
        if (!headerUser) return;
        const iconExistente = headerUser.querySelector('i.fa-user-circle');
        const fotoExistente = headerUser.querySelector('img.foto-header');
        const img = document.createElement('img');
        img.src = url;
        img.className = 'foto-header';
        img.style.cssText = 'width:38px; height:38px; border-radius:50%; object-fit:cover; border:2px solid #3b82f6; flex-shrink:0; cursor:zoom-in;';
        img.onclick = () => typeof verFotoAluno === 'function' && verFotoAluno(url, auth?.currentUser?.nome || '');
        if (iconExistente) iconExistente.replaceWith(img);
        else if (fotoExistente) fotoExistente.src = url;
        else headerUser.insertBefore(img, headerUser.firstChild);
    },

    async abrirFormPerfilAlunoHome() {
        const container = document.getElementById('home-perfil-container');
        if (!container) return;

        if (!container.classList.contains('hidden')) {
            container.classList.add('hidden');
            return;
        }

        container.innerHTML = `<div style="color:#64748b; text-align:center; padding:10px;"><i class="fas fa-spinner fa-spin"></i> Buscando seus dados...</div>`;
        container.classList.remove('hidden');

        try {
            const doc = await db.collection("alunos").doc(auth.currentUser.id).get();
            const d = doc.exists ? doc.data() : {};

            const fotoAtual = d.fotoPerfil || '';
            container.innerHTML = `
                <div style="padding: 0;">
                    <span style="font-size: 0.7rem; font-weight: 800; color: #60a5fa; display: block; margin-bottom: 12px; text-transform: uppercase;"><i class="fas fa-id-card"></i> Atualizar Informações de Perfil</span>

                    <!-- FOTO DE PERFIL -->
                    <div style="text-align:center; margin-bottom:16px;">
                        <img id="foto-perfil-preview" src="${fotoAtual || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(d.nome || 'A') + '&background=1e3a8a&color=fff&size=120'}"
                            style="width:90px; height:90px; border-radius:50%; object-fit:cover; border:3px solid #3b82f6; display:block; margin:0 auto 10px auto;"/>
                        <input type="file" id="input-foto-perfil" accept="image/*" style="display:none;"/>
                        <button id="btn-escolher-foto" style="background:#1e293b; border:1px solid #334155; color:#94a3b8; padding:8px 16px; border-radius:8px; font-size:0.7rem; font-weight:700; cursor:pointer; margin-bottom:8px;">
                            <i class="fas fa-camera"></i> ESCOLHER FOTO
                        </button>
                        <br/>
                        <button id="btn-upload-foto" style="display:none; margin-top:6px; padding:10px 24px; background:#3b82f6; border:none; color:white; border-radius:8px; font-size:0.75rem; font-weight:800; cursor:pointer;">
                            <i class="fas fa-upload"></i> ENVIAR FOTO
                        </button>
                    </div>

                    <!-- CPF — somente leitura -->
                    <small style="color:#64748b; font-size:0.6rem; font-weight:800; display:block; margin-bottom:2px;">CPF <span style="color:#f43f5e;">(somente o administrador pode alterar)</span></small>
                    <input type="text" value="${d.cpf ? d.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : ''}" readonly disabled
                        style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0a0f1a; border: 1px solid #1e293b; border-radius: 8px; color:#475569; width:100%; outline:none; cursor:not-allowed;">

                    <input type="text" id="my-cpf" placeholder="CPF" value="${d.cpf || ''}" maxlength="14" style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; width:100%; outline:none;">
                    <input type="text" id="my-telefone" placeholder="Telefone com DDD" value="${d.telefone || ''}" maxlength="15" style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; width:100%; outline:none;">
                    <input type="text" id="my-cep" placeholder="CEP" value="${d.cep || ''}" maxlength="9" style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; width:100%; outline:none;">
                    <input type="text" id="my-rua" placeholder="Rua / Logradouro" value="${d.rua || ''}" style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; width:100%; outline:none;">
                    
                    <div style="display:flex; gap:8px; margin-bottom:10px;">
                        <input type="text" id="my-numero" placeholder="Nº" value="${d.numero || ''}" style="font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; flex:1; outline:none; margin:0;">
                        <input type="text" id="my-bairro" placeholder="Bairro" value="${d.bairro || ''}" style="font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; flex:2; outline:none; margin:0;">
                    </div>

                    <input type="text" id="my-complemento" placeholder="Complemento (Ex: Apt 402, Bloco C, Edifício Solar)" value="${d.complemento || ''}" style="margin-bottom: 10px; font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; width:100%; outline:none;">

                    <div style="display:flex; gap:8px; margin-bottom:14px;">
                        <input type="text" id="my-cidade" placeholder="Cidade" value="${d.cidade || ''}" style="font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; flex:3; outline:none; margin:0;">
                        <input type="text" id="my-estado" placeholder="UF" maxlength="2" value="${d.estado || ''}" style="font-size: 0.8rem; padding: 10px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; color:#fff; flex:1; outline:none; text-align:center; text-transform:uppercase; margin:0;">
                    </div>
                    <button onclick="GaditasFiltros.salvarPerfilAlunoProprioHome()" class="btn-login" style="background: #10b981; margin: 0; font-size: 0.75rem; padding: 12px; width:100%; border:none; border-radius:8px; color:white; font-weight:700; cursor:pointer;"><i class="fas fa-check"></i> SALVAR ALTERAÇÕES</button>
                </div>
            `;

            // Eventos da foto
            const btnEscolher = document.getElementById('btn-escolher-foto');
            const inputFoto = document.getElementById('input-foto-perfil');
            const btnEnviar = document.getElementById('btn-upload-foto');
            if (btnEscolher && inputFoto) {
                btnEscolher.addEventListener('click', () => inputFoto.click());
                inputFoto.addEventListener('change', () => {
                    if (!inputFoto.files || !inputFoto.files[0]) return;
                    GaditasFiltros.abrirCropFoto(inputFoto.files[0], (blob, dataUrl) => {
                        GaditasFiltros._fotoCropBlob = blob;
                        const img = document.getElementById('foto-perfil-preview');
                        if (img) img.src = dataUrl;
                        if (btnEnviar) btnEnviar.style.display = 'inline-block';
                    });
                });
            }
            if (btnEnviar) {
                btnEnviar.addEventListener('click', () => GaditasFiltros.uploadFotoPerfil(auth.currentUser.id));
            }

            document.getElementById('my-cpf').addEventListener('input', (e) => {
                let v = e.target.value.replace(/\D/g, "");
                v = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
                e.target.value = v;
            });
            document.getElementById('my-telefone').addEventListener('input', (e) => {
                let v = e.target.value.replace(/\D/g, "");
                v = v.replace(/^(\d{2})(\d)/g, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
                e.target.value = v;
            });
            document.getElementById('my-cep').addEventListener('input', (e) => {
                let v = e.target.value.replace(/\D/g, "");
                e.target.value = v.replace(/^(\d{5})(\d)/, "$1-$2");
            });
            document.getElementById('my-cep').addEventListener('blur', async (e) => {
                const cep = e.target.value.replace(/\D/g, ""); if (cep.length !== 8) return;
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    document.getElementById('my-rua').value = data.logradouro;
                    document.getElementById('my-bairro').value = data.bairro;
                    document.getElementById('my-cidade').value = data.localidade;
                    document.getElementById('my-estado').value = data.uf;
                    document.getElementById('my-numero').focus();
                }
            });

        } catch (err) { console.error(err); }
    },

    // Leva o endereço salvo no app para o cadastro do aluno no Asaas (é de lá que sai a nota).
    // Devolve 'ok', 'dependente', 'incompleto' ou 'sem-cliente'; lança erro se o Asaas recusar.
    async sincronizarEnderecoAsaas(alunoId) {
        const a = (await db.collection('alunos').doc(alunoId).get()).data() || {};
        if (a.responsavelId) return 'dependente'; // quem paga é o titular: não mexe no cadastro dele
        const cep = String(a.cep || '').replace(/\D/g, '');
        if (cep.length !== 8 || !a.rua || !a.numero || !a.bairro) return 'incompleto';

        const pedir = async (endpoint, opcoes) => {
            const r = await fetch(`/api/asaas?endpoint=${endpoint}`, opcoes);
            const d = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(d.errors?.[0]?.description || d.error || `erro ${r.status}`);
            return d;
        };
        const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

        // O mesmo aluno pode ter mais de um cadastro no Asaas: atualiza todos os que são dele
        const ids = new Set();
        if (a.asaasId) ids.add(a.asaasId);
        const cpf = String(a.cpf || '').replace(/\D/g, '');
        if (cpf.length === 11) {
            const d = await pedir(`customers&cpfCnpj=${cpf}`);
            (d.data || []).filter(c => !c.deleted).forEach(c => ids.add(c.id));
        }
        const email = String(a.email || '').trim();
        if (email) {
            // E-mail pode ser compartilhado pela família: exige o mesmo nome...
            const d = await pedir(`customers&email=${encodeURIComponent(email)}`);
            const achados = (d.data || []).filter(c => !c.deleted);
            achados.filter(c => norm(c.name) === norm(a.nome)).forEach(c => ids.add(c.id));
            // ...ou que só este aluno use o e-mail e só exista um cadastro com ele
            if (!ids.size && achados.length === 1) {
                const mesmos = await db.collection('alunos').where('email', '==', a.email).get();
                if (mesmos.size === 1) ids.add(achados[0].id);
            }
        }
        if (!ids.size) return 'sem-cliente';

        for (const id of ids) {
            await pedir(`customers/${id}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ postalCode: cep, address: a.rua, addressNumber: a.numero, complement: a.complemento || '', province: a.bairro })
            });
        }
        return 'ok';
    },

    enderecoMudou(antes, depois) {
        return ['cep', 'rua', 'numero', 'complemento', 'bairro'].some(k => String(antes?.[k] || '').trim() !== String(depois?.[k] || '').trim());
    },

    // Edição pelo administrador: envia ao Asaas e devolve o aviso a mostrar
    async avisoEnderecoAsaas(alunoId) {
        try {
            return {
                'ok': '✅ Endereço atualizado no Asaas também.',
                'dependente': 'ℹ️ Aluno dependente: o endereço no Asaas é o do titular e não foi alterado.',
                'incompleto': '⚠️ Endereço incompleto (CEP, rua, número e bairro): não foi enviado ao Asaas.',
                'sem-cliente': '⚠️ Cadastro deste aluno não encontrado no Asaas: o endereço ficou só no app.'
            }[await this.sincronizarEnderecoAsaas(alunoId)];
        } catch (e) {
            console.error('Endereço no Asaas:', e);
            return '⚠️ O endereço ficou salvo no app, mas o Asaas não atualizou: ' + e.message;
        }
    },

    async salvarPerfilAlunoProprioHome() {
        const cpf = document.getElementById('my-cpf').value.replace(/\D/g, '');
        const telefone = document.getElementById('my-telefone').value.replace(/\D/g, '');
        const cep = document.getElementById('my-cep').value.replace(/\D/g, '');
        const rua = document.getElementById('my-rua').value.trim();
        const numero = document.getElementById('my-numero').value.trim();
        const complemento = document.getElementById('my-complemento') ? document.getElementById('my-complemento').value.trim() : "";
        const bairro = document.getElementById('my-bairro').value.trim();
        const cidade = document.getElementById('my-cidade').value.trim();
        const estado = document.getElementById('my-estado').value.trim().toUpperCase();

        if (!cpf || !telefone || !cep || !rua || !numero || !bairro || !cidade || !estado) {
            alert("Preencha os campos obrigatórios para salvar.");
            return;
        }
        if (cep.length !== 8) return alert("CEP inválido: confira os 8 números.");

        try {
            // Unificado e corrigido de 'city' para 'cidade' para manter consistência total com o banco
            const upData = { cpf, telefone, cep, rua, numero, complemento, bairro, cidade, estado };
            await db.collection("alunos").doc(auth.currentUser.id).update(upData);
            let falhaAsaas = '';
            try { await this.sincronizarEnderecoAsaas(auth.currentUser.id); }
            catch (e) { console.error('Endereço no Asaas:', e); falhaAsaas = e.message; }
            alert(falhaAsaas
                ? '⚠️ Seu perfil foi salvo no app, mas o endereço não foi atualizado no financeiro: ' + falhaAsaas + '\n\nConfira os dados e salve de novo. Se continuar, avise a academia.'
                : i18n.t('profile_saved'));
            document.getElementById('home-perfil-container').classList.add('hidden');
        } catch(e) { alert(i18n.t('profile_save_error')); }
    },

    async renderTelaFinanceiroDependente() {
        const conteudo = document.getElementById('financeiro-conteudo');
        if (!conteudo) return;
        if (document.getElementById('financeiro-loading')) document.getElementById('financeiro-loading').classList.add('hidden');

        let nomeResponsavel = 'Titular do plano';
        try {
            const doc = await db.collection('alunos').doc(auth.currentUser.responsavelId).get();
            if (doc.exists) nomeResponsavel = doc.data().nome || nomeResponsavel;
        } catch(e) {}

        conteudo.classList.remove('hidden');
        conteudo.innerHTML = `
            <div style="text-align:center; padding:24px 16px; background:linear-gradient(135deg,#0c1a3a,#1e293b); border:1px solid #3b82f655; border-radius:16px;">
                <div style="font-size:2rem; margin-bottom:10px;">👨‍👩‍👧‍👦</div>
                <div style="font-size:0.55rem; color:#60a5fa; font-weight:800; letter-spacing:1.2px; margin-bottom:6px;">${i18n.t('fin_family_plan')}</div>
                <div style="font-size:0.95rem; font-weight:800; color:white; margin-bottom:8px;">${i18n.t('fin_family_managed')}</div>
                <div style="background:#0f172a; border-radius:10px; padding:10px 14px; margin:10px 0; text-align:left;">
                    <div style="font-size:0.58rem; color:#64748b; font-weight:700; margin-bottom:3px;">${i18n.t('fin_family_holder')}</div>
                    <div style="font-size:0.85rem; font-weight:800; color:#60a5fa;">${nomeResponsavel.toUpperCase()}</div>
                </div>
                <div style="font-size:0.68rem; color:#475569; line-height:1.6;">
                    ${i18n.t('fin_family_msg')}
                </div>
            </div>`;
    },

    criarTelaFinanceiraMovel() {
        let tab = document.getElementById('tab-financeiro'); if (tab) return tab;
        const mainContent = document.getElementById('screen-dashboard');
        tab = document.createElement('div'); tab.id = 'tab-financeiro'; tab.className = 'tab-content hidden'; tab.style = 'padding: 15px; padding-bottom: 120px;';
        tab.innerHTML = `
            <div style="padding: 4px 0 18px;">
                <div style="font-size: 0.55rem; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; margin-bottom: 3px;">Gaditas Matriz</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #f8fafc; letter-spacing: -0.3px;">
                    <i class="fas fa-wallet" style="color: #3b82f6; margin-right: 8px; font-size: 0.9rem;"></i>${i18n.t('fin_my_financial')}
                </div>
            </div>
            <div style="background:#1e293b; border:1px solid #2d3f55; border-radius:20px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.4); margin-bottom:14px;">
                <div style="height:3px; background:linear-gradient(90deg,#3b82f6,#8b5cf6);"></div>
                <div style="padding:16px;">
                    <div style="font-size:0.58rem; color:#64748b; font-weight:800; letter-spacing:0.8px; text-transform:uppercase; margin-bottom:12px;">${i18n.t('fin_situation')}</div>
                    <div id="financeiro-loading" style="color:#64748b; text-align:center; font-size:0.82rem; padding:20px 0;">
                        <i class="fas fa-spinner fa-spin" style="display:block; font-size:1.4rem; color:#3b82f6; margin-bottom:8px;"></i>${i18n.t('fin_loading_charges')}
                    </div>
                    <div id="financeiro-conteudo" class="hidden"></div>
                </div>
            </div>
        `;
        mainContent.appendChild(tab); return tab;
    },

    async solicitarTrancamento() {
        const alunoId = auth.currentUser.id;
        const alunoNome = auth.currentUser.nome || '';
        const alunoEmail = auth.currentUser.email || '';

        // Verifica se já tem solicitação pendente
        const snap = await db.collection('trancamentos_solicitacoes')
            .where('alunoId', '==', alunoId).where('status', '==', 'pendente').get();
        if (!snap.empty) {
            alert(i18n.t('lock_pending_exists'));
            return;
        }

        const confirmar = confirm(i18n.t('lock_confirm'));
        if (!confirmar) return;

        try {
            await db.collection('trancamentos_solicitacoes').add({
                alunoId, alunoNome, alunoEmail,
                data: Date.now(), status: 'pendente'
            });
            // Notifica admin via push
            try {
                const cfg = await db.collection('configuracoes').doc('admin_config').get();
                const token = cfg.exists ? cfg.data().fcmToken : null;
                if (token) auth._enviarPush(token, '🔒 Solicitação de Trancamento', `${alunoNome} solicitou trancamento de matrícula`);
            } catch(_) {}
            alert(i18n.t('lock_sent'));
        } catch(e) {
            alert(i18n.t('lock_error') + e.message);
        }
    },

    // 🆕 FUNÇÃO DE CONFIANÇA SILENCIOSA PARA VERIFICAR BLOQUEIO DE INADIMPLÊNCIA ANTES DO CHECK-IN
    async verificarBloqueioInadimplencia(emailAtleta) {
        try {
            const resCliente = await fetch(`${this.asaasUrl}?endpoint=customers&email=${encodeURIComponent(emailAtleta.trim())}`);
            const dadosCliente = await resCliente.json();
            if (!dadosCliente.data || dadosCliente.data.length === 0) return false;

            const customerIds = dadosCliente.data.map(c => c.id);
            const respostas = await Promise.all(customerIds.flatMap(cid => [
                fetch(`${this.asaasUrl}?endpoint=payments&customer=${cid}&status=PENDING&limit=20`),
                fetch(`${this.asaasUrl}?endpoint=payments&customer=${cid}&status=OVERDUE&limit=20`)
            ]));
            const jsons = await Promise.all(respostas.map(r => r.json()));
            const todasCobrancas = customerIds.flatMap((_, i) => [
                ...(jsons[i*2+0]?.data || []),
                ...(jsons[i*2+1]?.data || [])
            ]);
            if (todasCobrancas.length === 0) {
                this.statusBloqueado = false; return false;
            }

            const dataHoje = new Date(); dataHoje.setHours(0,0,0,0);
            let bloqueado = false;

            todasCobrancas.forEach(cobranca => {
                const dataFatura = new Date(cobranca.dueDate + "T00:00:00"); dataFatura.setHours(0,0,0,0);
                // Calcula a diferença em dias corridos entre hoje e o vencimento
                const diferencaTempo = dataHoje.getTime() - dataFatura.getTime();
                const diferencaDias = Math.floor(diferencaTempo / (1000 * 60 * 60 * 24));

                // 🟥 Trava activa: Se a fatura está vencida há mais de 3 dias
                if (diferencaDias > 3) { bloqueado = true; }
            });

            this.statusBloqueado = bloqueado;
            return bloqueado;
        } catch (e) {
            console.error("Falha ao verificar inadimplência preventivamente", e);
            return this.statusBloqueado; // Em caso de erro de API, mantém o último status conhecido por segurança
        }
    },

    // Botão extra configurado pelo admin (Configurações → Botão extra no financeiro)
    _htmlLinkExtraFin() {
        const cfg = auth.adminCreds?.linkExtraFin;
        if (!cfg?.ativo || !cfg?.texto || !cfg?.url) return '';
        const emailAluno = (auth.currentUser?.email || '').trim().toLowerCase();
        if (cfg.alvo === 'individual' && (cfg.email || '').trim().toLowerCase() !== emailAluno) return '';
        return `<a href="${cfg.url}" target="_blank" rel="noopener" style="display:block; width:100%; text-align:center; padding:13px; background:#1e293b; border:1px solid #3b82f6; color:#60a5fa; border-radius:14px; font-size:0.75rem; font-weight:700; letter-spacing:0.3px; text-decoration:none; box-sizing:border-box; margin-bottom:10px;"><i class="fas fa-external-link-alt" style="margin-right:6px;"></i>${cfg.texto}</a>`;
    },

    async carregarDadosFinanceirosReal() {
        const conteudo = document.getElementById('financeiro-conteudo');
        if (!conteudo) return;
        if(document.getElementById('financeiro-loading')) document.getElementById('financeiro-loading').classList.remove('hidden'); 
        conteudo.classList.add('hidden');

        try {
            const emailAtleta = auth.currentUser.email.trim();
            const resCliente = await fetch(`${this.asaasUrl}?endpoint=customers&email=${encodeURIComponent(emailAtleta)}`);
            const dadosCliente = await resCliente.json();

            if (!dadosCliente.data || dadosCliente.data.length === 0) {
                if(document.getElementById('financeiro-loading')) document.getElementById('financeiro-loading').classList.add('hidden'); 
                conteudo.classList.remove('hidden');
                conteudo.innerHTML = `<p style="text-align:center; color:var(--text-secondary); font-size:0.8rem; padding:15px;"><i class="fas fa-user-slash" style="color:#f59e0b; display:block; font-size:1.5rem; margin-bottom:8px;"></i>${i18n.t('fin_not_found')}</p>` + this._htmlLinkExtraFin();
                return;
            }

            const customerIds = dadosCliente.data.map(c => c.id);
            const todasRespostas = await Promise.all(customerIds.flatMap(cid => [
                fetch(`${this.asaasUrl}?endpoint=payments&customer=${cid}&status=PENDING&limit=20`),
                fetch(`${this.asaasUrl}?endpoint=payments&customer=${cid}&status=OVERDUE&limit=20`)
            ]));
            const todasJson = await Promise.all(todasRespostas.map(r => r.json()));
            const dadosCobrancas = {
                data: customerIds.flatMap((_, i) => [
                    ...(todasJson[i*2+1]?.data || []),
                    ...(todasJson[i*2+0]?.data || [])
                ])
            };

            if(document.getElementById('financeiro-loading')) document.getElementById('financeiro-loading').classList.add('hidden');
            conteudo.classList.remove('hidden');

            if (!dadosCobrancas.data || dadosCobrancas.data.length === 0) {
                this.statusBloqueado = false;
                conteudo.innerHTML = `
                    <div style="text-align:center; padding:24px 16px; background:linear-gradient(135deg,#064e3b,#065f46); border:1px solid #10b981; border-radius:16px; margin-bottom:12px;">
                        <div style="font-size:2.2rem; margin-bottom:10px;">✅</div>
                        <div style="font-size:0.55rem; color:#34d399; font-weight:800; letter-spacing:1.2px; margin-bottom:6px;">${i18n.t('fin_situation')}</div>
                        <div style="font-size:1.1rem; font-weight:800; color:white;">${i18n.t('fin_uptodate')}</div>
                        <div style="font-size:0.72rem; color:#6ee7b7; margin-top:6px; font-weight:500;">${i18n.t('fin_keep_going')}</div>
                    </div>
                    ${this._htmlLinkExtraFin()}
                    <button onclick="GaditasFiltros.carregarHistoricoPagamentos()" style="width:100%; padding:13px; background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:14px; font-size:0.75rem; font-weight:700; cursor:pointer; letter-spacing:0.3px;">
                        <i class="fas fa-history" style="margin-right:6px;"></i>${i18n.t('fin_view_history')}
                    </button>`;
                return;
            }

            dadosCobrancas.data.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

            this.cobrancasAbertas = dadosCobrancas.data;
            const dataHoje = new Date(); dataHoje.setHours(0,0,0,0);
            let algumBloqueioAtivo = false;

            // Separa: urgentes (vencidas/hoje/até 10 dias) e futuras distantes (>10 dias)
            const urgentes = [];
            const futuras = [];
            this.cobrancasAbertas.forEach(c => {
                const df = new Date(c.dueDate + "T00:00:00"); df.setHours(0,0,0,0);
                const dias = Math.floor((dataHoje.getTime() - df.getTime()) / 86400000); // positivo = vencida
                if (dias >= -10) urgentes.push({ c, dias });
                else futuras.push({ c, dias });
            });

            const totalLabel = this.cobrancasAbertas.length;
            let htmlFaturas = `<div style="font-size:0.55rem; color:#f59e0b; font-weight:800; letter-spacing:0.8px; margin-bottom:14px; display:flex; align-items:center; gap:6px;"><i class="fas fa-exclamation-triangle"></i>${totalLabel} ${i18n.t('fin_pending')}</div>`;

            urgentes.forEach(({ c: cobranca, dias: diferencaDias }, idx) => {
                const valorFormatado = cobranca.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const dataVencimento = cobranca.dueDate.split('-').reverse().join('/');
                const isPrimeira = idx === 0;

                let corFundo, corBorda, corTextoTag, textoTag;
                if (diferencaDias > 0) {
                    corFundo = "#4c0519"; corBorda = "#f43f5e"; corTextoTag = "#f43f5e";
                    if (diferencaDias > 3) {
                        textoTag = `⚠️ ${i18n.t('fin_blocked_tag').replace('{n}',diferencaDias)}`; algumBloqueioAtivo = true;
                    } else {
                        textoTag = `⚠️ ${i18n.t('fin_overdue_tag').replace('{n}',diferencaDias)}`;
                    }
                } else if (diferencaDias === 0) {
                    corFundo = "#451a03"; corBorda = "#f59e0b"; corTextoTag = "#fbbf24"; textoTag = i18n.t('fin_due_today');
                } else {
                    // A vencer (dentro de 10 dias)
                    if (isPrimeira) {
                        corFundo = "#064e3b"; corBorda = "#10b981"; corTextoTag = "#34d399"; textoTag = i18n.t('fin_upcoming');
                    } else {
                        // Próxima fatura (não é a mais urgente) — visual apagado
                        corFundo = "#0f1f2e"; corBorda = "#1e3a5f44"; corTextoTag = "#475569"; textoTag = i18n.t('fin_next_invoice');
                    }
                }

                if (isPrimeira) {
                    // Fatura principal — destaque total com PIX / CARTÃO
                    htmlFaturas += `
                    <div style="background:${corFundo}; border:1px solid ${corBorda}; border-radius:20px; overflow:hidden; margin-bottom:14px; box-shadow:0 4px 16px rgba(0,0,0,0.4);">
                        <div style="padding:12px 16px 10px; border-bottom:1px solid ${corBorda}44; display:flex; align-items:center; justify-content:space-between;">
                            <span style="font-size:0.52rem; font-weight:800; color:${corTextoTag}; letter-spacing:0.8px;">${textoTag}</span>
                            <span style="font-size:0.78rem; font-weight:900; color:${corTextoTag}; background:${corTextoTag}22; border:1px solid ${corTextoTag}55; border-radius:8px; padding:4px 10px; letter-spacing:0.5px;">📅 ${dataVencimento}</span>
                        </div>
                        <div style="padding:16px 16px 14px; display:flex; justify-content:space-between; align-items:flex-end;">
                            <div>
                                <div style="font-size:0.55rem; color:#64748b; font-weight:700; margin-bottom:4px; letter-spacing:0.5px;">${i18n.t('fin_invoice_amount')}</div>
                                <div style="font-size:1.9rem; font-weight:800; color:white; letter-spacing:-1px; line-height:1;">${valorFormatado}</div>
                            </div>
                            <div style="background:rgba(0,0,0,0.2); border-radius:10px; padding:6px 10px; text-align:center;">
                                <i class="fas fa-file-invoice-dollar" style="color:${corTextoTag}; font-size:1.2rem;"></i>
                            </div>
                        </div>
                        <div style="display:flex; gap:8px; padding:0 14px 8px;">
                            <button onclick="GaditasFiltros.gerarPixReal('${cobranca.id}')" style="flex:1; background:#10b981; border:none; padding:12px; color:white; font-weight:800; border-radius:12px; font-size:0.72rem; cursor:pointer; letter-spacing:0.3px;"><i class="fas fa-qrcode" style="margin-right:5px;"></i>PIX</button>
                            <button onclick="GaditasFiltros.abrirFormularioCartaoReal('${cobranca.id}')" style="flex:1; background:#3b82f6; border:none; padding:12px; color:white; font-weight:800; border-radius:12px; font-size:0.72rem; cursor:pointer; letter-spacing:0.3px;"><i class="fas fa-credit-card" style="margin-right:5px;"></i>${i18n.t('fin_card')}</button>
                        </div>
                        <div style="height:6px;"></div>
                    </div>`;
                } else {
                    // Fatura secundária (próxima, dentro de 10 dias) — sem destaque, sem botões de pagamento
                    htmlFaturas += `
                    <div style="background:${corFundo}; border:1px solid #1e3a5f55; border-radius:14px; overflow:hidden; margin-bottom:10px; opacity:0.7;">
                        <div style="padding:10px 14px; display:flex; align-items:center; justify-content:space-between;">
                            <div>
                                <div style="font-size:0.5rem; font-weight:800; color:#475569; letter-spacing:0.8px; margin-bottom:2px;">${textoTag} · ${dataVencimento}</div>
                                <div style="font-size:1rem; font-weight:800; color:#64748b;">${valorFormatado}</div>
                            </div>
                            <div style="font-size:0.55rem; color:#334155; text-align:right; max-width:110px; line-height:1.4;">${i18n.t('fin_pay_first')}</div>
                        </div>
                    </div>`;
                }
            });

            // Faturas muito distantes (>10 dias): só aviso discreto
            if (futuras.length > 0) {
                const proximaData = futuras[0].c.dueDate.split('-').reverse().join('/');
                htmlFaturas += `<div style="text-align:center; padding:8px; font-size:0.58rem; color:#334155; font-weight:600;">${i18n.t('fin_future').replace('{n}',futuras.length).replace('{date}',proximaData)}</div>`;
            }
            
            this.statusBloqueado = algumBloqueioAtivo;
            htmlFaturas += this._htmlLinkExtraFin() + `
                <button onclick="GaditasFiltros.carregarHistoricoPagamentos()" style="width:100%; padding:13px; background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:14px; font-size:0.75rem; font-weight:700; cursor:pointer; letter-spacing:0.3px;">
                    <i class="fas fa-history" style="margin-right:6px;"></i>${i18n.t('fin_view_history')}
                </button>`;
            conteudo.innerHTML = htmlFaturas;
        } catch (error) { console.error(error); }
    },

    // ── HISTÓRICO DE PAGAMENTOS PAGOS ────────────────────────────
    async carregarHistoricoPagamentos() {
        const conteudo = document.getElementById('financeiro-conteudo');
        if (!conteudo) return;
        conteudo.innerHTML = `<div style="text-align:center; padding:20px; color:#64748b;"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem; color:#3b82f6; display:block; margin-bottom:8px;"></i>${i18n.t('fin_history_loading')}</div>`;

        try {
            const emailAtleta = auth.currentUser.email.trim();
            const resCliente = await fetch(`${this.asaasUrl}?endpoint=customers&email=${encodeURIComponent(emailAtleta)}`);
            const dadosCliente = await resCliente.json();
            if (!dadosCliente.data || dadosCliente.data.length === 0) {
                conteudo.innerHTML = `<p style="color:#94a3b8; text-align:center; padding:15px;">${i18n.t('fin_not_found')}</p>
                    <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer;">${i18n.t('fin_back')}</button>`;
                return;
            }

            const customerId = dadosCliente.data[0].id;
            const resPagos = await fetch(`${this.asaasUrl}?endpoint=payments&customer=${customerId}&status=RECEIVED&limit=30`);
            const dadosPagos = await resPagos.json();

            if (!dadosPagos.data || dadosPagos.data.length === 0) {
                conteudo.innerHTML = `<p style="color:#94a3b8; text-align:center; padding:15px;">${i18n.t('fin_no_payments')}</p>
                    <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer;">${i18n.t('fin_back')}</button>`;
                return;
            }

            dadosPagos.data.sort((a, b) => new Date(b.paymentDate || b.dueDate) - new Date(a.paymentDate || a.dueDate));

            let html = `<p style="font-size:0.8rem; color:#94a3b8; font-weight:600; margin-bottom:12px;">✅ ${i18n.t('fin_paid_count').replace('{n}',dadosPagos.data.length)}</p>`;
            dadosPagos.data.forEach(p => {
                const valor = p.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const dataBruta = p.paymentDate || p.dueDate;
                const data = dataBruta ? dataBruta.split('-').reverse().join('/') : '—';
                const desc = p.description || 'Mensalidade';
                html += `
                    <div style="background:#0f172a; border:1px solid #1e3a2e; border-radius:14px; padding:13px 14px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                        <div style="width:34px; height:34px; background:#064e3b; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                            <i class="fas fa-check" style="color:#10b981; font-size:0.8rem;"></i>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <span style="font-size:0.72rem; color:#e2e8f0; font-weight:700; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${desc}</span>
                            <span style="font-size:0.58rem; color:#475569; font-weight:600;">${data}</span>
                        </div>
                        <div style="text-align:right; flex-shrink:0;">
                            <span style="font-size:0.88rem; font-weight:800; color:#10b981; display:block;">${valor}</span>
                            <span style="font-size:0.5rem; color:#34d399; font-weight:800; letter-spacing:0.5px;">${i18n.t('fin_paid')}</span>
                        </div>
                    </div>`;
            });
            html += `<button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer; margin-top:8px;">${i18n.t('fin_back')}</button>`;
            conteudo.innerHTML = html;
        } catch (e) {
            console.error(e);
            conteudo.innerHTML = `<p style="color:#f43f5e; text-align:center;">${i18n.t('fin_error_history')}</p>
                <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:8px; font-weight:700; cursor:pointer; margin-top:8px;">${i18n.t('fin_back')}</button>`;
        }
    },

    async abrirLinkPagamento(idCobranca, btn) {
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Buscando link...'; }
        try {
            const res = await fetch(`${this.asaasUrl}?endpoint=payments/${idCobranca}`);
            const dados = await res.json();
            const link = dados.invoiceUrl || dados.bankSlipUrl;
            if (link) {
                window.open(link, '_blank');
            } else {
                alert('Link de pagamento não disponível para esta cobrança. Use o QR Code PIX ou CARTÃO.');
            }
        } catch(e) {
            alert('Erro ao buscar link de pagamento. Tente novamente.');
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-external-link-alt" style="margin-right:5px;"></i>ABRIR LINK DE PAGAMENTO'; }
        }
    },

    async gerarPixReal(idCobranca) {
        const conteudo = document.getElementById('financeiro-conteudo');
        conteudo.innerHTML = `<p style="text-align:center; color:#94a3b8; padding:24px; font-size:0.8rem;"><i class="fas fa-spinner fa-spin" style="margin-right:6px;"></i>Gerando QR Code PIX...</p>`;
        try {
            const resPix = await fetch(`${this.asaasUrl}?endpoint=payments/${idCobranca}/pixQrCode`);
            const dadosPix = await resPix.json();

            if (!resPix.ok || dadosPix.errors || !dadosPix.encodedImage || !dadosPix.payload) {
                const msgErro = dadosPix.errors ? dadosPix.errors.map(e => e.description || e.code).join('; ')
                    : 'Não foi possível gerar o QR Code para esta cobrança.';
                conteudo.innerHTML = `
                    <div style="text-align:center; padding:20px; background:#4c0519; border:1px solid #f43f5e; border-radius:12px; margin-bottom:12px;">
                        <div style="font-size:1.8rem; margin-bottom:10px;">❌</div>
                        <div style="font-size:0.8rem; color:#fda4af; font-weight:700; margin-bottom:6px;">${i18n.t('fin_pix_error_title')}</div>
                        <div style="font-size:0.72rem; color:#fecdd3;">${msgErro}</div>
                        <div style="font-size:0.65rem; color:#94a3b8; margin-top:8px;">${i18n.t('fin_pix_contact')}</div>
                    </div>
                    <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:10px; font-weight:700; cursor:pointer;">${i18n.t('fin_back')}</button>`;
                return;
            }

            const chavePix = '8be2e00e-0342-46e4-bd20-f2147743c6c6';
            conteudo.innerHTML = `
                <div style="text-align: center; background: #0f172a; padding: 15px; border-radius: 12px; border: 1px solid #334155;">
                    <div style="font-size:0.6rem; color:#10b981; font-weight:800; letter-spacing:1px; margin-bottom:10px;">${i18n.t('fin_pix_scan')}</div>
                    <div style="background: white; width: 160px; height: 160px; margin: 0 auto 12px auto; padding: 10px; border-radius: 8px;"><img src="data:image/png;base64,${dadosPix.encodedImage}" style="width:100%; height:100%;"></div>
                    <div style="font-size:0.6rem; color:#64748b; margin-bottom:6px;">${i18n.t('fin_pix_copycode')}</div>
                    <input type="text" id="pix-copia-cola-real" value="${dadosPix.payload}" readonly style="margin-bottom: 8px; text-align: center; font-size: 0.7rem; background: #1e293b; border: 1px solid #334155; padding: 10px; width: 100%; border-radius: 6px; color:#fff; outline:none;">
                    <button onclick="navigator.clipboard.writeText(document.getElementById('pix-copia-cola-real').value).then(()=>alert('Código copiado! Cole no seu banco para pagar. ✅')).catch(()=>{document.getElementById('pix-copia-cola-real').select(); document.execCommand('copy'); alert('Copiado!')});" class="btn-save" style="background:#10b981; width:100%; padding:12px; border-radius:10px; color:white; border:none; font-weight:700; cursor:pointer; margin-bottom:8px;"><i class="fas fa-copy" style="margin-right:5px;"></i>${i18n.t('fin_copy_pix')}</button>
                    <div style="margin:8px 0; padding:10px; background:#1e293b; border:1px solid #334155; border-radius:10px; text-align:left;">
                        <div style="font-size:0.55rem; color:#64748b; font-weight:800; letter-spacing:0.8px; margin-bottom:4px;">${i18n.t('fin_pix_key_label')}</div>
                        <div style="font-size:0.65rem; color:#94a3b8; word-break:break-all; margin-bottom:6px;">${chavePix}</div>
                        <button onclick="navigator.clipboard.writeText('${chavePix}').then(()=>alert('Chave Pix copiada! ✅ Cole no campo \\'Pagar com chave\\' do seu banco.')).catch(()=>prompt('Copie a chave Pix:', '${chavePix}'));" style="width:100%; padding:8px; background:#334155; border:none; color:#94a3b8; border-radius:8px; font-size:0.65rem; font-weight:700; cursor:pointer;"><i class="fas fa-key" style="margin-right:4px;"></i>${i18n.t('fin_copy_key')}</button>
                    </div>
                    <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" class="btn-save" style="background: #334155; width:100%; padding:12px; border-radius:10px; color:white; border:none; font-weight:700; cursor:pointer;">${i18n.t('fin_back')}</button>
                </div>`;
        } catch (e) {
            console.error('[gerarPixReal]', e);
            conteudo.innerHTML = `
                <div style="text-align:center; padding:20px; background:#4c0519; border:1px solid #f43f5e; border-radius:12px; margin-bottom:12px;">
                    <div style="font-size:1.8rem; margin-bottom:10px;">⚠️</div>
                    <div style="font-size:0.8rem; color:#fda4af; font-weight:700; margin-bottom:6px;">${i18n.t('fin_conn_error_title')}</div>
                    <div style="font-size:0.72rem; color:#fecdd3;">${i18n.t('fin_conn_error_msg')}</div>
                </div>
                <button onclick="GaditasFiltros.gerarPixReal('${idCobranca}')" style="width:100%; padding:12px; background:#10b981; border:none; color:white; border-radius:10px; font-weight:700; cursor:pointer; margin-bottom:8px;"><i class="fas fa-redo" style="margin-right:5px;"></i>${i18n.t('fin_retry')}</button>
                <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" style="width:100%; padding:12px; background:#334155; border:none; color:white; border-radius:10px; font-weight:700; cursor:pointer;">${i18n.t('fin_back')}</button>`;
        }
    },

    abrirFormularioCartaoReal(idCobranca) {
        const conteudo = document.getElementById('financeiro-conteudo');
        conteudo.innerHTML = `
            <div style="background: #0f172a; padding: 15px; border-radius: 12px; border: 1px solid #334155;">
                <input type="text" id="cartao-holder" placeholder="Nome no cartão" style="margin-bottom: 8px; font-size: 0.8rem; padding: 12px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; color:#fff; width:100%; outline:none;">
                <input type="text" id="cartao-number" placeholder="Número do Cartão" style="margin-bottom: 8px; font-size: 0.8rem; padding: 12px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; color:#fff; width:100%; outline:none;">
                <div style="display: flex; gap: 8px; margin-bottom: 12px;">
                    <input type="text" id="cartao-exp-m" placeholder="MM" maxlength="2" style="font-size: 0.8rem; padding: 12px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; color:#fff; flex: 1; outline:none; margin:0;">
                    <input type="text" id="cartao-exp-a" placeholder="AAAA" maxlength="4" style="font-size: 0.8rem; padding: 12px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; color:#fff; flex: 1; outline:none; margin:0;">
                    <input type="text" id="cartao-cvv" placeholder="CVV" maxlength="4" style="font-size: 0.8rem; padding: 12px; background: #1e293b; border: 1px solid #334155; border-radius: 10px; color:#fff; flex: 1; outline:none; margin:0;">
                </div>
                <button onclick="GaditasFiltros.processarAssinaturaCartaoReal('${idCobranca}')" class="btn-save" style="background: #10b981; width:100%; padding:14px; border:none; border-radius:10px; color:white; font-weight:700; cursor:pointer;">${i18n.t('fin_confirm_recurring')}</button>
                <button onclick="GaditasFiltros.carregarDadosFinanceirosReal()" class="btn-save" style="background:#334155; width:100%; padding:14px; border:none; border-radius:10px; color:white; font-weight:700; cursor:pointer; margin-top:8px;">${i18n.t('fin_back')}</button>
            </div>`;
    },

    async processarAssinaturaCartaoReal(idCobranca) {
        const holder = document.getElementById('cartao-holder').value.trim();
        const number = document.getElementById('cartao-number').value.trim().replace(/\s/g, '');
        const month = document.getElementById('cartao-exp-m').value.trim();
        const year = document.getElementById('cartao-exp-a').value.trim();
        const cvv = document.getElementById('cartao-cvv').value.trim();
        
        try {
            // Valores padrão de contingência para evitar que campos nulos quebrem o Asaas
            let cpfAluno = "00000000000"; let telAluno = "79999999999"; let cepAluno = "49000000"; 
            let ruaAluno = "Rua não informada"; let numAluno = "SN"; let compAluno = "";

            const alunoDoc = await db.collection("alunos").doc(auth.currentUser.id).get();
            if (alunoDoc.exists) {
                const data = alunoDoc.data();
                if (data.cpf) cpfAluno = data.cpf.replace(/\D/g, ''); 
                if (data.telefone) telAluno = data.telefone.replace(/\D/g, '');
                if (data.cep) cepAluno = data.cep.replace(/\D/g, ''); 
                if (data.rua) ruaAluno = data.rua; 
                if (data.numero) numAluno = data.numero;
                if (data.complemento) compAluno = data.complemento;
            }

            // Payload estritamente formatado com as regras de API do Asaas
            const payload = {
                creditCard: { 
                    holderName: holder, 
                    number: number, 
                    expiryMonth: month, 
                    expiryYear: year, 
                    ccv: cvv 
                },
                creditCardHolderInfo: { 
                    name: auth.currentUser.name || holder, 
                    email: auth.currentUser.email, 
                    cpfCnpj: cpfAluno, 
                    mobilePhone: telAluno, 
                    postalCode: cepAluno,
                    address: ruaAluno, 
                    addressNumber: numAluno, 
                    complement: compAluno
                }
            };

            // Rota de POST corrigida apontando para a API local (Vercel Serverless)
            const urlPagamento = `${this.asaasUrl}?endpoint=payments/${idCobranca}/payWithCreditCard`;
            
            const resCartao = await fetch(urlPagamento, { 
                method: 'POST', 
                headers: { 
                    'Content-Type': 'application/json'
                }, 
                body: JSON.stringify(payload) 
            });
            
            const dadosPagamento = await resCartao.json();
            
            if (dadosPagamento.errors && dadosPagamento.errors.length > 0) { 
                alert("Erro no Asaas: " + dadosPagamento.errors[0].description); 
                return; 
            }
            
            alert("Pagamento/Assinatura realizada com sucesso! OSS."); 
            this.carregarDadosFinanceirosReal();
        } catch (e) { 
            console.error("Erro no processamento do cartão:", e);
            alert("Falha ao se conectar à API. Verifique os logs.");
            this.carregarDadosFinanceirosReal(); 
        }
    },

    injetarElementosVisuais() {
        if (document.getElementById('container-botoes-dinamicos')) return;
        const inputBusca = document.getElementById('input-busca-aluno');
        if (inputBusca) {
            const btnContainer = document.createElement('div');
            btnContainer.id = 'container-botoes-dinamicos'; btnContainer.style = 'display: flex; gap: 8px; margin-bottom: 12px; width: 100%;';
            btnContainer.innerHTML = `<button id="filter-btn-all" onclick="academia.filtrarCategoriaAlunos('all')" style="flex: 1; padding: 10px; border-radius: 10px; font-size: 0.75rem; font-weight: 700; cursor: pointer; border: 1px solid var(--border-light);">TODOS</button><button id="filter-btn-adult" onclick="academia.filtrarCategoriaAlunos('adult')" style="flex: 1; padding: 10px; border-radius: 10px; font-size: 0.75rem; font-weight: 700; cursor: pointer; border: 1px solid var(--border-light);">ADULTOS</button><button id="filter-btn-kids" onclick="academia.filtrarCategoriaAlunos('kids')" style="flex: 1; padding: 10px; border-radius: 10px; font-size: 0.75rem; font-weight: 700; cursor: pointer; border: 1px solid var(--border-light);">KIDS</button>`;
            inputBusca.parentNode.insertBefore(btnContainer, inputBusca);
            this.anonymousStyles();
        }
    },

    anonymousStyles() {
        const tipo = academia.categoriaFiltroAtual || "all";
        const botoes = { all: "filter-btn-all", adult: "filter-btn-adult", kids: "filter-btn-kids" };
        for (const key in botoes) {
            const btn = document.getElementById(botoes[key]); if (!btn) continue;
            if (key === tipo) { btn.style.backgroundColor = "var(--accent-blue)"; btn.style.color = "white"; } 
            else { btn.style.backgroundColor = "var(--bg-main)"; btn.style.color = "var(--text-secondary)"; }
        }
    }
};

document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { GaditasFiltros.init(); }, 400); });
