// Phoenix-ICU · Motor Híbrid de Sincronització Multi-Dispositiu (Firebase Europa + Fitxer .phoenix.json)
// Deduplicació automàtica per Hash SHA-256 irreversible de l'NHC · Zero dades identificatives fora del dispositiu (RGPD/CEIC)
(function () {
  const SYNC_CFG_KEY = "phoenix_icu_sync_config_v1";
  const LOCAL_PII_KEY = "phoenix_icu_local_pii_vault_v1";
  const DEFAULT_SALT = "PHOENIX-HUMT-STUDY-2026";

  // =========================================================================
  // 1. SHA-256 PUR EN JAVASCRIPT (Síncron, 100% offline i compatible amb Safari/iOS)
  // =========================================================================
  function sha256Hex(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;

    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  function normalizeNhc(raw) {
    if (!raw) return "";
    return String(raw)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .replace(/^0+/, "");
  }

  function getSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            enabled: Boolean(parsed.enabled),
            projectId: (parsed.projectId || "").trim(),
            apiKey: (parsed.apiKey || "").trim(),
            collection: (parsed.collection || "phoenix_patients").trim(),
            studySalt: (parsed.studySalt || DEFAULT_SALT).trim(),
            authEmail: (parsed.authEmail || "").trim(),
            authPassword: (parsed.authPassword || "").trim()
          };
        }
      }
    } catch (e) {}
    return {
      enabled: false,
      projectId: "",
      apiKey: "",
      collection: "phoenix_patients",
      studySalt: DEFAULT_SALT,
      authEmail: "",
      authPassword: ""
    };
  }

  function saveSyncConfig(cfg) {
    try {
      localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  function computeNhcHash(nhcRaw, customSalt) {
    const norm = normalizeNhc(nhcRaw);
    if (!norm) return "";
    const salt = (customSalt || getSyncConfig().studySalt || DEFAULT_SALT).trim();
    return sha256Hex(`${salt}::NHC::${norm}`);
  }

  // =========================================================================
  // 2. VOLTA LOCAL DE DADES IDENTIFICATIVES (MAI SURT DEL DISPOSITIU)
  // =========================================================================
  function getLocalPiiVault() {
    try {
      const raw = localStorage.getItem(LOCAL_PII_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  function saveLocalPiiVault(vault) {
    try {
      localStorage.setItem(LOCAL_PII_KEY, JSON.stringify(vault));
    } catch (e) {}
  }

  function isPlaceholderPatientName(name) {
    if (!name || typeof name !== "string") return true;
    const t = name.trim();
    return !t || /^Pacient\s+PHX-\d+/i.test(t) || /^Pacient\s+\d+/i.test(t) || /^Nou\s+Malalt$/i.test(t);
  }

  function rememberLocalPii(recordId, name, nhc, nhcHash) {
    if (!recordId) return;
    const isPlaceholder = isPlaceholderPatientName(name);
    if (isPlaceholder && !nhc) return;
    const vault = getLocalPiiVault();
    const prev = vault[recordId] || {};
    const cleanNhc = nhc ? String(nhc).trim() : prev.nhc || "";
    const cleanHash = nhcHash || prev.nhcHash || (cleanNhc ? computeNhcHash(cleanNhc) : "");
    vault[recordId] = {
      name: isPlaceholder ? prev.name || "" : name.trim(),
      nhc: cleanNhc,
      nhcHash: cleanHash
    };
    saveLocalPiiVault(vault);
  }

  function findVaultEntry(vault, code, nhcHash) {
    if (!vault || typeof vault !== "object") return null;
    if (code && vault[code]) return vault[code];
    if (nhcHash) {
      const entries = Object.values(vault);
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (!e || typeof e !== "object") continue;
        if (e.nhcHash && e.nhcHash === nhcHash) return e;
        if (e.nhc && computeNhcHash(e.nhc) === nhcHash) return e;
      }
    }
    return null;
  }

  // =========================================================================
  // 2B. EXPORTACIÓ / IMPORTACIÓ XIFRADA (AES-256-GCM + PBKDF2) DE CLAUS LOCALS
  // =========================================================================
  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(String(b64 || "").trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deriveAesKeyFromPassword(password, saltBytes, iterations) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Aquest navegador no suporta xifratge Web Crypto (requereix HTTPS).");
    }
    const enc = new TextEncoder();
    const baseKey = await window.crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return window.crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: saltBytes, iterations: iterations || 150000, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptPiiKeysPayload(plainObj, password) {
    const iterations = 150000;
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKeyFromPassword(password, salt, iterations);
    const encBytes = new TextEncoder().encode(JSON.stringify(plainObj));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encBytes);
    const keysCount = plainObj && plainObj.keys ? Object.keys(plainObj.keys).length : 0;
    return {
      format: "PHOENIX_ICU_PII_KEYS_ENC_V1",
      alg: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations,
      exportedAt: new Date().toISOString(),
      entryCount: keysCount,
      saltB64: bytesToBase64(salt),
      ivB64: bytesToBase64(iv),
      ciphertextB64: bytesToBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptPiiKeysPayload(pkgObj, password) {
    if (!pkgObj || pkgObj.format !== "PHOENIX_ICU_PII_KEYS_ENC_V1") {
      throw new Error("Aquest fitxer no és una taula de claus locals de Phoenix-ICU (.phoenix-keys.json).");
    }
    const salt = base64ToBytes(pkgObj.saltB64);
    const iv = base64ToBytes(pkgObj.ivB64);
    const cipherBytes = base64ToBytes(pkgObj.ciphertextB64);
    const iterations = Number(pkgObj.iterations) || 150000;
    const key = await deriveAesKeyFromPassword(password, salt, iterations);
    let plainBuf;
    try {
      plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
    } catch (e) {
      throw new Error("Contrasenya incorrecta o fitxer malmès.");
    }
    const plainText = new TextDecoder().decode(new Uint8Array(plainBuf));
    const parsed = JSON.parse(plainText);
    if (!parsed || typeof parsed.keys !== "object") {
      throw new Error("Contingut de claus invàlid.");
    }
    return parsed;
  }

  function collectLocalPiiKeysMap() {
    const out = {};
    const vault = getLocalPiiVault();
    Object.entries(vault).forEach(([code, entry]) => {
      if (!code || !entry || typeof entry !== "object") return;
      const cleanName = isPlaceholderPatientName(entry.name) ? "" : String(entry.name).trim();
      const cleanNhc = entry.nhc ? String(entry.nhc).trim() : "";
      if (!cleanName && !cleanNhc) return;
      out[code.toUpperCase()] = {
        name: cleanName,
        nhc: cleanNhc,
        nhcHash: entry.nhcHash || (cleanNhc ? computeNhcHash(cleanNhc) : "")
      };
    });

    if (window.PHOENIX_APP) {
      const locals = window.PHOENIX_APP.getState().patients || [];
      locals.forEach((p) => {
        if (!p) return;
        const cleanName = isPlaceholderPatientName(p.name) ? "" : String(p.name).trim();
        const cleanNhc = p.nhc ? String(p.nhc).trim() : "";
        if (!cleanName && !cleanNhc) return;
        const code = ensurePatientSyncMeta(p, locals).toUpperCase();
        const prev = out[code] || {};
        const finalNhc = cleanNhc || prev.nhc || "";
        out[code] = {
          name: cleanName || prev.name || "",
          nhc: finalNhc,
          nhcHash: p.nhcHash || prev.nhcHash || (finalNhc ? computeNhcHash(finalNhc) : "")
        };
      });
    }
    return out;
  }

  async function exportEncryptedPiiKeysFile(password) {
    const pwd = String(password || "");
    if (pwd.length < 6) {
      throw new Error("La contrasenya ha de tenir almenys 6 caràcters.");
    }
    const keysMap = collectLocalPiiKeysMap();
    const count = Object.keys(keysMap).length;
    if (count === 0) {
      throw new Error("No hi ha cap pacient amb Nom o NHC guardat localment en aquest dispositiu.");
    }
    const encPkg = await encryptPiiKeysPayload({ version: 1, keys: keysMap }, pwd);
    const blob = new Blob([JSON.stringify(encPkg, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Phoenix_ICU_Claus_Locals_${new Date().toISOString().slice(0, 10)}.phoenix-keys.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return { count };
  }

  async function importEncryptedPiiKeysFile(file, password) {
    if (!file) throw new Error("Cap fitxer seleccionat.");
    const pwd = String(password || "");
    if (!pwd) throw new Error("Introdueix la contrasenya per desxifrar el fitxer.");

    const rawText = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(String(ev.target.result || ""));
      reader.onerror = () => reject(new Error("No s'ha pogut llegir el fitxer."));
      reader.readAsText(file);
    });

    let pkg;
    try {
      pkg = JSON.parse(rawText);
    } catch (e) {
      throw new Error("El fitxer no és un JSON vàlid.");
    }

    const decrypted = await decryptPiiKeysPayload(pkg, pwd);
    const incomingKeys = decrypted.keys || {};
    const vault = getLocalPiiVault();
    let importedKeys = 0;

    Object.entries(incomingKeys).forEach(([rawCode, entry]) => {
      if (!rawCode || !entry || typeof entry !== "object") return;
      const code = String(rawCode).trim().toUpperCase();
      const cleanName = isPlaceholderPatientName(entry.name) ? "" : String(entry.name).trim();
      const cleanNhc = entry.nhc ? String(entry.nhc).trim() : "";
      if (!cleanName && !cleanNhc) return;
      const prev = vault[code] || {};
      const finalNhc = cleanNhc || prev.nhc || "";
      vault[code] = {
        name: cleanName || prev.name || "",
        nhc: finalNhc,
        nhcHash: entry.nhcHash || prev.nhcHash || (finalNhc ? computeNhcHash(finalNhc) : "")
      };
      importedKeys++;
    });
    saveLocalPiiVault(vault);

    let updatedPatients = 0;
    if (window.PHOENIX_APP) {
      const st = window.PHOENIX_APP.getState();
      const locals = st.patients || [];
      locals.forEach((p) => {
        const code = (p.study?.record_id || p.studyCode || "").trim().toUpperCase();
        const match = findVaultEntry(vault, code, p.nhcHash);
        if (!match) return;
        let changed = false;
        if (match.name && (isPlaceholderPatientName(p.name) || p.name !== match.name)) {
          p.name = match.name;
          changed = true;
        }
        if (match.nhc && p.nhc !== match.nhc) {
          p.nhc = match.nhc;
          changed = true;
        }
        if (match.nhcHash && !p.nhcHash) {
          p.nhcHash = match.nhcHash;
        }
        if (changed) {
          p.patientInfoCompleted = Boolean(p.name && p.sex && p.age > 0);
          updatedPatients++;
        }
      });
      window.PHOENIX_APP.saveState();
      window.PHOENIX_APP.renderAll();

      // Si Firebase està actiu i online, baixem/fusionem per identificar també qualsevol pacient pendent del núvol
      const cfg = getSyncConfig();
      if (cfg.enabled && cfg.projectId && cfg.apiKey && navigator.onLine) {
        await syncWithFirebaseNow(true);
      }
    }

    return { importedKeys, updatedPatients };
  }

  // =========================================================================
  // 3. ASSIGNACIÓ CANÒNICA DE CODI PHX-XXX I SANEJAMENT RGPD
  // =========================================================================
  function parsePhxNum(code) {
    const m = /^PHX-(\d+)$/i.exec(String(code || "").trim());
    return m ? Number(m[1]) : null;
  }

  function nextRecordId(existingPatients) {
    let maxNum = 0;
    (existingPatients || []).forEach((p) => {
      const n1 = parsePhxNum(p.studyCode);
      const n2 = parsePhxNum(p.study?.record_id);
      if (n1 && n1 > maxNum) maxNum = n1;
      if (n2 && n2 > maxNum) maxNum = n2;
    });
    return `PHX-${String(maxNum + 1).padStart(3, "0")}`;
  }

  function ensurePatientSyncMeta(patient, allPatients) {
    if (!patient.study || typeof patient.study !== "object") patient.study = {};
    let code = (patient.study.record_id || patient.studyCode || "").trim().toUpperCase();
    if (!code) {
      code = nextRecordId(allPatients || []);
    }
    patient.studyCode = code;
    patient.study.record_id = code;

    if (patient.nhc && String(patient.nhc).trim()) {
      patient.nhcHash = computeNhcHash(patient.nhc);
    }
    if (!patient.updatedAt) {
      patient.updatedAt = new Date().toISOString();
    }
    rememberLocalPii(code, patient.name, patient.nhc);
    return code;
  }

  function stripPiiForSync(patient, allPatients) {
    const code = ensurePatientSyncMeta(patient, allPatients);
    const clone = JSON.parse(JSON.stringify(patient));

    // ELIMINACIÓ ESTRICTA DE DADES IDENTIFICATIVES (RGPD / CEIC)
    clone.name = `Pacient ${code}`;
    clone.nhc = "";
    clone.studyCode = code;
    if (!clone.study) clone.study = {};
    clone.study.record_id = code;
    clone.nhcHash = patient.nhcHash || computeNhcHash(patient.nhc) || "";
    clone.updatedAt = patient.updatedAt || new Date().toISOString();

    // Reduir pes en sincronització al núvol (eliminar fotos base64 pesades, mantenint % i anàlisi IA)
    if (Array.isArray(clone.days)) {
      clone.days.forEach((d) => {
        if (d.meals && typeof d.meals === "object") {
          Object.values(d.meals).forEach((ml) => {
            if (ml && typeof ml === "object") {
              ml.photoBefore = null;
              ml.photoAfter = null;
            }
          });
        }
      });
    }
    return clone;
  }

  // =========================================================================
  // 4. MOTOR DE FUSIÓ INTEL·LIGENT SENSE DUPLICATS (PER nhcHash / recordId I PER DIA)
  // =========================================================================
  function isDayRetroFilled(d) {
    if (!d) return false;
    return (
      (d.neActualVolume24hMl !== null && d.neActualVolume24hMl !== undefined) ||
      (d.npActualPct !== null && d.npActualPct !== undefined && Number(d.npActualPct) !== 100) ||
      Number(d.giVrgMl) > 0 ||
      (d.giVomiting && d.giVomiting !== "no") ||
      Number(d.giConstipationDays) > 0 ||
      Number(d.giDiarrheaCount) > 0 ||
      (d.giDistension && d.giDistension !== "normal")
    );
  }

  function mergeTwoDays(localDay, incDay) {
    const locTs = Date.parse(localDay.updatedAt || "") || 0;
    const incTs = Date.parse(incDay.updatedAt || "") || 0;
    const newer = incTs > locTs ? incDay : localDay;
    const older = incTs > locTs ? localDay : incDay;

    const merged = JSON.parse(JSON.stringify(newer));

    // Preservar fotos locals si existien (no s'esborren en baixar del núvol)
    if (localDay.meals && merged.meals) {
      Object.keys(localDay.meals).forEach((mk) => {
        if (merged.meals[mk] && localDay.meals[mk]) {
          if (!merged.meals[mk].photoBefore && localDay.meals[mk].photoBefore) {
            merged.meals[mk].photoBefore = localDay.meals[mk].photoBefore;
          }
          if (!merged.meals[mk].photoAfter && localDay.meals[mk].photoAfter) {
            merged.meals[mk].photoAfter = localDay.meals[mk].photoAfter;
          }
        }
      });
    }

    // Preservar camps retrospectius d'Administradora (mai sobreescriure amb valors buits d'un altre dispositiu)
    const retroFields = [
      "neActualVolume24hMl",
      "npActualPct",
      "giVrgMl",
      "giVomiting",
      "giConstipationDays",
      "giOpioids",
      "giDiarrheaCount",
      "giDistension"
    ];
    const locRetroTs = Date.parse(localDay.retroUpdatedAt || "") || (isDayRetroFilled(localDay) ? locTs + 1 : 0);
    const incRetroTs = Date.parse(incDay.retroUpdatedAt || "") || (isDayRetroFilled(incDay) ? incTs + 1 : 0);
    const retroSrc = incRetroTs > locRetroTs ? incDay : localDay;
    retroFields.forEach((f) => {
      if (retroSrc[f] !== undefined) merged[f] = retroSrc[f];
    });
    merged.retroUpdatedAt = Math.max(locRetroTs, incRetroTs) ? new Date(Math.max(locRetroTs, incRetroTs)).toISOString() : undefined;

    // Fusió de camps d'estudi del dia (no perdre camps omplerts a l'altre dispositiu)
    merged.study = { ...(older.study || {}), ...(newer.study || {}) };
    merged.dayUid = localDay.dayUid || incDay.dayUid || "day_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    const maxTs = Math.max(locTs, incTs);
    merged.updatedAt = maxTs ? new Date(maxTs).toISOString() : new Date().toISOString();
    return merged;
  }

  function mergeTwoPatients(localP, incP) {
    const locTs = Date.parse(localP.updatedAt || "") || 0;
    const incTs = Date.parse(incP.updatedAt || "") || 0;
    const newer = incTs > locTs ? incP : localP;
    const older = incTs > locTs ? localP : incP;

    // Codi canònic: prioritzar el PHX-XXX més baix (primer creat) per convergència absoluta
    const locCode = localP.study?.record_id || localP.studyCode || "";
    const incCode = incP.study?.record_id || incP.studyCode || "";
    let canonicalCode = locCode || incCode;
    const nLoc = parsePhxNum(locCode);
    const nInc = parsePhxNum(incCode);
    if (nLoc && nInc) {
      canonicalCode = nInc < nLoc ? incCode : locCode;
    }

    const merged = JSON.parse(JSON.stringify(newer));

    // Preservar nom i NHC locals (mai sobreescriure amb "Pacient PHX-001" del núvol)
    const vault = getLocalPiiVault();
    const targetHash = localP.nhcHash || incP.nhcHash || "";
    const vaultHit = findVaultEntry(vault, canonicalCode, targetHash);
    const localName =
      localP.name && !isPlaceholderPatientName(localP.name)
        ? localP.name
        : vaultHit?.name || `Pacient ${canonicalCode}`;
    const localNhc = localP.nhc || vaultHit?.nhc || "";
    merged.id = localP.id || incP.id || "pac-" + Date.now();
    merged.name = localName;
    merged.nhc = localNhc;
    merged.nhcHash = targetHash || computeNhcHash(localNhc);
    merged.studyCode = canonicalCode;

    // Omplir camps buits des de l'altre registre
    ["sex", "age", "heightCm", "admissionWeightKg", "habitualWeightKg", "admissionPhosphateMgDl"].forEach((k) => {
      if ((merged[k] === null || merged[k] === undefined || merged[k] === "") && older[k] !== null && older[k] !== undefined && older[k] !== "") {
        merged[k] = older[k];
      }
    });

    // Unió d'antecedents
    const antSet = new Set([...(older.antecedents || []), ...(newer.antecedents || [])].filter((x) => x && x !== "none"));
    merged.antecedents = [...antSet];
    merged.diabetes = merged.diabetes || merged.antecedents.includes("diabetes");
    merged.dysphagia = merged.dysphagia || merged.antecedents.includes("dysphagia");

    // Fusió de study (preservant totes les variables omplertes)
    const mStudy = { ...(older.study || {}) };
    Object.keys(newer.study || {}).forEach((k) => {
      const val = newer.study[k];
      if (val !== undefined && val !== null && val !== "" && !(Array.isArray(val) && val.length === 0)) {
        mStudy[k] = val;
      }
    });
    mStudy.record_id = canonicalCode;
    merged.study = mStudy;

    // 1. Fusió del registre de dies esborrats/moguts (tombstones) per evitar ressuscitar dies fantasma
    const mergedDeleted = { uids: {}, keys: {} };
    const absorbDeleted = (src) => {
      if (!src || typeof src !== "object") return;
      Object.entries(src.uids || {}).forEach(([uid, ts]) => {
        if (!uid || !ts) return;
        const tMs = Date.parse(ts) || 0;
        if (tMs && (!mergedDeleted.uids[uid] || tMs > (Date.parse(mergedDeleted.uids[uid]) || 0))) {
          mergedDeleted.uids[uid] = ts;
        }
      });
      Object.entries(src.keys || {}).forEach(([k, ts]) => {
        if (!k || !ts) return;
        const tMs = Date.parse(ts) || 0;
        if (tMs && (!mergedDeleted.keys[k] || tMs > (Date.parse(mergedDeleted.keys[k]) || 0))) {
          mergedDeleted.keys[k] = ts;
        }
      });
    };
    absorbDeleted(localP.deletedDays);
    absorbDeleted(incP.deletedDays);

    // Mantenir tombstones compactes (màxim 120 entrades més recents)
    const pruneMap = (obj, maxEntries) => {
      const entries = Object.entries(obj);
      if (entries.length <= maxEntries) return obj;
      entries.sort((a, b) => (Date.parse(b[1]) || 0) - (Date.parse(a[1]) || 0));
      return Object.fromEntries(entries.slice(0, maxEntries));
    };
    mergedDeleted.uids = pruneMap(mergedDeleted.uids, 120);
    mergedDeleted.keys = pruneMap(mergedDeleted.keys, 120);

    // 2. Fusió dia a dia per dayUid (identitat persistent) i per clau (date + location) amb respecte als tombstones
    const keyOf = (d) => `${d.date || "no-date"}__${d.location || "UCI"}`;
    const dayTsOf = (d, patFallbackIso) => Date.parse(d.updatedAt || "") || Date.parse(patFallbackIso || "") || 0;
    const isTombstoned = (d, patFallbackIso) => {
      const dTs = dayTsOf(d, patFallbackIso);
      if (d.dayUid && mergedDeleted.uids[d.dayUid]) {
        if ((Date.parse(mergedDeleted.uids[d.dayUid]) || 0) >= dTs) return true;
      }
      if (d.date) {
        const k = keyOf(d);
        if (mergedDeleted.keys[k] && (Date.parse(mergedDeleted.keys[k]) || 0) >= dTs) return true;
      }
      return false;
    };

    const activeLocalDay = localP.days && localP.days[localP.activeDayIndex || 0];
    const activeDayUid = activeLocalDay?.dayUid || null;
    const activeDayKey = activeLocalDay ? keyOf(activeLocalDay) : null;

    const mergedDays = [];
    const findMatchIdx = (candidate) => {
      if (candidate.dayUid) {
        const byUid = mergedDays.findIndex((x) => x.dayUid && x.dayUid === candidate.dayUid);
        if (byUid >= 0) return byUid;
      }
      const k = keyOf(candidate);
      return mergedDays.findIndex((x) => keyOf(x) === k);
    };

    (localP.days || []).forEach((d) => {
      if (isTombstoned(d, localP.updatedAt)) return;
      const idx = findMatchIdx(d);
      if (idx >= 0) {
        mergedDays[idx] = mergeTwoDays(mergedDays[idx], d);
      } else {
        mergedDays.push(JSON.parse(JSON.stringify(d)));
      }
    });

    (incP.days || []).forEach((d) => {
      // Primer comprovar si coincideix per dayUid amb un dia ja present (ex: dia al qual s'ha canviat la data/ubicació)
      const byUid = d.dayUid ? mergedDays.findIndex((x) => x.dayUid && x.dayUid === d.dayUid) : -1;
      if (byUid >= 0) {
        mergedDays[byUid] = mergeTwoDays(mergedDays[byUid], d);
        return;
      }
      // Si no coincideix per dayUid, comprovar si ha estat esborrat o substituït (canvi de data en dades antigues)
      if (isTombstoned(d, incP.updatedAt)) return;
      const idx = findMatchIdx(d);
      if (idx >= 0) {
        mergedDays[idx] = mergeTwoDays(mergedDays[idx], d);
      } else {
        mergedDays.push(JSON.parse(JSON.stringify(d)));
      }
    });

    // Garantir que sempre queda almenys 1 dia (en cas extrem de tombstones)
    if (mergedDays.length === 0 && Array.isArray(localP.days) && localP.days.length > 0) {
      mergedDays.push(JSON.parse(JSON.stringify(localP.days[0])));
    }

    const daysArr = mergedDays.sort((a, b) => {
      const da = a.date || "9999-99-99";
      const db = b.date || "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      const ord = { PRE_UCI: 0, UCI: 1, PLANTA: 2 };
      return (ord[a.location] ?? 1) - (ord[b.location] ?? 1);
    });

    let preCount = 0;
    let mainCount = 0;
    daysArr.forEach((d) => {
      if (d.location === "PRE_UCI") {
        preCount++;
        d.dayNumber = -preCount;
      } else {
        mainCount++;
        d.dayNumber = mainCount;
      }
    });

    merged.days = daysArr;
    merged.deletedDays = mergedDeleted;

    let nextActiveIdx = -1;
    if (activeDayUid) {
      nextActiveIdx = daysArr.findIndex((d) => d.dayUid === activeDayUid);
    }
    if (nextActiveIdx < 0 && activeDayKey) {
      nextActiveIdx = daysArr.findIndex((d) => keyOf(d) === activeDayKey);
    }
    merged.activeDayIndex = nextActiveIdx >= 0 ? nextActiveIdx : Math.min(localP.activeDayIndex || 0, Math.max(0, daysArr.length - 1));
    merged.patientInfoCompleted = Boolean(merged.name && merged.sex && merged.age > 0);
    merged.admissionCompleted = Boolean(merged.heightCm && merged.admissionWeightKg);
    const maxPatTs = Math.max(locTs, incTs);
    merged.updatedAt = maxPatTs ? new Date(maxPatTs).toISOString() : new Date().toISOString();

    rememberLocalPii(canonicalCode, merged.name, merged.nhc);
    return merged;
  }

  function mergePatientListIntoState(incomingList, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    if (!window.PHOENIX_APP || !Array.isArray(incomingList)) return { merged: 0, added: 0 };
    const st = window.PHOENIX_APP.getState();
    const locals = st.patients || [];
    let mergedCount = 0;
    let addedCount = 0;

    locals.forEach((p) => ensurePatientSyncMeta(p, locals));

    incomingList.forEach((inc) => {
      if (!inc || typeof inc !== "object") return;
      const incHash = inc.nhcHash || "";
      const incCode = (inc.study?.record_id || inc.studyCode || "").trim().toUpperCase();

      // 1. Cercar per nhcHash (prioritat màxima: mateix pacient en 2 dispositius)
      let matchIdx = -1;
      if (incHash) {
        matchIdx = locals.findIndex((lp) => lp.nhcHash && lp.nhcHash === incHash);
      }
      // 2. Si no hi ha hash, cercar per record_id (PHX-XXX)
      if (matchIdx === -1 && incCode) {
        matchIdx = locals.findIndex((lp) => (lp.study?.record_id || lp.studyCode || "").toUpperCase() === incCode);
      }

      if (matchIdx >= 0) {
        locals[matchIdx] = mergeTwoPatients(locals[matchIdx], inc);
        mergedCount++;
      } else {
        const vault = getLocalPiiVault();
        const code = incCode || nextRecordId(locals);
        const vaultHit = findVaultEntry(vault, code, incHash);
        const clone = JSON.parse(JSON.stringify(inc));
        clone.id = "pac-" + Date.now() + "-" + Math.floor(Math.random() * 10000);
        clone.studyCode = code;
        if (!clone.study) clone.study = {};
        clone.study.record_id = code;
        clone.name = vaultHit?.name || `Pacient ${code}`;
        clone.nhc = vaultHit?.nhc || "";
        clone.patientInfoCompleted = Boolean(clone.name && clone.sex && clone.age > 0);
        clone.admissionCompleted = Boolean(clone.heightCm && clone.admissionWeightKg);
        locals.push(clone);
        addedCount++;
      }
    });

    // Deduplicació interna addicional per si dos registres locals compartien nhcHash
    const seenHash = new Map();
    const deduped = [];
    locals.forEach((p) => {
      if (p.nhcHash && seenHash.has(p.nhcHash)) {
        const idx = seenHash.get(p.nhcHash);
        deduped[idx] = mergeTwoPatients(deduped[idx], p);
        mergedCount++;
      } else {
        if (p.nhcHash) seenHash.set(p.nhcHash, deduped.length);
        deduped.push(p);
      }
    });

    st.patients = deduped;
    if (!st.patients.some((x) => x.id === st.currentPatientId) && st.patients.length > 0) {
      st.currentPatientId = st.patients[0].id;
    }
    window.PHOENIX_APP.saveState({ skipSync: Boolean(options.skipSync), skipTimestamp: true });
    window.PHOENIX_APP.renderAll();
    return { merged: mergedCount, added: addedCount };
  }

  // =========================================================================
  // 5. CANAL 1: FIREBASE AUTH + FIRESTORE REST API (EUROPA · ZERO DEPENDÈNCIES)
  // =========================================================================
  const FB_TOKEN_CACHE_KEY = "phoenix_fb_id_token_cache_v1";

  async function getFirebaseIdToken(cfg) {
    try {
      const cachedRaw = sessionStorage.getItem(FB_TOKEN_CACHE_KEY);
      if (cachedRaw) {
        const c = JSON.parse(cachedRaw);
        if (c && c.token && c.apiKey === cfg.apiKey && c.authEmail === (cfg.authEmail || "") && Date.now() < (c.expAt || 0) - 60000) {
          return c.token;
        }
      }
    } catch (e) {}

    let endpoint;
    let bodyObj;
    if (cfg.authEmail && cfg.authPassword) {
      endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(cfg.apiKey)}`;
      bodyObj = { email: cfg.authEmail, password: cfg.authPassword, returnSecureToken: true };
    } else {
      endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(cfg.apiKey)}`;
      bodyObj = { returnSecureToken: true };
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj)
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Error Firebase Auth (HTTP ${res.status}): comprova que has activat Email/Contrasenya o Anònim a Firebase Authentication. Detall: ${txt.slice(0, 130)}`);
    }
    const data = await res.json();
    const token = data.idToken;
    const expiresInSec = Number(data.expiresIn) || 3500;
    try {
      sessionStorage.setItem(
        FB_TOKEN_CACHE_KEY,
        JSON.stringify({ token, apiKey: cfg.apiKey, authEmail: cfg.authEmail || "", expAt: Date.now() + expiresInSec * 1000 })
      );
    } catch (e) {}
    return token;
  }

  function firestoreBaseUrl(cfg) {
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${encodeURIComponent(cfg.collection || "phoenix_patients")}`;
  }

  function docKeyForPatient(anonPatient) {
    // Clau de document determinista: si té nhcHash -> "nhc_<24 chars>" (evita duplicats a nivell de base de dades!)
    // Si no té NHC -> codi PHX-XXX
    if (anonPatient.nhcHash) {
      return `nhc_${anonPatient.nhcHash.slice(0, 24)}`;
    }
    return `id_${(anonPatient.studyCode || "PHX-001").replace(/[^A-Za-z0-9_-]/g, "")}`;
  }

  function toFirestoreDoc(anonPatient) {
    return {
      fields: {
        record_id: { stringValue: String(anonPatient.studyCode || "") },
        nhc_hash: { stringValue: String(anonPatient.nhcHash || "") },
        updated_at: { stringValue: String(anonPatient.updatedAt || new Date().toISOString()) },
        payload_json: { stringValue: JSON.stringify(anonPatient) }
      }
    };
  }

  function fromFirestoreDoc(doc) {
    try {
      const jsonStr = doc?.fields?.payload_json?.stringValue;
      if (!jsonStr) return null;
      return JSON.parse(jsonStr);
    } catch (e) {
      return null;
    }
  }

  async function pullAllFromFirebase(cfg, idToken) {
    const url = `${firestoreBaseUrl(cfg)}?pageSize=200&key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      cache: "no-store",
      headers: idToken ? { Authorization: `Bearer ${idToken}` } : {}
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Firebase HTTP ${res.status}: ${txt.slice(0, 140)}`);
    }
    const data = await res.json();
    const docs = Array.isArray(data.documents) ? data.documents : [];
    return docs.map(fromFirestoreDoc).filter(Boolean);
  }

  async function pushOneToFirebase(cfg, anonPatient, idToken) {
    const docId = docKeyForPatient(anonPatient);
    const url = `${firestoreBaseUrl(cfg)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(cfg.apiKey)}`;
    const headers = { "Content-Type": "application/json" };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify(toFirestoreDoc(anonPatient))
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Error pujant ${anonPatient.studyCode} (HTTP ${res.status}): ${txt.slice(0, 140)}`);
    }
    return true;
  }

  let syncStatus = "local"; // local | syncing | synced | error
  let isSyncInProgress = false;
  let syncQueued = false;
  let localEditVersion = 0;

  function setSyncPill(status, text) {
    syncStatus = status;
    const pill = document.getElementById("sync-status-badge");
    if (pill) {
      pill.textContent = text;
      pill.className = `badge ${status === "synced" ? "badge-success" : status === "error" ? "badge-danger" : "badge-info"}`;
    }
  }

  async function syncWithFirebaseNow(silent = false) {
    const cfg = getSyncConfig();
    if (!cfg.enabled || !cfg.projectId || !cfg.apiKey) {
      setSyncPill("local", "💾 Mode Local");
      if (!silent) alert("ℹ️ El núvol Firebase encara no està configurat. Pots configurar-lo a la pestanya 'Configurar Núvol' o utilitzar la sincronització per fitxer (.phoenix.json).");
      return null;
    }
    if (!navigator.onLine) {
      setSyncPill("local", "📴 Offline (pendent)");
      if (!silent) alert("📴 Sense connexió ara mateix. Les dades estan guardades en local i es sincronitzaran quan recuperis connexió.");
      return null;
    }

    if (isSyncInProgress) {
      syncQueued = true;
      return null;
    }

    isSyncInProgress = true;
    const startEditVer = localEditVersion;
    try {
      setSyncPill("syncing", "⏳ Autenticant i sincronitzant...");
      const idToken = await getFirebaseIdToken(cfg);
      // 1. Baixar i fusionar tots els pacients remots primer (evita duplicats i sobreescriptures!)
      const remoteList = await pullAllFromFirebase(cfg, idToken);
      const mergeStats = mergePatientListIntoState(remoteList, { skipSync: true });

      // 2. Pujar els registres fusionats i estrictament pseudoanonimitzats
      const st = window.PHOENIX_APP.getState();
      const locals = st.patients || [];
      let pushed = 0;
      for (let i = 0; i < locals.length; i++) {
        const p = locals[i];
        // No pujar pacients buits sense edat ni sexe
        if (!p.sex && !p.age && !p.nhcHash) continue;
        const anon = stripPiiForSync(p, locals);
        await pushOneToFirebase(cfg, anon, idToken);
        pushed++;
      }

      if (localEditVersion !== startEditVer) {
        syncQueued = true;
      }

      const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setSyncPill("synced", `☁️ Sincronitzat ${nowStr}`);
      if (!silent) {
        alert(`✅ Sincronització completada sense duplicats!\n\n• Pacients remots fusionats: ${mergeStats.merged}\n• Pacients nous rebuts: ${mergeStats.added}\n• Registres pseudoanonimitzats actualitzats al núvol: ${pushed}`);
      }
      renderSyncModal();
      return { ...mergeStats, pushed };
    } catch (err) {
      setSyncPill("error", "⚠️ Error Sync");
      if (!silent) alert(`❌ Error de sincronització Firebase:\n${err.message}`);
      return null;
    } finally {
      isSyncInProgress = false;
      if (syncQueued) {
        syncQueued = false;
        setTimeout(() => syncWithFirebaseNow(true), 600);
      }
    }
  }

  // =========================================================================
  // 6. CANAL 2: PAQUET DE SINCRONITZACIÓ PER FITXER (.phoenix.json · SHAREPOINT / XARXA)
  // =========================================================================
  function exportSyncPackageFile() {
    if (!window.PHOENIX_APP) return;
    const st = window.PHOENIX_APP.getState();
    const locals = st.patients || [];
    const anonList = locals
      .filter((p) => p.sex || p.age || p.nhcHash || (p.days && p.days.length > 1))
      .map((p) => stripPiiForSync(p, locals));

    const pkg = {
      format: "PHOENIX_ICU_SYNC_V1",
      exportedAt: new Date().toISOString(),
      rgpdNote: "Paquet estrictament pseudoanonimitzat (sense noms ni NHC reals; deduplicació per hash SHA-256 irreversible).",
      patientCount: anonList.length,
      patients: anonList
    };

    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Phoenix_ICU_Sync_${new Date().toISOString().slice(0, 10)}.phoenix.json`;
    a.click();
  }

  function importSyncPackageFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const list = Array.isArray(parsed.patients) ? parsed.patients : Array.isArray(parsed) ? parsed : null;
        if (!list) {
          alert("❌ Aquest fitxer no és un paquet vàlid de Phoenix-ICU (.phoenix.json).");
          return;
        }
        const res = mergePatientListIntoState(list);
        alert(`✅ Paquet importat i fusionat sense duplicats!\n\n• Pacients existents actualitzats/fusionats: ${res.merged}\n• Pacients nous afegits: ${res.added}\n• Tots mantenen el seu codi anònim PHX-XXX.`);
        renderSyncModal();
      } catch (e) {
        alert("❌ Error llegint el fitxer de sincronització: " + e.message);
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // 7. CERCA / DETECCIÓ AUTOMÀTICA PER NHC XIFRAT O CODI PHX-XXX
  // =========================================================================
  async function lookupOrDeduplicateByNhcOrCode(queryRaw) {
    const q = String(queryRaw || "").trim();
    if (!q || !window.PHOENIX_APP) return;

    const st = window.PHOENIX_APP.getState();
    const isPhxCode = /^PHX-\d+$/i.test(q);
    const targetHash = isPhxCode ? "" : computeNhcHash(q);
    const targetCode = isPhxCode ? q.toUpperCase() : "";

    // Si Firebase està actiu i online, fem una sincronització silenciosa abans de cercar
    const cfg = getSyncConfig();
    if (cfg.enabled && cfg.projectId && cfg.apiKey && navigator.onLine) {
      await syncWithFirebaseNow(true);
    }

    const found = (st.patients || []).find(
      (p) =>
        (targetHash && p.nhcHash === targetHash) ||
        (targetCode && (p.study?.record_id || p.studyCode || "").toUpperCase() === targetCode)
    );

    if (found) {
      if (!isPhxCode && !found.nhc) {
        found.nhc = q;
        rememberLocalPii(found.studyCode, found.name, q);
      }
      st.currentPatientId = found.id;
      window.PHOENIX_APP.saveState();
      window.PHOENIX_APP.renderAll();
      alert(`🔗 Pacient trobat: ${found.studyCode} (${found.days?.length || 1} dies registrats).\nS'ha obert el registre existent sense crear cap duplicat.`);
      return true;
    } else {
      alert(`ℹ️ No s'ha trobat cap pacient registrat amb ${isPhxCode ? `el codi ${targetCode}` : "aquest NHC xifrat"}. Pots crear-lo amb '+ Nou'.`);
      return false;
    }
  }

  // Detecció automàtica de duplicat quan l'usuari escriu l'NHC al Pas 1
  async function checkDuplicateOnNhcBlur() {
    if (!window.PHOENIX_APP) return;
    const p = window.PHOENIX_APP.getActivePatient();
    if (!p || !p.nhc || !String(p.nhc).trim()) return;
    const h = computeNhcHash(p.nhc);
    p.nhcHash = h;
    p.updatedAt = new Date().toISOString();

    const st = window.PHOENIX_APP.getState();
    const dup = (st.patients || []).find((other) => other.id !== p.id && other.nhcHash && other.nhcHash === h);
    if (dup) {
      const ok = confirm(
        `🔗 Aquest NHC ja correspon al pacient registrat ${dup.studyCode} (${dup.days?.length || 1} dies)!\n\nVols fusionar-lo i obrir el registre existent ${dup.studyCode} per evitar duplicats?`
      );
      if (ok) {
        const merged = mergeTwoPatients(dup, p);
        st.patients = st.patients.filter((x) => x.id !== p.id).map((x) => (x.id === dup.id ? merged : x));
        st.currentPatientId = merged.id;
        window.PHOENIX_APP.saveState();
        window.PHOENIX_APP.renderAll();
      }
    } else {
      ensurePatientSyncMeta(p, st.patients);
      window.PHOENIX_APP.saveState();
    }
  }

  // Comprovar si l'URL porta configuració compartida de Firebase (?synccfg=base64)
  function checkSyncConfigUrlParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("synccfg");
      if (!raw) return false;
      const decoded = JSON.parse(atob(decodeURIComponent(raw)));
      if (decoded && decoded.projectId && decoded.apiKey) {
        saveSyncConfig({
          enabled: true,
          projectId: decoded.projectId,
          apiKey: decoded.apiKey,
          collection: decoded.collection || "phoenix_patients",
          studySalt: decoded.studySalt || DEFAULT_SALT,
          authEmail: decoded.authEmail || "",
          authPassword: decoded.authPassword || ""
        });
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  // =========================================================================
  // 8. RENDERITZACIÓ DEL MODAL DE SINCRONITZACIÓ (#modal-phoenix-sync)
  // =========================================================================
  let syncModalTab = "sync";

  function renderSyncModal() {
    const body = document.getElementById("sync-modal-body");
    if (!body) return;
    const cfg = getSyncConfig();
    const isAdmin = window.PHOENIX_AUTH ? window.PHOENIX_AUTH.isAdmin() : true;
    const st = window.PHOENIX_APP?.getState() || { patients: [] };
    const totalPats = (st.patients || []).length;

    document.querySelectorAll(".sync-tab-btn").forEach((b) => {
      const t = b.getAttribute("data-sync-tab");
      b.classList.toggle("btn-primary", t === syncModalTab);
      b.classList.toggle("btn-outline", t !== syncModalTab);
    });

    if (syncModalTab === "sync" || !isAdmin) {
      body.innerHTML = `
        <div style="background:#f0fdfa; border:1.5px solid #5eead4; border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="color:#115e59; font-size:13.5px;">🔒 Identitat Pseudoanonimitzada (Zero Duplicats)</strong>
              <div style="font-size:12px; color:#475569; margin-top:2px;">
                Cada pacient es vincula entre dispositius mitjançant un <strong>hash SHA-256 irreversible de l'NHC</strong> i el mateix codi <strong>PHX-XXX</strong>. El Nom i l'NHC <strong>mai</strong> surten d'aquest dispositiu.
              </div>
            </div>
            <span id="sync-status-badge" class="badge ${cfg.enabled ? "badge-success" : "badge-info"}">
              ${cfg.enabled ? "☁️ Firebase Configurat" : "💾 Mode Local / Fitxer"}
            </span>
          </div>
        </div>

        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:8px;">🔍 Cercar / Obrir Pacient d'un altre dispositiu</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" id="inp-sync-lookup" class="form-control form-control-sm" placeholder="Introdueix NHC (es xifra localment) o codi PHX-001" style="flex:1; min-width:210px;">
            <button type="button" class="btn btn-sm btn-primary" id="btn-sync-lookup-go">🔍 Cercar</button>
          </div>
        </div>

        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:6px;">☁️ Canal 1 · Sincronització al Núvol (Firebase Europa)</div>
          <div style="font-size:12px; color:#475569; margin-bottom:10px;">
            ${
              cfg.enabled && cfg.projectId
                ? `Connectat al projecte <strong>${cfg.projectId}</strong> (col·lecció <code>${cfg.collection}</code>). Pacients locals: <strong>${totalPats}</strong>.`
                : `Encara no configurat. L'Administradora pot activar-ho en 2 minuts a la pestanya <strong>⚙️ Configurar Núvol</strong>.`
            }
          </div>
          <button type="button" class="btn btn-primary" id="btn-sync-cloud-now" style="width:100%; justify-content:center;" ${cfg.enabled ? "" : "disabled"}>
            🔄 Sincronitzar i Fusionar amb el Núvol ara
          </button>
        </div>

        <div style="background:#fffbeb; border:1.5px solid #fcd34d; border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
            <div style="font-weight:800; font-size:13px; color:#92400e;">🔐 Taula de Claus Locals (PHX ↔ Nom / NHC · Xifrat AES-256)</div>
            <span class="badge" style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b;">${Object.keys(collectLocalPiiKeysMap()).length} pacients identificats aquí</span>
          </div>
          <div style="font-size:12px; color:#78350f; margin-bottom:10px; line-height:1.45;">
            Per compartir els <strong>Noms i NHC</strong> amb un altre dispositiu autoritzat de l'hospital sense pujar-los mai al núvol. El fitxer queda <strong>xifrat amb AES-256</strong> i la contrasenya que triïs; passa'l només per carpeta interna HUMT, AirDrop o USB.
          </div>
          <div style="display:flex; gap:6px; align-items:center; margin-bottom:8px;">
            <input type="password" id="inp-pii-keys-pass" class="form-control form-control-sm" placeholder="Contrasenya de xifrat (mín. 6 caràcters)" autocomplete="new-password" style="flex:1;">
            <button type="button" class="btn btn-sm btn-outline" id="btn-toggle-pii-pass" title="Mostrar / amagar contrasenya" style="padding:4px 8px;">👁️</button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-primary" id="btn-export-pii-keys" style="flex:1; justify-content:center; background:#b45309; border-color:#b45309;">
              🔐 Exportar claus xifrades
            </button>
            <button type="button" class="btn btn-sm btn-outline" id="btn-import-pii-keys" style="flex:1; justify-content:center; background:#fff; border-color:#d97706; color:#92400e;">
              🔓 Importar claus xifrades
            </button>
            <input type="file" id="inp-import-pii-keys-file" accept=".json,.phoenix-keys.json" style="display:none;">
          </div>
          <div id="pii-keys-status-msg" style="font-size:12px; margin-top:8px; display:none; padding:7px 10px; border-radius:6px; font-weight:700;"></div>
        </div>

        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px;">
          <div style="font-weight:800; font-size:13px; color:#0f172a; margin-bottom:6px;">📁 Canal 2 · Fitxer Compartit (.phoenix.json · Carpeta Xarxa / SharePoint)</div>
          <div style="font-size:12px; color:#475569; margin-bottom:10px;">
            Ideal si l'hospital no permet núvol extern: exporta un paquet 100% anònim a la carpeta compartida o importa el d'un company. Els pacients amb el mateix NHC xifrat o codi PHX es fusionen automàticament sense duplicats.
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-soft-green" id="btn-sync-export-file" style="flex:1; justify-content:center;">📤 Exportar paquet (.phoenix.json)</button>
            <label class="btn btn-sm btn-outline" style="flex:1; justify-content:center; cursor:pointer; margin:0;">
              📥 Importar i fusionar fitxer
              <input type="file" id="inp-sync-import-file" accept=".json,.phoenix.json" style="display:none;">
            </label>
          </div>
        </div>
      `;

      document.getElementById("btn-sync-lookup-go")?.addEventListener("click", () => {
        const v = document.getElementById("inp-sync-lookup")?.value || "";
        lookupOrDeduplicateByNhcOrCode(v);
      });
      document.getElementById("btn-sync-cloud-now")?.addEventListener("click", () => syncWithFirebaseNow(false));
      document.getElementById("btn-sync-export-file")?.addEventListener("click", exportSyncPackageFile);
      document.getElementById("inp-sync-import-file")?.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) importSyncPackageFile(e.target.files[0]);
      });

      const showPiiMsg = (text, isErr) => {
        const box = document.getElementById("pii-keys-status-msg");
        if (!box) return;
        box.style.display = "block";
        box.style.background = isErr ? "#fee2e2" : "#dcfce7";
        box.style.color = isErr ? "#991b1b" : "#166534";
        box.style.border = isErr ? "1px solid #fca5a5" : "1px solid #86efac";
        box.textContent = text;
      };

      document.getElementById("btn-toggle-pii-pass")?.addEventListener("click", () => {
        const inp = document.getElementById("inp-pii-keys-pass");
        if (inp) inp.type = inp.type === "password" ? "text" : "password";
      });

      document.getElementById("btn-export-pii-keys")?.addEventListener("click", async () => {
        const inp = document.getElementById("inp-pii-keys-pass");
        const pwd = inp ? inp.value : "";
        try {
          const res = await exportEncryptedPiiKeysFile(pwd);
          if (inp) inp.value = "";
          showPiiMsg(`✅ Fitxer xifrat descarregat amb ${res.count} pacient(s). Passa'l per canal intern segur i facilita la contrasenya a part.`, false);
        } catch (err) {
          showPiiMsg("❌ " + (err?.message || String(err)), true);
          inp?.focus();
        }
      });

      document.getElementById("btn-import-pii-keys")?.addEventListener("click", () => {
        const inp = document.getElementById("inp-pii-keys-pass");
        const pwd = inp ? inp.value : "";
        if (!pwd) {
          showPiiMsg("✏️ Escriu primer la contrasenya al quadre de dalt i torna a prémer «Importar claus xifrades».", true);
          inp?.focus();
          return;
        }
        const fileInp = document.getElementById("inp-import-pii-keys-file");
        if (fileInp) {
          fileInp.value = "";
          fileInp.click();
        }
      });

      document.getElementById("inp-import-pii-keys-file")?.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const inp = document.getElementById("inp-pii-keys-pass");
        const pwd = inp ? inp.value : "";
        try {
          const res = await importEncryptedPiiKeysFile(file, pwd);
          if (inp) inp.value = "";
          renderSyncModal();
          showPiiMsg(`✅ Claus desxifrades i importades (${res.importedKeys} claus guardades · ${res.updatedPatients} pacients identificats a la llista).`, false);
        } catch (err) {
          showPiiMsg("❌ " + (err?.message || String(err)), true);
        }
      });
    } else {
      // Pestanya Configuració Firebase (Només Admin)
      body.innerHTML = `
        <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-weight:800; font-size:13px; color:#115e59; margin-bottom:8px;">⚙️ Configuració Firebase Auth + Firestore (Europa · Pla Gratuït Spark)</div>
          <div class="form-grid" style="grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));">
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Firebase Project ID</label>
              <input type="text" id="inp-fb-project" class="form-control form-control-sm" value="${cfg.projectId}" placeholder="ex: phoenix-icu-humt">
            </div>
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Firebase Web API Key</label>
              <input type="text" id="inp-fb-apikey" class="form-control form-control-sm" value="${cfg.apiKey}" placeholder="AIzaSy...">
            </div>
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Email Firebase Auth (recomanat)</label>
              <input type="email" id="inp-fb-email" class="form-control form-control-sm" value="${cfg.authEmail || ""}" placeholder="equip@phoenix-icu.local (buit = Anònim)">
            </div>
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Contrasenya Firebase Auth</label>
              <input type="password" id="inp-fb-pass" class="form-control form-control-sm" value="${cfg.authPassword || ""}" placeholder="••••••••">
            </div>
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Col·lecció Firestore</label>
              <input type="text" id="inp-fb-coll" class="form-control form-control-sm" value="${cfg.collection || "phoenix_patients"}">
            </div>
            <div class="form-group" style="margin:0;">
              <label style="font-size:11.5px;">Clau secreta Hash NHC (mateixa a tots)</label>
              <input type="text" id="inp-fb-salt" class="form-control form-control-sm" value="${cfg.studySalt}">
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            <button type="button" class="btn btn-sm btn-primary" id="btn-save-fb-cfg">💾 Desar i Activar Núvol</button>
            <button type="button" class="btn btn-sm btn-soft-green" id="btn-copy-sync-setup-link">🔗 Copiar enllaç per a altres dispositius</button>
            <button type="button" class="btn btn-sm btn-outline" id="btn-copy-fb-rules">🛡️ Copiar Regles firestore.rules</button>
            <button type="button" class="btn btn-sm btn-danger-outline" id="btn-disable-fb-cfg">Desactivar</button>
          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px; font-size:12px; color:#334155;">
          <strong style="color:#0f172a;">📋 Guia ràpida (5 passos) per crear la base de dades blindada a Europa (RGPD):</strong>
          <ol style="margin:6px 0 0 18px; line-height:1.6;">
            <li>Entra a <strong>console.firebase.google.com</strong> i crea un projecte (ex. <code>phoenix-icu-humt</code>).</li>
            <li>Ves a <strong>Authentication → Mètode d'inici de sessió</strong> i activa <strong>Correu electrònic / Contrasenya</strong> (crea un compte d'equip a <em>Usuaris</em>) o bé <strong>Anònim</strong>.</li>
            <li>Ves a <strong>Firestore Database → Crear base de dades</strong>, selecciona ubicació <strong>eur3 (Europa)</strong> i a la pestanya <strong>Regles</strong> enganxa les regles del botó <strong>🛡️ Copiar Regles firestore.rules</strong>.</li>
            <li>A <strong>Configuració del projecte → Les teves apps (Web)</strong>, copia el <code>projectId</code> i l'<code>apiKey</code> i desa'ls aquí dalt.</li>
            <li>Prem <strong>🔗 Copiar enllaç per a altres dispositius</strong> per vincular la resta d'ordinadors/iPads a l'instant!</li>
          </ol>
        </div>
      `;

      document.getElementById("btn-save-fb-cfg")?.addEventListener("click", () => {
        const projectId = (document.getElementById("inp-fb-project")?.value || "").trim();
        const apiKey = (document.getElementById("inp-fb-apikey")?.value || "").trim();
        const authEmail = (document.getElementById("inp-fb-email")?.value || "").trim();
        const authPassword = (document.getElementById("inp-fb-pass")?.value || "").trim();
        const collection = (document.getElementById("inp-fb-coll")?.value || "phoenix_patients").trim();
        const studySalt = (document.getElementById("inp-fb-salt")?.value || DEFAULT_SALT).trim();
        if (!projectId || !apiKey) {
          alert("⚠️ Cal introduir el Project ID i la Web API Key de Firebase.");
          return;
        }
        try { sessionStorage.removeItem(FB_TOKEN_CACHE_KEY); } catch (e) {}
        saveSyncConfig({ enabled: true, projectId, apiKey, authEmail, authPassword, collection, studySalt });
        syncModalTab = "sync";
        renderSyncModal();
        syncWithFirebaseNow(false);
      });

      document.getElementById("btn-copy-fb-rules")?.addEventListener("click", () => {
        const rulesSnippet = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() { return request.auth != null; }
    function isAdmin() { return isAuthenticated() && ('admin' in request.auth.token) && request.auth.token.admin == true; }
    function hasOnlyAllowedFields(fields) { return request.resource.data.keys().hasOnly(fields); }
    function hasRequiredFields(fields) { return request.resource.data.keys().hasAll(fields); }
    function isValidListLimit(maxLimit) { return request.query.limit is int && request.query.limit > 0 && request.query.limit <= maxLimit; }
    function isValidPatientDocId(docId) { return docId is string && (docId.matches('^nhc_[0-9a-f]{24}$') || docId.matches('^id_PHX-[0-9]{3,6}$')); }
    function isValidRecordId(v) { return v is string && v.size() >= 7 && v.size() <= 10 && v.matches('^PHX-[0-9]{3,6}$'); }
    function isValidNhcHash(v) { return v is string && (v == '' || (v.size() == 64 && v.matches('^[0-9a-f]{64}$'))); }
    function isDocIdConsistentWithData(docId, data) { return !docId.matches('^nhc_[0-9a-f]{24}$') || (data.nhc_hash.size() == 64 && docId == ('nhc_' + data.nhc_hash[0:24])); }
    function isValidUpdatedAt(v) { return v is string && v.size() >= 10 && v.size() <= 40 && v.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\\\.[0-9]{1,9})?(Z|[+-][0-9]{2}:[0-9]{2})?)?$'); }
    function isValidPayloadJson(v) { return v is string && v.size() >= 2 && v.size() <= 250000 && v.toUtf8().size() >= 2 && v.toUtf8().size() <= 250000 && v[0:1] == '{' && v[v.size() - 1 : v.size()] == '}'; }
    function isNhcHashImmutableOnUpdate() { return !('nhc_hash' in resource.data) || resource.data.nhc_hash == '' || request.resource.data.nhc_hash == resource.data.nhc_hash; }
    function isValidPhoenixPatient(docId, data) {
      let allowedFields = ['record_id', 'nhc_hash', 'updated_at', 'payload_json'];
      return isValidPatientDocId(docId) && hasOnlyAllowedFields(allowedFields) && hasRequiredFields(allowedFields) && isValidRecordId(data.record_id) && isValidNhcHash(data.nhc_hash) && isDocIdConsistentWithData(docId, data) && isValidUpdatedAt(data.updated_at) && isValidPayloadJson(data.payload_json);
    }
    match /phoenix_patients/{docId} {
      allow get: if isAuthenticated() && isValidPatientDocId(docId);
      allow list: if isAuthenticated() && isValidListLimit(250);
      allow create: if isAuthenticated() && isValidPhoenixPatient(docId, request.resource.data);
      allow update: if isAuthenticated() && isValidPhoenixPatient(docId, request.resource.data) && isNhcHashImmutableOnUpdate();
      allow delete: if isAdmin();
    }
    match /{document=**} { allow read, write: if false; }
  }
}`;
        navigator.clipboard?.writeText(rulesSnippet).then(() => {
          alert("✅ Regles blindades firestore.rules copiades! Enganxa-les a Firebase Console → Firestore → Regles i prem Publicar.");
        });
      });

      document.getElementById("btn-disable-fb-cfg")?.addEventListener("click", () => {
        const cur = getSyncConfig();
        cur.enabled = false;
        saveSyncConfig(cur);
        setSyncPill("local", "💾 Mode Local");
        renderSyncModal();
      });

      document.getElementById("btn-copy-sync-setup-link")?.addEventListener("click", () => {
        const cur = getSyncConfig();
        if (!cur.projectId || !cur.apiKey) {
          alert("Primer desa el Project ID i la Web API Key.");
          return;
        }
        const payload = btoa(
          JSON.stringify({
            projectId: cur.projectId,
            apiKey: cur.apiKey,
            authEmail: cur.authEmail || "",
            authPassword: cur.authPassword || "",
            collection: cur.collection,
            studySalt: cur.studySalt
          })
        );
        const link = `${window.location.origin}${window.location.pathname}?synccfg=${encodeURIComponent(payload)}`;
        navigator.clipboard?.writeText(link).then(() => {
          alert("✅ Enllaç de configuració copiat! Obre'l en un altre dispositiu per vincular-lo automàticament.");
        });
      });
    }
  }

  function openSyncModal() {
    syncModalTab = "sync";
    renderSyncModal();
    document.getElementById("modal-phoenix-sync")?.classList.add("open");
  }

  // Auto-sync suau en segon pla quan l'usuari desa canvis (debounce 3s)
  let autoSyncTimer = null;
  function scheduleBackgroundSync() {
    localEditVersion++;
    const cfg = getSyncConfig();
    if (!cfg.enabled || !cfg.projectId || !cfg.apiKey || !navigator.onLine) return;
    clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      syncWithFirebaseNow(true);
    }, 3000);
  }

  window.PHOENIX_SYNC = {
    computeNhcHash,
    stripPiiForSync,
    mergePatientListIntoState,
    syncWithFirebaseNow,
    exportSyncPackageFile,
    importSyncPackageFile,
    exportEncryptedPiiKeysFile,
    importEncryptedPiiKeysFile,
    encryptPiiKeysPayload,
    decryptPiiKeysPayload,
    lookupOrDeduplicateByNhcOrCode,
    openSyncModal,
    scheduleBackgroundSync
  };

  document.addEventListener("DOMContentLoaded", () => {
    const autoConfigured = checkSyncConfigUrlParam();

    // Assignar codis PHX i hashes als pacients existents
    setTimeout(() => {
      if (window.PHOENIX_APP) {
        const st = window.PHOENIX_APP.getState();
        (st.patients || []).forEach((p) => ensurePatientSyncMeta(p, st.patients));
      }
      if (autoConfigured || getSyncConfig().enabled) {
        syncWithFirebaseNow(true);
      }
    }, 600);

    document.getElementById("btn-open-sync-modal")?.addEventListener("click", openSyncModal);
    document.getElementById("drawer-btn-sync")?.addEventListener("click", () => {
      window.PHOENIX_AUTH?.closeDrawer?.();
      openSyncModal();
    });
    document.getElementById("btn-lookup-patient-nhc")?.addEventListener("click", () => {
      const q = prompt("🔍 Cercar pacient en tots els dispositius\n\nIntrodueix l'NHC (es xifra localment en SHA-256) o el codi anònim (ex: PHX-001):");
      if (q) lookupOrDeduplicateByNhcOrCode(q);
    });

    document.getElementById("inp-patient-nhc")?.addEventListener("blur", checkDuplicateOnNhcBlur);

    document.querySelectorAll(".sync-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncModalTab = btn.getAttribute("data-sync-tab") || "sync";
        renderSyncModal();
      });
    });

    window.addEventListener("online", () => {
      if (getSyncConfig().enabled) syncWithFirebaseNow(true);
    });
  });
})();
