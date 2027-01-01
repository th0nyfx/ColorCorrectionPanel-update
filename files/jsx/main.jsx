/**
 * Color Auto Correction - ExtendScript (Versao 2.9.2)
 *
 * Corrige o bug da v1.x: as propriedades do Lumetri Color sao PLANAS
 * (ADBE Lumetri-0007, -0008, ...) e nao grupos aninhados como
 * "ADBE Lumetri Color-0001" > "ADBE White Balance-0001".
 *
 * Mapa real conferido no After Effects 2026 (26.3):
 *   ADBE Lumetri-0007  Temperature   (-300..300)
 *   ADBE Lumetri-0008  Tint          (-300..300)
 *   ADBE Lumetri-0011  Exposure      (-7..7)
 *   ADBE Lumetri-0012  Contrast      (-150..150)
 *   ADBE Lumetri-0013  Highlights    (-150..150)
 *   ADBE Lumetri-0014  Shadows       (-150..150)
 *   ADBE Lumetri-0015  Whites        (-150..150)
 *   ADBE Lumetri-0016  Blacks        (-150..150)
 *   ADBE Lumetri-0020  Saturation    (0..300, neutro = 100)
 *
 * MatchName do efeito: "ADBE Lumetri".
 */

var AEC_VERSION = "2.9.2";
var AEC_EFFECT_NAME = "Auto Anime Correction";
var AEC_LUM_MATCH = "ADBE Lumetri";

var AEC_PROPS = {
    temperature: "ADBE Lumetri-0007",
    tint:        "ADBE Lumetri-0008",
    exposure:    "ADBE Lumetri-0011",
    contrast:    "ADBE Lumetri-0012",
    highlights:  "ADBE Lumetri-0013",
    shadows:     "ADBE Lumetri-0014",
    whites:      "ADBE Lumetri-0015",
    blacks:      "ADBE Lumetri-0016",
    saturation:  "ADBE Lumetri-0020"
};

var AEC_KEYS = [
    "temperature", "tint", "exposure", "contrast", "saturation",
    "highlights", "shadows", "whites", "blacks"
];

// Propriedades extras do Lumetri (bloco Creative e Vignette) - tambem planas
var AEC_CREATIVE_PROPS = {
    fade:        "ADBE Lumetri-0028",  // Faded Film (0..150)
    sharpen:     "ADBE Lumetri-0029",  // Sharpen (-100..100)
    vibrance:    "ADBE Lumetri-0030",  // Vibrance (-100..100)
    saturation:  "ADBE Lumetri-0031",  // Saturation criativa (0..300, relativa)
    tintBalance: "ADBE Lumetri-0033"   // Tint Balance (-150..150)
};

var AEC_VIGNETTE_PROPS = {
    amount:    "ADBE Lumetri-0051",    // Amount (-5..5)
    midpoint:  "ADBE Lumetri-0052",    // Midpoint (0..100)
    roundness: "ADBE Lumetri-0053",    // Roundness (-100..100)
    feather:   "ADBE Lumetri-0054"     // Feather (0..100)
};

var AEC_CREATIVE_NEUTRAL = { fade: 0, sharpen: 0, vibrance: 0, saturation: 0, tintBalance: 0 };
var AEC_CREATIVE_RELATIVE = { saturation: true };
var AEC_VIGNETTE_NEUTRAL = { amount: 0, midpoint: 50, roundness: 0, feather: 50 };

// Efeitos adicionais (camadas de "lente"/"pelicula") criados pelo script.
// Todos usam o prefixo "AAC " para serem encontrados/removidos com seguranca
// sem mexer em efeitos que o usuario tenha adicionado por conta propria.
var AEC_EXTRA_PREFIX = "AAC ";
var AEC_EXTRA_GLOW = "AAC Glow";
var AEC_EXTRA_GRAIN = "AAC Grain";
var AEC_EXTRA_MATCHES = { glow: "ADBE Glo2", grain: "ADBE Noise" };

var AEC_GLOW_PROPS = {
    threshold: "ADBE Glo2-0002",       // Glow Threshold (0..255)
    radius:    "ADBE Glo2-0003",       // Glow Radius (0..1000)
    intensity: "ADBE Glo2-0004"        // Glow Intensity (0..255)
};

var AEC_NOISE_PROPS = {
    amount: "ADBE Noise-0001"          // Amount of Noise (0..100)
};

// ---- Grad Exposure (exposicao em degrade, inspirado no Grad do Magic Bullet Looks) ----
// Implementado como ate 4 camadas de ajuste empilhadas na composicao:
//  "AAC Grad Exposure", "AAC Grad Exposure 2", ... (a 1a fica no topo).
// Cada camada tem:
//  - mascara retangular meio-plano com feather (transicao) perpendicular a direcao
//  - Lumetri (renomeado "AAC Grad Exposure") com Exposure (-3..+3 stops) e
//    Temperature (-100..+100, tingimento quente/frio)
// O angulo segue a convencao matematica em tela: 0 = direita, 90 = topo,
// 180 = esquerda, 270 = base (direcao em que a exposicao AUMENTA).
// Spec (texto) de uma pilha de grads: "stops,angle,position,width,temp;..."
var AEC_GRAD_LAYER = "AAC Grad Exposure";
var AEC_GRAD_EFFECT = "AAC Grad Exposure";
var AEC_GRAD_PROP_EXPOSURE = "ADBE Lumetri-0011";
var AEC_GRAD_PROP_TEMP = "ADBE Lumetri-0007";
var AEC_GRAD_MIN = -3, AEC_GRAD_MAX = 3;
var AEC_GRAD_TEMP_MIN = -100, AEC_GRAD_TEMP_MAX = 100;
var AEC_GRAD_MAX_LAYERS = 4;
var AEC_GRAD_RE = /stops=(-?[0-9.]+) angle=(-?[0-9.]+) position=(-?[0-9.]+) width=(-?[0-9.]+)(?: temp=(-?[0-9.]+))?(?: shape=([01]))?/;

// ---- Estado global do painel (v2.9) ----
// Intensidade (0..1) aplicada aos presets/looks/Meus presets: mistura o preset
// com o neutro (sliders, Creative, Vignette, Glow, Grain e grads).
$.global.aecIntensity = 1;
// Chave (comp + camadas selecionadas) da ultima aplicacao: usada para a
// intensidade "ao vivo" so reaplicar se a selecao continuar a mesma.
$.global.aecLastApplyKey = null;
// Pilha de desfazer (snapshots do estado das camadas/grads antes de cada aplicacao)
$.global.aecUndoStack = [];
var AEC_UNDO_MAX = 12;

