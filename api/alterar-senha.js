import admin from 'firebase-admin';

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId:   process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey:  process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
        })
    });
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { uid, email, novaSenha } = req.body || {};
    if (!novaSenha || novaSenha.length < 6) {
        return res.status(400).json({ error: 'novaSenha (mín. 6 chars) é obrigatória' });
    }

    try {
        // Tenta pelo UID do Auth primeiro
        if (uid) {
            try {
                await admin.auth().updateUser(uid, { password: novaSenha });
                return res.status(200).json({ ok: true });
            } catch (e) {
                if (e.code !== 'auth/user-not-found') throw e;
            }
        }

        // Se não encontrou pelo UID, busca pelo email
        if (email) {
            let authUser;
            try {
                authUser = await admin.auth().getUserByEmail(email);
            } catch (e) {
                if (e.code === 'auth/user-not-found') {
                    // Cria a conta no Auth
                    authUser = await admin.auth().createUser({ email, password: novaSenha });
                    return res.status(200).json({ ok: true, created: true });
                }
                throw e;
            }
            await admin.auth().updateUser(authUser.uid, { password: novaSenha });
            return res.status(200).json({ ok: true });
        }

        return res.status(400).json({ error: 'uid ou email são obrigatórios' });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}
