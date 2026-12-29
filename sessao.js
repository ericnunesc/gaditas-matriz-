// Garante um login (no mínimo anônimo) antes de qualquer acesso ao Firestore.
// Precisa vir depois dos SDKs do Firebase e antes dos scripts que usam o banco.
(function () {
    let pronta;
    function sessaoPronta() {
        return pronta || (pronta = new Promise(resolve => {
            const fa = firebase.auth();
            const parar = fa.onAuthStateChanged(user => {
                setTimeout(() => parar(), 0);
                if (user) return resolve();
                // Se falhar (sem rede, por exemplo), segue como antes
                fa.signInAnonymously().catch(e => console.warn('sessao:', e.message)).then(resolve);
            });
        }));
    }

    const fs = firebase.firestore;
    const esperar = (classe, metodo) => {
        const original = classe.prototype[metodo];
        classe.prototype[metodo] = function (...args) {
            return sessaoPronta().then(() => original.apply(this, args));
        };
    };
    ['get', 'set', 'update', 'delete'].forEach(m => esperar(fs.DocumentReference, m));
    esperar(fs.CollectionReference, 'add');
    esperar(fs.Query, 'get');
    esperar(fs.WriteBatch, 'commit');
    esperar(fs.Firestore, 'runTransaction');

    // onSnapshot devolve na hora uma função para cancelar
    [fs.DocumentReference, fs.Query].forEach(classe => {
        const original = classe.prototype.onSnapshot;
        classe.prototype.onSnapshot = function (...args) {
            let cancelar, cancelado = false;
            sessaoPronta().then(() => { if (!cancelado) cancelar = original.apply(this, args); });
            return () => { cancelado = true; if (cancelar) cancelar(); };
        };
    });
})();