// saturation e relativa (0 = neutro, vira 100 + valor no Lumetri)
// Os mesmos valores/labels/ids estao em index.html (PRESETS/LIBRARY_LIST);
// se alterar aqui, altere la tambem.
var AEC_PRESETS = {
    // ---- basicos ----
    soft: {
        label: "Suave",
        params: { temperature: 6,  tint: -3, exposure: 0,    contrast: 3, saturation: 8,  highlights: 4,  shadows: -5,  whites: 3, blacks: -3 }
    },
    medium: {
        label: "Medio",
        params: { temperature: 10, tint: -5, exposure: 0,    contrast: 5, saturation: 15, highlights: 8,  shadows: -10, whites: 5, blacks: -5 }
    },
    strong: {
        label: "Forte",
        params: { temperature: 16, tint: -8, exposure: 0.25, contrast: 8, saturation: 25, highlights: 12, shadows: -15, whites: 8, blacks: -8 }
    },

    // ---- biblioteca: quentes ----
    golden: {
        label: "Hora Dourada",
        params: { temperature: 55, tint: 4,   exposure: 0.35, contrast: 12, saturation: 22,  highlights: 6,   shadows: 10,  whites: 8,   blacks: -4 }
    },
    sunset: {
        label: "Por do Sol",
        params: { temperature: 85, tint: 10,  exposure: 0.15, contrast: 25, saturation: 38,  highlights: 12,  shadows: 18,  whites: 10,  blacks: -10 }
    },
    retro: {
        label: "Retro",
        params: { temperature: 48, tint: 8,   exposure: 0,    contrast: 10, saturation: -32, highlights: 6,   shadows: 14,  whites: 6,   blacks: 12 }
    },

    // ---- biblioteca: frios ----
    night: {
        label: "Noite de Lua",
        params: { temperature: -65, tint: 6,  exposure: -0.55, contrast: 8,  saturation: -18, highlights: -10, shadows: -20, whites: -6,  blacks: -12 }
    },
    winter: {
        label: "Inverno",
        params: { temperature: -40, tint: -6, exposure: 0.05,  contrast: 6,  saturation: -8,  highlights: 4,   shadows: 6,   whites: 4,   blacks: -4 }
    },
    moody: {
        label: "Melancolico",
        params: { temperature: -30, tint: 4,  exposure: -0.35, contrast: 16, saturation: -30, highlights: -15, shadows: -25, whites: -10, blacks: -8 }
    },

    // ---- biblioteca: cinema ----
    tealorange: {
        label: "Teal & Orange",
        params: { temperature: 22, tint: -2,  exposure: 0.05, contrast: 26, saturation: 14,  highlights: 10,  shadows: 4,   whites: 8,   blacks: -8 }
    },
    cinema: {
        label: "Cinematico",
        params: { temperature: -18, tint: 2,  exposure: -0.1, contrast: 32, saturation: -22, highlights: -8,  shadows: -10, whites: 6,   blacks: -14 }
    },
    macabre: {
        label: "Macabro",
        params: { temperature: -25, tint: -28, exposure: -0.3, contrast: 24, saturation: -20, highlights: -8, shadows: -18, whites: -6,  blacks: -12 }
    },

    // ---- biblioteca: estilizados ----
    classic: {
        label: "Anime Classico",
        params: { temperature: 18, tint: 6,   exposure: 0.2,  contrast: 30, saturation: 35,  highlights: 10,  shadows: 8,   whites: 10,  blacks: -12 }
    },
    pastel: {
        label: "Pastel",
        params: { temperature: 12, tint: 8,   exposure: 0.45, contrast: -18, saturation: -6, highlights: -12, shadows: 30,  whites: -6,  blacks: 22 }
    },
    dreamy: {
        label: "Sonho",
        params: { temperature: 10, tint: 12,  exposure: 0.55, contrast: -10, saturation: 12, highlights: 22,  shadows: 25,  whites: 12,  blacks: 14 }
    },
    vivid: {
        label: "Pop Vivido",
        params: { temperature: 8,  tint: 0,   exposure: 0.1,  contrast: 20, saturation: 55,  highlights: 6,   shadows: -8,  whites: 8,   blacks: -8 }
    },
    neon: {
        label: "Neon",
        params: { temperature: -20, tint: 22, exposure: 0.1,  contrast: 28, saturation: 48,  highlights: 12,  shadows: 8,   whites: 10,  blacks: -10 }
    },

    // ================= LOOKS (inspirados em Magic Bullet Looks) =================
    // Cada look = Lumetri (basico + Creative + Vignette) + efeitos extras
    // opcionais: AAC Glow (Glow) e AAC Grain (Noise). glow: { threshold, radius,
    // intensity }; noise: valor 0..100.
    // Alguns looks trazem tambem "grad": pilha de grads (spec
    // "stops,angle,position,width,temp;...") aplicada no lugar dos grads atuais.

    // ---- Cinema ----
    blockbuster: {
        label: "Blockbuster",
        params: { temperature: 18, tint: -4, exposure: 0.05, contrast: 22, saturation: 8, highlights: 8, shadows: 4, whites: 8, blacks: -10 },
        creative: { fade: 8, vibrance: 25, tintBalance: 0 },
        vignette: { amount: -1.6, midpoint: 45, feather: 65, roundness: 0 },
        glow: { threshold: 190, radius: 28, intensity: 0.55 },
        grad: "-1,90,58,40,0;0.9,35,30,55,30"
    },
    dayfornight: {
        label: "Day for Night",
        params: { temperature: -40, tint: 6, exposure: -0.55, contrast: 14, saturation: -22, highlights: -14, shadows: -18, whites: -8, blacks: -8 },
        creative: { fade: 12, vibrance: -10 },
        vignette: { amount: -2.2, midpoint: 46, feather: 60, roundness: 0 },
        glow: { threshold: 170, radius: 40, intensity: 0.5 },
        grad: "-0.9,90,62,45,-35"
    },
    bleach: {
        label: "Bleach Bypass",
        params: { temperature: -6, tint: 0, exposure: 0.1, contrast: 38, saturation: -38, highlights: 6, shadows: -6, whites: 10, blacks: -6 },
        creative: { fade: 6, vibrance: -20, sharpen: 18 },
        vignette: { amount: -1.4, midpoint: 48, feather: 55, roundness: 0 },
        noise: 4
    },
    noir: {
        label: "Noir",
        params: { temperature: 0, tint: 0, exposure: 0.05, contrast: 36, saturation: -100, highlights: 8, shadows: -8, whites: 10, blacks: -12 },
        creative: { fade: 5, sharpen: 14 },
        vignette: { amount: -2.6, midpoint: 42, feather: 70, roundness: 0 },
        glow: { threshold: 200, radius: 20, intensity: 0.3 },
        noise: 6
    },
    hero: {
        label: "Hero Shot",
        params: { temperature: 32, tint: 2, exposure: 0.15, contrast: 18, saturation: 10, highlights: 12, shadows: 12, whites: 8, blacks: -6 },
        creative: { fade: 4, vibrance: 18, tintBalance: 4 },
        vignette: { amount: -1.8, midpoint: 46, feather: 62, roundness: 0 },
        glow: { threshold: 175, radius: 46, intensity: 0.8 },
        grad: "0.9,90,38,50,25"
    },

    // ---- Filme ----
    kodak: {
        label: "Kodak 400",
        params: { temperature: 26, tint: 4, exposure: 0.12, contrast: 10, saturation: 14, highlights: -6, shadows: 14, whites: -4, blacks: 8 },
        creative: { fade: 28, vibrance: 12, tintBalance: 3 },
        vignette: { amount: -1.0, midpoint: 50, feather: 60, roundness: 0 },
        noise: 7
    },
    fuji: {
        label: "Fuji Soft",
        params: { temperature: -18, tint: 2, exposure: 0.2, contrast: -8, saturation: -6, highlights: -10, shadows: 20, whites: -6, blacks: 14 },
        creative: { fade: 30, vibrance: 10 },
        vignette: { amount: -0.8, midpoint: 52, feather: 65, roundness: 0 },
        noise: 5
    },
    cinestill: {
        label: "CineStill 800T",
        params: { temperature: -45, tint: 8, exposure: -0.1, contrast: 12, saturation: 6, highlights: 0, shadows: 8, whites: 0, blacks: -6 },
        creative: { fade: 14, vibrance: 15 },
        vignette: { amount: -1.5, midpoint: 48, feather: 60, roundness: 0 },
        glow: { threshold: 150, radius: 60, intensity: 1.25 },
        noise: 8
    },
    polaroid: {
        label: "Polaroid",
        params: { temperature: 22, tint: 10, exposure: 0.25, contrast: -12, saturation: -12, highlights: -8, shadows: 26, whites: -8, blacks: 26 },
        creative: { fade: 45, vibrance: 6 },
        vignette: { amount: -1.2, midpoint: 55, feather: 65, roundness: 0 },
        noise: 4
    },
    lomo: {
        label: "Lomo",
        params: { temperature: -8, tint: -6, exposure: 0.05, contrast: 34, saturation: 38, highlights: 6, shadows: -10, whites: 8, blacks: -14 },
        creative: { fade: 6, vibrance: 30, tintBalance: -6 },
        vignette: { amount: -3.2, midpoint: 40, feather: 55, roundness: 0 },
        noise: 3,
        grad: "-1.1,90,58,38,0"
    },

    // ---- Lente ----
    promist: {
        label: "Pro-Mist",
        params: { temperature: 8, tint: 2, exposure: 0.18, contrast: -6, saturation: 2, highlights: 14, shadows: 18, whites: 6, blacks: 10 },
        creative: { fade: 16, vibrance: 10, sharpen: -10 },
        vignette: { amount: -0.6, midpoint: 52, feather: 70, roundness: 0 },
        glow: { threshold: 140, radius: 70, intensity: 0.95 }
    },
    halation: {
        label: "Halation",
        params: { temperature: 12, tint: 4, exposure: 0.12, contrast: 10, saturation: 8, highlights: 10, shadows: 6, whites: 8, blacks: -4 },
        creative: { fade: 8, vibrance: 14, tintBalance: 3 },
        vignette: { amount: -1.2, midpoint: 48, feather: 62, roundness: 0 },
        glow: { threshold: 165, radius: 55, intensity: 1.1 },
        noise: 3
    },
    neonlens: {
        label: "Neon Dream",
        params: { temperature: -16, tint: 14, exposure: 0.12, contrast: 18, saturation: 28, highlights: 10, shadows: 10, whites: 8, blacks: -8 },
        creative: { fade: 10, vibrance: 30, tintBalance: 8 },
        vignette: { amount: -1.6, midpoint: 46, feather: 60, roundness: 0 },
        glow: { threshold: 150, radius: 80, intensity: 1.35 },
        grad: "1.2,0,22,55,35"
    },

    // ---- Criativo ----
    vhs: {
        label: "VHS 90s",
        params: { temperature: 10, tint: -4, exposure: 0.1, contrast: -10, saturation: 12, highlights: -8, shadows: 16, whites: -6, blacks: 18 },
        creative: { fade: 35, vibrance: 12, sharpen: -20 },
        vignette: { amount: -1.0, midpoint: 50, feather: 60, roundness: 0 },
        glow: { threshold: 150, radius: 35, intensity: 0.7 },
        noise: 12
    },
    sepia: {
        label: "Sepia Antiga",
        params: { temperature: 48, tint: 6, exposure: 0.05, contrast: 8, saturation: -80, highlights: -6, shadows: 18, whites: -6, blacks: 16 },
        creative: { fade: 34 },
        vignette: { amount: -2.4, midpoint: 44, feather: 75, roundness: 0 },
        noise: 9
    },
    animefilm: {
        label: "Anime Film",
        params: { temperature: 10, tint: 2, exposure: 0.08, contrast: 14, saturation: 12, highlights: 0, shadows: 10, whites: 0, blacks: 4 },
        creative: { fade: 18, vibrance: 18, tintBalance: 2 },
        vignette: { amount: -1.0, midpoint: 50, feather: 60, roundness: 0 },
        glow: { threshold: 180, radius: 30, intensity: 0.6 },
        noise: 3
    },

    // ---- Anime (v2.9) ----
    shinkai: {
        label: "Shinkai Skies",
        params: { temperature: -12, tint: 4, exposure: 0.22, contrast: 16, saturation: 22, highlights: 10, shadows: 16, whites: 6, blacks: 6 },
        creative: { fade: 6, vibrance: 32, tintBalance: 2, sharpen: 8 },
        vignette: { amount: -0.6, midpoint: 52, feather: 70, roundness: 0 },
        glow: { threshold: 170, radius: 40, intensity: 0.7 },
        grad: "0.7,45,35,55,20"
    },
    animesunset: {
        label: "Sunset Anime",
        params: { temperature: 42, tint: 12, exposure: 0.12, contrast: 18, saturation: 30, highlights: 14, shadows: 14, whites: 8, blacks: -4 },
        creative: { fade: 12, vibrance: 26, tintBalance: 5 },
        vignette: { amount: -1.0, midpoint: 48, feather: 62, roundness: 0 },
        glow: { threshold: 160, radius: 55, intensity: 0.95 },
        grad: "0.9,270,28,50,35"
    },
    neonnight: {
        label: "Noite Neon",
        params: { temperature: -28, tint: 18, exposure: -0.05, contrast: 22, saturation: 34, highlights: 10, shadows: 12, whites: 6, blacks: -8 },
        creative: { fade: 8, vibrance: 30, tintBalance: 9 },
        vignette: { amount: -1.6, midpoint: 44, feather: 58, roundness: 0 },
        glow: { threshold: 140, radius: 70, intensity: 1.2 },
        grad: "-0.7,90,60,45,-25"
    },
    pastelcandy: {
        label: "Pastel Candy",
        params: { temperature: 8, tint: 10, exposure: 0.35, contrast: -16, saturation: -4, highlights: -10, shadows: 26, whites: -6, blacks: 20 },
        creative: { fade: 26, vibrance: 8, tintBalance: 4 },
        vignette: { amount: -0.4, midpoint: 55, feather: 72, roundness: 0 },
        glow: { threshold: 175, radius: 46, intensity: 0.8 }
    },
    ghibli: {
        label: "Ghibli-like",
        params: { temperature: 14, tint: -8, exposure: 0.14, contrast: 10, saturation: 18, highlights: 4, shadows: 12, whites: 2, blacks: 8 },
        creative: { fade: 10, vibrance: 22, tintBalance: -3 },
        vignette: { amount: -0.7, midpoint: 50, feather: 66, roundness: 0 },
        glow: { threshold: 185, radius: 32, intensity: 0.5 },
        noise: 2
    },
    cel: {
        label: "Cel Shine",
        params: { temperature: 6, tint: 2, exposure: 0.16, contrast: 24, saturation: 30, highlights: 12, shadows: 8, whites: 8, blacks: -10 },
        creative: { fade: 3, vibrance: 20, sharpen: 14 },
        vignette: { amount: -0.8, midpoint: 50, feather: 64, roundness: 0 },
        glow: { threshold: 182, radius: 26, intensity: 0.65 }
    }
};

function aecDescribeLayer(layer) {
    var bits = [];
    try { bits.push("nome=" + layer.name); } catch (e) {}
    try { bits.push("matchName=" + layer.matchName); } catch (e) {}
    try { bits.push("hasVideo=" + layer.hasVideo); } catch (e) {}
    return bits.join(", ");
}

function aecGetSelection() {
    var comp = null;
    try { comp = app.project.activeItem; } catch (e) {}
    if (!(comp instanceof CompItem)) {
        return { err: "ative uma composicao na timeline." };
    }
    var layers = comp.selectedLayers;
    if (!layers || layers.length === 0) {
        return { err: "selecione ao menos uma camada." };
    }
    return { layers: layers };
}

// Chave da selecao atual (comp + indices das camadas selecionadas). Usada
// pela atualizacao "ao vivo" da intensidade para nao aplicar em outra camada
// se o usuario trocar a selecao depois de aplicar.
function aecSelectionKey(comp, layers) {
    var ids = [];
    try {
        for (var i = 0; i < layers.length; i++) {
            try { ids.push(String(layers[i].index)); } catch (e1) { ids.push("?"); }
        }
    } catch (e2) {}
    ids.sort();
    return String(comp ? comp.id : "?") + "|" + ids.join(",");
}

// Procura apenas o efeito ja existente (nao adiciona nada)
function aecFindExisting(layer) {
    var effects;
    try { effects = layer.property("Effects"); } catch (e) { effects = null; }
    if (!effects) return null;
    for (var i = 1; i <= effects.numProperties; i++) {
        var p = effects.property(i);
        if (p && p.name === AEC_EFFECT_NAME) return p;
    }
    return null;
}

// Retorna { lum: <efeito> } ou { err: "..." }
function aecFindLum(layer) {
    var effects;
    try { effects = layer.property("Effects"); } catch (e) { effects = null; }
    if (!effects) return { err: "camada nao aceita efeitos (camera/luz?)" };

    // Reaproveita o efeito ja aplicado, se existir
    var existing = aecFindExisting(layer);
    if (existing) return { lum: existing };

    try {
        var e = effects.addProperty(AEC_LUM_MATCH);
        if (!e) return { err: "nao foi possivel adicionar o Lumetri Color" };
        try { e.name = AEC_EFFECT_NAME; } catch (eR) {}
        return { lum: e };
    } catch (err) {
        return { err: "falha ao adicionar Lumetri: " + err.toString() };
    }
}

