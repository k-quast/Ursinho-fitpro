// Base de dados padrão se o LocalStorage estiver vazio
const DEFAULT_DATA = {
    usuario: { nome: "Amiga Fitness", pesoAtual: 65.0, pesoInicial: 65.0, pesoMeta: 55.0, altura: 1.60, level: 1, xp: 0, moedas: 50 },
    agua: { meta: 2000, atual: 0 },
    missoes: [
        { id: 1, texto: "Beber pelo menos 1L de água", concluida: false, xp: 20 },
        { id: 2, texto: "Completar 1 treino diário", concluida: false, xp: 40 },
        { id: 3, texto: "Registrar o peso de hoje", concluida: false, xp: 15 }
    ],
    historicoPeso: [
        { data: "01/06", peso: 65.0 }
    ],
    itensComprados: [],
    temaAtivo: "theme-rosa"
};

let appData = JSON.parse(localStorage.getItem("ursinho_fit_data")) || DEFAULT_DATA;

// Banco de Exercícios Fofos
const BANCO_TREINOS = [
    { id: 1, nome: "Pulos da Ursinha (Polichinelos)", nivel: "iniciante", tempo: 30, xp: 10 },
    { id: 2, nome: "Agachamento Mel e Flor", nivel: "iniciante", tempo: 30, xp: 15 },
    { id: 3, nome: "Abdominal Abraço de Urso", nivel: "intermediario", tempo: 45, xp: 20 },
    { id: 4, nome: "Flexão de Braço Estrela", nivel: "intermediario", tempo: 45, xp: 25 },
    { id: 5, nome: "Burpee Super Cansaço", nivel: "avancado", tempo: 60, xp: 40 }
];

// Gerenciamento de Timer
let timerInterval = null;
let timerTempoRestante = 0;
let treinoEmExecucao = null;

// Inicialização do Aplicativo
window.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
        document.getElementById("splash").style.opacity = "0";
        setTimeout(() => document.getElementById("splash").style.display = "none", 500);
    }, 1500);

    aplicarTema(appData.temaAtivo);
    renderizarTudo();
    configurarPWAInstall();
});

function salvarDados() {
    localStorage.setItem("ursinho_fit_data", JSON.stringify(appData));
}

// Renderização Dinâmica de Elementos da UI
function renderizarTudo() {
    // Top Bar & Perfil
    document.getElementById("header-user-name").innerText = appData.usuario.nome;
    document.getElementById("txt-perfil-nome").innerText = appData.usuario.nome;
    document.getElementById("header-level").innerText = `Nível ${appData.usuario.level}`;
    document.getElementById("txt-perfil-level").innerText = appData.usuario.level;
    document.getElementById("txt-moedas").innerText = appData.usuario.moedas;

    // Cálculo da Barra de XP do topo
    let progressoXP = (appData.usuario.xp / 100) * 100;
    document.getElementById("header-xp-progress").style.width = `${progressoXP}%`;

    // Painel Home de Peso
    document.getElementById("txt-peso-atual").innerText = appData.usuario.pesoAtual.toFixed(1);
    document.getElementById("txt-peso-meta").innerText = appData.usuario.pesoMeta.toFixed(1);
    
    // Cálculo de progresso de perda de peso
    let diferencaTotal = appData.usuario.pesoInicial - appData.usuario.pesoMeta;
    let perdido = appData.usuario.pesoInicial - appData.usuario.pesoAtual;
    let pctPeso = diferencaTotal > 0 ? Math.max(0, Math.min(100, (perdido / diferencaTotal) * 100)) : 100;
    document.getElementById("barra-peso").style.width = `${pctPeso}%`;

    // Água
    document.getElementById("txt-agua-atual").innerText = appData.agua.atual;
    document.getElementById("txt-agua-meta").innerText = appData.agua.meta;
    document.getElementById("lbl-agua-total").innerText = appData.agua.atual;
    
    let pctAgua = Math.min(100, (appData.agua.atual / appData.agua.meta) * 100);
    document.getElementById("onda-agua").style.height = `${pctAgua}%`;
    document.getElementById("lbl-agua-porcentagem").innerText = `${Math.floor(pctAgua)}%`;

    // Atualizar mascote com base no humor/progresso de água
    atualizarHumorUrsinha(pctAgua);

    // Listar Missões
    const listaHome = document.getElementById("lista-missoes-home");
    listaHome.innerHTML = "";
    appData.missoes.forEach(m => {
        let li = document.createElement("li");
        li.className = m.concluida ? "done" : "";
        li.innerHTML = `
            <input type="checkbox" ${m.concluida ? "checked" : ""} onclick="completarMissao(${m.id})">
            <span>${m.texto} <small>(+${m.xp} XP)</small></span>
        `;
        listaHome.appendChild(li);
    });

    // Listar Histórico de Pesos
    const listaHist = document.getElementById("lista-historico-peso");
    listaHist.innerHTML = "";
    appData.historicoPeso.slice().reverse().forEach(h => {
        let li = document.createElement("li");
        li.style.display = "flex";
        li.style.justifyContent = "space-between";
        li.style.padding = "6px 0";
        li.innerHTML = `<span>📅 ${h.data}</span> <strong>${h.peso.toFixed(1)} kg</strong>`;
        listaHist.appendChild(li);
    });

    // Carregar Treinos da Aba Ativa
    filtrarTreino("iniciante");
}

