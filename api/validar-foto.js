// api/validar-foto.js
// Recebe imagem em base64 e verifica se contém rosto/corpo de pessoa
// Usa Claude claude-haiku-5-5 Vision para análise confiável

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { imageBase64, mimeType = 'image/jpeg' } = req.body || {};
    if (!imageBase64) return res.status(400).json({ ok: false, msg: 'Imagem não recebida.' });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(500).json({ ok: false, msg: 'Configuração ausente.' });

    try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                model: 'claude-haiku-4-5',
                max_tokens: 50,
                messages: [{
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: { type: 'base64', media_type: mimeType, data: imageBase64 }
                        },
                        {
                            type: 'text',
                            text: 'Esta imagem contém o rosto ou o corpo de uma pessoa humana visível? Responda apenas: SIM ou NAO.'
                        }
                    ]
                }]
            })
        });

        const data = await response.json();
        const resposta = (data?.content?.[0]?.text || '').trim().toUpperCase();
        const temPessoa = resposta.startsWith('SIM');
        return res.status(200).json({ ok: temPessoa, msg: temPessoa ? '' : 'Nenhuma pessoa detectada. Envie uma selfie ou foto com seu rosto visível.' });
    } catch (e) {
        // Em caso de erro de rede, aceita (não bloqueia o usuário)
        return res.status(200).json({ ok: true, msg: '' });
    }
}