// Aplica os parametros presentes em params; retorna array de erros (vazio = ok)
function aecSetParams(lum, params) {
    var errs = [];
    for (var i = 0; i < AEC_KEYS.length; i++) {
        var key = AEC_KEYS[i];
        if (params[key] === undefined || params[key] === null) continue;

        var raw = Number(params[key]);
        if (isNaN(raw)) { errs.push(key + ": valor invalido"); continue; }

        var val = (key === "saturation") ? 100 + raw : raw;
        try {
            var prop = lum.property(AEC_PROPS[key]);
            if (!prop) { errs.push(key + ": propriedade nao encontrada"); continue; }
            try {
                if (prop.hasMin && val < prop.minValue) val = prop.minValue;
                if (prop.hasMax && val > prop.maxValue) val = prop.maxValue;
            } catch (eRange) {}
            prop.setValue(val);
        } catch (eSet) {
            errs.push(key + ": " + eSet.toString());
        }
    }
    return errs;
}

function aecReadParams(lum) {
    var out = [];
    for (var i = 0; i < AEC_KEYS.length; i++) {
        var key = AEC_KEYS[i];
        try {
            var v = lum.property(AEC_PROPS[key]).value;
            if (key === "saturation") v = v - 100;
            out.push(key + "=" + v);
        } catch (e) {
            out.push(key + "=?");
        }
    }
    return out.join(", ");
}

// Seta parametros usando um mapa { chave: matchName }. relative = { chave: true }
// para propriedades cujo neutro e 100 (saturation criativa).
function aecSetMapped(target, propMap, params, relative) {
    var errs = [];
    if (!params) return errs;
    for (var key in params) {
        if (!params.hasOwnProperty(key)) continue;
        var id = propMap[key];
        if (!id) { errs.push(key + ": parametro desconhecido"); continue; }
        var raw = Number(params[key]);
        if (isNaN(raw)) { errs.push(key + ": valor invalido"); continue; }
        var val = (relative && relative[key]) ? 100 + raw : raw;
        try {
            var prop = target.property(id);
            if (!prop) { errs.push(key + ": propriedade nao encontrada"); continue; }
            try {
                if (prop.hasMin && val < prop.minValue) val = prop.minValue;
                if (prop.hasMax && val > prop.maxValue) val = prop.maxValue;
            } catch (eRange) {}
            prop.setValue(val);
        } catch (eSet) {
            errs.push(key + ": " + eSet.toString());
        }
    }
    return errs;
}

function aecReadMapped(target, propMap, relative) {
    var out = [];
    for (var key in propMap) {
        if (!propMap.hasOwnProperty(key)) continue;
        try {
            var v = target.property(propMap[key]).value;
            if (relative && relative[key]) v = v - 100;
            out.push(key + "=" + v);
        } catch (e) {
            out.push(key + "=?");
        }
    }
    return out.join(", ");
}

function aecMerged(neutral, overrides) {
    var out = {};
    var k;
    for (k in neutral) { if (neutral.hasOwnProperty(k)) out[k] = neutral[k]; }
    if (overrides) { for (k in overrides) { if (overrides.hasOwnProperty(k)) out[k] = overrides[k]; } }
    return out;
}

// ---- efeitos extras criados pelo script (prefixo "AAC ") ----

function aecIsExtraName(name) {
    return !!(name && name.indexOf(AEC_EXTRA_PREFIX) === 0);
}

// Todos os efeitos "nossos" na camada: Lumetri renomeado + extras AAC
function aecCollectOwn(layer) {
    var out = [];
    var effects = null;
    try { effects = layer.property("Effects"); } catch (e) {}
    if (!effects) return out;
    for (var i = 1; i <= effects.numProperties; i++) {
        var p = null;
        try { p = effects.property(i); } catch (e2) {}
        if (p && (p.name === AEC_EFFECT_NAME || aecIsExtraName(p.name))) out.push(p);
    }
    return out;
}

function aecRemoveExtras(layer) {
    var effects = null;
    try { effects = layer.property("Effects"); } catch (e) { return 0; }
    if (!effects) return 0;
    var removed = 0;
    for (var i = effects.numProperties; i >= 1; i--) {
        var p = null;
        try { p = effects.property(i); } catch (e2) {}
        if (p && aecIsExtraName(p.name)) {
            try { p.remove(); removed++; } catch (e3) {}
        }
    }
    return removed;
}

function aecAddExtra(layer, name, matchName, params, propMap) {
    try {
        var effects = layer.property("Effects");
        var e = effects.addProperty(matchName);
        if (!e) return name + ": nao foi possivel adicionar";
        try { e.name = name; } catch (eN) {}
        var errs = aecSetMapped(e, propMap, params, null);
        if (errs.length) return name + ": " + errs.join(", ");
        return "";
    } catch (err) {
        return name + ": " + err.toString();
    }
}

function aecReadExtras(layer) {
    var effects = null;
    try { effects = layer.property("Effects"); } catch (e) {}
    if (!effects) return "nenhum";
    var parts = [];
    for (var i = 1; i <= effects.numProperties; i++) {
        var p = null;
        try { p = effects.property(i); } catch (e2) {}
        if (!p || !aecIsExtraName(p.name)) continue;
        if (p.name === AEC_EXTRA_GLOW) {
            parts.push(AEC_EXTRA_GLOW + "(" + aecReadMapped(p, AEC_GLOW_PROPS, null) + ")");
        } else if (p.name === AEC_EXTRA_GRAIN) {
            parts.push(AEC_EXTRA_GRAIN + "(" + aecReadMapped(p, AEC_NOISE_PROPS, null) + ")");
        } else {
            parts.push(p.name);
        }
    }
    return parts.length ? parts.join(" ; ") : "nenhum";
}

// ---- Grad Exposure (exposicao em degrade) ----

function aecClamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

// Nome das camadas de grad: "AAC Grad Exposure", "AAC Grad Exposure 2", ...
function aecIsGradName(name) {
    return typeof name === "string" && (name === AEC_GRAD_LAYER || name.indexOf(AEC_GRAD_LAYER + " ") === 0);
}

function aecGradLayerName(i) {
    return i <= 0 ? AEC_GRAD_LAYER : (AEC_GRAD_LAYER + " " + (i + 1));
}

// Todas as camadas de ajuste do grad na composicao, na ordem da timeline
// (topo -> base). A lista define a ordem da pilha: grads[0] fica no topo.
function aecFindGrads(comp) {
    var out = [];
    if (!comp) return out;
    for (var i = 1; i <= comp.numLayers; i++) {
        var l = null;
        try { l = comp.layer(i); } catch (e) {}
        if (l && aecIsGradName(l.name)) out.push(l);
    }
    return out;
}

// Camada de ajuste do primeiro grad na composicao (ou null)
function aecFindGrad(comp) {
    var all = aecFindGrads(comp);
    return all.length ? all[0] : null;
}

// Remove todas as camadas de grad da composicao; retorna quantas sairam
function aecRemoveGradLayers(comp) {
    if (!comp) return 0;
    var removed = 0;
    for (var i = comp.numLayers; i >= 1; i--) {
        var l = null;
        try { l = comp.layer(i); } catch (e) {}
        if (l && aecIsGradName(l.name)) {
            try { l.remove(); removed++; } catch (e2) {}
        }
    }
    return removed;
}

// Numero(valor) tolerante: strings vazias ou so espacos viram NaN
function aecNum(v) {
    if (v === null || v === undefined) return NaN;
    var s = String(v);
    var clean = "";
    for (var i = 0; i < s.length; i++) {
        var ch = s.charAt(i);
        if (ch !== " " && ch !== "\t" && ch !== "\n" && ch !== "\r") clean += ch;
    }
    if (!clean) return NaN;
    return Number(v);
}

// Normaliza um grad { stops, angle, pos, width, temp, shape } (clamp + modulo)
// shape: 0 = linear (padrao), 1 = radial/eliptico (luz/sombra circular)
function aecNormalizeGrad(g) {
    return {
        stops: aecClamp(g.stops, AEC_GRAD_MIN, AEC_GRAD_MAX),
        angle: ((g.angle % 360) + 360) % 360,
        pos: aecClamp(g.pos, 0, 100),
        width: aecClamp(g.width, 5, 100),
        temp: aecClamp(g.temp, AEC_GRAD_TEMP_MIN, AEC_GRAD_TEMP_MAX),
        shape: (g.shape !== undefined && g.shape !== null && Number(g.shape) >= 0.5) ? 1 : 0
    };
}

// Spec de UMA pilha: "stops,angle,position,width,temp,shape;stops,..."
// (temp e shape sao opcionais: shape 0/1, 0 = linear, 1 = radial; ate
// AEC_GRAD_MAX_LAYERS grads). Retorna array normalizado ou null se invalido.
function aecParseGradSpec(spec) {
    if (spec === null || spec === undefined) return null;
    var txt = String(spec);
    var clean = "";
    for (var c = 0; c < txt.length; c++) {
        var ch = txt.charAt(c);
        if (ch !== " " && ch !== "\t" && ch !== "\n" && ch !== "\r") clean += ch;
    }
    if (!clean) return null;
    var parts = clean.split(";");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
        if (out.length >= AEC_GRAD_MAX_LAYERS) break;
        if (!parts[i]) return null;
        var f = parts[i].split(",");
        if (f.length < 4 || f.length > 6) return null;
        var g = {
            stops: aecNum(f[0]),
            angle: aecNum(f[1]),
            pos: aecNum(f[2]),
            width: aecNum(f[3]),
            temp: f.length > 4 ? aecNum(f[4]) : 0,
            shape: f.length > 5 ? aecNum(f[5]) : 0
        };
        if (isNaN(g.stops) || isNaN(g.angle) || isNaN(g.pos) || isNaN(g.width) || isNaN(g.temp) || isNaN(g.shape)) return null;
        out.push(aecNormalizeGrad(g));
    }
    return out.length ? out : null;
}

function aecGradSpecOf(g) {
    var s = g.stops + "," + g.angle + "," + g.pos + "," + g.width + "," + g.temp;
    if (g.shape) s += ",1";
    return s;
}

function aecGradSpecFromList(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) out.push(aecGradSpecOf(list[i]));
    return out.join(";");
}

// Geometria da mascara.
//  - linear (shapeKind 0): retangulo meio-plano com borda na linha s = s0
//    (perpendicular a direcao) estendendo para +d. A exposicao cresce em +d.
//  - radial/eliptico (shapeKind 1): elipse centrada em C = centro + direcao * s0
//    (o "spot" de luz/sombra), com semi-eixo maior tw/2 na direcao e menor
//    0.72 * tw/2 na perpendicular; o feather tw faz a exposicao cair de 1 no
//    centro ate 0 a distancia tw (na direcao) / 0.72*tw (na perpendicular).
// Retorna { L, s0, tw, shape, radial }.
function aecGradShape(comp, angle, position, width, shapeKind) {
    var w = comp.width, h = comp.height;
    var L = Math.sqrt(w * w + h * h);
    var rad = angle * Math.PI / 180;
    var dx = Math.cos(rad), dy = -Math.sin(rad);
    var nx = -dy, ny = dx;
    var s0 = (position / 100 - 0.5) * L;
    var tw = Math.max(0.03, width / 100) * L;
    var cx = w / 2, cy = h / 2;
    var shape = new Shape();
    if (shapeKind) {
        var ccx = cx + dx * s0, ccy = cy + dy * s0;
        var a = tw / 2, b = a * 0.72, k = 0.5522847498;
        var ux = dx, uy = dy, vx = nx, vy = ny;
        var verts = [
            [ccx + ux * a, ccy + uy * a],
            [ccx + vx * b, ccy + vy * b],
            [ccx - ux * a, ccy - uy * a],
            [ccx - vx * b, ccy - vy * b]
        ];
        var tV = b * k, tU = a * k;
        var inT = [
            [-vx * tV, -vy * tV],
            [ ux * tU,  uy * tU],
            [ vx * tV,  vy * tV],
            [-ux * tU, -uy * tU]
        ];
        var outT = [
            [ vx * tV,  vy * tV],
            [-ux * tU, -uy * tU],
            [-vx * tV, -vy * tV],
            [ ux * tU,  uy * tU]
        ];
        shape.vertices = verts;
        shape.inTangents = inT;
        shape.outTangents = outT;
        shape.closed = true;
        return { L: L, s0: s0, tw: tw, shape: shape, radial: true };
    }
    var B = 2 * L;
    var pts = [[s0, -B], [s0 + B, -B], [s0 + B, B], [s0, B]];
    var verts2 = [], tang = [];
    for (var i = 0; i < pts.length; i++) {
        verts2.push([cx + dx * pts[i][0] + nx * pts[i][1], cy + dy * pts[i][0] + ny * pts[i][1]]);
        tang.push([0, 0]);
    }
    shape.vertices = verts2;
    shape.inTangents = tang;
    shape.outTangents = tang;
    shape.closed = true;
    return { L: L, s0: s0, tw: tw, shape: shape, radial: false };
}