// Navegação entre Abas
function switchTab(tabId, element) {
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));

    document.getElementById(`tab-${tabId}`).classList.add("active");
    if(element) element.classList.add("active");
}

// Ações de Registro de Água
function adicionarAguaRapido(e) {
    e.stopPropagation();
    registrarAgua(250);
}

function registrarAgua(quantidade) {
    appData.agua.atual += quantidade;
    if(appData.agua.atual >= appData.agua.meta) {
        ganharXP(10);
    }
    salvarDados();
    renderizarTudo();
}

function limparAgua() {
    appData.agua.atual = 0;
    salvarDados();
    renderizarTudo();
}

// Humor e Estado Dinâmico do Mascote
function atualizarHumorUrsinha(pctAgua) {
    let avatar = document.getElementById("ursinha-avatar");
    let visualPerfil = document.getElementById("perfil-visual-ursinha");
    let frase = document.getElementById("ursinha-frase");

    // Adiciona adereço se comprado na loja
    let acessorio = appData.itensComprados.includes("coroa") ? "👑" : (appData.itensComprados.includes("laco") ? "🎀" : "🌸");

    if (pctAgua >= 100) {
        avatar.innerText = `🐻${acessorio}💖`;
        visualPerfil.innerText = `🐻${acessorio}💖`;
        frase.innerText = '"Incrivel! Você bateu sua meta de hidratação, estou orgulhosa!"';
    } else if (pctAgua >= 50) {
        avatar.innerText = `🐻${acessorio}✨`;
        visualPerfil.innerText = `🐻${acessorio}✨`;
        frase.innerText = '"Estamos na metade do caminho, continue bebendo água comigo!"';
    } else {
        avatar.innerText = `🐻${acessorio}💤`;
        visualPerfil.innerText = `🐻${acessorio}💤`;
    }
}

// Sistema de Treinos e Cronômetro Móvel
function filtrarTreino(nivel) {
    document.querySelectorAll(".sub-tab").forEach(b => {
        b.classList.remove("active");
        if(b.innerText.toLowerCase().includes(nivel.substring(0,3))) b.classList.add("active");
    });

    const container = document.getElementById("lista-treinos");
    container.innerHTML = "";

    const filtrados = BANCO_TREINOS.filter(t => t.nivel === nivel);
    filtrados.forEach(t => {
        let div = document.createElement("div");
        div.className = "workout-item";
        div.innerHTML = `
            <div>
                <strong>${t.nome}</strong><br>
                <small>⏱️ ${t.tempo}s | +${t.xp} XP</small>
            </div>
            <button class="btn-secondary" onclick="iniciarExercicio(${t.id})">Começar</button>
        `;
        container.appendChild(div);
    });
}

function iniciarExercicio(id) {
    treinoEmExecucao = BANCO_TREINOS.find(t => t.id === id);
    timerTempoRestante = treinoEmExecucao.tempo;
    
    document.getElementById("cronometro-titulo").innerText = treinoEmExecucao.nome;
    document.getElementById("timer-display").innerText = `00:${timerTempoRestante < 10 ? '0' : ''}${timerTempoRestante}`;
    document.getElementById("cronometro-modal").style.display = "block";
    document.getElementById("btn-timer-acao").innerText = "Iniciar";
}

