// api/notificacoes-comemorativas.js
// Cron diário (8h de Brasília): no primeiro dia de cada data comemorativa, avisa os alunos.
// Usa os mesmos temas, datas e mensagens da tela de configurações (datas-comemorativas.js).

import admin from 'firebase-admin';
import '../datas-comemorativas.js';

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
        })
    });
}

const db = admin.firestore();
const ICONE = 'https://gaditas-matriz.vercel.app/gaditasstore.png';

export default async function handler(req, res) {
    const hojeISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const [ano, mes, dia] = hojeISO.split('-').map(Number);

    // Envio único da noite da virada de 2026: só vale em 31/12/2026 e só uma vez
    const virada = req.query.virada === '1' && hojeISO === '2026-12-31';
    if (!virada && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
        return res.status(401).json({ error: 'Não autorizado' });
    }

    try {
        const cfgDoc = await db.collection('configuracoes').doc('admin_config').get();
        const cfg = cfgDoc.data() || {};
        const c = { modo: 'auto', desligadas: [], mensagens: {}, ...(cfg.datasComemorativas || {}) };
        const temas = globalThis.datasComemorativas;
        const tema = virada ? temas.TEMAS.find(t => t.chave === 'ano_novo') : temas.doDia(c, new Date(ano, mes - 1, dia));

        if (!virada) {
            if (cfg.lutoAtivo && cfg.lutoNome) return res.status(200).json({ ok: true, msg: 'Modo luto ligado' });
            if (!tema) return res.status(200).json({ ok: true, msg: 'Sem data comemorativa hoje' });
            // O Ano Novo começa a enfeitar em dezembro, mas o aviso sai no dia 1º
            if (tema.chave === 'ano_novo' && mes !== 1) return res.status(200).json({ ok: true, msg: 'Aviso de Ano Novo sai em janeiro' });
        }

        // Cada aviso sai uma vez por ano
        const lock = db.collection('cron_locks').doc(virada ? 'comemora_virada_2026' : `comemora_${tema.chave}_${ano}`);
        try {
            await lock.create({ executadoEm: new Date().toISOString() });
        } catch (e) {
            if (e.code === 6) return res.status(200).json({ ok: true, msg: 'Este aviso já foi enviado' });
            throw e;
        }

        const snap = await db.collection('alunos').where('fcmToken', '!=', null).get();
        const tokens = [...new Set(snap.docs.map(d => d.data())
            .filter(a => a.fcmToken && !['trancado', 'inativo'].includes(a.status))
            .map(a => a.fcmToken))];

        const title = `${tema.icone} ${tema.nome}`;
        const body = (c.mensagens?.[tema.chave] || '').trim() || tema.msg;
        let sucesso = 0, falha = 0;
        for (let i = 0; i < tokens.length; i += 500) {
            const r = await admin.messaging().sendEach(tokens.slice(i, i + 500).map(token => ({
                token,
                notification: { title, body },
                webpush: { notification: { icon: ICONE, badge: ICONE, vibrate: [200, 100, 200] } }
            })));
            sucesso += r.successCount;
            falha += r.failureCount;
        }
        await lock.set({ sucesso, falha }, { merge: true });
        return res.status(200).json({ ok: true, tema: tema.chave, sucesso, falha });
    } catch (e) {
        console.error('Erro no aviso comemorativo:', e);
        return res.status(500).json({ error: e.message });
    }
}