// Efeito Lumetri do grad na camada de ajuste (ou null)
function aecFindGradEffect(layer) {
    var fx = null;
    try { fx = layer.property("Effects"); } catch (e) { return null; }
    if (!fx) return null;
    for (var i = 1; i <= fx.numProperties; i++) {
        var p = fx.property(i);
        if (p && p.name === AEC_GRAD_EFFECT) return p;
    }
    return null;
}

// Le os parametros de um grad a partir do comentario da camada (ou, se
// faltar, direto do efeito/mascara). Retorna { stops, angle, pos, width, temp }.
function aecGradFromLayer(layer, comp) {
    var comment = "";
    try { comment = layer.comment || ""; } catch (eCm) {}
    var m = AEC_GRAD_RE.exec(comment);
    if (m) {
        var g = {
            stops: Number(m[1]),
            angle: Number(m[2]),
            pos: Number(m[3]),
            width: Number(m[4]),
            temp: m[5] !== undefined ? Number(m[5]) : 0,
            shape: m[6] !== undefined ? Number(m[6]) : 0
        };
        if (!isNaN(g.stops) && !isNaN(g.angle) && !isNaN(g.pos) && !isNaN(g.width) && !isNaN(g.temp) && !isNaN(g.shape)) {
            return aecNormalizeGrad(g);
        }
    }

    // fallback: le os valores direto do efeito e da mascara (arredonda o
    // ruido de float32 das propriedades do Lumetri)
    var sVal = 0, tVal = 0, wVal = 35;
    try {
        var fx = aecFindGradEffect(layer);
        if (fx) {
            sVal = fx.property(AEC_GRAD_PROP_EXPOSURE).value;
            try {
                var tp = fx.property(AEC_GRAD_PROP_TEMP);
                if (tp) tVal = tp.value;
            } catch (eT) {}
        }
    } catch (eS) {}
    if (typeof sVal === "number" && !isNaN(sVal)) sVal = Math.round(sVal * 100) / 100;
    if (typeof tVal === "number" && !isNaN(tVal)) tVal = Math.round(tVal * 100) / 100;
    try {
        var fv = layer.property("ADBE Mask Parade").property(1).property("ADBE Mask Feather").value;
        if (fv instanceof Array) {
            var L = Math.sqrt(comp.width * comp.width + comp.height * comp.height);
            if (L > 0) wVal = Math.round(fv[0] / L * 100);
        }
    } catch (eF) {}
    return aecNormalizeGrad({ stops: sVal, angle: 90, pos: 50, width: wVal, temp: tVal, shape: 0 });
}

// Onde a pilha de grads deve ficar: logo acima da camada selecionada mais
// alta que NAO seja de grad. Se so houver camadas de grad selecionadas,
// mantem a pilha no lugar (ancora = camada abaixo do grad mais baixo; ou
// topo da composicao se o grad mais baixo for a ultima camada).
function aecGradAnchor(comp, sel) {
    var i;
    var topIndex = 0;
    for (i = 0; i < sel.length; i++) {
        if (!aecIsGradName(sel[i].name)) {
            if (topIndex === 0 || sel[i].index < topIndex) topIndex = sel[i].index;
        }
    }
    if (topIndex > 0) return { anchor: comp.layer(topIndex), atTop: false };
    var existing = aecFindGrads(comp);
    if (existing.length) {
        var last = existing[existing.length - 1];
        if (last.index < comp.numLayers) return { anchor: comp.layer(last.index + 1), atTop: false };
    }
    return { anchor: null, atTop: true };
}

// Posiciona as camadas da pilha na ordem da lista (grads[0] no topo)
function aecPlaceGradLayers(layers, anchor, atTop, errs) {
    if (!layers.length) return;
    if (anchor) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i] === anchor) continue;
            try { layers[i].moveBefore(anchor); } catch (eMv) { errs.push("posicionar: " + eMv.toString()); }
        }
    } else if (atTop) {
        for (var j = layers.length - 1; j >= 0; j--) {
            try { layers[j].moveToBeginning(); } catch (eMv2) { errs.push("posicionar: " + eMv2.toString()); }
        }
    }
}

// Cria/atualiza a mascara, o Lumetri e o comentario de UMA camada de grad
function aecWriteGradLayer(adj, comp, g, errs) {
    var geo = aecGradShape(comp, g.angle, g.pos, g.width, g.shape);

    // mascara unica (remove mascaras extras que o usuario possa ter criado)
    var masks = adj.property("ADBE Mask Parade");
    for (var m = masks.numProperties; m >= 2; m--) {
        try { masks.property(m).remove(); } catch (eMr) {}
    }
    var mask = masks.numProperties >= 1 ? masks.property(1) : masks.addProperty("ADBE Mask Atom");
    try { mask.maskMode = MaskMode.ADD; } catch (eMode) {}
    try {
        mask.property("ADBE Mask Shape").setValue(geo.shape);
    } catch (eShape) {
        errs.push("mascara (forma): " + eShape.toString());
    }
    try {
        mask.property("ADBE Mask Feather").setValue([geo.tw, geo.tw]);
    } catch (eFeather) {
        errs.push("mascara (feather): " + eFeather.toString());
    }

    // efeito Lumetri apenas com Exposure + Temperature
    var fx = aecFindGradEffect(adj);
    if (!fx) {
        var fxGroup = adj.property("Effects");
        fx = fxGroup.addProperty(AEC_LUM_MATCH);
        try { fx.name = AEC_GRAD_EFFECT; } catch (eN) {}
    }
    try {
        fx.property(AEC_GRAD_PROP_EXPOSURE).setValue(g.stops);
    } catch (eExp) {
        errs.push("exposure: " + eExp.toString());
    }
    try {
        var tp = fx.property(AEC_GRAD_PROP_TEMP);
        if (tp) tp.setValue(g.temp);
    } catch (eTemp) {
        errs.push("temperatura: " + eTemp.toString());
    }

    try {
        adj.comment = "aecGrad stops=" + g.stops + " angle=" + g.angle + " position=" + g.pos + " width=" + g.width + " temp=" + g.temp + " shape=" + (g.shape ? 1 : 0);
    } catch (eCm) {}
}

// Aplica a pilha de grads (array normalizado) na composicao: reaproveita as
// camadas existentes, cria as que faltam, remove as sobras e reposiciona.
function aecApplyGradList(comp, grads, anchor, atTop, sel, errs) {
    var n = grads.length;
    var existing = aecFindGrads(comp);

    // remove sobras de uma pilha maior
    for (var r = existing.length - 1; r >= n; r--) {
        try { existing[r].remove(); } catch (eR) { errs.push("remover sobra: " + eR.toString()); }
    }

    var layers = [];
    for (var i = 0; i < n; i++) {
        var adj = (i < existing.length) ? existing[i] : null;
        if (!adj) {
            try {
                adj = comp.layers.addSolid([1, 1, 1], aecGradLayerName(i), comp.width, comp.height, comp.pixelAspect, comp.duration);
                adj.adjustmentLayer = true;
            } catch (eAdd) {
                errs.push("criar camada: " + eAdd.toString());
                continue;
            }
        }
        try { adj.name = aecGradLayerName(i); } catch (eNm) {}
        layers.push(adj);
    }

    aecPlaceGradLayers(layers, anchor, atTop, errs);

    for (var k = 0; k < layers.length && k < grads.length; k++) {
        aecWriteGradLayer(layers[k], comp, grads[k], errs);
    }

    // as camadas de ajuste nao devem roubar a selecao do usuario
    for (var z = 0; z < layers.length; z++) {
        try { layers[z].selected = false; } catch (eSel1) {}
    }
    if (sel) {
        for (var s = 0; s < sel.length; s++) {
            try { sel[s].selected = true; } catch (eSel2) {}
        }
    }
}

function aecGradOkMessage(grads) {
    if (grads.length === 1) {
        var g = grads[0];
        var msg = "OK: grad exposure " + (g.stops > 0 ? "+" : "") + g.stops + " stop(s), angulo " + g.angle + " graus, posicao " + g.pos + "%, transicao " + g.width + (g.shape ? "% (radial)" : "%");
        if (g.temp !== 0) msg += ", cor " + (g.temp > 0 ? "+" : "") + g.temp;
        return msg + ".";
    }
    var parts = [];
    for (var i = 0; i < grads.length; i++) {
        var gi = grads[i];
        parts.push("Grad " + (i + 1) + ": " + (gi.stops > 0 ? "+" : "") + gi.stops + " stop(s) / " + gi.angle + " graus" + (gi.shape ? " radial" : "") + (gi.temp !== 0 ? " / cor " + (gi.temp > 0 ? "+" : "") + gi.temp : ""));
    }
    return "OK: grad exposure: " + grads.length + " grads aplicados (" + parts.join("; ") + ").";
}

// Aplica (ou atualiza) UMA pilha de grads na composicao ativa.
// spec: "stops,angle,position,width,temp;..." (ate 4 grads).
// Retorna "OK: ..." ou "ERRO: ...".
$.global.aecApplyGradStack = function(spec) {
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    if (!(comp instanceof CompItem)) return "ERRO: ative uma composicao na timeline.";
    var sel = comp.selectedLayers;
    if (!sel || sel.length === 0) return "ERRO: selecione ao menos uma camada.";
    var grads = aecParseGradSpec(spec);
    if (!grads) return "ERRO: parametros invalidos.";
    aecPushUndo("grad exposure");

    var posInfo = aecGradAnchor(comp, sel);
    var errs = [];
    app.beginUndoGroup("Color Auto Correction - Grad Exposure");
    try {
        aecApplyGradList(comp, grads, posInfo.anchor, posInfo.atTop, sel, errs);
    } catch (e) {
        errs.push(e.toString());
    }
    app.endUndoGroup();

    if (errs.length) return "ERRO: grad exposure: " + errs.join(" ;; ");
    return aecGradOkMessage(grads);
};

// Aplica (ou atualiza) UM grad exposure na composicao ativa (API classica).
// stops: -3..+3 (stops de exposicao), angle: 0..359 graus,
// position: 0..100 (centro da transicao/spot ao longo da direcao),
// width: 5..100 (largura da transicao/spot, % da diagonal da comp),
// temp (opcional): -100..+100 (temperatura: positivo = quente),
// shape (opcional): 0 = linear (padrao), 1 = radial/eliptico.
$.global.aecApplyGradExposure = function(stops, angle, position, width, temp, shape) {
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    if (!(comp instanceof CompItem)) return "ERRO: ative uma composicao na timeline.";
    var sel = comp.selectedLayers;
    if (!sel || sel.length === 0) return "ERRO: selecione ao menos uma camada.";

    var s = aecNum(stops), a = aecNum(angle), p = aecNum(position), w = aecNum(width);
    var t = (temp === undefined || temp === null) ? 0 : aecNum(temp);
    var sh = (shape === undefined || shape === null) ? 0 : aecNum(shape);
    if (isNaN(s) || isNaN(a) || isNaN(p) || isNaN(w) || isNaN(t) || isNaN(sh)) return "ERRO: parametros invalidos.";
    var grads = [aecNormalizeGrad({ stops: s, angle: a, pos: p, width: w, temp: t, shape: sh })];
    aecPushUndo("grad exposure");

    var posInfo = aecGradAnchor(comp, sel);
    var errs = [];
    app.beginUndoGroup("Color Auto Correction - Grad Exposure");
    try {
        aecApplyGradList(comp, grads, posInfo.anchor, posInfo.atTop, sel, errs);
    } catch (e) {
        errs.push(e.toString());
    }
    app.endUndoGroup();

    if (errs.length) return "ERRO: grad exposure: " + errs.join(" ;; ");
    return aecGradOkMessage(grads);
};