function toggleTimer() {
    if(timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById("btn-timer-acao").innerText = "Retomar";
    } else {
        document.getElementById("btn-timer-acao").innerText = "Pausar";
        timerInterval = setInterval(() => {
            timerTempoRestante--;
            document.getElementById("timer-display").innerText = `00:${timerTempoRestante < 10 ? '0' : ''}${timerTempoRestante}`;
            
            if(timerTempoRestante <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                concluirTreino();
            }
        }, 1000);
    }
}

function concluirTreino() {
    document.getElementById("cronometro-modal").style.display = "none";
    alert(`Parabéns! Você completou: ${treinoEmExecucao.nome}! 🎉`);
    ganharXP(treinoEmExecucao.xp);
    appData.usuario.moedas += 10; // Ganha moedas virtuais
    salvarDados();
    renderizarTudo();
}

function fecharTimer() {
    if(timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    document.getElementById("cronometro-modal").style.display = "none";
}

// Histórico de Peso e Regras de Negócio do IMC
function salvarNovoPeso() {
    let input = document.getElementById("input-novo-peso");
    let peso = parseFloat(input.value);

    if(!peso || peso <= 0) return alert("Digite um peso válido!");

    appData.usuario.pesoAtual = peso;
    
    let hoje = new Date();
    let dataFormatada = `${hoje.getDate() < 10 ? '0':''}${hoje.getDate()}/${(hoje.getMonth()+1) < 10 ? '0':''}${hoje.getMonth()+1}`;
    
    appData.historicoPeso.push({ data: dataFormatada, peso: peso });
    ganharXP(15);
    salvarDados();
    renderizarTudo();
    input.value = "";
    calcularIMC();
}

function calcularIMC() {
    let imc = appData.usuario.pesoAtual / (appData.usuario.altura * appData.usuario.altura);
    document.getElementById("val-imc").innerText = imc.toFixed(1);
    
    let classe = "";
    let desc = "";
    if(imc < 18.5) { classe = "Abaixo do Peso"; desc = "Amiga, coma alimentos mais nutritivos e saudáveis com mais frequência!"; }
    else if(imc < 25) { classe = "Peso Saudável"; desc = "Incrível! Você está no peso ideal. Continue mantendo seus ótimos hábitos!"; }
    else { classe = "Acima do Peso"; desc = "Foco nos treinos diários e em beber bastante água para acelerar seu metabolismo de forma fofa!"; }

    document.getElementById("lbl-imc").innerText = classe;
    document.getElementById("desc-imc").innerText = desc;
    document.getElementById("resultado-imc").style.display = "block";
}

// Sistema de Gamificação (XP, Nível e Lojinha)
function ganharXP(qtd) {
    appData.usuario.xp += qtd;
    if(appData.usuario.xp >= 100) {
        appData.usuario.level += 1;
        appData.usuario.xp = appData.usuario.xp - 100;
        alert(`✨ Maravilhosa! Você subiu para o Nível ${appData.usuario.level}! ✨`);
    }
    salvarDados();
}

function completarMissao(id) {
    let missao = appData.missoes.find(m => m.id === id);
    if(missao && !missao.concluida) {
        missao.concluida = true;
        ganharXP(missao.xp);
        appData.usuario.moedas += 5;
        salvarDados();
        renderizarTudo();
    }
}

function comprarItem(idItem, preco) {
    if(appData.usuario.moedas >= preco && !appData.itensComprados.includes(idItem)) {
        appData.usuario.moedas -= preco;
        appData.itensComprados.push(idItem);
        salvarDados();
        renderizarTudo();
        alert("Acessório comprado e equipado na sua ursinha! 🐻✨");
    } else if(appData.itensComprados.includes(idItem)) {
        alert("Você já possui esse mimo!");
    } else {
        alert("Moedas insuficientes! Treine mais para coletar 🪙.");
    }
}

// Temas e Customizações de Cores
function mudarTema(classeTema) {
    appData.temaAtivo = classeTema;
    salvarDados();
    aplicarTema(classeTema);
}

function aplicarTema(classeTema) {
    document.body.className = "";
    document.body.classList.add(classeTema);
}

function atualizarConfiguracoes() {
    appData.usuario.nome = document.getElementById("cfg-nome").value;
    appData.usuario.pesoMeta = parseFloat(document.getElementById("cfg-meta").value);
    salvarDados();
    renderizarTudo();
    alert("Dados atualizados com sucesso!");
}

// Configuração e Prompt de Instalação Nativa PWA (Android)
let deferredPrompt;
function configurarPWAInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const btnInstalar = document.getElementById('btn-instalar');
        if(btnInstalar) btnInstalar.style.display = 'block';
    });

    const btnInstalar = document.getElementById('btn-instalar');
    if(btnInstalar) {
        btnInstalar.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') {
                    btnInstalar.style.display = 'none';
                }
                deferredPrompt = null;
            }
        });
    }
}
// --- GUARDAR A CHAVE DE IA ---
function salvarApiKey() {
    const key = document.getElementById("cfg-api-key").value.trim();
    if (!key) return alert("Por favor, digite uma chave válida!");
    
    appData.apiKey = key;
    salvarDados();
    alert("✨ Chave de API salva com sucesso! A IA real está ativa!");
}

