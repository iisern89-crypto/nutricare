// Phoenix-ICU · Sistema de Perfils d'Usuari, Control d'Accés, Menú Lateral Mòbil i Avís Retrospectiu
(function () {
  const AUTH_USERS_KEY = "phoenix_icu_authorized_users_v1";
  const AUTH_SESSION_KEY = "phoenix_icu_active_session_v1";
  const ADMIN_PIN_KEY = "phoenix_icu_admin_pin_v1";
  const DEFAULT_ADMIN_PIN = "2026";
  const INVITE_SALT = "PHX_HUMT_2026_AUTH_KEY";

  const ROLES = {
    admin: {
      id: "admin",
      label: "Administradora / IP",
      shortLabel: "Admin",
      icon: "👑",
      desc: "Accés total: gestió d'usuaris, Exemple, Entrades Reals 24h, Tolerància GI, Estudi i Excel/REDCap."
    },
    metge: {
      id: "metge",
      label: "Metges UCI / Planta",
      shortLabel: "Metge",
      icon: "🩺",
      desc: "Flux clínic complet (Passos 1–8, Monitorització Metabòlica 9B, Balanç i Nota HC)."
    },
    nutricionista: {
      id: "nutricionista",
      label: "Nutricionistes",
      shortLabel: "Nutricionista",
      icon: "🥗",
      desc: "Valoració nutricional, escales, objectius, via oral/SNO, enteral, monitorització metabòlica i Nota HC."
    },
    farmacia: {
      id: "farmacia",
      label: "Farmàcia",
      shortLabel: "Farmàcia",
      icon: "💊",
      desc: "No nutricionals, nutrició parenteral, enteral, monitorització metabòlica, balanç i Nota HC."
    },
    infermeria: {
      id: "infermeria",
      label: "Infermeria",
      shortLabel: "Infermeria",
      icon: "👩‍⚕️",
      desc: "Registre d'ingesta oral / Foto-IA, cures, monitorització metabòlica, balanç i Nota HC."
    }
  };

  function hashToken(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0).toString(36).toUpperCase() + "000000").slice(0, 6);
  }

  function makeSignedCode(roleId, userName) {
    const cleanRole = (roleId || "metge").toLowerCase();
    const cleanName = (userName || "Usuari").trim().replace(/[^a-zA-Z0-9À-ÿ ]/g, "").slice(0, 18) || "Usuari";
    const sig = hashToken(`${INVITE_SALT}|${cleanRole}|${cleanName.toLowerCase()}`);
    return `PHX-${cleanRole.slice(0, 3).toUpperCase()}-${sig}`;
  }

  function getAdminPin() {
    try {
      return localStorage.getItem(ADMIN_PIN_KEY) || DEFAULT_ADMIN_PIN;
    } catch (e) {
      return DEFAULT_ADMIN_PIN;
    }
  }

  function setAdminPin(pin) {
    try {
      localStorage.setItem(ADMIN_PIN_KEY, String(pin || DEFAULT_ADMIN_PIN).trim());
    } catch (e) {}
  }

  function getAuthorizedUsers() {
    try {
      const raw = localStorage.getItem(AUTH_USERS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveAuthorizedUsers(list) {
    try {
      localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_KEY) || localStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.role && ROLES[parsed.role]) return parsed;
      }
    } catch (e) {}
    return null;
  }

  function saveSession(sessionObj) {
    try {
      const str = JSON.stringify(sessionObj);
      sessionStorage.setItem(AUTH_SESSION_KEY, str);
      localStorage.setItem(AUTH_SESSION_KEY, str);
    } catch (e) {}
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch (e) {}
  }

  function isAdmin() {
    const s = getSession();
    return Boolean(s && s.role === "admin" && !s.previewRole);
  }

  function getEffectiveRole() {
    const s = getSession();
    if (!s) return null;
    return s.previewRole || s.role;
  }

  function applyRoleToDom() {
    const effRole = getEffectiveRole();
    const s = getSession();
    const isAdminEff = effRole === "admin";
    document.body.classList.toggle("role-admin", isAdminEff);
    document.body.setAttribute("data-user-role", effRole || "none");

    // Actualitzar píndola de perfil a la capçalera i al menú lateral
    const roleMeta = ROLES[effRole] || null;
    const pill = document.getElementById("header-user-role-pill");
    if (pill) {
      if (roleMeta) {
        const previewTag = s && s.previewRole ? " (Vista prèvia)" : "";
        pill.textContent = `${roleMeta.icon} ${roleMeta.shortLabel}${previewTag}`;
        pill.style.display = "inline-flex";
      } else {
        pill.style.display = "none";
      }
    }

    const drawerUserBox = document.getElementById("drawer-user-info");
    if (drawerUserBox && roleMeta) {
      const previewBanner =
        s && s.previewRole
          ? `<button type="button" class="btn btn-sm btn-primary" id="btn-exit-preview-role" style="margin-top:8px; width:100%; justify-content:center;">👑 Tornar al meu perfil Admin</button>`
          : "";
      drawerUserBox.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="font-size:24px; line-height:1;">${roleMeta.icon}</div>
          <div>
            <div style="font-weight:800; font-size:13.5px; color:#fff;">${s?.name || roleMeta.label}</div>
            <div style="font-size:11px; color:#99f6e4;">${roleMeta.label}${s?.previewRole ? " · Vista prèvia" : ""}</div>
          </div>
        </div>
        ${previewBanner}
      `;
      document.getElementById("btn-exit-preview-role")?.addEventListener("click", () => {
        const cur = getSession();
        if (cur) {
          delete cur.previewRole;
          saveSession(cur);
          applyRoleToDom();
          window.PHOENIX_APP?.renderAll();
        }
      });
    }

    // Si un usuari no-Admin està a la subpantalla 9A (GI), canviar automàticament a 9B (Metabòlica)
    if (!isAdminEff && window.PHOENIX_APP) {
      const d = window.PHOENIX_APP.getActiveDay?.();
      if (d && d.monitoringSubtab !== "metabolic") {
        d.monitoringSubtab = "metabolic";
      }
    }
  }

  function showAdminRetrospectiveReminder() {
    if (!isAdmin()) return;
    if (sessionStorage.getItem("phoenix_admin_reminder_shown") === "1") return;
    sessionStorage.setItem("phoenix_admin_reminder_shown", "1");

    const modal = document.getElementById("modal-admin-reminder");
    const listEl = document.getElementById("admin-reminder-patients-summary");
    if (listEl && window.PHOENIX_APP) {
      const st = window.PHOENIX_APP.getState();
      const pats = st.patients || [];
      const totalDays = pats.reduce((acc, p) => acc + (p.days ? p.days.length : 0), 0);
      listEl.innerHTML = `
        <div style="padding:10px 12px; background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; font-size:12.5px; color:#115e59;">
          📊 Tens <strong>${pats.length} pacient${pats.length === 1 ? "" : "s"}</strong> i <strong>${totalDays} dies</strong> registrats en aquest dispositiu.
        </div>
      `;
    }
    if (modal) modal.classList.add("open");
  }

  // Comprova si l'URL porta un enllaç d'invitació autoritzat (?invite=role:name:code)
  function checkInviteUrlParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const inv = params.get("invite");
      if (!inv) return false;
      const parts = decodeURIComponent(inv).split("|");
      if (parts.length !== 3) return false;
      const [roleId, userName, code] = parts;
      if (!ROLES[roleId] || roleId === "admin") return false;
      const expected = makeSignedCode(roleId, userName);
      if (code.toUpperCase() === expected) {
        saveSession({ role: roleId, name: userName, code: expected, viaInvite: true, loginAt: Date.now() });
        // Netejar paràmetre de l'URL per higiene visual
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  function openAuthGate() {
    const gate = document.getElementById("auth-gate-overlay");
    if (!gate) return;
    gate.classList.add("open");
    renderAuthGate();
  }

  function closeAuthGate() {
    const gate = document.getElementById("auth-gate-overlay");
    if (gate) gate.classList.remove("open");
  }

  function renderAuthGate() {
    const modeSel = document.getElementById("auth-role-select");
    const mode = modeSel ? modeSel.value : "admin";
    const adminBox = document.getElementById("auth-admin-fields");
    const staffBox = document.getElementById("auth-staff-fields");
    const errEl = document.getElementById("auth-error-msg");
    if (errEl) errEl.style.display = "none";
    if (adminBox) adminBox.style.display = mode === "admin" ? "block" : "none";
    if (staffBox) staffBox.style.display = mode === "admin" ? "none" : "block";
  }

  function handleLoginSubmit() {
    const roleId = document.getElementById("auth-role-select")?.value || "admin";
    const errEl = document.getElementById("auth-error-msg");
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = "block";
      }
    };

    if (roleId === "admin") {
      const pin = (document.getElementById("auth-admin-pin")?.value || "").trim();
      if (pin !== getAdminPin()) {
        showErr("❌ PIN d'Administradora incorrecte. (PIN inicial per defecte: 2026)");
        return;
      }
      saveSession({ role: "admin", name: "Administradora (IP)", loginAt: Date.now() });
      closeAuthGate();
      applyRoleToDom();
      window.PHOENIX_APP?.renderAll();
      setTimeout(showAdminRetrospectiveReminder, 250);
      return;
    }

    // Perfils clínics: només amb permís/codi autoritzat per l'Administradora
    const userName = (document.getElementById("auth-staff-name")?.value || "").trim();
    const code = (document.getElementById("auth-staff-code")?.value || "").trim().toUpperCase();
    if (!userName || !code) {
      showErr("⚠️ Introdueix el teu nom i el codi d'accés facilitat per l'Administradora.");
      return;
    }

    // 1. Comprovar llista local d'usuaris autoritzats (pot tenir revocacions)
    const users = getAuthorizedUsers();
    const matchLocal = users.find((u) => u.code.toUpperCase() === code && u.role === roleId);
    if (matchLocal) {
      if (!matchLocal.active) {
        showErr("🚫 Aquest accés ha estat revocat per l'Administradora.");
        return;
      }
      saveSession({ role: roleId, name: matchLocal.name, code: matchLocal.code, loginAt: Date.now() });
      closeAuthGate();
      applyRoleToDom();
      window.PHOENIX_APP?.renderAll();
      return;
    }

    // 2. Comprovar signatura criptogràfica offline (per a codis generats per l'Admin en un altre dispositiu)
    const expected = makeSignedCode(roleId, userName);
    if (code === expected) {
      saveSession({ role: roleId, name: userName, code, loginAt: Date.now() });
      closeAuthGate();
      applyRoleToDom();
      window.PHOENIX_APP?.renderAll();
      return;
    }

    showErr("❌ Codi d'accés no vàlid per a aquest perfil/nom. Demana autorització a l'Administradora.");
  }

  // Panell de Gestió d'Usuaris (només Administradora)
  function renderUserMgmtModal() {
    const body = document.getElementById("user-mgmt-modal-body");
    if (!body) return;
    const users = getAuthorizedUsers();
    const baseUrl = window.location.origin + window.location.pathname;

    body.innerHTML = `
      <div style="background:#f0fdfa; border:1px solid #99f6e4; border-radius:10px; padding:12px; margin-bottom:14px;">
        <div style="font-weight:800; color:#115e59; font-size:13px; margin-bottom:6px;">🔑 PIN d'Administradora (el teu accés total)</div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <input type="text" id="inp-new-admin-pin" class="form-control form-control-sm" value="${getAdminPin()}" style="max-width:160px; font-weight:800;">
          <button type="button" class="btn btn-sm btn-primary" id="btn-save-admin-pin">Desar PIN</button>
          <span style="font-size:11.5px; color:#475569;">(PIN inicial per defecte: 2026)</span>
        </div>
      </div>

      <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-bottom:14px;">
        <div style="font-weight:800; color:#0f172a; font-size:13px; margin-bottom:8px;">➕ Autoritzar nou usuari (generar codi i enllaç d'accés)</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:8px; align-items:end;">
          <div class="form-group" style="margin:0;">
            <label style="font-size:11.5px;">Perfil professional</label>
            <select id="sel-grant-role" class="form-control form-control-sm">
              <option value="metge">🩺 Metges UCI / Planta</option>
              <option value="nutricionista">🥗 Nutricionistes</option>
              <option value="farmacia">💊 Farmàcia</option>
              <option value="infermeria">👩‍⚕️ Infermeria</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label style="font-size:11.5px;">Nom de l'usuari</label>
            <input type="text" id="inp-grant-name" class="form-control form-control-sm" placeholder="Ex: Dra. Puig / Inf. Marc">
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-grant-user" style="height:34px; justify-content:center;">✅ Autoritzar i generar codi</button>
        </div>
      </div>

      <div style="background:#fff; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-bottom:14px;">
        <div style="font-weight:800; color:#0f172a; font-size:13px; margin-bottom:8px;">👥 Usuaris autoritzats (${users.length})</div>
        ${
          users.length === 0
            ? `<div style="font-size:12px; color:#64748b;">Encara no has autoritzat cap usuari extern. Cap altre perfil pot entrar sense un codi o enllaç generat aquí.</div>`
            : users
                .map((u, idx) => {
                  const rm = ROLES[u.role] || ROLES.metge;
                  const invLink = `${baseUrl}?invite=${encodeURIComponent(`${u.role}|${u.name}|${u.code}`)}`;
                  return `
                    <div style="border:1px solid #e2e8f0; border-radius:8px; padding:10px; margin-bottom:8px; background:${u.active ? "#f8fafc" : "#fef2f2"};">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                        <div>
                          <strong>${rm.icon} ${u.name}</strong>
                          <span class="badge ${u.active ? "badge-success" : "badge-danger"}" style="margin-left:4px;">${rm.shortLabel} · ${u.active ? "Actiu" : "Revocat"}</span>
                        </div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          <button type="button" class="btn btn-sm btn-outline btn-copy-invite" data-link="${invLink}" data-code="${u.code}" data-name="${u.name}" data-role="${rm.label}">📋 Copiar invitació</button>
                          <button type="button" class="btn btn-sm btn-outline btn-toggle-user" data-idx="${idx}">${u.active ? "🚫 Revocar" : "✅ Reactivar"}</button>
                          <button type="button" class="btn btn-sm btn-danger-outline btn-del-user" data-idx="${idx}">🗑️</button>
                        </div>
                      </div>
                      <div style="font-size:11.5px; color:#475569; margin-top:5px;">
                        Codi d'accés: <strong style="font-family:monospace; color:#0f766e;">${u.code}</strong>
                      </div>
                    </div>
                  `;
                })
                .join("")
        }
      </div>

      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px;">
        <div style="font-weight:800; color:#0f172a; font-size:13px; margin-bottom:6px;">👁️ Provar vista d'un altre perfil (Vista prèvia)</div>
        <div style="font-size:11.5px; color:#475569; margin-bottom:8px;">Comprova exactament què veuen els altres professionals (sense perdre la teva sessió d'Administradora):</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${["metge", "nutricionista", "farmacia", "infermeria"]
            .map((rid) => `<button type="button" class="btn btn-sm btn-outline btn-preview-role" data-role="${rid}">${ROLES[rid].icon} ${ROLES[rid].shortLabel}</button>`)
            .join("")}
        </div>
      </div>
    `;

    document.getElementById("btn-save-admin-pin")?.addEventListener("click", () => {
      const val = (document.getElementById("inp-new-admin-pin")?.value || "").trim();
      if (val.length < 4) {
        alert("El PIN ha de tenir almenys 4 caràcters.");
        return;
      }
      setAdminPin(val);
      alert("✅ PIN d'Administradora actualitzat correctament.");
    });

    document.getElementById("btn-grant-user")?.addEventListener("click", () => {
      const role = document.getElementById("sel-grant-role")?.value || "metge";
      const name = (document.getElementById("inp-grant-name")?.value || "").trim();
      if (!name) {
        alert("Introdueix el nom de la persona a autoritzar.");
        return;
      }
      const code = makeSignedCode(role, name);
      const list = getAuthorizedUsers();
      list.unshift({ id: "u-" + Date.now(), role, name, code, active: true, createdAt: new Date().toISOString() });
      saveAuthorizedUsers(list);
      renderUserMgmtModal();
    });

    body.querySelectorAll(".btn-copy-invite").forEach((btn) => {
      btn.addEventListener("click", () => {
        const link = btn.getAttribute("data-link");
        const code = btn.getAttribute("data-code");
        const name = btn.getAttribute("data-name");
        const roleLabel = btn.getAttribute("data-role");
        const msg = `Hola ${name}, tens accés autoritzat a Phoenix-ICU (${roleLabel}).\nEnllaç directe: ${link}\nO entra amb Nom: "${name}" i Codi: ${code}`;
        navigator.clipboard?.writeText(msg).then(() => {
          const orig = btn.textContent;
          btn.textContent = "✅ Copiat!";
          setTimeout(() => (btn.textContent = orig), 1800);
        });
      });
    });

    body.querySelectorAll(".btn-toggle-user").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const list = getAuthorizedUsers();
        if (list[idx]) {
          list[idx].active = !list[idx].active;
          saveAuthorizedUsers(list);
          renderUserMgmtModal();
        }
      });
    });

    body.querySelectorAll(".btn-del-user").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const list = getAuthorizedUsers();
        list.splice(idx, 1);
        saveAuthorizedUsers(list);
        renderUserMgmtModal();
      });
    });

    body.querySelectorAll(".btn-preview-role").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-role");
        const cur = getSession();
        if (cur) {
          cur.previewRole = r;
          saveSession(cur);
          document.getElementById("modal-user-mgmt")?.classList.remove("open");
          applyRoleToDom();
          window.PHOENIX_APP?.renderAll();
        }
      });
    });
  }

  // Menú lateral mòbil (Drawer)
  function openDrawer() {
    renderDrawerSteps();
    document.getElementById("mobile-drawer-backdrop")?.classList.add("open");
  }

  function closeDrawer() {
    document.getElementById("mobile-drawer-backdrop")?.classList.remove("open");
  }

  function renderDrawerSteps() {
    const box = document.getElementById("drawer-steps-list");
    if (!box || !window.PHOENIX_APP) return;
    const p = window.PHOENIX_APP.getActivePatient?.();
    const d = window.PHOENIX_APP.getActiveDay?.(p);
    if (!p || !d) return;
    const stepLabels = [
      [1, "👤 1. Pacient"],
      [2, "📏 2. Antropometria"],
      [3, "📊 3. Escales i Sarcopènia"],
      [4, "🎯 4. Objectius del Dia"],
      [5, "💉 5. No Nutricionals"],
      [6, "🍽️ 6. Via Oral i Disfàgia"],
      [7, "🍼 7. Nutrició Enteral"],
      [8, "💧 8. Nutrició Parenteral"],
      [9, "🩺 9. Monitorització"],
      [10, "📊 10. Balanç i Nota HC"]
    ];
    box.innerHTML = stepLabels
      .map(
        ([num, lbl]) => `
        <button type="button" class="drawer-nav-item ${d.currentScreen === num ? "active" : ""}" data-drawer-screen="${num}">
          <span>${lbl}</span>
          ${d.currentScreen === num ? `<span class="badge badge-info" style="font-size:10px;">Actiu</span>` : ""}
        </button>
      `
      )
      .join("");

    box.querySelectorAll("[data-drawer-screen]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const num = Number(btn.getAttribute("data-drawer-screen"));
        closeDrawer();
        window.PHOENIX_APP?.goToScreen?.(num);
      });
    });
  }

  window.PHOENIX_AUTH = {
    isAdmin,
    getEffectiveRole,
    getSession,
    applyRoleToDom,
    openAuthGate,
    openDrawer,
    closeDrawer,
    renderUserMgmtModal
  };

  document.addEventListener("DOMContentLoaded", () => {
    // Comprovar enllaç d'invitació o sessió activa
    const loggedByInvite = checkInviteUrlParam();
    const sess = getSession();

    document.getElementById("auth-role-select")?.addEventListener("change", renderAuthGate);
    document.getElementById("btn-auth-submit")?.addEventListener("click", handleLoginSubmit);
    document.getElementById("auth-admin-pin")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleLoginSubmit();
    });
    document.getElementById("auth-staff-code")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleLoginSubmit();
    });

    // Menú lateral (botó ☰)
    document.getElementById("btn-open-drawer")?.addEventListener("click", openDrawer);
    document.getElementById("btn-close-drawer")?.addEventListener("click", closeDrawer);
    document.getElementById("mobile-drawer-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "mobile-drawer-backdrop") closeDrawer();
    });

    // Accions dins del menú lateral
    document.getElementById("drawer-btn-lab-checklist")?.addEventListener("click", () => {
      closeDrawer();
      window.PHOENIX_APP?.openLabChecklistModal?.();
    });
    document.getElementById("drawer-btn-study")?.addEventListener("click", () => {
      closeDrawer();
      window.PHOENIX_STUDY?.openStudyModal?.();
    });
    document.getElementById("drawer-btn-evolution")?.addEventListener("click", () => {
      closeDrawer();
      document.getElementById("modal-evolution")?.classList.add("open");
    });
    document.getElementById("drawer-btn-catalog")?.addEventListener("click", () => {
      closeDrawer();
      document.getElementById("modal-catalog")?.classList.add("open");
    });
    document.getElementById("drawer-btn-pdf")?.addEventListener("click", () => {
      closeDrawer();
      window.print();
    });
    document.getElementById("drawer-btn-users")?.addEventListener("click", () => {
      closeDrawer();
      renderUserMgmtModal();
      document.getElementById("modal-user-mgmt")?.classList.add("open");
    });
    document.getElementById("btn-open-user-mgmt")?.addEventListener("click", () => {
      renderUserMgmtModal();
      document.getElementById("modal-user-mgmt")?.classList.add("open");
    });
    document.getElementById("drawer-btn-logout")?.addEventListener("click", () => {
      closeDrawer();
      clearSession();
      sessionStorage.removeItem("phoenix_admin_reminder_shown");
      applyRoleToDom();
      openAuthGate();
    });

    // Avís retrospectiu Admin
    document.getElementById("btn-admin-reminder-go-s9")?.addEventListener("click", () => {
      document.getElementById("modal-admin-reminder")?.classList.remove("open");
      const p = window.PHOENIX_APP?.getActivePatient?.();
      const d = window.PHOENIX_APP?.getActiveDay?.(p);
      if (d) {
        d.monitoringSubtab = "gi";
        if (d.objectivesCompleted) {
          window.PHOENIX_APP?.goToScreen?.(9);
        }
      }
    });

    if (loggedByInvite || sess) {
      applyRoleToDom();
      if (isAdmin()) {
        setTimeout(showAdminRetrospectiveReminder, 350);
      }
    } else {
      applyRoleToDom();
      openAuthGate();
    }
  });
})();