// Remove todas as camadas de ajuste do grad exposure da composicao ativa
$.global.aecRemoveGrad = function() {
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    if (!(comp instanceof CompItem)) return "ERRO: ative uma composicao na timeline.";
    aecPushUndo("remover grads");
    app.beginUndoGroup("Color Auto Correction - Remover Grad Exposure");
    var n = aecRemoveGradLayers(comp);
    app.endUndoGroup();
    if (n === 0) return "Nada para remover: nenhuma camada '" + AEC_GRAD_LAYER + "' na composicao ativa.";
    return "OK: grad exposure removido da composicao ativa.";
};

// Le a pilha de grads da composicao ativa, na ordem da timeline.
// Retorno: "stops,angle,position,width,temp;..." ou "none".
$.global.aecGetGrad = function() {
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    if (!(comp instanceof CompItem)) return "none";
    var layers = aecFindGrads(comp);
    if (!layers.length) return "none";
    var out = [];
    for (var i = 0; i < layers.length; i++) out.push(aecGradSpecOf(aecGradFromLayer(layers[i], comp)));
    return out.join(";");
};

// ===================== v2.9: intensidade, desfazer e ler camada =====================

function aecRound(v, dec) {
    var f = Math.pow(10, dec || 0);
    return Math.round(Number(v) * f) / f;
}

// Valor interno normalizado (0..1). Nao usar o nome aecGetIntensity aqui
// para nao colidir com a funcao global que devolve a porcentagem (0..100).
function aecIntensityValue() {
    var k = Number($.global.aecIntensity);
    if (isNaN(k)) k = 1;
    return aecClamp(k, 0, 1);
}

// Define a intensidade (0..100%) aplicada aos presets/looks/Meus presets.
$.global.aecSetIntensity = function(pct) {
    var v = aecNum(pct);
    if (isNaN(v)) v = 100;
    $.global.aecIntensity = aecClamp(v, 0, 100) / 100;
    return "OK";
};

$.global.aecGetIntensity = function() {
    return Math.round(aecIntensityValue() * 100);
};

// Mistura um preset com o estado neutro: k = 1 devolve o preset intacto;
// k = 0.5 deixa os sliders, Creative, Vignette, Glow, Grain e grads pela metade.
function aecScalePreset(def, k) {
    if (k >= 0.999) return def;
    var out = { label: def.label, params: {} };
    var i, key;
    for (i = 0; i < AEC_KEYS.length; i++) {
        key = AEC_KEYS[i];
        if (def.params && def.params[key] !== undefined && def.params[key] !== null) {
            out.params[key] = aecRound(Number(def.params[key]) * k, 2);
        }
    }
    if (def.creative) {
        var crn = aecMerged(AEC_CREATIVE_NEUTRAL, def.creative);
        var cr = {};
        for (key in crn) { if (crn.hasOwnProperty(key)) cr[key] = aecRound(Number(crn[key]) * k, 2); }
        out.creative = cr;
    }
    if (def.vignette) {
        var vgn = aecMerged(AEC_VIGNETTE_NEUTRAL, def.vignette);
        out.vignette = {
            amount: aecRound(vgn.amount * k, 2),
            midpoint: aecRound(50 + (vgn.midpoint - 50) * k, 2),
            roundness: aecRound(vgn.roundness * k, 2),
            feather: aecRound(50 + (vgn.feather - 50) * k, 2)
        };
    }
    if (def.glow) {
        var gi = Number(def.glow.intensity) * k;
        if (gi >= 0.01) out.glow = { threshold: def.glow.threshold, radius: def.glow.radius, intensity: aecRound(gi, 2) };
    }
    if (def.noise !== undefined && def.noise !== null) {
        var nz = Number(def.noise) * k;
        if (nz > 0.05) out.noise = aecRound(nz, 2);
    }
    if (def.grad) {
        var grads = aecParseGradSpec(def.grad);
        if (grads) {
            var keep = [];
            for (i = 0; i < grads.length; i++) {
                var g = grads[i];
                var st = aecRound(g.stops * k, 2);
                var tp = aecRound(g.temp * k, 1);
                if (Math.abs(st) >= 0.01 || Math.abs(tp) >= 0.5) {
                    keep.push({ stops: st, angle: g.angle, pos: g.pos, width: g.width, temp: tp, shape: g.shape });
                }
            }
            out.grad = keep.length ? aecGradSpecFromList(keep) : "";
        }
    }
    return out;
}

// ---- leitura crua de propriedades (para snapshot / ler camada) ----

function aecReadRawParams(lum) {
    var out = {};
    for (var i = 0; i < AEC_KEYS.length; i++) {
        var key = AEC_KEYS[i];
        var v = NaN;
        try {
            v = Number(lum.property(AEC_PROPS[key]).value);
            if (key === "saturation") v = v - 100;
        } catch (e1) {}
        if (isNaN(v)) v = 0;
        out[key] = aecRound(v, 2);
    }
    return out;
}

function aecReadRawMapped(target, propMap, relative) {
    var out = {};
    for (var key in propMap) {
        if (!propMap.hasOwnProperty(key)) continue;
        var v = NaN;
        try {
            v = Number(target.property(propMap[key]).value);
            if (relative && relative[key]) v = v - 100;
        } catch (e1) {}
        if (isNaN(v)) v = 0;
        out[key] = aecRound(v, 2);
    }
    return out;
}

function aecFindNamedEffect(layer, name) {
    var effects = null;
    try { effects = layer.property("Effects"); } catch (e) {}
    if (!effects) return null;
    for (var i = 1; i <= effects.numProperties; i++) {
        var p = null;
        try { p = effects.property(i); } catch (e2) {}
        if (p && p.name === name) return p;
    }
    return null;
}

// ---- desfazer (pilha de snapshots no motor do ExtendScript) ----

function aecSnapshotLayer(layer) {
    var entry = {
        layer: layer, name: "", hadEffect: false,
        params: aecMerged(AEC_NEUTRAL, null),
        creative: aecMerged(AEC_CREATIVE_NEUTRAL, null),
        vignette: aecMerged(AEC_VIGNETTE_NEUTRAL, null),
        glow: null, noise: 0
    };
    try { entry.name = layer.name; } catch (eN) {}
    var existing = aecFindExisting(layer);
    if (existing) {
        entry.hadEffect = true;
        entry.params = aecReadRawParams(existing);
        entry.creative = aecReadRawMapped(existing, AEC_CREATIVE_PROPS, AEC_CREATIVE_RELATIVE);
        entry.vignette = aecReadRawMapped(existing, AEC_VIGNETTE_PROPS, null);
        var gfx = aecFindNamedEffect(layer, AEC_EXTRA_GLOW);
        if (gfx) entry.glow = aecReadRawMapped(gfx, AEC_GLOW_PROPS, null);
        var nfx = aecFindNamedEffect(layer, AEC_EXTRA_GRAIN);
        if (nfx) {
            var nz = aecReadRawMapped(nfx, AEC_NOISE_PROPS, null);
            entry.noise = nz.amount;
        }
    }
    return entry;
}

// Guarda o estado atual das camadas selecionadas + grads da composicao ativa.
function aecPushUndo(label) {
    try {
        var comp = app.project ? app.project.activeItem : null;
        if (!(comp instanceof CompItem)) return;
        var snap = { label: String(label || "aplicacao"), comp: comp, layers: [], grads: [], gradAnchor: null, atTop: true, sel: [] };
        var sel = comp.selectedLayers || [];
        for (var i = 0; i < sel.length; i++) {
            snap.layers.push(aecSnapshotLayer(sel[i]));
            snap.sel.push(sel[i]);
        }
        var gls = aecFindGrads(comp);
        for (var j = 0; j < gls.length; j++) snap.grads.push(aecGradFromLayer(gls[j], comp));
        if (gls.length) {
            var last = gls[gls.length - 1];
            if (last.index < comp.numLayers) {
                snap.gradAnchor = comp.layer(last.index + 1);
                snap.atTop = false;
            }
        }
        var st = $.global.aecUndoStack;
        if (!st) st = [];
        st.push(snap);
        while (st.length > AEC_UNDO_MAX) st.shift();
        $.global.aecUndoStack = st;
    } catch (e) {}
}

function aecRestoreLayerState(entry, errs) {
    var layer = entry.layer;
    var alive = false;
    try { if (layer && layer.name !== undefined) alive = true; } catch (e0) {}
    if (!alive) { errs.push("camada removida: " + entry.name); return; }
    if (entry.hadEffect) {
        var r = aecFindLum(layer);
        if (!r.lum) { errs.push(entry.name + ": " + r.err); return; }
        var lum = r.lum;
        var e1 = aecSetParams(lum, entry.params);
        for (var a = 0; a < e1.length; a++) errs.push(entry.name + ": " + e1[a]);
        var e2 = aecSetMapped(lum, AEC_CREATIVE_PROPS, entry.creative, AEC_CREATIVE_RELATIVE);
        for (var b = 0; b < e2.length; b++) errs.push(entry.name + ": " + e2[b]);
        var e3 = aecSetMapped(lum, AEC_VIGNETTE_PROPS, entry.vignette, null);
        for (var c = 0; c < e3.length; c++) errs.push(entry.name + ": " + e3[c]);
        aecRemoveExtras(layer);
        if (entry.glow) {
            var ge = aecAddExtra(layer, AEC_EXTRA_GLOW, AEC_EXTRA_MATCHES.glow, entry.glow, AEC_GLOW_PROPS);
            if (ge) errs.push(ge);
        }
        if (entry.noise > 0) {
            var ne = aecAddExtra(layer, AEC_EXTRA_GRAIN, AEC_EXTRA_MATCHES.grain, { amount: entry.noise }, AEC_NOISE_PROPS);
            if (ne) errs.push(ne);
        }
    } else {
        var effects = null;
        try { effects = layer.property("Effects"); } catch (eF) {}
        if (effects) {
            for (var j = effects.numProperties; j >= 1; j--) {
                try {
                    var fxName = effects.property(j).name;
                    if (fxName === AEC_EFFECT_NAME || aecIsExtraName(fxName)) effects.property(j).remove();
                } catch (e3) {}
            }
        }
    }
}

// Desfaz a ultima aplicacao feita pelo painel (camadas + extras + grads + selecao)
$.global.aecUndo = function() {
    var st = $.global.aecUndoStack;
    if (!st || !st.length) return "Nada para desfazer.";
    var snap = st.pop();
    var comp = snap.comp;
    var okComp = false;
    try { if (comp && comp.numLayers >= 0) okComp = true; } catch (eC0) {}
    if (!okComp) return "ERRO: a composicao do desfazer nao existe mais.";
    var errs = [];
    app.beginUndoGroup("Color Auto Correction - Desfazer");
    try {
        for (var i = 0; i < snap.layers.length; i++) aecRestoreLayerState(snap.layers[i], errs);
        aecRemoveGradLayers(comp);
        if (snap.grads && snap.grads.length) {
            var anchor = snap.gradAnchor, atTop = snap.atTop;
            var anchorOk = false;
            try { if (anchor && anchor.name !== undefined) anchorOk = true; } catch (eA) {}
            if (!anchorOk) { anchor = null; atTop = true; }
            var curSel = [];
            try { curSel = comp.selectedLayers; } catch (eS) {}
            aecApplyGradList(comp, snap.grads, anchor, atTop, curSel, errs);
        }
        for (var d = 1; d <= comp.numLayers; d++) {
            try { comp.layer(d).selected = false; } catch (eD) {}
        }
        for (var s = 0; s < snap.sel.length; s++) {
            try { snap.sel[s].selected = true; } catch (eSel) {}
        }
    } catch (e) {
        errs.push(e.toString());
    }
    app.endUndoGroup();
    if (errs.length) return "ERRO: desfazer: " + errs.join(" ;; ");
    $.global.aecLastApplyKey = null;
    return "OK: desfeito (" + snap.label + ").";
};