window.addEventListener("DOMContentLoaded", () => {
    if (appData.apiKey && document.getElementById("cfg-api-key")) {
        document.getElementById("cfg-api-key").value = appData.apiKey;
    }
});

// --- ANALISAR ALIMENTAÇÃO COM IA REAL ---
async function analisarRefeicaoComIA() {
    const apiKey = appData.apiKey || (document.getElementById("cfg-api-key") ? document.getElementById("cfg-api-key").value.trim() : "");
    
    if (!apiKey) {
        alert("⚠️ Insira a sua API Key do Gemini na aba 'Perfil' para usar a IA real!");
        switchTab('perfil');
        return;
    }

    const texto = document.getElementById("input-ia-refeicao").value;
    const tipo = document.getElementById("select-tipo-refeicao").value;

    if (!texto.trim()) return alert("Por favor, descreva o que você comeu!");

    const btnAnalise = document.querySelector(".btn-ai-action");
    const textoOriginal = btnAnalise.innerHTML;
    btnAnalise.innerHTML = "⏳ Consultando IA...";
    btnAnalise.disabled = true;

    const prompt = `Você é a Ursinho Fit, uma assistente nutricional fofa e motivadora. 
    Analise esta refeição (${tipo}): "${texto}".
    Calcule as calorias totais e macronutrientes estimados.
    Responda ESTRITAMENTE num formato JSON válido, sem formatadores markdown:
    {
        "kcal": 350,
        "prot": 20,
        "carb": 40,
        "gord": 10,
        "feedback": "Mensagem fofa e motivadora analisando a refeição."
    }`;

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);

        let rawText = data.candidates[0].content.parts[0].text;
        rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        
        const aiResult = JSON.parse(rawText);

        refeicaoIAPendente = {
            nome: texto,
            tipo: tipo,
            kcal: parseInt(aiResult.kcal) || 0,
            prot: parseInt(aiResult.prot) || 0,
            carb: parseInt(aiResult.carb) || 0,
            gord: parseInt(aiResult.gord) || 0
        };

        document.getElementById("ia-refeicao-nome").innerText = `${tipo}: "${texto.substring(0, 30)}..."`;
        document.getElementById("ia-kcal").innerText = aiResult.kcal;
        document.getElementById("ia-prot").innerText = `${aiResult.prot}g`;
        document.getElementById("ia-carb").innerText = `${aiResult.carb}g`;
        document.getElementById("ia-gord").innerText = `${aiResult.gord}g`;
        document.getElementById("ia-feedback-texto").innerText = `"${aiResult.feedback}"`;

        document.getElementById("resultado-ia-calorias").style.display = "block";

    } catch (erro) {
        alert("Erro na IA do Gemini: " + erro.message);
    } finally {
        btnAnalise.innerHTML = textoOriginal;
        btnAnalise.disabled = false;
    }
            }
