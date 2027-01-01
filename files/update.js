// Color Auto Correction - atualizador automatico (v2.9.2)
// Le o update.json do repositorio publico no GitHub, baixa os arquivos novos,
// confere o SHA-256 de cada um e grava na pasta da extensao. Depois recarrega
// o script no After Effects (main.jsx) e o painel, sem precisar fechar o AE
// (a menos que o manifest.xml mude de estrutura - ai pede para reiniciar).
//
// Usa o Node embutido no CEP (--enable-nodejs --mixed-context no manifest.xml).
// Sem Node, o botao avisa que e preciso reiniciar o After Effects.
(function (root) {
  "use strict";

  var OWNER = "th0nyfx";
  var REPO = "ColorCorrectionPanel-update";
  var BRANCH = "main";

  var cfg = {
    api: "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/update.json?ref=" + BRANCH,
    raw: "https://raw.githubusercontent.com/" + OWNER + "/" + REPO + "/" + BRANCH + "/update.json",
    filesBase: "https://raw.githubusercontent.com/" + OWNER + "/" + REPO + "/" + BRANCH + "/files/",
    timeout: 30000
  };

  // So estes arquivos podem ser baixados/gravados pela atualizacao.
  var ALLOWED = {
    "index.html": true,
    "update.js": true,
    "jsx/main.jsx": true,
    "CSXS/manifest.xml": true,
    "README.md": true
  };
  var MAX_FEED = 64 * 1024;
  var MAX_FILE = 4 * 1024 * 1024;

  var nodeCache = null;

  function ensureNode() {
    if (nodeCache) return nodeCache;
    var r = null;
    try {
      r = root.require || (root.cep_node && root.cep_node.require) || (typeof require === "function" ? require : null);
    } catch (e) { r = null; }
    if (!r) return null;
    try {
      var fs = r("fs"), path = r("path"), crypto = r("crypto"), buffer = r("buffer");
      var https = null, http = null;
      try { https = r("https"); } catch (e1) {}
      try { http = r("http"); } catch (e2) {}
      if (!fs || !path || !crypto || !buffer || !buffer.Buffer) return null;
      nodeCache = { fs: fs, path: path, crypto: crypto, Buffer: buffer.Buffer, https: https, http: http };
    } catch (e3) { nodeCache = null; }
    return nodeCache;
  }

  function nodeAvailable() { return !!ensureNode(); }

  function nodeError() {
    var e = new Error("componente de atualizacao indisponivel (Node nao carregado)");
    e.code = "no_node";
    return e;
  }

  function setConfig(o) {
    if (!o) return;
    for (var k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k) && Object.prototype.hasOwnProperty.call(cfg, k)) cfg[k] = o[k];
    }
  }

  function isVersion(v) { return /^\d{1,4}(\.\d{1,4}){1,2}$/.test(String(v)); }
  function isSha(v) { return /^[0-9a-f]{64}$/i.test(String(v)); }

  function newer(a, b) {
    var x = String(a).split("."), y = String(b).split(".");
    for (var i = 0; i < 3; i++) {
      var p = parseInt(x[i] || "0", 10) || 0;
      var q = parseInt(y[i] || "0", 10) || 0;
      if (p !== q) return p > q;
    }
    return false;
  }

  // Retorna "" se o update.json estiver valido; senao a mensagem de erro.
  function validateFeed(info) {
    if (!info || typeof info !== "object" || Object.prototype.toString.call(info) === "[object Array]") return "update.json invalido.";
    if (!isVersion(info.version)) return "versao invalida no update.json.";
    if (!info.files || typeof info.files !== "object" || Object.prototype.toString.call(info.files) === "[object Array]") {
      return "lista de arquivos ausente no update.json.";
    }
    var keys = Object.keys(info.files);
    if (!keys.length) return "update.json sem arquivos.";
    var hasIndex = false, hasJsx = false, hasUpdate = false;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!Object.prototype.hasOwnProperty.call(ALLOWED, k)) return "arquivo nao permitido no update.json: " + k;
      var f = info.files[k];
      if (!f || typeof f !== "object" || !isSha(f.sha256)) return "sha256 invalido para " + k + ".";
      if (f.size !== undefined) {
        if (typeof f.size !== "number" || f.size < 0 || Math.floor(f.size) !== f.size || f.size > MAX_FILE) {
          return "tamanho invalido para " + k + ".";
        }
      }
      if (k === "index.html") hasIndex = true;
      if (k === "jsx/main.jsx") hasJsx = true;
      if (k === "update.js") hasUpdate = true;
    }
    if (!hasIndex || !hasJsx || !hasUpdate) return "update.json precisa incluir index.html, update.js e jsx/main.jsx.";
    if (info.notes !== undefined && typeof info.notes !== "string") return "notes invalido.";
    if (info.notes && info.notes.length > 2000) return "notes muito longo.";
    if (info.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(info.date))) return "data invalida no update.json.";
    return "";
  }

  function parseFeed(text) {
    var info;
    try { info = JSON.parse(String(text)); } catch (e) { return { err: "update.json invalido (JSON)." }; }
    var err = validateFeed(info);
    if (err) return { err: err };
    return { info: info };
  }

  function get(url, maxBytes, onProgress, done, hops) {
    var n = ensureNode();
    if (!n) return done(nodeError());
    var mod = /^https:/i.test(url) ? n.https : n.http;
    if (!mod || typeof mod.get !== "function") return done(new Error("modulo http indisponivel"));
    var over = false;
    function end(err, buf) { if (over) return; over = true; done(err, buf); }
    var req;
    try {
      req = mod.get(url, {
        headers: { "User-Agent": "ColorAutoCorrection", "Accept": "application/vnd.github.raw, */*" }
      }, function (res) {
        var code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers && res.headers.location && /^https?:/i.test(res.headers.location) && (hops || 0) < 5) {
          if (res.resume) res.resume();
          over = true;
          return get(res.headers.location, maxBytes, onProgress, done, (hops || 0) + 1);
        }
        if (code !== 200) {
          if (res.resume) res.resume();
          return end(new Error("http " + code));
        }
        var parts = [], have = 0;
        var total = +(res.headers && res.headers["content-length"]) || 0;
        res.on("data", function (d) {
          if (over) return;
          have += d.length;
          if (maxBytes && have > maxBytes) {
            try { if (res.destroy) res.destroy(); } catch (e) {}
            return end(new Error("arquivo grande demais"));
          }
          parts.push(d);
          if (total && onProgress) onProgress(Math.min(have / total, 1));
        });
        res.on("error", function (e) { end(e); });
        res.on("end", function () {
          if (over) return;
          if (total && have < total) return end(new Error("conexao interrompida"));
          end(null, n.Buffer.concat(parts));
        });
      });
    } catch (e) { return end(e); }
    if (req && typeof req.on === "function") req.on("error", function (e) { end(e); });
    if (req && typeof req.setTimeout === "function") {
      req.setTimeout(cfg.timeout, function () {
        try { if (req.destroy) req.destroy(); } catch (e) {}
        end(new Error("tempo esgotado"));
      });
    }
  }

  function fetchFeed(done) {
    if (!ensureNode()) return done(nodeError(), null);
    var stamp = "t=" + Date.now();
    var rawUrl = cfg.raw + (cfg.raw.indexOf("?") >= 0 ? "&" : "?") + stamp;
    function parseBuf(buf) {
      if (!buf) return null;
      var r = parseFeed(buf.toString("utf8"));
      return r.info || null;
    }
    get(cfg.api, MAX_FEED, null, function (err, buf) {
      var info = !err && parseBuf(buf);
      if (info) return done(null, info);
      get(rawUrl, MAX_FEED, null, function (err2, buf2) {
        var info2 = !err2 && parseBuf(buf2);
        if (info2) return done(null, info2);
        var e = new Error(err2 ? (err2.message || String(err2)) : (err ? (err.message || String(err)) : "resposta invalida"));
        if (err && err.code) e.code = err.code;
        done(e, null);
      });
    });
  }

  function check(currentVersion, done) {
    fetchFeed(function (err, info) {
      if (err || !info) return done(err || new Error("sem resposta"), null);
      done(null, { latest: info.version, hasUpdate: newer(info.version, currentVersion), info: info });
    });
  }

  function hashHex(buf) {
    var n = ensureNode();
    if (!n) return "";
    try { return n.crypto.createHash("sha256").update(buf).digest("hex"); } catch (e) { return ""; }
  }

  function targetPath(folder, key) {
    var n = ensureNode();
    if (!n) throw nodeError();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED, key)) throw new Error("arquivo nao permitido: " + key);
    var rootDir = n.path.resolve(folder);
    var dest = n.path.resolve(rootDir, key);
    var sep = n.path.sep || "/";
    if (dest !== rootDir && dest.indexOf(rootDir + sep) !== 0 && dest.indexOf(rootDir + "/") !== 0 && dest.indexOf(rootDir + "\\") !== 0) {
      throw new Error("caminho invalido: " + key);
    }
    return dest;
  }

  function manifestStructure(text) {
    return String(text || "").replace(/\r/g, "")
      .replace(/(ExtensionBundleVersion\s*=\s*")[\d.]+(")/g, "$1$2")
      .replace(/(<Extension\s+Id="[^"]+"\s+Version=")[\d.]+(")/g, "$1$2")
      .trim();
  }

  function writeAtomic(n, dest, buf) {
    var tmp = dest + ".aec_new";
    try {
      n.fs.writeFileSync(tmp, buf);
      try {
        n.fs.renameSync(tmp, dest);
      } catch (eRename) {
        n.fs.writeFileSync(dest, buf);
        try { n.fs.unlinkSync(tmp); } catch (eUnlink) {}
      }
    } catch (e) {
      try { n.fs.unlinkSync(tmp); } catch (e2) {}
      throw e;
    }
  }

  function panelFolder() {
    var n = ensureNode();
    try {
      var cep = root.__adobe_cep__;
      if (!cep || typeof cep.getSystemPath !== "function") return "";
      var p = decodeURI(String(cep.getSystemPath("extension") || ""));
      p = p.replace(/^file:\/+/, "");
      if (n && n.path && n.path.sep === "\\") p = p.replace(/\//g, "\\");
      return p;
    } catch (e) { return ""; }
  }

  // Baixa e instala os arquivos de info (ja validado por validateFeed).
  // opts: { folder, version, base, onProgress, onStatus, evalHost, transport }
  // done(err, { version, restart, jsxReloaded, files, evalResult })
  function install(info, opts, done) {
    opts = opts || {};
    var finished = false;
    function finish(err, result) {
      if (finished) return;
      finished = true;
      done(err, result);
    }
    var vErr = validateFeed(info);
    if (vErr) return finish(new Error(vErr));
    var n = ensureNode();
    if (!n) return finish(nodeError());
    var folder = opts.folder || panelFolder();
    if (!folder) return finish(new Error("pasta da extensao nao encontrada."));
    var base = opts.base || cfg.filesBase;
    var transport = typeof opts.transport === "function" ? opts.transport : get;
    var keys = Object.keys(info.files);
    var got = {};
    var idx = 0;
    function progress(frac) {
      if (typeof opts.onProgress === "function") {
        var total = (idx + Math.max(0, Math.min(1, frac))) / keys.length;
        opts.onProgress(Math.max(0, Math.min(1, total)));
      }
    }
    function downloadNext() {
      if (idx >= keys.length) return applyFiles();
      var k = keys[idx];
      var f = info.files[k];
      var url = base + k.split("/").map(encodeURIComponent).join("/") + "?v=" + encodeURIComponent(info.version);
      if (typeof opts.onStatus === "function") opts.onStatus("Baixando atualizacao... (" + (idx + 1) + "/" + keys.length + ")");
      transport(url, MAX_FILE, function (frac) { progress(frac); }, function (err, buf) {
        if (err) return finish(new Error("falha ao baixar " + k + ": " + (err.message || err)));
        if (!buf || typeof buf.length !== "number" || buf.length > MAX_FILE) return finish(new Error("arquivo invalido: " + k));
        if (f.size !== undefined && buf.length !== f.size) return finish(new Error("tamanho diferente do esperado em " + k));
        var h = hashHex(buf);
        if (!h || h.toLowerCase() !== String(f.sha256).toLowerCase()) return finish(new Error("arquivo corrompido: " + k));
        got[k] = buf;
        idx++;
        progress(0);
        downloadNext();
      });
    }
    function applyFiles() {
      var restart = false;
      try {
        for (var ci = 0; ci < keys.length; ci++) {
          var kc = keys[ci];
          if (kc === "CSXS/manifest.xml") {
            var oldManifest = "";
            try { oldManifest = n.fs.readFileSync(targetPath(folder, kc), "utf8"); } catch (eOld) {}
            var newManifest = got[kc].toString("utf8");
            restart = !!oldManifest && manifestStructure(oldManifest) !== manifestStructure(newManifest);
            break;
          }
        }
      } catch (eStruct) { restart = false; }

      var originals = {}, dests = {};
      try {
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          dests[k] = targetPath(folder, k);
          try { originals[k] = n.fs.readFileSync(dests[k]); } catch (eRead) { originals[k] = null; }
        }
      } catch (ePath) { return finish(ePath); }

      var written = [];
      try {
        for (var j = 0; j < keys.length; j++) {
          var kj = keys[j];
          var dest = dests[kj];
          try { n.fs.mkdirSync(n.path.dirname(dest), { recursive: true }); } catch (eMk) {}
          writeAtomic(n, dest, got[kj]);
          written.push(kj);
        }
      } catch (eWrite) {
        for (var r = 0; r < written.length; r++) {
          var kr = written[r];
          try {
            if (originals[kr] !== null && originals[kr] !== undefined) n.fs.writeFileSync(dests[kr], originals[kr]);
            else { try { n.fs.unlinkSync(dests[kr]); } catch (eDel) {} }
          } catch (eRestore) {}
        }
        return finish(new Error("nao foi possivel gravar a atualizacao: " + (eWrite && eWrite.message ? eWrite.message : eWrite)));
      }

      var result = { version: info.version, restart: restart, jsxReloaded: false, files: written, evalResult: "" };
      if (restart) return finish(null, result);
      if (typeof opts.evalHost === "function") {
        opts.evalHost(function (res) {
          result.evalResult = String(res || "");
          result.jsxReloaded = result.evalResult.indexOf("OK") === 0;
          finish(null, result);
        });
      } else {
        finish(null, result);
      }
    }
    downloadNext();
  }

  function friendlyError(err) {
    var m = String(err && err.message ? err.message : err);
    if ((err && err.code === "no_node") || /no_node|Node nao carregado/i.test(m)) {
      return "reinicie o After Effects para ativar o componente de atualizacao";
    }
    if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|tempo esgotado|conexao interrompida|socket hang up/i.test(m)) {
      return "sem conexao com a internet";
    }
    if (/^http 404/.test(m)) return "atualizacao ainda nao publicada";
    return m;
  }

  // ---- Interface do painel (botao "Atualizar extensao" + aviso) ----
  // opts: { version, btnId, noticeId, noticeTextId, installBtnId, laterBtnId, onStatus, onBusy, reload }
  function init(opts) {
    opts = opts || {};
    if (!root.document) return null;
    var version = String(opts.version || "0.0.0");
    function $(id) { return id ? root.document.getElementById(id) : null; }
    var btn = $(opts.btnId || "btnUpdate");
    var notice = $(opts.noticeId || "updateNotice");
    var noticeText = $(opts.noticeTextId || "updateNoticeText");
    var installBtn = $(opts.installBtnId || "btnUpdateInstall");
    var laterBtn = $(opts.laterBtnId || "btnUpdateLater");
    var state = { version: version, found: null, busy: false, phase: "", checkedAt: 0, dismissed: "" };

    function say(text, kind) {
      if (typeof opts.onStatus === "function") opts.onStatus(String(text), kind || "");
    }
    function setPanelBusy(on) {
      if (typeof opts.onBusy === "function") opts.onBusy(!!on);
    }
    function paint() {
      if (!btn) return;
      if (state.busy) {
        btn.disabled = true;
        btn.textContent = state.phase === "check" ? "Procurando…" : "Atualizando…";
        btn.classList.remove("has-update");
        btn.title = state.phase === "check" ? "Procurando atualização…" : "Baixando e instalando a atualização…";
      } else {
        btn.disabled = false;
        if (state.found) {
          btn.textContent = "Atualizar para " + state.found.version;
          btn.classList.add("has-update");
          btn.title = "Nova versão " + state.found.version + " disponível. Clique para baixar e instalar.";
        } else {
          btn.textContent = "Atualizar extensão";
          btn.classList.remove("has-update");
          btn.title = "Procura e instala uma versão nova da extensão";
        }
      }
    }
    function hideNotice() { if (notice) notice.hidden = true; }
    function showNotice(info) {
      if (!notice) return;
      if (state.dismissed && state.dismissed === info.version) { notice.hidden = true; return; }
      if (noticeText) {
        var notes = String(info.notes || "").replace(/\s+/g, " ").trim();
        noticeText.textContent = "Nova versão " + info.version + " disponível" + (notes ? ": " + notes : ".");
        noticeText.title = noticeText.textContent;
      }
      notice.hidden = false;
    }

    function evalHost(cb) {
      var cep = root.__adobe_cep__;
      if (!cep || typeof cep.evalScript !== "function") return cb("ERRO: CEP indisponível");
      var p = (panelFolder() + "/jsx/main.jsx").replace(/\\/g, "/").replace(/"/g, '\\"');
      var script = '(function(){try{$.evalFile("' + p + '");return (typeof aecApplyAnime === "function") ? "OK|" + (typeof aecVersion === "function" ? aecVersion() : "?") : "ERRO: script nao carregou";}catch(e){return "ERRO: " + e.toString();}})()';
      cep.evalScript(script, function (res) { cb(String(res)); });
    }

    function runInstall(info) {
      if (state.busy || !info) return;
      if (!ensureNode()) {
        say("Atualização indisponível: reinicie o After Effects para ativar o componente de atualização.", "err");
        return;
      }
      state.busy = true;
      state.phase = "install";
      state.found = info;
      paint();
      hideNotice();
      setPanelBusy(true);
      say("Baixando atualização " + info.version + "…", "");
      install(info, {
        folder: panelFolder(),
        version: version,
        onProgress: function (f) {
          say("Baixando atualização " + info.version + "… " + Math.round(Math.max(0, Math.min(1, f)) * 100) + "%", "");
        },
        onStatus: function (text) {
          var t = String(text || "").replace("Baixando atualizacao...", "Baixando atualização…");
          say(t, "");
        },
        evalHost: evalHost
      }, function (err, res) {
        state.busy = false;
        state.phase = "";
        setPanelBusy(false);
        if (err) {
          state.found = info;
          paint();
          showNotice(info);
          say("Não consegui atualizar: " + friendlyError(err), "err");
          return;
        }
        state.found = null;
        paint();
        if (res.restart) {
          say("Atualizado para a versão " + res.version + ". Feche e reabra o After Effects para concluir.", "ok");
          return;
        }
        if (!res.jsxReloaded) {
          say("Atualizado para a versão " + res.version + ", mas o script não recarregou. Feche e reabra o After Effects.", "ok");
          return;
        }
        try { root.sessionStorage.setItem("aec.updated", res.version); } catch (e) {}
        say("Atualizado para a versão " + res.version + ". Recarregando o painel…", "ok");
        if (typeof opts.reload === "function") opts.reload();
        else root.location.reload();
      });
    }

    function runCheck(silent, thenInstall) {
      if (state.busy) return;
      if (!ensureNode()) {
        if (!silent) say("Atualização indisponível: reinicie o After Effects para ativar o componente de atualização.", "err");
        return;
      }
      state.busy = true;
      state.phase = "check";
      paint();
      if (!silent) say("Procurando atualização…", "");
      check(version, function (err, res) {
        state.busy = false;
        state.phase = "";
        state.checkedAt = Date.now();
        if (err || !res) {
          paint();
          if (!silent) say("Não consegui procurar atualização. Confira a internet.", "err");
          return;
        }
        if (res.hasUpdate) {
          state.found = res.info;
          paint();
          showNotice(res.info);
          if (thenInstall) { runInstall(res.info); return; }
          if (!silent) say("Nova versão " + res.info.version + " disponível. Clique em Atualizar para instalar.", "ok");
        } else {
          state.found = null;
          paint();
          hideNotice();
          if (!silent) say("Você já está na versão mais nova (" + version + ").", "ok");
        }
      });
    }

    if (btn) {
      btn.addEventListener("click", function () {
        if (state.busy) return;
        if (state.found) runInstall(state.found);
        else runCheck(false, true);
      });
    }
    if (installBtn) {
      installBtn.addEventListener("click", function () {
        if (state.found && !state.busy) runInstall(state.found);
      });
    }
    if (laterBtn) {
      laterBtn.addEventListener("click", function () {
        if (state.found) state.dismissed = state.found.version;
        hideNotice();
      });
    }
    var recheck = function () {
      if (state.busy || state.found) return;
      if (Date.now() - state.checkedAt < 30 * 60 * 1000) return;
      runCheck(true, false);
    };
    if (root.addEventListener) root.addEventListener("focus", recheck);
    if (root.document && root.document.addEventListener) {
      root.document.addEventListener("visibilitychange", function () {
        if (!root.document.hidden) recheck();
      });
    }
    paint();
    if (ensureNode()) runCheck(true, false);
    return {
      state: state,
      check: function () { runCheck(false, true); },
      refresh: recheck
    };
  }

  var api = {
    OWNER: OWNER,
    REPO: REPO,
    BRANCH: BRANCH,
    validateFeed: validateFeed,
    validateVersion: isVersion,
    newer: newer,
    manifestStructure: manifestStructure,
    setConfig: setConfig,
    nodeAvailable: nodeAvailable,
    fetchFeed: fetchFeed,
    check: check,
    install: install,
    init: init,
    friendlyError: friendlyError,
    panelFolder: panelFolder
  };

  root.CCPUpdate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