// Le o estado atual da primeira camada selecionada (parametros, Creative,
// Vignette, AAC Glow, AAC Grain) + os grads da composicao ativa.
// Retorno: "OK|<spec 6 secoes>|<teve efeito 0/1>|<nome da camada>"
// (o mesmo formato de aecApplyUserPreset: params|creative|vignette|glow|noise|grad).
$.global.aecReadSelected = function() {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    var layer = null;
    for (var sl = 0; sl < sel.layers.length && !layer; sl++) {
        if (!aecIsGradName(sel.layers[sl].name)) layer = sel.layers[sl];
    }
    if (!layer) return "ERRO: selecione uma camada (as camadas de grad sao lidas automaticamente).";
    var existing = aecFindExisting(layer);
    var had = existing ? 1 : 0;
    var params = aecMerged(AEC_NEUTRAL, null);
    var crOut = "-", vgOut = "-", glOut = "-", nzOut = "0";
    if (existing) {
        params = aecReadRawParams(existing);
        var cr = aecReadRawMapped(existing, AEC_CREATIVE_PROPS, AEC_CREATIVE_RELATIVE);
        var vg = aecReadRawMapped(existing, AEC_VIGNETTE_PROPS, null);
        crOut = cr.fade + "," + cr.sharpen + "," + cr.vibrance + "," + cr.saturation + "," + cr.tintBalance;
        vgOut = vg.amount + "," + vg.midpoint + "," + vg.roundness + "," + vg.feather;
        var gfx = aecFindNamedEffect(layer, AEC_EXTRA_GLOW);
        if (gfx) {
            var g1 = aecReadRawMapped(gfx, AEC_GLOW_PROPS, null);
            glOut = g1.threshold + "," + g1.radius + "," + g1.intensity;
        }
        var nfx = aecFindNamedEffect(layer, AEC_EXTRA_GRAIN);
        if (nfx) {
            var n1 = aecReadRawMapped(nfx, AEC_NOISE_PROPS, null);
            if (n1.amount > 0) nzOut = String(n1.amount);
        }
    }
    var pv = [];
    for (var i = 0; i < AEC_KEYS.length; i++) pv.push(String(params[AEC_KEYS[i]]));
    var gspec = "-";
    if (comp instanceof CompItem) {
        var gls = aecFindGrads(comp);
        if (gls.length) {
            var parts = [];
            for (var g = 0; g < gls.length; g++) parts.push(aecGradSpecOf(aecGradFromLayer(gls[g], comp)));
            gspec = parts.join(";");
        }
    }
    var spec = [pv.join(","), crOut, vgOut, glOut, nzOut, gspec].join("|");
    var lname = "";
    try { lname = String(layer.name || ""); } catch (eNm) {}
    if (had && (comp instanceof CompItem)) {
        $.global.aecLastApplyKey = aecSelectionKey(comp, sel.layers);
    }
    return "OK|" + spec + "|" + had + "|" + lname;
};

// Aplica um preset/look completo em UMA camada:
//  - Lumetri basico (9 valores) - sempre todos, para sobrescrever o preset anterior
//  - Creative e Vignette - mesclados com o neutro (nao "herda" valores do look anterior)
//  - extras AAC Glow / AAC Grain - recriados conforme o preset
function aecApplyPresetToLayer(layer, def) {
    var errs = [];
    var r = aecFindLum(layer);
    if (!r.lum) { errs.push(r.err); return errs; }
    var lum = r.lum;

    errs = errs.concat(aecSetParams(lum, def.params || {}));

    var creative = aecMerged(AEC_CREATIVE_NEUTRAL, def.creative);
    errs = errs.concat(aecSetMapped(lum, AEC_CREATIVE_PROPS, creative, AEC_CREATIVE_RELATIVE));

    var vignette = aecMerged(AEC_VIGNETTE_NEUTRAL, def.vignette);
    errs = errs.concat(aecSetMapped(lum, AEC_VIGNETTE_PROPS, vignette, null));

    aecRemoveExtras(layer);

    if (def.glow) {
        var eGlow = aecAddExtra(layer, AEC_EXTRA_GLOW, AEC_EXTRA_MATCHES.glow, def.glow, AEC_GLOW_PROPS);
        if (eGlow) errs.push(eGlow);
    }
    if (def.noise !== undefined && def.noise !== null && Number(def.noise) > 0) {
        var eGrain = aecAddExtra(layer, AEC_EXTRA_GRAIN, AEC_EXTRA_MATCHES.grain, { amount: def.noise }, AEC_NOISE_PROPS);
        if (eGrain) errs.push(eGrain);
    }
    return errs;
}

function aecApplyPresetToSelection(def) {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;

    // Intensidade (0..100%): mistura o preset com o neutro
    var k = aecIntensityValue();
    if (k < 0.999) def = aecScalePreset(def, k);
    aecPushUndo("aplicar " + (def.label || "preset"));

    var layers = sel.layers;
    var applied = 0;
    var errors = [];
    var gradApplied = 0;
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}

    app.beginUndoGroup("Color Auto Correction");
    try {
        for (var i = 0; i < layers.length; i++) {
            var errs = aecApplyPresetToLayer(layers[i], def);
            if (errs.length) {
                errors.push(layers[i].name + ": " + errs.join(", "));
            } else {
                applied++;
            }
        }

        // Alguns looks trazem uma pilha de grads embutida (substitui a pilha atual).
        // Se a intensidade zerou os grads (def.grad === ""), a pilha antiga sai
        // para o resultado bater com a previa do painel.
        if (def.grad !== undefined && (comp instanceof CompItem)) {
            if (def.grad === "") {
                aecRemoveGradLayers(comp);
            } else {
                var grads = aecParseGradSpec(def.grad);
                if (grads) {
                    var gErrs = [];
                    var posInfo = aecGradAnchor(comp, layers);
                    aecApplyGradList(comp, grads, posInfo.anchor, posInfo.atTop, layers, gErrs);
                    if (gErrs.length) errors.push("grad: " + gErrs.join(", "));
                    else gradApplied = grads.length;
                }
            }
        }
    } catch (e) {
        errors.push("erro geral: " + e.toString());
    }
    app.endUndoGroup();
    if (applied > 0 && (comp instanceof CompItem)) {
        $.global.aecLastApplyKey = aecSelectionKey(comp, layers);
    }

    var msg = "";
    if (applied > 0) {
        msg = "OK: preset " + def.label + " aplicado em " + applied + " camada(s)";
        if (k < 0.999) msg += " (intensidade " + Math.round(k * 100) + "%)";
        msg += ".";
        if (gradApplied > 0) msg += " Grad: " + gradApplied + " grad(s) aplicado(s).";
    } else {
        msg = "ERRO: nenhuma camada foi ajustada.";
    }
    if (errors.length) {
        msg += " | falhas: " + errors.join(" ;; ");
    }
    return msg;
}

function aecApplyToSelection(params, label) {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;

    // Intensidade (0..100%): mesma logica da previa do painel (mistura com o neutro)
    var k = aecIntensityValue();
    var useParams = params;
    if (k < 0.999) {
        useParams = {};
        for (var pk in params) {
            if (params.hasOwnProperty(pk)) useParams[pk] = aecRound(Number(params[pk]) * k, 2);
        }
    }
    aecPushUndo(label);

    var layers = sel.layers;
    var applied = 0;
    var errors = [];
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}

    app.beginUndoGroup("Color Auto Correction");
    try {
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i];
            var r = aecFindLum(layer);
            if (!r.lum) {
                errors.push(layer.name + ": " + r.err);
                continue;
            }
            var errs = aecSetParams(r.lum, useParams);
            if (errs.length) {
                errors.push(layer.name + ": " + errs.join(", "));
            } else {
                applied++;
            }
        }
    } catch (e) {
        errors.push("erro geral: " + e.toString());
    }
    app.endUndoGroup();
    if (applied > 0 && (comp instanceof CompItem)) {
        $.global.aecLastApplyKey = aecSelectionKey(comp, layers);
    }

    var msg = "";
    if (applied > 0) {
        msg = "OK: " + label + " aplicado em " + applied + " camada(s)";
        if (k < 0.999) msg += " (intensidade " + Math.round(k * 100) + "%)";
        msg += ".";
    } else {
        msg = "ERRO: nenhuma camada foi ajustada.";
    }
    if (errors.length) {
        msg += " | falhas: " + errors.join(" ;; ");
    }
    return msg;
}

// Valores neutros do Lumetri (imagem original)
var AEC_NEUTRAL = {
    temperature: 0, tint: 0, exposure: 0, contrast: 0, saturation: 0,
    highlights: 0, shadows: 0, whites: 0, blacks: 0
};

// Presets: qualquer id de AEC_PRESETS (basicos, biblioteca e looks).
// Aliases: "suave" | "medio" | "forte"
$.global.aecApplyAnime = function(preset) {
    var key = String(preset || "medium").toLowerCase();
    var map = { suave: "soft", medio: "medium", forte: "strong" };
    if (map[key]) key = map[key];
    if (!AEC_PRESETS[key]) return "ERRO: preset desconhecido '" + preset + "'.";
    return aecApplyPresetToSelection(AEC_PRESETS[key]);
};

// Lista os presets disponiveis: "id|label" separados por linha (ASCII)
$.global.aecListPresets = function() {
    var out = [];
    for (var k in AEC_PRESETS) {
        if (AEC_PRESETS.hasOwnProperty(k)) out.push(k + "|" + AEC_PRESETS[k].label);
    }
    return out.join("\n");
};

// ---- Meus presets (salvos no painel) ----
// Spec em texto ASCII, 6 secoes separadas por "|":
//   params(9) | creative(5) | vignette(4) | glow(3) | noise | gradSpec
// Cada secao numerica e uma lista separada por virgula; "-" = sem o bloco.
// params (ordem de AEC_KEYS): temperature,tint,exposure,contrast,saturation,
//   highlights,shadows,whites,blacks
// creative: fade,sharpen,vibrance,saturation,tintBalance
// vignette: amount,midpoint,roundness,feather
// glow: threshold,radius,intensity
// noise: 0..100 (0 = sem grao); gradSpec: "stops,angle,pos,width,temp;..."
function aecUserNum(tok) {
    var s = String(tok).replace(/^\s+|\s+$/g, "");
    if (!/^-?[0-9]+(\.[0-9]+)?$/.test(s)) return null;
    var n = Number(s);
    return isNaN(n) ? null : n;
}

function aecUserCsv(section, count) {
    var parts = String(section).split(",");
    if (parts.length !== count) return null;
    var out = [];
    for (var i = 0; i < count; i++) {
        var n = aecUserNum(parts[i]);
        if (n === null) return null;
        out.push(n);
    }
    return out;
}

function aecUserSectionEmpty(section) {
    return String(section).replace(/\s+/g, "") === "-";
}

// Aplica um preset salvo no painel ("Meus presets") nas camadas selecionadas.
// Retorna a mesma mensagem de aecApplyAnime/looks; se o preset tiver grads,
// substitui a pilha atual e acrescenta " Grad: N grad(s) aplicado(s).".
$.global.aecApplyUserPreset = function(name, spec) {
    var raw = (spec === undefined || spec === null) ? "" : String(spec);
    var parts = raw.split("|");
    if (parts.length !== 6) return "ERRO: parametros invalidos.";

    var pv = aecUserCsv(parts[0], AEC_KEYS.length);
    if (!pv) return "ERRO: parametros invalidos.";
    var params = {};
    for (var i = 0; i < AEC_KEYS.length; i++) params[AEC_KEYS[i]] = pv[i];

    var label = String(name === undefined || name === null ? "" : name).replace(/^\s+|\s+$/g, "");
    if (!label) label = "Meu preset";
    if (label.length > 40) label = label.substring(0, 40);

    var def = { label: label, params: params };

    if (!aecUserSectionEmpty(parts[1])) {
        var cr = aecUserCsv(parts[1], 5);
        if (!cr) return "ERRO: parametros invalidos.";
        def.creative = { fade: cr[0], sharpen: cr[1], vibrance: cr[2], saturation: cr[3], tintBalance: cr[4] };
    }
    if (!aecUserSectionEmpty(parts[2])) {
        var vg = aecUserCsv(parts[2], 4);
        if (!vg) return "ERRO: parametros invalidos.";
        def.vignette = { amount: vg[0], midpoint: vg[1], roundness: vg[2], feather: vg[3] };
    }
    if (!aecUserSectionEmpty(parts[3])) {
        var gl = aecUserCsv(parts[3], 3);
        if (!gl) return "ERRO: parametros invalidos.";
        def.glow = { threshold: gl[0], radius: gl[1], intensity: gl[2] };
    }
    if (!aecUserSectionEmpty(parts[4])) {
        var nz = aecUserNum(parts[4]);
        if (nz === null || nz < 0) return "ERRO: parametros invalidos.";
        if (nz > 0) def.noise = nz;
    }
    if (!aecUserSectionEmpty(parts[5])) {
        var grads = aecParseGradSpec(parts[5]);
        if (!grads) return "ERRO: parametros invalidos.";
        var pieces = [];
        for (var g = 0; g < grads.length; g++) pieces.push(aecGradSpecOf(grads[g]));
        def.grad = pieces.join(";");
    }
    return aecApplyPresetToSelection(def);
};

