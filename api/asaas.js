// api/asaas.js
// Só as operações que as telas do app realmente usam. O resto da conta Asaas
// (transferências, chaves Pix, pagamento de contas, webhooks, saldo...) fica bloqueado.
const ID = '[A-Za-z0-9_-]+';
const PERMITIDO = {
    GET:    ['customers', `customers/${ID}`, 'payments', `payments/${ID}`, `payments/${ID}/pixQrCode`, 'subscriptions', `subscriptions/\${ID}/invoiceSettings`],
    POST:   ['customers', `customers/${ID}`, 'payments', `payments/${ID}/receiveInCash`, `payments/${ID}/payWithCreditCard`, 'subscriptions', `subscriptions/${ID}`, `subscriptions/${ID}/invoiceSettings`],
    PUT:    [`customers/${ID}`],
    DELETE: [`payments/${ID}`, `subscriptions/${ID}`],
};

export default async function handler(req, res) {
    // Sem cabeçalhos CORS: só as páginas do próprio app conseguem ler as respostas no navegador
    const { endpoint } = req.query;

    if (typeof endpoint !== 'string' || !endpoint) {
        return res.status(400).json({ error: "O parâmetro 'endpoint' é obrigatório na requisição." });
    }

    // Comparação exata: barra também "../", "?" e outros truques dentro do endpoint
    const rota = endpoint.replace(/^\//, '');
    const liberado = (PERMITIDO[req.method] || []).some(p => new RegExp(`^${p}$`).test(rota));
    if (!liberado) {
        console.warn('Asaas bloqueado:', req.method, endpoint);
        return res.status(403).json({ error: 'Operação não permitida.' });
    }

    const asaasApiKey = process.env.ASAAS_API_KEY;
    const asaasUrl = process.env.ASAAS_URL;

    if (!asaasApiKey || !asaasUrl) {
        return res.status(500).json({ error: "Variáveis de ambiente ASAAS_API_KEY ou ASAAS_URL em falta na Vercel." });
    }

    try {
        const queryParams = new URLSearchParams(req.query);
        queryParams.delete('endpoint'); 

        // Limpa barras duplas acidentais na rota final para evitar rejeição no gateway
        const urlBaseLimpa = asaasUrl.endsWith('/') ? asaasUrl.slice(0, -1) : asaasUrl;
        const endpointLimpo = endpoint.startsWith('/') ? endpoint.substring(1) : endpoint;
        const stringParams = queryParams.toString();
        
        const urlFinal = `${urlBaseLimpa}/${endpointLimpo}${stringParams ? '?' + stringParams : ''}`;

        const config = {
            method: req.method,
            headers: {
                'access_token': asaasApiKey.trim(), // Remove espaços invisíveis automáticos do token
                'Content-Type': 'application/json',
                'User-Agent': 'GaditasMatrizApp' // Obrigatório pelo Asaas para evitar o erro 401
            }
        };

        if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
            config.body = JSON.stringify(req.body);
        }

        const respostaAsaas = await fetch(urlFinal, config);

        // DELETE e alguns endpoints retornam 204 sem body — não tentar parsear JSON
        const text = await respostaAsaas.text();
        const dados = text ? JSON.parse(text) : { success: true };

        return res.status(respostaAsaas.status).json(dados);

    } catch (error) {
        console.error("❌ Erro Proxy Asaas:", error);
        return res.status(500).json({ error: "Erro interno na ponte com o Asaas", details: error.message });
    }
}