// Parser simples para {"chave": numero, ...} (ExtendScript nao tem JSON)
function aecParseFlatJson(str) {
    var p = {};
    var re = /"([a-zA-Z]+)"\s*:\s*(-?\d+(?:\.\d+)?)/g;
    var m, found = 0;
    while ((m = re.exec(String(str))) !== null) {
        p[m[1]] = Number(m[2]);
        found++;
    }
    return found > 0 ? p : null;
}

function aecHasKnownKey(p) {
    for (var i = 0; i < AEC_KEYS.length; i++) {
        if (p[AEC_KEYS[i]] !== undefined) return true;
    }
    return false;
}

// Aceita:
//   aecApplyManual(temp, tint, exp, con, sat, hi, sh, wh, bk)  (numeros)
//   aecApplyManual('{"saturation":15,...}')                    (objeto simples)
//   aecApplyManual({ saturation: 15 })                         (objeto)
// saturation e relativa: 0 = neutro.
$.global.aecApplyManual = function(a, b, c, d, e, f, g, h, k) {
    var p = null;

    if (typeof a === "string") {
        p = aecParseFlatJson(a);
    } else if (a && typeof a === "object") {
        p = a;
    } else {
        var vals = [a, b, c, d, e, f, g, h, k];
        p = {};
        for (var i = 0; i < vals.length; i++) {
            if (vals[i] === undefined || vals[i] === null || vals[i] === "") continue;
            p[AEC_KEYS[i]] = Number(vals[i]);
        }
    }
    if (!p || !aecHasKnownKey(p)) return "ERRO: parametros invalidos.";
    return aecApplyToSelection(p, "ajustes manuais");
};

// Aplica o estado atual do painel (sliders + extras + grads), escalado pela
// intensidade (aecIntensity). E a mesma coisa que o painel mostra na previa:
// params, Creative, Vignette, AAC Glow, AAC Grain e grads, todos misturados
// com o neutro conforme a intensidade.
// spec: mesmo formato de aecApplyUserPreset:
//   params|creative|vignette|glow|noise|grad
//   "-" nas 4 secoes de extras = nao mexe nos extras AAC da camada;
//   "-" em grad = nao mexe nos grads da composicao.
// flags (opcional, bitmask):
//   1 = nao empilha desfazer (usado ao arrastar a intensidade)
//   2 = "ao vivo": so aplica se a selecao for a mesma da ultima aplicacao
function aecApplyStateToLayer(layer, def, manageExtras) {
    var errs = [];
    var r = aecFindLum(layer);
    if (!r.lum) { errs.push(r.err); return errs; }
    var lum = r.lum;
    errs = errs.concat(aecSetParams(lum, def.params || {}));
    if (manageExtras) {
        var creative = aecMerged(AEC_CREATIVE_NEUTRAL, def.creative);
        errs = errs.concat(aecSetMapped(lum, AEC_CREATIVE_PROPS, creative, AEC_CREATIVE_RELATIVE));
        var vignette = aecMerged(AEC_VIGNETTE_NEUTRAL, def.vignette);
        errs = errs.concat(aecSetMapped(lum, AEC_VIGNETTE_PROPS, vignette, null));
        aecRemoveExtras(layer);
        if (def.glow) {
            var eGlow = aecAddExtra(layer, AEC_EXTRA_GLOW, AEC_EXTRA_MATCHES.glow, def.glow, AEC_GLOW_PROPS);
            if (eGlow) errs.push(eGlow);
        }
        if (def.noise !== undefined && def.noise !== null && Number(def.noise) > 0) {
            var eGrain = aecAddExtra(layer, AEC_EXTRA_GRAIN, AEC_EXTRA_MATCHES.grain, { amount: def.noise }, AEC_NOISE_PROPS);
            if (eGrain) errs.push(eGrain);
        }
    }
    return errs;
}

$.global.aecApplyState = function(label, spec, flags) {
    var raw = (spec === undefined || spec === null) ? "" : String(spec);
    var parts = raw.split("|");
    if (parts.length !== 6) return "ERRO: parametros invalidos.";
    var pv = aecUserCsv(parts[0], AEC_KEYS.length);
    if (!pv) return "ERRO: parametros invalidos.";
    var params = {};
    for (var i = 0; i < AEC_KEYS.length; i++) params[AEC_KEYS[i]] = pv[i];

    var lbl = String(label === undefined || label === null ? "" : label).replace(/^\s+|\s+$/g, "");
    if (!lbl) lbl = "ajustes";
    if (lbl.length > 40) lbl = lbl.substring(0, 40);

    var f = Number(flags);
    if (isNaN(f)) f = 0;
    var skipUndo = (f & 1) ? true : false;
    var liveGuard = (f & 2) ? true : false;

    var manageExtras = !(aecUserSectionEmpty(parts[1]) && aecUserSectionEmpty(parts[2]) &&
                         aecUserSectionEmpty(parts[3]) && aecUserSectionEmpty(parts[4]));
    var def = { label: lbl, params: params };
    if (manageExtras) {
        if (!aecUserSectionEmpty(parts[1])) {
            var cr = aecUserCsv(parts[1], 5);
            if (!cr) return "ERRO: parametros invalidos.";
            def.creative = { fade: cr[0], sharpen: cr[1], vibrance: cr[2], saturation: cr[3], tintBalance: cr[4] };
        }
        if (!aecUserSectionEmpty(parts[2])) {
            var vg = aecUserCsv(parts[2], 4);
            if (!vg) return "ERRO: parametros invalidos.";
            def.vignette = { amount: vg[0], midpoint: vg[1], roundness: vg[2], feather: vg[3] };
        }
        if (!aecUserSectionEmpty(parts[3])) {
            var gl = aecUserCsv(parts[3], 3);
            if (!gl) return "ERRO: parametros invalidos.";
            def.glow = { threshold: gl[0], radius: gl[1], intensity: gl[2] };
        }
        if (!aecUserSectionEmpty(parts[4])) {
            var nz = aecUserNum(parts[4]);
            if (nz === null || nz < 0) return "ERRO: parametros invalidos.";
            if (nz > 0) def.noise = nz;
        }
    }
    var hasGrad = !aecUserSectionEmpty(parts[5]);
    if (hasGrad) {
        var grads = aecParseGradSpec(parts[5]);
        if (!grads) return "ERRO: parametros invalidos.";
        var pieces = [];
        for (var g = 0; g < grads.length; g++) pieces.push(aecGradSpecOf(grads[g]));
        def.grad = pieces.join(";");
    }

    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    var layers = sel.layers;
    var curKey = (comp instanceof CompItem) ? aecSelectionKey(comp, layers) : "";
    if (liveGuard) {
        if (!$.global.aecLastApplyKey || $.global.aecLastApplyKey !== curKey) {
            return "SKIP: selecao mudou desde a ultima aplicacao.";
        }
    }

    // Intensidade (0..100%): mistura o estado com o neutro
    var k = aecIntensityValue();
    if (k < 0.999) def = aecScalePreset(def, k);
    if (!skipUndo) aecPushUndo(lbl);

    var applied = 0;
    var errors = [];
    var gradApplied = 0;
    app.beginUndoGroup("Color Auto Correction");
    try {
        for (var li = 0; li < layers.length; li++) {
            var errs = aecApplyStateToLayer(layers[li], def, manageExtras);
            if (errs.length) errors.push(layers[li].name + ": " + errs.join(", "));
            else applied++;
        }
        if (hasGrad && (comp instanceof CompItem)) {
            if (def.grad === "" || !def.grad) {
                aecRemoveGradLayers(comp);
            } else {
                var gradList = aecParseGradSpec(def.grad);
                if (gradList) {
                    var gErrs = [];
                    var posInfo = aecGradAnchor(comp, layers);
                    aecApplyGradList(comp, gradList, posInfo.anchor, posInfo.atTop, layers, gErrs);
                    if (gErrs.length) errors.push("grad: " + gErrs.join(", "));
                    else gradApplied = gradList.length;
                }
            }
        }
    } catch (e) {
        errors.push("erro geral: " + e.toString());
    }
    app.endUndoGroup();

    var msg = "";
    if (applied > 0) {
        if (!liveGuard) $.global.aecLastApplyKey = curKey;
        msg = "OK: " + lbl + " aplicado em " + applied + " camada(s)";
        if (k < 0.999) msg += " (intensidade " + Math.round(k * 100) + "%)";
        msg += ".";
        if (gradApplied > 0) msg += " Grad: " + gradApplied + " grad(s) aplicado(s).";
    } else {
        msg = "ERRO: nenhuma camada foi ajustada.";
    }
    if (errors.length) msg += " | falhas: " + errors.join(" ;; ");
    return msg;
};

// Reseta os parametros do efeito "Auto Anime Correction" para os valores
// padrao/neutros (mantem o efeito aplicado, apenas zera os ajustes)
$.global.aecResetDefaults = function() {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;
    aecPushUndo("resetar padrao");

    var layers = sel.layers;
    var reset = 0;
    var errors = [];
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    var gradRemoved = 0;

    app.beginUndoGroup("Resetar Auto Anime Correction");
    try {
        for (var i = 0; i < layers.length; i++) {
            var lum = aecFindExisting(layers[i]);
            if (!lum) continue;
            var errs = aecSetParams(lum, AEC_NEUTRAL);
            errs = errs.concat(aecSetMapped(lum, AEC_CREATIVE_PROPS, AEC_CREATIVE_NEUTRAL, AEC_CREATIVE_RELATIVE));
            errs = errs.concat(aecSetMapped(lum, AEC_VIGNETTE_PROPS, AEC_VIGNETTE_NEUTRAL, null));
            aecRemoveExtras(layers[i]);
            if (errs.length) {
                errors.push(layers[i].name + ": " + errs.join(", "));
            } else {
                reset++;
            }
        }
        gradRemoved = aecRemoveGradLayers(comp);
    } catch (e) {
        errors.push("erro geral: " + e.toString());
    }
    app.endUndoGroup();

    if (reset === 0 && gradRemoved === 0) {
        if (errors.length) return "ERRO: " + errors.join(" ;; ");
        return "Nada para resetar: nenhum efeito '" + AEC_EFFECT_NAME + "' nas camadas selecionadas.";
    }
    var parts = [];
    if (reset > 0) parts.push("ajustes resetados para o padrao em " + reset + " camada(s).");
    if (gradRemoved > 0) parts.push("grad exposure removido.");
    var msg = "OK: " + parts.join(" ");
    if (errors.length) msg += " | falhas: " + errors.join(" ;; ");
    return msg;
};

// Remove o efeito "Auto Anime Correction" das camadas selecionadas
$.global.aecReset = function() {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;
    aecPushUndo("remover efeito");

    var layers = sel.layers;
    var removedLayers = 0;
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}

    app.beginUndoGroup("Remover Auto Anime Correction");
    for (var i = 0; i < layers.length; i++) {
        var effects = null;
        try { effects = layers[i].property("Effects"); } catch (e) { effects = null; }
        if (!effects) continue;
        var removedHere = false;
        for (var j = effects.numProperties; j >= 1; j--) {
            try {
                var fxName = effects.property(j).name;
                if (fxName === AEC_EFFECT_NAME || aecIsExtraName(fxName)) {
                    effects.property(j).remove();
                    removedHere = true;
                }
            } catch (e2) {}
        }
        if (removedHere) removedLayers++;
    }
    var gradRemoved = aecRemoveGradLayers(comp);
    app.endUndoGroup();

    if (removedLayers === 0 && gradRemoved === 0) {
        return "Nada para remover: nenhum efeito '" + AEC_EFFECT_NAME + "' nas camadas selecionadas.";
    }
    if (removedLayers === 0) {
        return "OK: grad exposure removido da composicao ativa.";
    }
    var msg = "OK: efeito removido de " + removedLayers + " camada(s).";
    if (gradRemoved > 0) msg += " Grad exposure removido.";
    return msg;
};

// Diagnostico: camadas selecionadas + valores atuais do efeito
$.global.aecDebug = function() {
    var sel = aecGetSelection();
    if (sel.err) return "ERRO: " + sel.err;

    var out = ["Color Auto Correction v" + AEC_VERSION + " | AE " + app.version, "Selecionadas: " + sel.layers.length];
    for (var i = 0; i < sel.layers.length; i++) {
        var layer = sel.layers[i];
        out.push((i + 1) + ". " + aecDescribeLayer(layer));
        var existing = aecFindExisting(layer);
        if (existing) {
            out.push("   " + aecReadParams(existing));
            out.push("   creative: " + aecReadMapped(existing, AEC_CREATIVE_PROPS, AEC_CREATIVE_RELATIVE));
            out.push("   vignette: " + aecReadMapped(existing, AEC_VIGNETTE_PROPS, null));
            out.push("   extras: " + aecReadExtras(layer));
        } else {
            out.push("   sem efeito '" + AEC_EFFECT_NAME + "'");
        }
    }
    var comp = null;
    try { comp = app.project ? app.project.activeItem : null; } catch (eC) {}
    if (comp instanceof CompItem) {
        var gls = aecFindGrads(comp);
        if (gls.length) {
            if (gls.length === 1) {
                out.push(aecGradDebugLine(gls[0], -1));
            } else {
                out.push("Grad exposure: " + gls.length + " camada(s)");
                for (var gi = 0; gi < gls.length; gi++) out.push("  " + aecGradDebugLine(gls[gi], gi));
            }
        } else {
            out.push("Grad exposure: nenhum");
        }
    }
    return out.join("\n");
};

// Linha de diagnostico de uma camada de grad (gi >= 0 = indice na pilha)
function aecGradDebugLine(gl, gi) {
    var gex = "?", gtmp = "?", gfeather = "?";
    try {
        var gfx = aecFindGradEffect(gl);
        if (gfx) {
            gex = gfx.property(AEC_GRAD_PROP_EXPOSURE).value;
            try {
                var gtp = gfx.property(AEC_GRAD_PROP_TEMP);
                if (gtp) gtmp = gtp.value;
            } catch (eTp) {}
        }
    } catch (eEx) {}
    try {
        var fv = gl.property("ADBE Mask Parade").property(1).property("ADBE Mask Feather").value;
        if (fv instanceof Array) gfeather = fv[0] + " x " + fv[1];
    } catch (eFe) {}
    var head = gi < 0 ? "Grad exposure: camada " : ("Grad " + (gi + 1) + ": camada ");
    if (typeof gex === "number") gex = Math.round(gex * 100) / 100;
    if (typeof gtmp === "number") gtmp = Math.round(gtmp * 100) / 100;
    return head + gl.index + " '" + gl.name + "' | exposure=" + gex + " | temp=" + gtmp + " | maskFeather=" + gfeather + (gl.comment ? " | " + gl.comment : "");
}

// true enquanto o AE esta renderizando algo (fila de render / pre-render)
function aecIsRendering() {
    try {
        var rq = app.project ? app.project.renderQueue : null;
        if (!rq) return false;
        try { if (rq.rendering) return true; } catch (e1) {}
        if (typeof RQItemStatus !== "undefined") {
            for (var i = 1; i <= rq.numItems; i++) {
                try {
                    var it = rq.item(i);
                    if (it && it.status === RQItemStatus.RENDERING) return true;
                } catch (e2) {}
            }
        }
    } catch (e) {}
    return false;
}

// Fator de resolucao da captura (1..4): limita a largura a ~1000px.
// A previa do painel tem 288x162; capturar em resolucao menor deixa o
// saveFrameToPng muito mais rapido e o PNG/base64 bem menor.
function aecCaptureFactor(w) {
    var f = 1;
    while (f < 4 && (w / f) > 1000) f++;
    return f;
}

// ---- Captura do frame para as previas do painel (v2.9.1) ----
// A versao antiga capturava numa COPIA temporaria (comp.duplicate), mas em
// composicoes com camadas de video (mp4/mov etc.) a copia pode renderizar o
// video todo preto -> previa preta no painel. Agora a captura e feita
// DIRETO na composicao ativa (a mesma que esta no visualizador, que renderiza
// o video certo), em duas etapas, para nao bloquear o AE enquanto o PNG e
// gravado:
//   aecGrabPreviewStart(modo)  -> inicia a gravacao e retorna "OK|<png>"
//   aecGrabPreviewEnd()        -> restaura o que foi mudado e apaga o PNG
// Durante a captura (pendente) os nossos efeitos (Lumetri renomeado + extras
// AAC) ficam desligados na composicao ativa e, no modo "fast" (padrao), a
// resolucao e reduzida. Tudo e restaurado em aecGrabPreviewEnd - ou
// automaticamente depois de AEC_PENDING_RESTORE_MS, caso o painel feche.
// Modos: "fast" (resolucao reduzida) e "full" (resolucao cheia, usada como
// nova tentativa quando o frame capturado em "fast" vem preto/vazio).
var AEC_PENDING_RESTORE_MS = 30000;

function aecPendingRestore() {
    var p = $.global.aecPending;
    if (!p) return;
    if (p.offs && p.offs.length) {
        for (var i = 0; i < p.offs.length; i++) {
            try { p.offs[i].fx.enabled = p.offs[i].was; } catch (e1) {}
        }
        p.offs = null;
    }
    if (p.comp && p.rfChanged) {
        try { p.comp.resolutionFactor = p.rf; } catch (e2) {}
        p.rfChanged = false;
    }
}

function aecPendingEnd(deleteFile) {
    var p = $.global.aecPending;
    if (!p) return;
    aecPendingRestore();
    if (deleteFile && p.file) {
        try { if (p.file.exists) p.file.remove(); } catch (e3) {}
    }
    $.global.aecPending = null;
}

// Chamada agendada de seguranca: se o painel sumir no meio da captura,
// devolve os efeitos/resolucao da composicao original.
$.global.aecGrabPreviewRestore = function() {
    try { aecPendingRestore(); } catch (e) {}
    return "OK";
};

$.global.aecGrabPreviewStart = function(mode) {
    try {
        if (aecIsRendering()) return "ERRO: renderizacao em andamento, aguarde terminar.";
        // encerra qualquer captura pendente anterior (restaura e apaga o PNG)
        aecPendingEnd(true);

        var comp = app.project ? app.project.activeItem : null;
        if (!(comp instanceof CompItem)) return "ERRO: ative uma composicao para gerar a previa.";
        if (typeof comp.saveFrameToPng !== "function") return "ERRO: salvar frame nao e suportado nesta versao do AE.";

        // Limpa PNGs antigos que porventura tenham sobrado.
        try {
            var olds = Folder.temp.getFiles("aec_panel_preview*.png");
            for (var oi = 0; oi < olds.length; oi++) {
                try { olds[oi].remove(); } catch (eOld) {}
            }
        } catch (eScan) {}

        var tempDir = Folder.temp.fsName;
        $.global.aecGrabSeq = ($.global.aecGrabSeq || 0) + 1;
        var file = new File(tempDir + "/aec_panel_preview_" + (new Date().getTime()) + "_" + $.global.aecGrabSeq + ".png");
        var p = { comp: comp, file: file, offs: null, rf: null, rfChanged: false };
        $.global.aecPending = p;

        // Desliga os nossos efeitos (Lumetri renomeado + extras AAC) so na
        // captura; os valores continuam intactos e sao religados no fim.
        var offs = [];
        for (var li = 1; li <= comp.numLayers; li++) {
            var layer = null;
            try { layer = comp.layer(li); } catch (eL) {}
            if (!layer) continue;
            var own = aecCollectOwn(layer);
            for (var k = 0; k < own.length; k++) {
                var fx = own[k];
                try {
                    if (fx.enabled) {
                        fx.enabled = false;
                        offs.push({ fx: fx, was: true });
                    }
                } catch (eOwn) {}
            }
        }
        if (offs.length) p.offs = offs;

        // "fast": mesma reducao de resolucao da copia antiga (largura ~1000px)
        if (mode !== "full" && mode !== "direct") {
            var factor = aecCaptureFactor(comp.width);
            if (factor > 1) {
                try {
                    var rf = comp.resolutionFactor;
                    p.rf = [rf[0], rf[1]];
                    comp.resolutionFactor = [factor, factor];
                    p.rfChanged = true;
                } catch (eRf) {}
            }
        }

        try {
            comp.saveFrameToPng(comp.time, file);
        } catch (eSave) {
            aecPendingEnd(true);
            return "ERRO: " + eSave.toString();
        }
        try {
            app.scheduleTask("typeof aecGrabPreviewRestore === 'function' && aecGrabPreviewRestore()", AEC_PENDING_RESTORE_MS, false);
        } catch (eSched) {}
        return "OK|" + file.fsName;
    } catch (e) {
        try { aecPendingEnd(true); } catch (eClean) {}
        return "ERRO: " + e.toString();
    }
};

$.global.aecGrabPreviewEnd = function() {
    try { aecPendingEnd(true); } catch (e) {}
    return "OK";
};

// Fluxo sincrono antigo (compatibilidade com painel/versoes anteriores):
// inicia, espera o PNG sair e encerra a captura mantendo o arquivo para o
// chamador ler (e apagar) depois. Retorno: "OK|<caminho do png>" ou "ERRO: ..."
$.global.aecGrabPreview = function(mode) {
    try {
        var r = $.global.aecGrabPreviewStart(mode || "fast");
        if (r.indexOf("OK|") !== 0) return r;
        var p = $.global.aecPending;
        var file = p.file;
        var waited = 0, lastLen = -1, stable = 0;
        while (waited < 30000) {
            $.sleep(50);
            waited += 50;
            // File novo a cada leitura: o ExtendScript pode devolver o tamanho
            // antigo (cache) quando o arquivo acabou de ser criado.
            var cur = new File(file.fsName);
            if (cur.exists) {
                var len = -1;
                try { len = cur.length; } catch (eLen) {}
                if (len > 0 && len === lastLen) stable += 50; else stable = 0;
                lastLen = len;
                if (stable >= 250) break;
            } else {
                lastLen = -1;
                stable = 0;
            }
        }
        // restaura efeitos/resolucao, mas mantem o PNG para o chamador
        aecPendingRestore();
        if (!file.exists || stable < 250) {
            aecPendingEnd(true);
            return "ERRO: nao foi possivel gerar a previa.";
        }
        $.global.aecPending = null;
        return "OK|" + file.fsName;
    } catch (e) {
        try { aecPendingEnd(true); } catch (eClean) {}
        return "ERRO: " + e.toString();
    }
};

// Assinatura leve do estado da composicao ativa (usada pelo painel para
// detectar quando o preview deve ser atualizado automaticamente).
// Retorna "none" sem composicao ativa e "rendering" enquanto o AE renderiza
// (fila de render / pre-render) para o painel nao capturar nada nesse periodo.
$.global.aecPreviewSignature = function() {
    try {
        if (aecIsRendering()) return "rendering";
        var comp = app.project ? app.project.activeItem : null;
        if (!(comp instanceof CompItem)) return "none";
        return comp.id + "|" + comp.time.toFixed(3) + "|" + comp.numLayers;
    } catch (e) {
        return "none";
    }
};

// Log de diagnostico do painel (grava em %TEMP%/aec_panel_debug.txt)
$.global.aecDebugLog = function(msg) {
    try {
        var f = new File(Folder.temp.fsName + "/aec_panel_debug.txt");
        f.encoding = "UTF-8";
        f.open("a");
        f.writeln(String(msg));
        f.close();
    } catch (e) {}
};

$.global.aecVersion = function() { return AEC_VERSION; };
