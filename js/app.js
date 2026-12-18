// NutriCare — Navegació per Pantalles Pas a Pas (Flux Progressiu de 9 Passos)
// Pas 1: Introducció d'un Malalt (Identificació, Sexe, Edat, Ubicació inicial, DM, Disfàgia)
// Pas 2: Valoració Nutricional a l'Ingrés (Talla, Pes actual/habitual, Fosfat -> Pes Treball, IMC, Refeeding)
// Pas 3: Càlcul d'Aports — Objectius Nutricionals del Dia (kcal/kg, proteïnes, lípids sobre Pes de Treball)
// Pas 4: Càlcul d'Aports — Medicació No Nutricional (SG, Propofol, Citrat, Clevidipino, Lactulosa en ml/h o 24h)
// Pas 5: Càlcul d'Aports — Via Oral (Safata Comstock ± Suplements)
// Pas 6: Càlcul d'Aports — Nutrició Enteral (NE)
// Pas 7: Càlcul d'Aports — Nutrició Parenteral (NP)
// Pas 8: Monitorització de Tolerància GI i Metabòlica (VRG, vòmits, femtes, balanç N, IRI 7d, UCR, analítica)
// Pas 9: Balanç Final del Dia i Curs Clínic (SAP)

(function () {
  const STORAGE_KEY = "nutrihumt_screens_v3";

  function todayLocalIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDaysIso(dateStr, deltaDays) {
    const base = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(dateStr + "T12:00:00") : new Date();
    if (isNaN(base.getTime())) return todayLocalIso();
    base.setDate(base.getDate() + deltaDays);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, "0");
    const d = String(base.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function generateDayUid() {
    return "day_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function recordDayTombstone(patient, dayObj, oldKeyOnly = false) {
    if (!patient || !dayObj) return;
    if (!patient.deletedDays || typeof patient.deletedDays !== "object") {
      patient.deletedDays = { uids: {}, keys: {} };
    }
    if (!patient.deletedDays.uids) patient.deletedDays.uids = {};
    if (!patient.deletedDays.keys) patient.deletedDays.keys = {};
    const nowIso = new Date().toISOString();
    if (!oldKeyOnly && dayObj.dayUid) {
      patient.deletedDays.uids[dayObj.dayUid] = nowIso;
    }
    if (dayObj.date) {
      const k = `${dayObj.date}__${dayObj.location || "UCI"}`;
      patient.deletedDays.keys[k] = nowIso;
    }
  }

  function clearDayKeyTombstone(patient, dateStr, loc) {
    if (!patient?.deletedDays?.keys || !dateStr) return;
    const k = `${dateStr}__${loc || "UCI"}`;
    delete patient.deletedDays.keys[k];
  }

  function createBlankDay(dayNumber, location, phaseLabel, weightKg, dateStr) {
    return {
      dayUid: generateDayUid(),
      dayNumber,
      date: dateStr || todayLocalIso(),
      location: location || "UCI",
      clinicalPhase: location === "PLANTA" ? "estable" : "aguda",
      phaseLabel: phaseLabel || (location === "PRE_UCI" ? "Pre-UCI (Planta)" : `Dia ${dayNumber} ${location}`),
      isRetrospective: false,
      actualWeightKg: weightKg || 75,
      // Estat de les pantalles d'aquest dia
      currentScreen: 4, // Quan la valoració d'ingrés ja està guardada, cada dia s'obre a la Pantalla 4 (Objectius)
      objectivesCompleted: false,
      oralEvaluated: false,
      neEvaluated: false,
      npEvaluated: false,
      // Motius justificació NO i Estudi de Disfàgia
      oralNoReason: "",
      oralNoReasonOther: "",
      dysphagiaStudy: "no",
      mecvvLiquids: "",
      mecvvNectar: "",
      mecvvPudding: "",
      logopediaEval: "no",
      feesEval: "no",
      neNoReason: "",
      neNoReasonOther: "",
      neInfusionHours: 24,
      monitoringSubtab: "metabolic",
      // Pantalla 3: Objectius
      energyMethod: "weight",
      kcalPerKgTarget: location === "PLANTA" ? 25 : 20,
      icMeasuredKcal: 1600,
      icPercentTarget: 100,
      proteinPerKgTarget: 1.5,
      lipidsPerKgTarget: 1.0,
      // Aports no nutricionals (UCI)
      sgConcentration: 0.05,
      sgVolumeMl: 0,
      propofolVolumeMl: 0,
      citrateVolumeMl: 0,
      lactuloseUnits: 0,
      clevidipineVolumeMl: 0,
      // Velocitats de perfusió (ml/h) i hores d'infusió al dia
      sgRateMlH: 0,
      sgHours: 24,
      propofolRateMlH: 0,
      propofolHours: 24,
      citrateRateMlH: 0,
      citrateHours: 24,
      clevidipineRateMlH: 0,
      clevidipineHours: 24,
      // Pantalla 6: Via Oral
      oralActive: false,
      oralSubtab: "diet", // "diet" | "foods"
      oralFoodsMode: "foods_only", // "foods_only" | "add_to_tray"
      oralCustomFoods: [],
      oralDietName: location === "PLANTA" ? "DIETA INGRÉS" : "SEMILIQUIDA",
      comstockExpanded: true,
      meals: {
        breakfast: { weight: 0.2, eatenPct: 0.5, obs: "", photoBefore: null, photoAfter: null, aiAnalysis: null },
        lunch: { weight: 0.4, eatenPct: 0.5, obs: "", photoBefore: null, photoAfter: null, aiAnalysis: null },
        snack: { weight: 0.1, eatenPct: 0.75, obs: "", photoBefore: null, photoAfter: null, aiAnalysis: null },
        dinner: { weight: 0.3, eatenPct: 0.5, obs: "", photoBefore: null, photoAfter: null, aiAnalysis: null }
      },
      supplements: [],
      // Pantalla 4: Nutrició Enteral
      neActive: false,
      neFormulaId: "osmolite",
      neVolume24hMl: 0,
      neActualVolume24hMl: null,
      freeWaterMl: 0,
      // Pantalla 5: Nutrició Parenteral
      npActive: false,
      npType: "Nutrició parenteral farmàcia",
      npAminovenG: 67.5,
      npGlucoseG: 180.0,
      npSmoflipidG: 30.0,
      npTotalVolumeMl: 1290.0,
      npActualPct: 100,
      npNa: 80,
      npK: 60,
      npCl: 70,
      npP: 20,
      npCa: 9,
      npVitaminsMl: 5.0,
      npTraceElementsMl: 10.0,
      // Pantalla 7: Monitorització GI i Metabòlica
      monitoringVisited: false,
      giVrgMl: 0,
      giVomiting: "no",
      giConstipationDays: 0,
      giOpioids: false,
      giDiarrheaCount: 0,
      giDistension: "normal",
      labUreaPlasma: null,
      labCreatinine: null,
      urea24hG: null,
      glyMean: null,
      glyMax: null,
      insulin24h: null,
      // Analítica diària / setmanal / metabòlica
      labPhosphate: null,
      labAst: null,
      labAlt: null,
      labGgt: null,
      labFa: null,
      labTg: null,
      labIron: null,
      labFerritin: null,
      labTransferrin: null,
      labTsi: null,
      labVitD: null,
      labThiamine: null,
      labThiamineSupp: "no",
      labPcr: null,
      labAlbumin: null,
      labPrealbumin: null,
      // Pantalla 8: observacions
      clinicalNotes: ""
    };
  }

  // Afegeix els camps nous als dies desats amb versions anteriors de l'app
  function migrateDay(d) {
    const blank = createBlankDay(d.dayNumber || 1, d.location || "UCI", d.phaseLabel, d.actualWeightKg, d.date);
    Object.keys(blank).forEach((k) => {
      if (d[k] === undefined) d[k] = blank[k];
    });
    if (typeof d.phaseLabel === "string" && d.phaseLabel.includes(" - Fase Anabòlica")) {
      d.phaseLabel = d.phaseLabel.replace(" - Fase Anabòlica", "");
    }
    if (d.giVomiting === "nausea" || d.giVomiting === "vomiting") d.giVomiting = "yes";
    if (![24, 21, 19].includes(Number(d.neInfusionHours))) d.neInfusionHours = 24;
    if (!window.HUMT_DATA.enteralFormulas.some((f) => f.id === d.neFormulaId)) {
      d.neFormulaId = window.HUMT_DATA.enteralFormulas[0].id;
    }
    return d;
  }

  function numOrNull(v) {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return isNaN(n) ? null : n;
  }

  function createBlankPatient(name = "Pacient 1") {
    const today = todayLocalIso();
    const d1 = createBlankDay(1, "UCI", "Dia 1 UCI - Ingrés", 75, today);
    d1.currentScreen = 1;
    return {
      id: "pac-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      name: name || "",
      nhc: "",
      sex: "",
      age: null,
      heightCm: null,
      admissionWeightKg: null,
      habitualWeightKg: null,
      admissionPhosphateMgDl: 2.8,
      diabetes: false,
      dysphagia: false,
      antecedents: [],
      // Escales de Risc Nutricional (NRS-2002 & NUTRIC)
      nrsNutritionalScore: 0,
      nrsDiseaseScore: 3,
      nutricApache: 1,
      nutricSofa: 1,
      nutricComorbidities: 0,
      nutricPreIcuDays: 0,
      // Criteris GLIM (Voluntaris)
      glimEnabled: false,
      glimPhenoWeightLoss: "none",
      glimPhenoBmi: "none",
      glimPhenoMuscle: "none",
      glimEtioIntake: false,
      glimEtioGastro: false,
      glimEtioAcuteInflammation: true,
      glimEtioChronicInflammation: false,
      // Cribatge i Valoració de Sarcopènia (EWGSOP2)
      ewgsopEnabled: false,
      sarcfStrength: 0,
      sarcfWalking: 0,
      sarcfChair: 0,
      sarcfStairs: 0,
      sarcfFalls: 0,
      ewgsopClinicalSuspicion: false,
      ewgsopHandgripKg: null,
      ewgsopChairSec: null,
      ewgsopStrengthStatus: "auto",
      ewgsopCalfCm: null,
      ewgsopAsmi: null,
      ewgsopMassStatus: "auto",
      ewgsopGaitSpeed: null,
      ewgsopSppb: null,
      ewgsopPerfStatus: "auto",
      patientInfoCompleted: false,
      admissionCompleted: false,
      activeDayIndex: 0,
      days: [d1]
    };
  }

  function createDemoPatient() {
    const today = todayLocalIso();
    const d1 = createBlankDay(1, "UCI", "Dia 1 UCI - Ingrés", 81.5, today);
    d1.currentScreen = 1;
    d1.neFormulaId = "glucerna_1_5";
    return {
      id: "pac-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      name: "Pacient Exemple (Dona 61a)",
      nhc: "001",
      sex: "F",
      age: 61,
      heightCm: 160,
      admissionWeightKg: 81.5,
      habitualWeightKg: 175.0,
      admissionPhosphateMgDl: 2.8,
      diabetes: true,
      dysphagia: false,
      // Escales de Risc Nutricional Demo
      nrsNutritionalScore: 1,
      nrsDiseaseScore: 3,
      nutricApache: 1,
      nutricSofa: 1,
      nutricComorbidities: 1,
      nutricPreIcuDays: 0,
      // GLIM Demo
      glimEnabled: true,
      glimPhenoWeightLoss: "severe",
      glimPhenoBmi: "none",
      glimPhenoMuscle: "moderate",
      glimEtioIntake: true,
      glimEtioGastro: false,
      glimEtioAcuteInflammation: true,
      glimEtioChronicInflammation: false,
      // EWGSOP2 Demo
      ewgsopEnabled: true,
      sarcfStrength: 1,
      sarcfWalking: 1,
      sarcfChair: 1,
      sarcfStairs: 1,
      sarcfFalls: 0,
      ewgsopClinicalSuspicion: true,
      ewgsopHandgripKg: 13.5,
      ewgsopChairSec: null,
      ewgsopStrengthStatus: "auto",
      ewgsopCalfCm: 29.5,
      ewgsopAsmi: null,
      ewgsopMassStatus: "auto",
      ewgsopGaitSpeed: null,
      ewgsopSppb: null,
      ewgsopPerfStatus: "auto",
      patientInfoCompleted: true,
      admissionCompleted: true,
      activeDayIndex: 0,
      days: [d1]
    };
  }

  function createNewPatient(name = "Pacient 1 (Ingrés UCI)") {
    return createBlankPatient(name);
  }

  const state = {
    patients: [],
    currentPatientId: null,
    dietSearchQuery: "",
    wizardStep: 1
  };

  const BACKUP_STORAGE_KEY = "nutrihumt_screens_v3_backup";

  function loadState() {
    const tryParsePatients = (raw) => {
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      parsed.forEach((p) => {
        try {
          if (p.admissionCompleted === undefined) {
            p.admissionCompleted = Boolean(p.heightCm && p.admissionWeightKg);
          }
          if (p.patientInfoCompleted === undefined) {
            p.patientInfoCompleted = Boolean(p.name && p.sex && p.age);
          }
          if (!Array.isArray(p.days) || p.days.length === 0) {
            p.days = [createBlankDay(1, "UCI", "Dia 1 UCI", p.admissionWeightKg || 75)];
          } else {
            p.days.forEach((d) => {
              try {
                migrateDay(d);
              } catch (eDay) {
                console.warn("Avís migrant dia (dades preservades):", eDay);
              }
            });
          }
        } catch (ePat) {
          console.warn("Avís migrant pacient (dades preservades):", ePat);
        }
      });
      return parsed;
    };

    try {
      const primary = tryParsePatients(localStorage.getItem(STORAGE_KEY));
      if (primary) {
        state.patients = primary;
        state.currentPatientId = primary[0].id;
        try {
          localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(primary));
        } catch (e) {}
        return;
      }
      // Recuperació automàtica des de còpia de seguretat si la clau principal faltés
      const backup = tryParsePatients(localStorage.getItem(BACKUP_STORAGE_KEY));
      if (backup) {
        state.patients = backup;
        state.currentPatientId = backup[0].id;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(backup));
        } catch (e) {}
        return;
      }
    } catch (e) {
      console.warn("Error llegint localStorage:", e);
    }
    state.patients = [createDemoPatient()];
    state.currentPatientId = state.patients[0].id;
  }

  function saveState(opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    try {
      if (!options.skipTimestamp) {
        const p = state.patients.find((x) => x.id === state.currentPatientId);
        if (p) {
          const nowIso = new Date().toISOString();
          p.updatedAt = nowIso;
          const d = p.days && p.days[p.activeDayIndex || 0];
          if (d) {
            d.updatedAt = nowIso;
            if (window.PHOENIX_AUTH && window.PHOENIX_AUTH.isAdmin()) {
              d.retroUpdatedAt = nowIso;
            }
          }
        }
      }
      const serialized = JSON.stringify(state.patients);
      localStorage.setItem(STORAGE_KEY, serialized);
      if (Array.isArray(state.patients) && state.patients.length > 0) {
        localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
      }
      if (!options.skipSync) {
        window.PHOENIX_SYNC?.scheduleBackgroundSync?.();
      }
    } catch (e) {
      console.warn("Error desant a localStorage:", e);
    }
  }

  function getActivePatient() {
    return state.patients.find((p) => p.id === state.currentPatientId) || state.patients[0];
  }

  function getActiveDay(patient) {
    const p = patient || getActivePatient();
    if (!p.days || p.days.length === 0) {
      p.days = [createBlankDay(1, "UCI", "Dia 1 UCI", p.admissionWeightKg || 75)];
      p.activeDayIndex = 0;
    }
    const idx = Math.min(Math.max(0, p.activeDayIndex || 0), p.days.length - 1);
    p.activeDayIndex = idx;
    return p.days[idx];
  }

  function goToScreen(screenNum) {
    const p = getActivePatient();
    const d = getActiveDay(p);

    // Regles de flux progressiu:
    // 1. Si no s'han omplert les dades bàsiques d'identificació, només es pot estar a la Pantalla 1
    const pBasic = Boolean(p.name && p.sex && (p.age > 0));
    if (!pBasic && screenNum > 1) {
      alert("Primer has d'introduir les dades del malalt (Nom, Sexe i Edat) a la Pantalla 1.");
      d.currentScreen = 1;
      renderAll();
      return;
    }
    // 2. Si no s'ha completat la valoració a l'ingrés, només es pot estar a les Pantalles 1, 2 o 3
    if (!p.admissionCompleted && screenNum > 3) {
      alert("Primer has de completar l'Antropometria a l'Ingrés (Pantalla 2).");
      d.currentScreen = 2;
      renderAll();
      return;
    }
    // 3. Si no s'han confirmat els objectius del dia actual, no es pot passar a les pantalles d'aports (5 a 10)
    if (!d.objectivesCompleted && screenNum > 4) {
      alert("Primer has de confirmar els Objectius Nutricionals per a aquest dia de valoració (Pantalla 4).");
      d.currentScreen = 4;
      renderAll();
      return;
    }

    d.currentScreen = screenNum;
    saveState();
    renderAll();
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  // =========================================================================
  // MOTOR DE CÀLCUL EXACTE (FÓRMULES DE L'EXCEL HUMT)
  // =========================================================================
  function computeMetrics(patient, day) {
    const heightCm = Number(patient.heightCm) || 0;
    const admissionWeight = Number(patient.admissionWeightKg) || 0;
    const actualWeight = Number(day.actualWeightKg) || admissionWeight;
    const habitualWeight = Number(patient.habitualWeightKg) || admissionWeight;
    const sex = patient.sex || "F";

    const heightM = heightCm / 100;
    const bmi = heightM > 0 ? actualWeight / (heightM * heightM) : 0;

    const baseIdeal = sex === "M" ? 50 : 45.5;
    const idealWeight = heightCm > 0 ? baseIdeal + 0.91 * (heightCm - 152.4) : 0;

    // Variació de pes respecte l'habitual: positiu = pèrdua, negatiu = guany.
    // Si el pes a l'ingrés és SUPERIOR a l'habitual NO hi ha pèrdua de pes (weightLossPct = 0).
    const weightChangeKg = admissionWeight - habitualWeight; // >0 guany, <0 pèrdua
    const rawLossPct = habitualWeight > 0 ? ((habitualWeight - admissionWeight) / habitualWeight) * 100 : 0;
    const weightLossPct = Math.max(0, rawLossPct);
    const weightGainPct = Math.max(0, -rawLossPct);
    const adjustedWeight = idealWeight + 0.25 * (actualWeight - idealWeight);
    const admBmi = heightM > 0 ? admissionWeight / (heightM * heightM) : 0;
    const admAdjusted = idealWeight + 0.25 * (admissionWeight - idealWeight);
    const admissionWorkWeight = admBmi > 30 ? admAdjusted : admissionWeight;
    // Regla clínica: si el pes actual supera el pes de treball a l'ingrés (sobrecàrrega hídrica),
    // es manté el pes de treball a l'ingrés com a Pes de Treball.
    const keptAdmissionWeight = admissionWorkWeight > 0 && actualWeight > admissionWorkWeight;
    const workWeight = keptAdmissionWeight ? admissionWorkWeight : bmi > 30 ? adjustedWeight : actualWeight;

    // Objectius del dia
    const energyByWeight = workWeight * (Number(day.kcalPerKgTarget) || 20);
    const energyByIC = (Number(day.icMeasuredKcal) || 0) * ((Number(day.icPercentTarget) || 100) / 100);
    const energyTargetKcal = day.energyMethod === "ic" && energyByIC > 0 ? energyByIC : energyByWeight;
    const proteinTargetG = workWeight * (Number(day.proteinPerKgTarget) || 1.5);
    const lipidsTargetG = workWeight * (Number(day.lipidsPerKgTarget) || 1.0);
    const maxSafeGlucoseG = (4.5 * workWeight * 1440) / 1000;

    // Aports No Nutricionals (En Planta/Pre-UCI es calculen Sèrum Glucosat i Lactulosa)
    const isPlanta = day.location === "PLANTA" || day.location === "PRE_UCI";
    const sgConc = Number(day.sgConcentration) || 0.05;
    const sgVol = Number(day.sgVolumeMl) || 0;
    const sgGlucoseG = sgConc * sgVol;
    const sgKcal = sgGlucoseG * 4;

    const propofolVol = isPlanta ? 0 : Number(day.propofolVolumeMl) || 0;
    const propofolLipidsG = propofolVol * 0.1;
    const propofolKcal = propofolVol * 1.1;

    const citrateVol = isPlanta ? 0 : Number(day.citrateVolumeMl) || 0;
    const citrateKcal = (citrateVol * 12) / 100;

    const lactuloseUnits = Number(day.lactuloseUnits) || 0;
    const lactuloseGlucoseG = lactuloseUnits * 10;
    const lactuloseKcal = lactuloseGlucoseG * 4;

    const clevidipineVol = isPlanta ? 0 : Number(day.clevidipineVolumeMl) || 0;
    const clevidipineLipidsG = clevidipineVol * 0.2;
    const clevidipineKcal = (clevidipineVol * 200) / 100;

    const nonNutr = {
      volumeMl: sgVol + propofolVol + citrateVol + clevidipineVol,
      kcal: sgKcal + propofolKcal + citrateKcal + lactuloseKcal + clevidipineKcal,
      proteinG: 0,
      carbsG: sgGlucoseG + lactuloseGlucoseG,
      lipidsG: propofolLipidsG + clevidipineLipidsG,
      fiberG: 0
    };

    // Via Oral (Safata Comstock + Suplements)
    const diet = window.HUMT_DATA.hospitalDiets.find((d) => d.name === day.oralDietName) || window.HUMT_DATA.hospitalDiets[0];
    const mealDefs = [
      { key: "breakfast", label: "Esmorzar (20%)", defaultWeight: 0.2 },
      { key: "lunch", label: "Dinar (40%)", defaultWeight: 0.4 },
      { key: "snack", label: "Berenar (10%)", defaultWeight: 0.1 },
      { key: "dinner", label: "Sopar (30%)", defaultWeight: 0.3 }
    ];

    let globalEatenFraction = 0;
    let totalTrayKcal = 0;
    let totalTrayProt = 0;
    let totalTrayLip = 0;
    let totalTrayCarbs = 0;
    let totalTrayFiber = 0;

    const mealBreakdown = mealDefs.map((m) => {
      const mData = (day.meals && day.meals[m.key]) || { weight: m.defaultWeight, eatenPct: 0, obs: "" };
      const eatenPct = day.oralActive ? Number(mData.eatenPct ?? 0) : 0;
      const dietFraction = m.defaultWeight * eatenPct;
      globalEatenFraction += dietFraction;

      const baseMealKcal = diet ? diet.kcal * m.defaultWeight : 0;
      const baseMealProt = diet ? diet.protein * m.defaultWeight : 0;
      const baseMealLip = diet ? diet.lipids * m.defaultWeight : 0;
      const baseMealCarbs = diet ? diet.carbs * m.defaultWeight : 0;
      const baseMealFiber = diet ? diet.fiber * m.defaultWeight : 0;

      const ai = mData.aiAnalysis || null;
      const pMult = ai && ai.proteinFactor ? ai.proteinFactor : 1;
      const lMult = ai && ai.lipidFactor ? ai.lipidFactor : 1;
      const cMult = ai && ai.carbFactor ? ai.carbFactor : 1;

      const mealProt = day.oralActive ? Math.min(baseMealProt, baseMealProt * eatenPct * pMult) : 0;
      const mealLip = day.oralActive ? Math.min(baseMealLip, baseMealLip * eatenPct * lMult) : 0;
      const mealCarbs = day.oralActive ? Math.min(baseMealCarbs, baseMealCarbs * eatenPct * cMult) : 0;
      const mealFiber = day.oralActive ? baseMealFiber * eatenPct : 0;
      const mealKcal =
        day.oralActive
          ? ai && (pMult !== 1 || lMult !== 1 || cMult !== 1)
            ? Math.min(baseMealKcal, mealProt * 4 + mealLip * 9 + mealCarbs * 4)
            : baseMealKcal * eatenPct
          : 0;

      totalTrayKcal += mealKcal;
      totalTrayProt += mealProt;
      totalTrayLip += mealLip;
      totalTrayCarbs += mealCarbs;
      totalTrayFiber += mealFiber;

      return {
        key: m.key,
        label: m.label,
        weight: m.defaultWeight,
        eatenPct,
        dietFraction,
        baseMealKcal,
        baseMealProt,
        baseMealLip,
        baseMealCarbs,
        kcal: mealKcal,
        proteinG: mealProt,
        lipidsG: mealLip,
        carbsG: mealCarbs,
        fiberG: mealFiber,
        photoBefore: mData.photoBefore || null,
        photoAfter: mData.photoAfter || null,
        aiAnalysis: ai
      };
    });

    // Aliments concrets per àpat (Via Oral: iogurt, truita, suc, brou... + manuals)
    const customFoodsList = Array.isArray(day.oralCustomFoods) ? day.oralCustomFoods : [];
    const customFoodsTotals = { kcal: 0, proteinG: 0, lipidsG: 0, carbsG: 0, fiberG: 0, count: customFoodsList.length };
    if (day.oralActive && customFoodsList.length > 0) {
      customFoodsList.forEach((cf) => {
        const qty = Number(cf.qty) || 1;
        customFoodsTotals.kcal += (Number(cf.kcal) || 0) * qty;
        customFoodsTotals.proteinG += (Number(cf.protein) || 0) * qty;
        customFoodsTotals.lipidsG += (Number(cf.lipids) || 0) * qty;
        customFoodsTotals.carbsG += (Number(cf.carbs) || 0) * qty;
        customFoodsTotals.fiberG += (Number(cf.fiber) || 0) * qty;
      });
    }
    const useCustomOnly = Boolean(day.oralActive && customFoodsList.length > 0 && (day.oralFoodsMode || "foods_only") === "foods_only");
    const addCustomToTray = Boolean(day.oralActive && customFoodsList.length > 0 && day.oralFoodsMode === "add_to_tray");

    const finalOralKcal = day.oralActive ? (useCustomOnly ? customFoodsTotals.kcal : totalTrayKcal + (addCustomToTray ? customFoodsTotals.kcal : 0)) : 0;
    const finalOralProt = day.oralActive ? (useCustomOnly ? customFoodsTotals.proteinG : totalTrayProt + (addCustomToTray ? customFoodsTotals.proteinG : 0)) : 0;
    const finalOralLip = day.oralActive ? (useCustomOnly ? customFoodsTotals.lipidsG : totalTrayLip + (addCustomToTray ? customFoodsTotals.lipidsG : 0)) : 0;
    const finalOralCarbs = day.oralActive ? (useCustomOnly ? customFoodsTotals.carbsG : totalTrayCarbs + (addCustomToTray ? customFoodsTotals.carbsG : 0)) : 0;
    const finalOralFiber = day.oralActive ? (useCustomOnly ? customFoodsTotals.fiberG : totalTrayFiber + (addCustomToTray ? customFoodsTotals.fiberG : 0)) : 0;

    const oralTray = {
      diet,
      active: Boolean(day.oralActive),
      useCustomOnly,
      customFoods: customFoodsTotals,
      globalEatenPct: useCustomOnly ? 100 : globalEatenFraction * 100,
      prescribedKcal: day.oralActive ? (useCustomOnly ? customFoodsTotals.kcal : (diet ? diet.kcal : 0) + (addCustomToTray ? customFoodsTotals.kcal : 0)) : 0,
      prescribedProteinG: day.oralActive ? (useCustomOnly ? customFoodsTotals.proteinG : (diet ? diet.protein : 0) + (addCustomToTray ? customFoodsTotals.proteinG : 0)) : 0,
      kcal: finalOralKcal,
      proteinG: finalOralProt,
      lipidsG: finalOralLip,
      carbsG: finalOralCarbs,
      fiberG: finalOralFiber,
      meals: mealBreakdown
    };

    // Suplements i Mòduls (Pautat vs. Real ingerit)
    let suppTotals = {
      volumeMl: 0,
      prescribedKcal: 0,
      prescribedProteinG: 0,
      prescribedUnitsTotal: 0,
      realUnitsTotal: 0,
      kcal: 0,
      proteinG: 0,
      carbsG: 0,
      lipidsG: 0,
      fiberG: 0,
      items: []
    };
    if (day.oralActive || day.neActive) {
      (day.supplements || []).forEach((s) => {
        const prod = window.HUMT_DATA.supplementsAndModules.find((p) => p.id === s.id);
        const prescribedUnits = Number(s.units) || 0;
        const realUnits = s.realUnits !== undefined && s.realUnits !== null ? Number(s.realUnits) : prescribedUnits;
        if (prod && (prescribedUnits > 0 || realUnits > 0)) {
          const it = {
            product: prod,
            units: prescribedUnits,
            realUnits,
            volumeMl: (prod.unitVolumeMl || 0) * realUnits,
            prescribedKcal: prod.perUnit.kcal * prescribedUnits,
            prescribedProteinG: prod.perUnit.protein * prescribedUnits,
            kcal: prod.perUnit.kcal * realUnits,
            proteinG: prod.perUnit.protein * realUnits,
            carbsG: prod.perUnit.carbs * realUnits,
            lipidsG: prod.perUnit.lipids * realUnits,
            fiberG: prod.perUnit.fiber * realUnits
          };
          suppTotals.prescribedUnitsTotal += prescribedUnits;
          suppTotals.realUnitsTotal += realUnits;
          suppTotals.prescribedKcal += it.prescribedKcal;
          suppTotals.prescribedProteinG += it.prescribedProteinG;
          suppTotals.volumeMl += it.volumeMl;
          suppTotals.kcal += it.kcal;
          suppTotals.proteinG += it.proteinG;
          suppTotals.carbsG += it.carbsG;
          suppTotals.lipidsG += it.lipidsG;
          suppTotals.fiberG += it.fiberG;
          suppTotals.items.push(it);
        }
      });
    }

    // Nutrició Enteral (NE: Pautat vs. Entrada REAL administrada 24h)
    const formula = window.HUMT_DATA.enteralFormulas.find((f) => f.id === day.neFormulaId) || window.HUMT_DATA.enteralFormulas[0];
    const nePrescribedVol = day.neActive ? Number(day.neVolume24hMl) || 0 : 0;
    const neActualVol = day.neActive
      ? day.neActualVolume24hMl !== null && day.neActualVolume24hMl !== undefined
        ? Math.max(0, Number(day.neActualVolume24hMl) || 0)
        : nePrescribedVol
      : 0;
    const freeWaterVol = day.neActive ? Number(day.freeWaterMl) || 0 : 0;
    const neDeliveryPct = nePrescribedVol > 0 ? (neActualVol / nePrescribedVol) * 100 : day.neActive ? 100 : 0;

    const neHours = [24, 21, 19].includes(Number(day.neInfusionHours)) ? Number(day.neInfusionHours) : 24;
    const ne = {
      active: Boolean(day.neActive),
      formula,
      infusionHours: neHours,
      prescribedVolumeMl: nePrescribedVol,
      prescribedKcal: formula ? (formula.per100ml.kcal * nePrescribedVol) / 100 : 0,
      prescribedProteinG: formula ? (formula.per100ml.protein * nePrescribedVol) / 100 : 0,
      formulaVolumeMl: neActualVol,
      totalVolumeMl: neActualVol + freeWaterVol,
      kcal: formula ? (formula.per100ml.kcal * neActualVol) / 100 : 0,
      proteinG: formula ? (formula.per100ml.protein * neActualVol) / 100 : 0,
      carbsG: formula ? (formula.per100ml.carbs * neActualVol) / 100 : 0,
      lipidsG: formula ? (formula.per100ml.lipids * neActualVol) / 100 : 0,
      fiberG: formula ? (formula.per100ml.fiber * neActualVol) / 100 : 0,
      rateMlHr24: nePrescribedVol / neHours,
      actualRateMlHr24: neActualVol / neHours,
      deliveryPct: neDeliveryPct
    };

    // Nutrició Parenteral (NP: Pautat vs. Entrada REAL infosa 24h)
    let np = {
      active: Boolean(day.npActive),
      actualPct: 100,
      prescribedVolumeMl: 0,
      prescribedKcal: 0,
      prescribedProteinG: 0,
      volumeMl: 0,
      kcal: 0,
      nonProteinKcal: 0,
      proteinG: 0,
      carbsG: 0,
      lipidsG: 0,
      fiberG: 0,
      lipidsToGlucoseRatio: 0,
      nonProtKcalPerGNitrogen: 0
    };
    if (day.npActive) {
      const pVol = Number(day.npTotalVolumeMl) || 0;
      const pProtG = Number(day.npAminovenG) || 0;
      const pGlucG = Number(day.npGlucoseG) || 0;
      const pLipG = Number(day.npSmoflipidG) || 0;
      const pTotalKcal = pProtG * 4 + pGlucG * 4 + pLipG * 9;

      const actualPct = day.npActualPct !== null && day.npActualPct !== undefined ? Math.max(0, Math.min(150, Number(day.npActualPct) || 0)) : 100;
      const fReal = actualPct / 100;

      const protG = pProtG * fReal;
      const glucG = pGlucG * fReal;
      const lipG = pLipG * fReal;
      const protKcal = protG * 4;
      const glucKcal = glucG * 4;
      const lipKcal = lipG * 9;
      const nonProtKcal = glucKcal + lipKcal;
      const totalKcal = protKcal + nonProtKcal;
      const nG = protG / 6.25;
      np = {
        active: true,
        actualPct,
        prescribedVolumeMl: pVol,
        prescribedKcal: pTotalKcal,
        prescribedProteinG: pProtG,
        volumeMl: pVol * fReal,
        kcal: totalKcal,
        nonProteinKcal: nonProtKcal,
        proteinG: protG,
        carbsG: glucG,
        lipidsG: lipG,
        fiberG: 0,
        lipidsToGlucoseRatio: glucKcal > 0 ? lipKcal / glucKcal : 0,
        nonProtKcalPerGNitrogen: nG > 0 ? nonProtKcal / nG : 0
      };
    }

    // Pautat Total (Prescripció) vs. Totals REALS Administrats
    const prescribedNutrKcal = oralTray.prescribedKcal + suppTotals.prescribedKcal + ne.prescribedKcal + np.prescribedKcal;
    const prescribedTotalKcal = prescribedNutrKcal + nonNutr.kcal;
    const prescribedTotalProteinG = oralTray.prescribedProteinG + suppTotals.prescribedProteinG + ne.prescribedProteinG + np.prescribedProteinG;

    // Totals REALS
    const totalVolumeMl = nonNutr.volumeMl + suppTotals.volumeMl + ne.totalVolumeMl + np.volumeMl;
    const totalKcal = nonNutr.kcal + oralTray.kcal + suppTotals.kcal + ne.kcal + np.kcal;
    const totalProteinG = nonNutr.proteinG + oralTray.proteinG + suppTotals.proteinG + ne.proteinG + np.proteinG;
    const totalCarbsG = nonNutr.carbsG + oralTray.carbsG + suppTotals.carbsG + ne.carbsG + np.carbsG;
    const totalLipidsG = nonNutr.lipidsG + oralTray.lipidsG + suppTotals.lipidsG + ne.lipidsG + np.lipidsG;
    const totalFiberG = nonNutr.fiberG + oralTray.fiberG + suppTotals.fiberG + ne.fiberG + np.fiberG;

    const realVsPrescribedKcalPct = prescribedTotalKcal > 0 ? (totalKcal / prescribedTotalKcal) * 100 : 100;
    const deficitKcal = totalKcal - energyTargetKcal;

    const kcalPerKg = workWeight > 0 ? totalKcal / workWeight : 0;
    const proteinPerKg = workWeight > 0 ? totalProteinG / workWeight : 0;
    const lipidsPerKg = workWeight > 0 ? totalLipidsG / workWeight : 0;
    const volumePerKg = workWeight > 0 ? totalVolumeMl / workWeight : 0;
    const glucoseOxidationRateMgKgMin = workWeight > 0 ? (totalCarbsG * 1000) / (workWeight * 1440) : 0;

    const kcalAdequacyPct = energyTargetKcal > 0 ? (totalKcal / energyTargetKcal) * 100 : 0;
    const proteinAdequacyPct = proteinTargetG > 0 ? (totalProteinG / proteinTargetG) * 100 : 0;
    const lipidsAdequacyPct = lipidsTargetG > 0 ? (totalLipidsG / lipidsTargetG) * 100 : 0;

    // Balanç Nitrogenat
    const urea24hG = Number(day.urea24hG) || 0;
    const hasUrea24h = numOrNull(day.urea24hG) !== null;
    const nitrogenIntakeG = totalProteinG / 6.25;
    const nitrogenBalance = nitrogenIntakeG - (urea24hG + 4);
    let nitrogenStatus = "Neutre (-4 a +4 g/dia)";
    let nitrogenBadge = "badge-warning";
    if (nitrogenBalance > 4) {
      nitrogenStatus = "Anabòlic (> +4 g/dia)";
      nitrogenBadge = "badge-success";
    } else if (nitrogenBalance < -4) {
      nitrogenStatus = "Catabòlic (< -4 g/dia)";
      nitrogenBadge = "badge-danger";
    }

    // Índex Urea/Creatinina (UCR) i BUN/Cr
    const ureaPl = numOrNull(day.labUreaPlasma);
    const creat = numOrNull(day.labCreatinine);
    let ucr = null;
    if (ureaPl !== null && creat !== null && creat > 0) {
      const ureaMmol = ureaPl / 6.006; // mg/dL -> mmol/L
      const creatUmol = creat * 88.4; // mg/dL -> µmol/L
      const bun = ureaPl / 2.1428;
      ucr = {
        ureaMgDl: ureaPl,
        creatMgDl: creat,
        ratioMgDl: ureaPl / creat,
        ucrSI: (ureaMmol / creatUmol) * 1000, // urea (mmol/L) / creatinina (µmol/L) × 1000
        bun,
        bunCr: bun / creat
      };
    }

    // Control glicèmic i Índex de Resistència a la Insulina (IRI) — historial real de cada dia del pacient
    const glyMean = numOrNull(day.glyMean);
    const insulin24h = numOrNull(day.insulin24h);
    const totalInsulinToday = insulin24h;
    let iri = null;
    if (totalInsulinToday !== null) {
      iri = {
        totalInsulin: totalInsulinToday,
        perGCarbs: totalCarbsG > 0 ? totalInsulinToday / totalCarbsG : null, // UI insulina / g HC aportats
        perKg: workWeight > 0 ? totalInsulinToday / workWeight : null // UI/kg/dia
      };
    }
    const allDaysArr = Array.isArray(patient.days) && patient.days.length ? patient.days : [day];
    const historyRows = allDaysArr.map((dObj, dIdx) => ({
      dayIndex: dIdx,
      dayNumber: dObj.dayNumber,
      location: dObj.location,
      date: dObj.date || "",
      isActive: dObj === day,
      glyMean: numOrNull(dObj.glyMean),
      glyMax: numOrNull(dObj.glyMax),
      insulin: numOrNull(dObj.insulin24h)
    }));
    const activePos = historyRows.findIndex((r) => r.isActive);
    const endPos = activePos >= 0 ? activePos : historyRows.length - 1;
    const window7 = historyRows.slice(Math.max(0, endPos - 6), endPos + 1);
    const glyVals = window7.map((r) => r.glyMean).filter((v) => v !== null);
    const insVals = window7.map((r) => r.insulin).filter((v) => v !== null);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    // Tendència: mitjana dels 3 primers dies registrats vs 3 últims (dins dels últims 7 dies)
    let insulinTrendPct = null;
    if (insVals.length >= 4) {
      const first = avg(insVals.slice(0, 3));
      const last = avg(insVals.slice(-3));
      if (first > 0) insulinTrendPct = ((last - first) / first) * 100;
    }
    const weekly = {
      rows: historyRows,
      window7,
      glyMean7d: avg(glyVals),
      insulinMean7d: avg(insVals),
      insulinPerKg7d: avg(insVals) !== null && workWeight > 0 ? avg(insVals) / workWeight : null,
      insulinTrendPct,
      daysRecorded: Math.max(glyVals.length, insVals.length)
    };

    const phos = Number(patient.admissionPhosphateMgDl) || 2.8;
    const refeedingRisk = bmi < 18.5 || weightLossPct > 10 || phos < 2.0;

    // =========================================================================
    // BOLCAT AUTOMÀTIC DE DADES PRÈVIES ALS SCORES DE CRIBRATGE (NRS, NUTRIC, GLIM)
    // =========================================================================
    const patAge = Number(patient.age) || 0;

    if (heightCm > 0 && admissionWeight > 0) {
      let autoNrsNutr = 0;
      if (weightLossPct > 15 || (bmi > 0 && bmi < 18.5)) autoNrsNutr = 3;
      else if (weightLossPct > 10 || (bmi > 0 && bmi < 20.5)) autoNrsNutr = 2;
      else if (weightLossPct > 5) autoNrsNutr = 1;

      if (!patient._manualNrsNutr) {
        patient.nrsNutritionalScore = autoNrsNutr;
      }

      if (!patient._manualGlimWeight) {
        patient.glimPhenoWeightLoss = weightLossPct > 10 ? "severe" : weightLossPct > 5 ? "moderate" : "none";
      }

      if (!patient._manualGlimBmi && bmi > 0) {
        const sevBmi = patAge >= 70 ? 20 : 18.5;
        const modBmi = patAge >= 70 ? 22 : 20;
        patient.glimPhenoBmi = bmi < sevBmi ? "severe" : bmi < modBmi ? "moderate" : "none";
      }
    }

    if (!patient._manualNrsDis) {
      patient.nrsDiseaseScore = day.location === "UCI" ? 3 : 1;
    }

    if (!patient._manualNutricComorb) {
      const antCount = Array.isArray(patient.antecedents)
        ? patient.antecedents.filter((x) => x && x !== "none").length
        : (patient.diabetes ? 1 : 0) + (patient.dysphagia ? 1 : 0);
      patient.nutricComorbidities = antCount >= 2 ? 1 : 0;
    }

    if (!patient._manualGlimAcute) {
      patient.glimEtioAcuteInflammation = day.location === "UCI";
    }

    if (
      !patient._manualGlimEnabled &&
      (patient.glimPhenoWeightLoss !== "none" ||
        patient.glimPhenoBmi !== "none" ||
        (patient.glimPhenoMuscle && patient.glimPhenoMuscle !== "none"))
    ) {
      patient.glimEnabled = true;
    }

    // 1. NRS-2002 (ESPEN 2002 - Kondrup et al.)
    const nrsNutritionalScore = Number(patient.nrsNutritionalScore) || 0;
    const nrsDiseaseScore = Number(patient.nrsDiseaseScore) || (day.location === "UCI" ? 3 : 1);
    const nrsAgeScore = patAge >= 70 ? 1 : 0;
    const nrsTotal = nrsNutritionalScore + nrsDiseaseScore + nrsAgeScore;
    const nrsIsHighRisk = nrsTotal >= 3;
    const nrs2002 = {
      nutritionalScore: nrsNutritionalScore,
      diseaseScore: nrsDiseaseScore,
      ageScore: nrsAgeScore,
      total: nrsTotal,
      isHighRisk: nrsIsHighRisk,
      riskLabel: nrsIsHighRisk ? "Risc Nutricional Alt" : "Risc Nutricional Baix"
    };

    // 2. NUTRIC SCORE (mNUTRIC sense IL-6 - Heyland et al.)
    let nutricAgePoints = 0;
    if (patAge >= 75) nutricAgePoints = 2;
    else if (patAge >= 50) nutricAgePoints = 1;

    const nutricApache = Number(patient.nutricApache) || 0;
    const nutricSofa = Number(patient.nutricSofa) || 0;
    const nutricComorbidities = Number(patient.nutricComorbidities) || 0;
    const nutricPreIcuDays = Number(patient.nutricPreIcuDays) || 0;
    const nutricTotal = nutricAgePoints + nutricApache + nutricSofa + nutricComorbidities + nutricPreIcuDays;
    const nutricIsHighRisk = nutricTotal >= 5;
    const nutricScore = {
      agePoints: nutricAgePoints,
      apachePoints: nutricApache,
      sofaPoints: nutricSofa,
      comorbPoints: nutricComorbidities,
      preIcuPoints: nutricPreIcuDays,
      total: nutricTotal,
      isHighRisk: nutricIsHighRisk,
      riskLabel: nutricIsHighRisk ? "Risc Nutricional Alt (≥ 5)" : "Risc Nutricional Baix (0-4)"
    };

    // 3. CRITERIS GLIM (Global Leadership Initiative on Malnutrition)
    const glimEnabled = Boolean(patient.glimEnabled);
    const glimPhenoWeight = patient.glimPhenoWeightLoss || "none";
    const glimPhenoBmi = patient.glimPhenoBmi || "none";
    const glimPhenoMuscle = patient.glimPhenoMuscle || "none";
    const glimHasPheno = glimPhenoWeight !== "none" || glimPhenoBmi !== "none" || glimPhenoMuscle !== "none";
    const glimIsSeverePheno = glimPhenoWeight === "severe" || glimPhenoBmi === "severe" || glimPhenoMuscle === "severe";

    const glimEtioIntake = Boolean(patient.glimEtioIntake);
    const glimEtioGastro = Boolean(patient.glimEtioGastro);
    const glimEtioAcute = Boolean(patient.glimEtioAcuteInflammation);
    const glimEtioChronic = Boolean(patient.glimEtioChronicInflammation);
    const glimHasEtio = glimEtioIntake || glimEtioGastro || glimEtioAcute || glimEtioChronic;

    let glimDiagnosis = "not_evaluated";
    let glimDiagnosisLabel = "No avaluat (opcional)";
    let glimBadgeClass = "badge-info";

    if (glimEnabled) {
      if (glimHasPheno && glimHasEtio) {
        if (glimIsSeverePheno) {
          glimDiagnosis = "severe";
          glimDiagnosisLabel = "Desnutrició GLIM Estadi 2 (Greu)";
          glimBadgeClass = "badge-danger";
        } else {
          glimDiagnosis = "moderate";
          glimDiagnosisLabel = "Desnutrició GLIM Estadi 1 (Moderada)";
          glimBadgeClass = "badge-warning";
        }
      } else {
        glimDiagnosis = "no_malnutrition";
        glimDiagnosisLabel = "No compleix criteris de desnutrició GLIM";
        glimBadgeClass = "badge-success";
      }
    }

    const glim = {
      glimEnabled,
      hasPheno: glimHasPheno,
      hasEtio: glimHasEtio,
      isSeverePheno: glimIsSeverePheno,
      diagnosis: glimDiagnosis,
      diagnosisLabel: glimDiagnosisLabel,
      badgeClass: glimBadgeClass
    };

    // 4. CRIBATGE I DIAGNÒSTIC DE SARCOPÈNIA (EWGSOP2 - Algoritme F-A-C-S)
    const ewgsopEnabled = Boolean(patient.ewgsopEnabled);
    const sarcfStrength = Number(patient.sarcfStrength) || 0;
    const sarcfWalking = Number(patient.sarcfWalking) || 0;
    const sarcfChair = Number(patient.sarcfChair) || 0;
    const sarcfStairs = Number(patient.sarcfStairs) || 0;
    const sarcfFalls = Number(patient.sarcfFalls) || 0;
    const sarcfTotal = sarcfStrength + sarcfWalking + sarcfChair + sarcfStairs + sarcfFalls;
    const sarcfPositive = sarcfTotal >= 4;
    const clinicalSuspicion = Boolean(patient.ewgsopClinicalSuspicion);
    const findPositive = sarcfPositive || clinicalSuspicion;

    const handgripCutoff = sex === "M" ? 27 : 16;
    const asmiCutoff = sex === "M" ? 7.0 : 5.5;
    const calfCutoff = 31;

    const handgripKg = numOrNull(patient.ewgsopHandgripKg);
    const chairSec = numOrNull(patient.ewgsopChairSec);
    const strengthStatus = patient.ewgsopStrengthStatus || "auto";
    const autoLowStrength =
      (handgripKg !== null && handgripKg < handgripCutoff) ||
      (chairSec !== null && chairSec > 15);
    const lowStrength =
      strengthStatus === "low" ? true : strengthStatus === "normal" ? false : autoLowStrength;

    const calfCm = numOrNull(patient.ewgsopCalfCm);
    const asmi = numOrNull(patient.ewgsopAsmi);
    const massStatus = patient.ewgsopMassStatus || "auto";
    const autoLowMass =
      (calfCm !== null && calfCm < calfCutoff) ||
      (asmi !== null && asmi < asmiCutoff);
    const lowMass =
      massStatus === "low" ? true : massStatus === "normal" ? false : autoLowMass;

    const gaitSpeed = numOrNull(patient.ewgsopGaitSpeed);
    const sppb = numOrNull(patient.ewgsopSppb);
    const perfStatus = patient.ewgsopPerfStatus || "auto";
    const autoLowPerf =
      (gaitSpeed !== null && gaitSpeed <= 0.8) ||
      (sppb !== null && sppb <= 8);
    const lowPerformance =
      perfStatus === "low" ? true : perfStatus === "normal" ? false : autoLowPerf;

    let ewgsopDiagnosis = "not_evaluated";
    let ewgsopDiagnosisLabel = "No avaluat (opcional)";
    let ewgsopShortLabel = "No avaluat";
    let ewgsopBadgeClass = "badge-info";

    if (ewgsopEnabled) {
      if (lowStrength && lowMass && lowPerformance) {
        ewgsopDiagnosis = "severe_sarcopenia";
        ewgsopDiagnosisLabel = "Sarcopènia Greu / Severa (EWGSOP2: Criteris 1 + 2 + 3)";
        ewgsopShortLabel = "Sarcopènia Greu";
        ewgsopBadgeClass = "badge-danger";
      } else if (lowStrength && lowMass) {
        ewgsopDiagnosis = "confirmed_sarcopenia";
        ewgsopDiagnosisLabel = "Sarcopènia Confirmada (EWGSOP2: Baixa força + Baixa massa)";
        ewgsopShortLabel = "Sarcopènia Confirmada";
        ewgsopBadgeClass = "badge-danger";
      } else if (lowStrength && !lowMass) {
        ewgsopDiagnosis = "probable_sarcopenia";
        ewgsopDiagnosisLabel = "Sarcopènia Probable (EWGSOP2: Baixa força muscular - Criteri 1)";
        ewgsopShortLabel = "Sarcopènia Probable";
        ewgsopBadgeClass = "badge-warning";
      } else if (!lowStrength && lowMass) {
        ewgsopDiagnosis = "low_muscle_mass_only";
        ewgsopDiagnosisLabel = "Baixa Massa Muscular Documentada (Criteri 2 positiu)";
        ewgsopShortLabel = "Baixa Massa Muscular";
        ewgsopBadgeClass = "badge-warning";
      } else if (findPositive) {
        ewgsopDiagnosis = "screening_positive";
        ewgsopDiagnosisLabel = `Cribatge SARC-F Positiu (${sarcfTotal}/10) / Sospita · Pendent mesurar força`;
        ewgsopShortLabel = `Sospita (SARC-F ${sarcfTotal}/10)`;
        ewgsopBadgeClass = "badge-warning";
      } else {
        ewgsopDiagnosis = "normal";
        ewgsopDiagnosisLabel = `Sense evidència de Sarcopènia (SARC-F ${sarcfTotal}/10)`;
        ewgsopShortLabel = "No Sarcopènia";
        ewgsopBadgeClass = "badge-success";
      }
    }

    const ewgsop2 = {
      ewgsopEnabled,
      sarcfTotal,
      sarcfPositive,
      clinicalSuspicion,
      findPositive,
      handgripCutoff,
      asmiCutoff,
      calfCutoff,
      handgripKg,
      chairSec,
      lowStrength,
      calfCm,
      asmi,
      lowMass,
      gaitSpeed,
      sppb,
      lowPerformance,
      diagnosis: ewgsopDiagnosis,
      diagnosisLabel: ewgsopDiagnosisLabel,
      shortLabel: ewgsopShortLabel,
      badgeClass: ewgsopBadgeClass
    };

    return {
      anthropometry: {
        heightCm,
        admissionWeight,
        actualWeight,
        habitualWeight,
        bmi,
        idealWeight,
        weightLossPct,
        weightGainPct,
        weightChangeKg,
        adjustedWeight,
        admissionWorkWeight,
        keptAdmissionWeight,
        workWeight,
        isObeseAdjusted: keptAdmissionWeight ? admBmi > 30 : bmi > 30
      },
      targets: {
        energyKcal: energyTargetKcal,
        proteinG: proteinTargetG,
        lipidsG: lipidsTargetG,
        maxSafeGlucoseG
      },
      nonNutr,
      oralTray,
      supplements: suppTotals,
      ne,
      np,
      prescribed: {
        nutrKcal: prescribedNutrKcal,
        totalKcal: prescribedTotalKcal,
        proteinG: prescribedTotalProteinG,
        realVsPrescribedKcalPct
      },
      totals: {
        volumeMl: totalVolumeMl,
        kcal: totalKcal,
        proteinG: totalProteinG,
        carbsG: totalCarbsG,
        lipidsG: totalLipidsG,
        fiberG: totalFiberG,
        kcalPerKg,
        proteinPerKg,
        lipidsPerKg,
        volumePerKg,
        glucoseOxidationRateMgKgMin,
        kcalAdequacyPct,
        proteinAdequacyPct,
        lipidsAdequacyPct,
        deficitKcal
      },
      nitrogen: {
        urea24hG,
        hasUrea24h,
        nitrogenIntakeG,
        balance: nitrogenBalance,
        status: nitrogenStatus,
        badgeClass: nitrogenBadge
      },
      ucr,
      iri,
      weekly,
      refeedingRisk,
      phosphateMgDl: phos,
      nrs2002,
      nutricScore,
      glim,
      ewgsop2
    };
  }

  function fmt(num, dec = 1) {
    if (num === null || num === undefined || isNaN(num)) return "0";
    return Number(num).toLocaleString("ca-ES", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  function getAdequacyBadge(pct) {
    if (pct >= 90 && pct <= 110) return `<span class="badge badge-success">${fmt(pct, 0)}% Òptim</span>`;
    if (pct >= 70 && pct < 90) return `<span class="badge badge-warning">${fmt(pct, 0)}% En progrés</span>`;
    if (pct > 110) return `<span class="badge badge-danger">${fmt(pct, 0)}% Excés (>110%)</span>`;
    return `<span class="badge badge-danger">${fmt(pct, 0)}% Dèficit (<70%)</span>`;
  }

  function buildContextBannerHtml(day, m) {
    const remKcal = Math.max(0, m.targets.energyKcal - m.totals.kcal);
    const remProt = Math.max(0, m.targets.proteinG - m.totals.proteinG);
    return `
      <div class="rc-item">
        <span class="rc-label">Objectius Dia ${day.dayNumber} (${day.location})</span>
        <span class="rc-val">${fmt(m.targets.energyKcal, 0)} kcal · ${fmt(m.targets.proteinG, 1)} g Prot · ${fmt(m.targets.lipidsG, 1)} g Líp</span>
      </div>
      <div class="rc-item">
        <span class="rc-label">Aportat fins ara</span>
        <span class="rc-val">${fmt(m.totals.kcal, 0)} kcal (${fmt(m.totals.kcalAdequacyPct, 0)}%) · ${fmt(m.totals.proteinG, 1)} g Prot (${fmt(m.totals.proteinAdequacyPct, 0)}%)</span>
      </div>
      <div class="rc-item">
        <span class="rc-label">Dèficit pendent de cobrir</span>
        <span class="rc-val" style="color:${remKcal > 150 ? "#fde047" : "#86efac"};">
          ${remKcal > 0 || remProt > 0 ? `Falten ${fmt(remKcal, 0)} kcal i ${fmt(remProt, 1)} g Prot` : "✅ 100% Requeriments Coberts"}
        </span>
      </div>
    `;
  }

  // =========================================================================
  // RENDERITZACIÓ GENERAL (NOMÉS 1 PANTALLA VISIBLE A LA VEGADA)
  // =========================================================================
  function renderAll() {
    const patient = getActivePatient();
    const day = getActiveDay(patient);
    const m = computeMetrics(patient, day);

    // Flux progressiu estricte:
    const pBasic = Boolean(patient.name && patient.sex && (patient.age > 0));
    if (!pBasic) {
      day.currentScreen = 1;
    } else if (!patient.admissionCompleted) {
      if (day.currentScreen > 3) day.currentScreen = 2;
    } else if (!day.objectivesCompleted && day.currentScreen > 4) {
      day.currentScreen = 4;
    } else if (!day.currentScreen || day.currentScreen < 1 || day.currentScreen > 10) {
      day.currentScreen = 4;
    }

    renderTopContextBar(patient, day, m);
    renderWizardBanner(patient, day, m);
    renderScreenStepper(patient, day, m);
    updateLabChecklistBadge();

    // Mostrar només la pantalla actual (screen-1 .. screen-10)
    for (let i = 1; i <= 10; i++) {
      const el = document.getElementById(`screen-${i}`);
      if (el) el.classList.toggle("active-screen", day.currentScreen === i);
    }

    if (day.currentScreen === 1) renderScreen1Patient(patient, day, m);
    else if (day.currentScreen === 2) renderScreen2Admission(patient, day, m);
    else if (day.currentScreen === 3) renderScreen3Scales(patient, day, m);
    else if (day.currentScreen === 4) renderScreen4Objectives(patient, day, m);
    else if (day.currentScreen === 5) renderScreen5NonNutr(patient, day, m);
    else if (day.currentScreen === 6) renderScreen6Oral(patient, day, m);
    else if (day.currentScreen === 7) renderScreen7NE(patient, day, m);
    else if (day.currentScreen === 8) renderScreen8NP(patient, day, m);
    else if (day.currentScreen === 9) renderScreen9Monitoring(patient, day, m);
    else if (day.currentScreen === 10) renderScreen10Balance(patient, day, m);

    renderModals(patient, day);
  }

  function renderTopContextBar(patient, day, m) {
    const sel = document.getElementById("patient-select");
    if (sel) {
      sel.innerHTML = state.patients
        .map((p) => {
          const code = p.study?.record_id || p.studyCode || "";
          const prefix = code && !(p.name || "").includes(code) ? `[${code}] ` : "";
          const fStatus = getPatientFollowupStatus(p);
          const statusSuffix = fStatus.isExitus ? " · ⚫ Èxitus" : fStatus.isClosed ? " · 🏁 Finalitzat" : "";
          return `<option value="${p.id}" ${p.id === patient.id ? "selected" : ""}>${prefix}${p.name || "Nou Malalt"} (${p.admissionCompleted ? p.days.length + " dies" : "Valoració inicial"}${statusSuffix})</option>`;
        })
        .join("");
    }

    // Píndola de Valoració d'Ingrés Guardada
    const admBanner = document.getElementById("saved-admission-banner");
    if (admBanner) {
      if (patient.admissionCompleted) {
        admBanner.style.display = "block";
        admBanner.innerHTML = `
          <div class="saved-admission-pill">
            <span>✅ <strong>Ingrés guardat:</strong> ${patient.sex === "M" ? "Home" : "Dona"}, ${patient.age}a · ${patient.heightCm} cm · Pes Treball: <strong>${fmt(m.anthropometry.workWeight, 1)} kg</strong> (IMC ${fmt(m.anthropometry.bmi, 1)}) · <strong>NRS: ${m.nrs2002.total}/7</strong> · <strong>NUTRIC: ${m.nutricScore.total}/9</strong>${m.glim.glimEnabled ? ` · <strong>GLIM:</strong> ${m.glim.diagnosisLabel}` : ""}${m.ewgsop2.ewgsopEnabled ? ` · <strong>EWGSOP2:</strong> ${m.ewgsop2.shortLabel}` : ""}</span>
            <button type="button" class="btn btn-sm btn-outline" id="btn-edit-admission-top" style="padding:2px 8px; font-size:11px;">✏️ Editar</button>
          </div>
        `;
        document.getElementById("btn-edit-admission-top")?.addEventListener("click", () => {
          goToScreen(1);
        });
      } else {
        admBanner.style.display = "none";
      }
    }

    const timelineRow = document.getElementById("day-timeline-row");
    if (timelineRow) {
      timelineRow.style.display = patient.admissionCompleted ? "flex" : "none";
    }

    const chipsEl = document.getElementById("day-chips-container");
    if (chipsEl) {
      chipsEl.innerHTML = patient.days
        .map((d, idx) => {
          const isAct = idx === patient.activeDayIndex;
          const locDot = d.location === "UCI" ? "uci" : d.location === "PRE_UCI" ? "preuci" : "planta";
          const locLbl = d.location === "PRE_UCI" ? "Pre-UCI" : d.location;
          const retroTag = d.isRetrospective ? "⏪ " : "";
          return `
            <button type="button" class="day-chip ${isAct ? "active" : ""}" data-day-idx="${idx}">
              <span class="loc-dot ${locDot}"></span>
              ${retroTag}Dia ${d.dayNumber} · ${locLbl} (${d.date || ""})
            </button>
          `;
        })
        .join("");

      chipsEl.querySelectorAll(".day-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          patient.activeDayIndex = Number(btn.getAttribute("data-day-idx"));
          const targetDay = getActiveDay(patient);
          if (!targetDay.objectivesCompleted) targetDay.currentScreen = 4;
          saveState({ skipSync: true, skipTimestamp: true });
          renderAll();
        });
      });
    }
  }

  function renderScreenStepper(patient, day, m) {
    const bar = document.getElementById("screen-stepper-bar");
    if (!bar) return;

    const s1Done = Boolean(patient.name && patient.sex && (patient.age > 0));
    const s2Done = s1Done && Boolean(patient.admissionCompleted);
    const s3Done = s2Done;
    const s4Done = s2Done && Boolean(day.objectivesCompleted);

    const crumbs = [
      {
        num: 1,
        label: "1. Malalt",
        sub: s1Done ? (patient.name.length > 12 ? patient.name.slice(0, 10) + "…" : patient.name) : "Identificació",
        unlocked: true,
        done: s1Done
      },
      {
        num: 2,
        label: "2. Antropometria",
        sub: s2Done ? `${fmt(m.anthropometry.workWeight, 1)} kg` : "Talla/Pes",
        unlocked: s1Done,
        done: s2Done
      },
      {
        num: 3,
        label: "3. Escales Nutrició",
        sub: s2Done ? `NRS ${m.nrs2002.total} · NUTRIC ${m.nutricScore.total}` : "Cribratge",
        unlocked: s2Done,
        done: s2Done
      },
      {
        num: 4,
        label: `4. Objectius D${day.dayNumber}`,
        sub: s4Done ? `${fmt(m.targets.energyKcal, 0)} kcal` : "Obligatori",
        unlocked: s2Done,
        done: s4Done
      },
      {
        num: 5,
        label: "5. No Nutricionals",
        sub: m.nonNutr.kcal > 0 ? `${fmt(m.nonNutr.kcal, 0)} kcal` : "0 kcal",
        unlocked: s4Done,
        done: s4Done && (day.nonNutrEvaluated || m.nonNutr.kcal > 0)
      },
      {
        num: 6,
        label: "6. Via Oral",
        sub: day.oralActive ? `SÍ (${fmt(m.oralTray.kcal + m.supplements.kcal, 0)} kcal)` : day.oralEvaluated ? "NO" : "Valorar",
        unlocked: s4Done,
        done: day.oralEvaluated || day.oralActive
      },
      {
        num: 7,
        label: "7. Via Enteral",
        sub: day.neActive ? `SÍ (${fmt(m.ne.kcal, 0)} kcal)` : day.neEvaluated ? "NO" : "Valorar",
        unlocked: s4Done,
        done: day.neEvaluated || day.neActive
      },
      {
        num: 8,
        label: "8. Via Parenteral",
        sub: day.npActive ? `SÍ (${fmt(m.np.kcal, 0)} kcal)` : day.npEvaluated ? "NO" : "Valorar",
        unlocked: s4Done,
        done: day.npEvaluated || day.npActive
      },
      {
        num: 9,
        label: "9. Monitorització",
        sub: "GI · Metabòlica",
        unlocked: s4Done,
        done: Boolean(day.monitoringVisited)
      },
      {
        num: 10,
        label: "10. Balanç i HC",
        sub: s4Done ? `${fmt(m.totals.kcalAdequacyPct, 0)}% Kcal` : "Resum",
        unlocked: s4Done,
        done: day.currentScreen === 10
      }
    ];

    bar.innerHTML = crumbs
      .map(
        (c) => `
        <div class="step-Crumb ${c.unlocked ? "unlocked" : ""} ${day.currentScreen === c.num ? "current" : ""} ${c.done && day.currentScreen !== c.num ? "done" : ""}" data-screen-nav="${c.num}">
          <div class="crumb-dot">${c.done && day.currentScreen !== c.num ? "✓" : c.num}</div>
          <div style="line-height:1.2; overflow:hidden;">
            <div style="white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${c.label}</div>
            <div style="font-size:10px; font-weight:500; color:var(--text-muted);">${c.sub}</div>
          </div>
        </div>
      `
      )
      .join("");

    bar.querySelectorAll(".step-Crumb").forEach((el) => {
      el.addEventListener("click", () => {
        const target = Number(el.getAttribute("data-screen-nav"));
        goToScreen(target);
      });
    });

    // Desplaçament automàtic horitzontal a la pestanya activa dins de la barra (sense moure mai la finestra del navegador)
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        const cur = bar.querySelector(".step-Crumb.current");
        if (cur && typeof bar.scrollTo === "function") {
          const targetLeft = cur.offsetLeft - (bar.clientWidth / 2) + (cur.clientWidth / 2);
          bar.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
        }
      });
    }
  }

  // =========================================================================
  // PANTALLA 1: INTRODUCCIÓ D'UN MALALT
  // =========================================================================
  const ANTECEDENT_LABELS = {
    diabetes: "🍬 Diabetis Mellitus / Hiperglicèmia",
    obesity: "⚖️ Obesitat (IMC ≥ 30)",
    cancer: "🎗️ Càncer actiu / Neoplàsia",
    dysphagia: "🥤 Disfàgia prèvia",
    ckd: "🫘 Malaltia renal crònica (3-5)",
    liver: "🫀 Hepatopatia / Cirrosi",
    copd: "🫁 MPOC / Resp. crònica",
    hf: "❤️ Insuficiència cardíaca",
    immuno: "🛡️ Immunosupressió",
    malnutrition: "📉 Desnutrició prèvia",
    none: "✅ Cap antecedent rellevant"
  };

  function syncAntecedentsFlags(patient) {
    if (!Array.isArray(patient.antecedents)) {
      patient.antecedents = [];
      if (patient.diabetes) patient.antecedents.push("diabetes");
      if (patient.dysphagia) patient.antecedents.push("dysphagia");
    }
    patient.diabetes = patient.antecedents.includes("diabetes");
    patient.dysphagia = patient.antecedents.includes("dysphagia");
  }

  function renderScreen1Patient(patient, day, m) {
    syncAntecedentsFlags(patient);
    setVal("inp-patient-name", patient.name || "");
    setVal("inp-patient-nhc", patient.nhc || "");
    setVal("inp-patient-sex", patient.sex || "");
    setVal("inp-patient-age", patient.age || "");
    setVal("inp-patient-followup-status", getPatientFollowupStatus(patient).code);
    setVal("inp-patient-initial-loc", day.location || "UCI");
    setVal("inp-patient-diabetes", patient.diabetes ? "true" : "false");
    setVal("inp-patient-dysphagia", patient.dysphagia ? "true" : "false");

    document.querySelectorAll('[data-sync-select="inp-patient-sex"]').forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-val") === patient.sex);
    });
    document.querySelectorAll('[data-sync-select="inp-patient-initial-loc"]').forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-val") === (day.location || "UCI"));
    });

    const chipsBox = document.getElementById("antecedents-chips-container");
    if (chipsBox) {
      if (!patient.antecedents.length) {
        chipsBox.innerHTML = `<span style="font-size:12px; color:var(--text-light);">Cap antecedent seleccionat.</span>`;
      } else {
        chipsBox.innerHTML = patient.antecedents
          .map(
            (key) => `
            <span class="antecedent-chip">
              ${ANTECEDENT_LABELS[key] || key}
              <button type="button" data-remove-antecedent="${key}" title="Eliminar">✕</button>
            </span>
          `
          )
          .join("");
        chipsBox.querySelectorAll("[data-remove-antecedent]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const k = btn.getAttribute("data-remove-antecedent");
            patient.antecedents = patient.antecedents.filter((x) => x !== k);
            syncAntecedentsFlags(patient);
            delete patient._manualNutricComorb;
            saveState();
            renderAll();
          });
        });
      }
    }
  }

  // =========================================================================
  // PANTALLA 2: VALORACIÓ NUTRICIONAL A L'INGRÉS
  // =========================================================================
  function renderScreen2Admission(patient, day, m) {
    setVal("inp-patient-height", patient.heightCm || "");
    setVal("inp-admission-weight", patient.admissionWeightKg || "");
    setVal("inp-habitual-weight", patient.habitualWeightKg || "");
    setVal("inp-phosphate", patient.admissionPhosphateMgDl ?? 2.8);

    const anthroBox = document.getElementById("anthro-results-box");
    if (anthroBox) {
      anthroBox.innerHTML = `
        <div class="calc-stat-box highlight">
          <div class="stat-title">⚖️ PES DE TREBALL</div>
          <div class="stat-num">${fmt(m.anthropometry.workWeight, 1)} kg</div>
          <div class="stat-formula">${m.anthropometry.isObeseAdjusted ? "Pes Ajustat (IMC > 30)" : "Pes a l'ingrés (IMC ≤ 30)"}</div>
        </div>
        <div class="calc-stat-box">
          <div class="stat-title">IMC</div>
          <div class="stat-num">${fmt(m.anthropometry.bmi, 1)} kg/m²</div>
          <div class="stat-formula">${m.anthropometry.bmi > 30 ? "Obesitat (>30)" : m.anthropometry.bmi < 18.5 ? "Baix pes (<18.5)" : "Normal (18.5-30)"}</div>
        </div>
        <div class="calc-stat-box">
          <div class="stat-title">PES IDEAL</div>
          <div class="stat-num">${fmt(m.anthropometry.idealWeight, 1)} kg</div>
          <div class="stat-formula">Devine (${patient.sex === "M" ? "H" : "D"})</div>
        </div>
        <div class="calc-stat-box">
          <div class="stat-title">VARIACIÓ PES</div>
          <div class="stat-num" style="color:${m.anthropometry.weightLossPct > 10 ? "var(--danger)" : "var(--text)"}">
            ${m.anthropometry.weightChangeKg < 0 ? `-${fmt(m.anthropometry.weightLossPct, 1)}%` : m.anthropometry.weightChangeKg > 0 ? `+${fmt(m.anthropometry.weightGainPct, 1)}%` : "0%"}
          </div>
          <div class="stat-formula">${fmt(m.anthropometry.weightChangeKg, 1)} kg vs habitual</div>
        </div>
      `;
    }

    const riskBox = document.getElementById("admission-risk-alert");
    if (riskBox) {
      if (m.refeedingRisk) {
        riskBox.innerHTML = `
          <div class="alert-box alert-danger">
            <strong>🚨 Risc de Síndrome de Realimentació</strong> · Pautar Tiamina 300 mg IV i inici progressiu (10-15 kcal/kg).
          </div>
        `;
      } else {
        riskBox.innerHTML = "";
      }
    }
  }

  // =========================================================================
  // PANTALLA 3: ESCALES DE RISC NUTRICIONAL I GLIM
  // =========================================================================
  function renderScreen3Scales(patient, day, m) {
    // --- 0. INDICADOR DE BOLCAT AUTOMÀTIC ---
    const anyManual =
      patient._manualNrsNutr ||
      patient._manualNrsDis ||
      patient._manualNutricComorb ||
      patient._manualGlimWeight ||
      patient._manualGlimBmi ||
      patient._manualGlimAcute;
    const autoBadge = document.getElementById("badge-auto-sync-status");
    if (autoBadge) {
      autoBadge.className = `badge ${anyManual ? "badge-warning" : "badge-info"}`;
      autoBadge.style.cursor = "pointer";
      autoBadge.textContent = anyManual ? "🔄 Restaurar auto" : "⚡ Bolcat automàtic";
    }

    const nrsNutrInfo = document.getElementById("auto-info-nrs-nutr");
    if (nrsNutrInfo) {
      if (patient._manualNrsNutr) {
        nrsNutrInfo.textContent = "✏️ Manual";
      } else if (m.anthropometry.bmi > 0) {
        nrsNutrInfo.textContent = `⚡ Auto (IMC ${fmt(m.anthropometry.bmi, 1)} · -${fmt(m.anthropometry.weightLossPct, 1)}%)`;
      } else {
        nrsNutrInfo.textContent = "⚡ Auto";
      }
    }

    const nrsDisInfo = document.getElementById("auto-info-nrs-dis");
    if (nrsDisInfo) {
      nrsDisInfo.textContent = patient._manualNrsDis
        ? "✏️ Manual"
        : `⚡ Auto (${day.location === "UCI" ? "UCI = 3 pts" : "Planta = 1 pt"})`;
    }

    // --- 1. RENDER NRS-2002 ---
    setVal("sel-nrs-nutritional", patient.nrsNutritionalScore ?? 0);
    setVal("sel-nrs-disease", patient.nrsDiseaseScore ?? (day.location === "UCI" ? 3 : 1));
    const nrsAgeEl = document.getElementById("row-nrs-age-info");
    if (nrsAgeEl) {
      nrsAgeEl.innerHTML = (patient.age >= 70)
        ? `⚡ Edat: <strong>${patient.age} a</strong> → <strong>+1 pt</strong> (≥ 70a)`
        : `⚡ Edat: <strong>${patient.age || 0} a</strong> → <strong>+0 pts</strong> (&lt; 70a)`;
    }

    const nrsBox = document.getElementById("nrs-result-box");
    if (nrsBox) {
      nrsBox.className = `score-result-banner ${m.nrs2002.isHighRisk ? "high-risk" : "low-risk"}`;
      nrsBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <strong>NRS-2002: ${m.nrs2002.total} / 7</strong>
          <span class="badge ${m.nrs2002.isHighRisk ? "badge-danger" : "badge-success"}">${m.nrs2002.isHighRisk ? "⚠️ Risc Alt (≥ 3)" : "✅ Risc Baix (< 3)"}</span>
        </div>
      `;
    }
    const nrsBadgeQuick = document.getElementById("badge-nrs-quick");
    if (nrsBadgeQuick) {
      nrsBadgeQuick.className = `badge ${m.nrs2002.isHighRisk ? "badge-danger" : "badge-success"}`;
      nrsBadgeQuick.textContent = `${m.nrs2002.total}/7`;
    }

    // --- 2. RENDER NUTRIC SCORE ---
    const nutricAgeEl = document.getElementById("row-nutric-age-info");
    if (nutricAgeEl) {
      const pAge = Number(patient.age) || 0;
      nutricAgeEl.innerHTML = `Edat: <strong>${pAge} a</strong> → <strong>+${m.nutricScore.agePoints} pts</strong>`;
    }
    setVal("sel-nutric-apache", patient.nutricApache ?? 1);
    setVal("sel-nutric-sofa", patient.nutricSofa ?? 1);
    setVal("sel-nutric-comorb", patient.nutricComorbidities ?? (patient.diabetes ? 1 : 0));
    setVal("sel-nutric-preicu", patient.nutricPreIcuDays ?? 0);

    const nutricBox = document.getElementById("nutric-result-box");
    if (nutricBox) {
      nutricBox.className = `score-result-banner ${m.nutricScore.isHighRisk ? "high-risk" : "low-risk"}`;
      nutricBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <strong>mNUTRIC: ${m.nutricScore.total} / 9</strong>
          <span class="badge ${m.nutricScore.isHighRisk ? "badge-danger" : "badge-success"}">${m.nutricScore.isHighRisk ? "⚠️ Risc Alt (≥ 5)" : "✅ Risc Baix (0-4)"}</span>
        </div>
      `;
    }
    const nutricBadgeQuick = document.getElementById("badge-nutric-quick");
    if (nutricBadgeQuick) {
      nutricBadgeQuick.className = `badge ${m.nutricScore.isHighRisk ? "badge-danger" : "badge-success"}`;
      nutricBadgeQuick.textContent = `${m.nutricScore.total}/9`;
    }

    // --- 3. RENDER CRITERIS GLIM ---
    const chkGlim = document.getElementById("chk-enable-glim");
    if (chkGlim) chkGlim.checked = Boolean(patient.glimEnabled);

    const glimWrapper = document.getElementById("glim-body-wrapper");
    if (glimWrapper) glimWrapper.style.display = patient.glimEnabled ? "block" : "none";

    const hintWeight = document.getElementById("hint-glim-weight");
    if (hintWeight) {
      hintWeight.textContent = m.anthropometry.weightLossPct > 0
        ? `Pèrdua: -${fmt(m.anthropometry.weightLossPct, 1)}%`
        : "Sense pèrdua de pes";
    }

    const hintBmi = document.getElementById("hint-glim-bmi");
    if (hintBmi) {
      hintBmi.textContent = `IMC: ${fmt(m.anthropometry.bmi, 1)} kg/m²`;
    }

    setVal("sel-glim-pheno-weight", patient.glimPhenoWeightLoss || "none");
    setVal("sel-glim-pheno-bmi", patient.glimPhenoBmi || "none");
    setVal("sel-glim-pheno-muscle", patient.glimPhenoMuscle || "none");

    const setChecked = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };
    setChecked("chk-glim-etio-intake", patient.glimEtioIntake);
    setChecked("chk-glim-etio-gastro", patient.glimEtioGastro);
    setChecked("chk-glim-etio-acute", patient.glimEtioAcuteInflammation);
    setChecked("chk-glim-etio-chronic", patient.glimEtioChronicInflammation);

    const glimBox = document.getElementById("glim-result-box");
    if (glimBox) {
      glimBox.className = `score-result-banner ${m.glim.badgeClass === "badge-danger" ? "high-risk" : m.glim.badgeClass === "badge-warning" ? "moderate-risk" : "low-risk"}`;
      glimBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong>GLIM: ${m.glim.diagnosisLabel}</strong>
          <span class="badge ${m.glim.badgeClass}">
            ${m.glim.diagnosis === "severe" ? "Estadi 2 (Greu)" : m.glim.diagnosis === "moderate" ? "Estadi 1 (Moderada)" : "No compleix"}
          </span>
        </div>
      `;
    }

    // --- 4. RENDER SARCOPÈNIA (EWGSOP2) ---
    const ew = m.ewgsop2;
    const chkEwgsop = document.getElementById("chk-enable-ewgsop");
    if (chkEwgsop) chkEwgsop.checked = Boolean(patient.ewgsopEnabled);

    const ewWrapper = document.getElementById("ewgsop-body-wrapper");
    if (ewWrapper) ewWrapper.style.display = patient.ewgsopEnabled ? "block" : "none";

    const ewQuickBadge = document.getElementById("badge-ewgsop-quick");
    if (ewQuickBadge) {
      if (patient.ewgsopEnabled) {
        ewQuickBadge.className = `badge ${ew.badgeClass}`;
        ewQuickBadge.textContent = ew.shortLabel;
      } else {
        ewQuickBadge.className = "badge badge-info";
        ewQuickBadge.textContent = "F-A-C-S";
      }
    }

    setVal("sel-sarcf-strength", patient.sarcfStrength ?? 0);
    setVal("sel-sarcf-walking", patient.sarcfWalking ?? 0);
    setVal("sel-sarcf-chair", patient.sarcfChair ?? 0);
    setVal("sel-sarcf-stairs", patient.sarcfStairs ?? 0);
    setVal("sel-sarcf-falls", patient.sarcfFalls ?? 0);
    setChecked("chk-ewgsop-clinical-suspicion", patient.ewgsopClinicalSuspicion);

    const sarcfBadge = document.getElementById("badge-sarcf-score");
    if (sarcfBadge) {
      sarcfBadge.className = `badge ${ew.findPositive ? "badge-danger" : "badge-success"}`;
      sarcfBadge.textContent = `SARC-F: ${ew.sarcfTotal}/10`;
    }

    const hintStrength = document.getElementById("hint-ewgsop-strength-cutoffs");
    if (hintStrength) {
      hintStrength.textContent = `Tall (${patient.sex === "M" ? "H" : "D"}): < ${ew.handgripCutoff} kg · Cadira > 15 s`;
    }

    const hintMass = document.getElementById("hint-ewgsop-mass-cutoffs");
    if (hintMass) {
      hintMass.textContent = `Tall (${patient.sex === "M" ? "H" : "D"}): ASMI < ${fmt(ew.asmiCutoff, 1)} · Panxell < 31 cm`;
    }

    setVal("inp-ewgsop-handgrip", patient.ewgsopHandgripKg ?? "");
    setVal("inp-ewgsop-chair-sec", patient.ewgsopChairSec ?? "");
    setVal("sel-ewgsop-strength-status", patient.ewgsopStrengthStatus || "auto");

    setVal("inp-ewgsop-calf-cm", patient.ewgsopCalfCm ?? "");
    setVal("inp-ewgsop-asmi", patient.ewgsopAsmi ?? "");
    setVal("sel-ewgsop-mass-status", patient.ewgsopMassStatus || "auto");

    setVal("inp-ewgsop-gait", patient.ewgsopGaitSpeed ?? "");
    setVal("inp-ewgsop-sppb", patient.ewgsopSppb ?? "");
    setVal("sel-ewgsop-perf-status", patient.ewgsopPerfStatus || "auto");

    const ewBox = document.getElementById("ewgsop-result-box");
    if (ewBox) {
      const boxTone = ew.badgeClass === "badge-danger" ? "high-risk" : ew.badgeClass === "badge-warning" ? "moderate-risk" : "low-risk";
      ewBox.className = `score-result-banner ${boxTone}`;

      const needsGlimSync = ew.lowMass && (!patient.glimEnabled || patient.glimPhenoMuscle === "none");
      const syncBtnHtml = needsGlimSync
        ? `<button type="button" class="btn btn-sm btn-outline" id="btn-sync-ewgsop-to-glim" style="background:#fff; margin-top:6px;">
             🔗 Sincronitzar baixa massa muscular amb GLIM
           </button>`
        : "";

      ewBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong>EWGSOP2: ${ew.diagnosisLabel}</strong>
          <span class="badge ${ew.badgeClass}">${ew.shortLabel}</span>
        </div>
        ${syncBtnHtml}
      `;

      document.getElementById("btn-sync-ewgsop-to-glim")?.addEventListener("click", () => {
        patient.glimEnabled = true;
        patient.glimPhenoMuscle = ew.diagnosis === "severe_sarcopenia" ? "severe" : "moderate";
        saveState();
        renderAll();
      });
    }

    const cciCfsEl = document.getElementById("charlson-cfs-scales-container");
    if (cciCfsEl) {
      renderCharlsonCfsWidget(cciCfsEl, patient);
    }
  }

  // =========================================================================
  // PANTALLA 4: OBJECTIUS NUTRICIONALS DEL DIA
  // =========================================================================
  function renderScreen4Objectives(patient, day, m) {
    const locTitle = day.location === "PRE_UCI" ? "Pre-UCI" : day.location;
    const titleEl = document.getElementById("screen-4-title");
    if (titleEl) titleEl.textContent = `🎯 Objectius · Dia ${day.dayNumber} (${locTitle})`;

    setVal("inp-day-location", day.location);
    setVal("inp-day-clinical-phase", day.clinicalPhase || "aguda");
    setVal("inp-day-phase", day.phaseLabel || "");
    setVal("inp-day-date", day.date || "");
    setVal("inp-actual-weight", day.actualWeightKg);
    setVal("inp-energy-method", day.energyMethod || "weight");
    setVal("inp-kcal-kg-target", day.kcalPerKgTarget);
    setVal("inp-ic-kcal", day.icMeasuredKcal);
    setVal("inp-ic-pct", day.icPercentTarget);
    setVal("inp-prot-kg-target", day.proteinPerKgTarget);
    setVal("inp-lip-kg-target", day.lipidsPerKgTarget);

    const isIC = day.energyMethod === "ic";
    document.getElementById("weight-kcal-group").style.display = isIC ? "none" : "flex";
    document.getElementById("ic-kcal-group").style.display = isIC ? "flex" : "none";
    document.getElementById("ic-pct-group").style.display = isIC ? "flex" : "none";

    setVal("disp-work-weight-day", fmt(m.anthropometry.workWeight, 1));
    const wwTag = document.getElementById("disp-work-weight-tag");
    if (wwTag) {
      wwTag.textContent = m.anthropometry.keptAdmissionWeight
        ? "kg (Ingrés mantingut)"
        : m.anthropometry.isObeseAdjusted
        ? "kg (Ajustat)"
        : "kg";
    }

    // Rang de seguretat dels 4 requadres (Verd = dins de rang segur · Vermell = excedit)
    // En risc de refeeding, el límit de 15 kcal/kg s'aplica només al dia d'ingrés (Dia 1);
    // en dies posteriors, superar 15 kcal/kg ja surt en verd dins del rang estàndard.
    const kcalKg = Number(day.kcalPerKgTarget) || 0;
    const protKg = Number(day.proteinPerKgTarget) || 0;
    const lipKg = Number(day.lipidsPerKgTarget) || 0;
    const dayIdx = (patient.days || []).indexOf(day);
    const isAdmissionDay = dayIdx <= 0 && Number(day.dayNumber) <= 1;
    const maxKcalKgSafe =
      m.refeedingRisk && isAdmissionDay
        ? 15
        : day.location === "UCI" && day.clinicalPhase === "aguda"
        ? 25
        : 35;
    const energySafe = isIC ? Number(day.icPercentTarget) <= 110 : kcalKg >= 10 && kcalKg <= maxKcalKgSafe;
    const protSafe = protKg >= 0.8 && protKg <= 2.0;
    const lipSafe = lipKg > 0 && lipKg <= 1.5;
    const glucSafe = m.totals.glucoseOxidationRateMgKgMin <= 5 && m.totals.carbsG <= m.targets.maxSafeGlucoseG + 0.1;

    const targetsBox = document.getElementById("targets-calculated-summary");
    if (targetsBox) {
      targetsBox.innerHTML = `
        <div class="calc-results-grid">
          <div class="calc-stat-box ${energySafe ? "safe-ok" : "safe-danger"}">
            <div class="stat-title">${energySafe ? "✅" : "⚠️"} OBJECTIU ENERGIA</div>
            <div class="stat-num">${fmt(m.targets.energyKcal, 0)} kcal</div>
            <div class="stat-formula">${isIC ? `${day.icPercentTarget}% CI (≤110%)` : `${day.kcalPerKgTarget} kcal/kg (rang 10–${maxKcalKgSafe})`}</div>
          </div>
          <div class="calc-stat-box ${protSafe ? "safe-ok" : "safe-danger"}">
            <div class="stat-title">${protSafe ? "✅" : "⚠️"} OBJECTIU PROTEÏNES</div>
            <div class="stat-num">${fmt(m.targets.proteinG, 1)} g</div>
            <div class="stat-formula">${day.proteinPerKgTarget} g/kg (rang 0,8–2,0) · ${fmt(m.targets.proteinG / 6.25, 1)} g N</div>
          </div>
          <div class="calc-stat-box ${lipSafe ? "safe-ok" : "safe-danger"}">
            <div class="stat-title">${lipSafe ? "✅" : "⚠️"} LÍPIDS MÀX.</div>
            <div class="stat-num">${fmt(m.targets.lipidsG, 1)} g</div>
            <div class="stat-formula">${day.lipidsPerKgTarget} g/kg (segur ≤ 1,5 g/kg)</div>
          </div>
          <div class="calc-stat-box ${glucSafe ? "safe-ok" : "safe-danger"}">
            <div class="stat-title">${glucSafe ? "✅" : "⚠️"} GLUCOSA MÀX.</div>
            <div class="stat-num">${fmt(m.targets.maxSafeGlucoseG, 0)} g</div>
            <div class="stat-formula">${glucSafe ? "Dins rang (≤ 5 mg/kg/min)" : `EXCEDEIX: ${fmt(m.totals.glucoseOxidationRateMgKgMin, 2)} mg/kg/min`}</div>
          </div>
        </div>
      `;
    }
  }

  // =========================================================================
  // PANTALLA 4: APORTS CALÒRICS NO NUTRICIONALS (ml/h × hores ↔ ml/24h)
  // =========================================================================
  const NON_NUTR_DRUGS = [
    { key: "sg", rate: "sgRateMlH", hours: "sgHours", vol: "sgVolumeMl" },
    { key: "propofol", rate: "propofolRateMlH", hours: "propofolHours", vol: "propofolVolumeMl" },
    { key: "citrate", rate: "citrateRateMlH", hours: "citrateHours", vol: "citrateVolumeMl" },
    { key: "clevidipine", rate: "clevidipineRateMlH", hours: "clevidipineHours", vol: "clevidipineVolumeMl" }
  ];

  function renderScreen5NonNutr(patient, day, m) {
    const isPlanta = day.location === "PLANTA" || day.location === "PRE_UCI";
    const titleEl = document.getElementById("screen-5-title");
    if (titleEl) {
      titleEl.textContent = isPlanta
        ? "💧 Sèrum Glucosat i Lactulosa (Planta)"
        : "💉 Calòrics No Nutricionals";
    }
    document.querySelectorAll(".uci-only-nonnutr").forEach((tr) => {
      tr.style.display = isPlanta ? "none" : "";
    });

    const cb = document.getElementById("context-banner-screen-5");
    if (cb) cb.innerHTML = buildContextBannerHtml(day, m);

    setVal("inp-sg-conc", String(day.sgConcentration));
    setVal("inp-propofol-conc", String(day.propofolConcentration || 0.1));
    NON_NUTR_DRUGS.forEach((dr) => {
      setVal(`inp-${dr.key}-rate`, day[dr.rate] ? Math.round(day[dr.rate] * 100) / 100 : "");
      setVal(`inp-${dr.key}-hours`, day[dr.hours] || 24);
      setVal(`inp-${dr.key}-vol`, day[dr.vol] ? Math.round(day[dr.vol] * 10) / 10 : "");
    });
    setVal("inp-lactulose-units", day.lactuloseUnits || "");

    const sgVol = Number(day.sgVolumeMl) || 0;
    const sgG = (Number(day.sgConcentration) || 0.05) * sgVol;
    const propVol = Number(day.propofolVolumeMl) || 0;
    const citVol = Number(day.citrateVolumeMl) || 0;
    const clevVol = Number(day.clevidipineVolumeMl) || 0;
    const lacU = Number(day.lactuloseUnits) || 0;
    const setHtml = (id, html) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    };
    setHtml("cell-sg-macro", `${fmt(sgG, 1)} g glucosa`);
    setHtml("cell-sg-kcal", `<strong>${fmt(sgG * 4, 0)} kcal</strong>`);
    setHtml("cell-propofol-macro", `${fmt(propVol * 0.1, 1)} g lípids`);
    setHtml("cell-propofol-kcal", `<strong>${fmt(propVol * 1.1, 0)} kcal</strong>`);
    setHtml("cell-citrate-macro", "Citrat");
    setHtml("cell-citrate-kcal", `<strong>${fmt((citVol * 12) / 100, 0)} kcal</strong>`);
    setHtml("cell-clevidipine-macro", `${fmt(clevVol * 0.2, 1)} g lípids`);
    setHtml("cell-clevidipine-kcal", `<strong>${fmt(clevVol * 2, 0)} kcal</strong>`);
    setHtml("cell-lactulose-macro", `${fmt(lacU * 10, 1)} g glucosa`);
    setHtml("cell-lactulose-kcal", `<strong>${fmt(lacU * 40, 0)} kcal</strong>`);
    setHtml("cell-nonnutr-total-vol", `${fmt(m.nonNutr.volumeMl, 0)} ml`);
    setHtml(
      "cell-nonnutr-total-macro",
      isPlanta
        ? `${fmt(m.nonNutr.carbsG, 1)}g gluc`
        : `${fmt(m.nonNutr.carbsG, 1)}g gluc · ${fmt(m.nonNutr.lipidsG, 1)}g líp`
    );
    setHtml("cell-nonnutr-total-kcal", `${fmt(m.nonNutr.kcal, 0)} kcal`);
  }

  // =========================================================================
  // AGENT IA ANALITZADOR VISUAL D'INGESTA PER FOTOS (ABANS vs DESPRÉS)
  // =========================================================================
  const GEMINI_KEY_STORAGE = "nutrihumt_gemini_api_key";

  function getGeminiApiKey() {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    } catch (e) {
      return "";
    }
  }

  function setGeminiApiKey(key) {
    try {
      if (key && key.trim()) {
        localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
      } else {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
    } catch (e) {}
  }

  // Motor de Visió per Computador Local (100% Offline, basat en segmentació cromàtica + textura Sobel)
  function extractDishMetricsFromDataUrl(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const S = 120;
        const canvas = document.createElement("canvas");
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, S, S);
        const data = ctx.getImageData(0, 0, S, S).data;

        // 1. Estimar el color base del plat/safata a l'anell perifèric (r entre 0.36 i 0.46)
        let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;
        const cx = S / 2, cy = S / 2;
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            const dx = (x - cx) / S;
            const dy = (y - cy) / S;
            const r = Math.sqrt(dx * dx + dy * dy);
            if (r >= 0.35 && r <= 0.45) {
              const i = (y * S + x) * 4;
              bgR += data[i];
              bgG += data[i + 1];
              bgB += data[i + 2];
              bgCount++;
            }
          }
        }
        if (bgCount > 0) {
          bgR /= bgCount;
          bgG /= bgCount;
          bgB /= bgCount;
        } else {
          bgR = 230; bgG = 230; bgB = 230;
        }

        // 2. Analitzar la regió central del plat (r <= 0.38): saturació, distància al fons i textura local
        let foodScore = 0;
        let proteinSignal = 0;
        let lipidSignal = 0;
        let carbSignal = 0;
        let roiPixels = 0;

        for (let y = 2; y < S - 2; y++) {
          for (let x = 2; x < S - 2; x++) {
            const dx = (x - cx) / S;
            const dy = (y - cy) / S;
            const r = Math.sqrt(dx * dx + dy * dy);
            if (r > 0.38) continue;
            roiPixels++;

            const i = (y * S + x) * 4;
            const R = data[i], G = data[i + 1], B = data[i + 2];

            // Distància cromàtica respecte el plat buit
            const distBg = Math.sqrt((R - bgR) ** 2 + (G - bgG) ** 2 + (B - bgB) ** 2) / 255;

            // Saturació HSV
            const maxC = Math.max(R, G, B) / 255;
            const minC = Math.min(R, G, B) / 255;
            const sat = maxC > 0.05 ? (maxC - minC) / maxC : 0;

            // Gradient local (textura d'aliment fins i tot en aliments clars com peix, arròs, pa o pollastre)
            const iRight = (y * S + (x + 1)) * 4;
            const iDown = ((y + 1) * S + x) * 4;
            const lum = (R + G + B) / (3 * 255);
            const lumR = (data[iRight] + data[iRight + 1] + data[iRight + 2]) / (3 * 255);
            const lumD = (data[iDown] + data[iDown + 1] + data[iDown + 2]) / (3 * 255);
            const edge = Math.min(1, (Math.abs(lum - lumR) + Math.abs(lum - lumD)) * 3.5);

            // Índex combinat de presència d'aliment en aquest píxel
            const pixelFood = Math.min(1, sat * 1.45 + distBg * 1.15 + edge * 0.65);
            if (pixelFood > 0.22) {
              foodScore += pixelFood;

              // Sub-senyals d'estimació de macronutrients segons to i textura
              const warmth = Math.max(0, (R - B) / 255);
              const redness = Math.max(0, (R - G * 0.85) / 255);
              const yellowness = Math.max(0, ((R + G) / 2 - B) / 255);

              proteinSignal += pixelFood * (0.5 + redness * 1.3 + edge * 0.6);
              lipidSignal += pixelFood * (0.5 + yellowness * 1.2 + sat * 0.5);
              carbSignal += pixelFood * (0.5 + warmth * 0.8 + (1 - sat) * 0.5);
            }
          }
        }

        const norm = roiPixels || 1;
        resolve({
          foodDensity: foodScore / norm,
          proteinDensity: proteinSignal / norm,
          lipidDensity: lipidSignal / norm,
          carbDensity: carbSignal / norm
        });
      };
      img.onerror = () => resolve({ foodDensity: 0.3, proteinDensity: 0.2, lipidDensity: 0.2, carbDensity: 0.2 });
      img.src = dataUrl;
    });
  }

  async function callGeminiVisionMealAgent(apiKey, photoBefore, photoAfter, meal, diet) {
    const cleanBase64 = (dUrl) => (dUrl.includes(",") ? dUrl.split(",")[1] : dUrl);
    const baseKcal = Math.round((diet ? diet.kcal : 1800) * meal.weight);
    const baseProt = Math.round((diet ? diet.protein : 80) * meal.weight * 10) / 10;
    const baseLip = Math.round((diet ? diet.lipids : 60) * meal.weight * 10) / 10;
    const baseCarbs = Math.round((diet ? diet.carbs : 200) * meal.weight * 10) / 10;

    const promptText = `Ets un Agent Clínic de Nutrició Hospitalària. Analitza aquestes 2 fotos d'un àpat hospitalari (${meal.label}):
- Imatge 1: Foto ABANS de menjar (100% de l'àpat servit).
- Imatge 2: Foto DESPRÉS de menjar (restes a la safata/plat).
Dieta pautada: "${diet ? diet.name : "Dieta Hospitalària"}" (${diet ? diet.menu : ""}).
El 100% d'aquest àpat aporta: ${baseKcal} kcal, ${baseProt} g proteïnes, ${baseLip} g lípids, ${baseCarbs} g hidrats.
Calcula quin percentatge ha menjat realment el malalt comparant l'abans i el després, i estima els factors de consum de proteïnes, lípids i hidrats (entre 0.7 i 1.3 sobre el % general segons si ha menjat més el segon plat proteic o el primer/guarnició).
Respon ÚNICAMENT amb un objecte JSON vàlid amb aquest format exacte:
{"eatenPct": 0.75, "proteinFactor": 1.0, "lipidFactor": 1.0, "carbFactor": 1.0, "summary": "Breu explicació en català (màx 12 paraules) del que ha menjat"}`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: promptText },
                { inline_data: { mime_type: "image/jpeg", data: cleanBase64(photoBefore) } },
                { inline_data: { mime_type: "image/jpeg", data: cleanBase64(photoAfter) } }
              ]
            }
          ],
          generationConfig: { temperature: 0.1 }
        })
      }
    );
    if (!resp.ok) throw new Error("Gemini API error");
    const json = await resp.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON");
    const parsed = JSON.parse(match[0]);
    const eatenPct = Math.max(0, Math.min(1, Number(parsed.eatenPct) || 0.5));
    return {
      mode: "Gemini Vision IA",
      eatenPct: Math.round(eatenPct * 100) / 100,
      proteinFactor: Math.max(0.65, Math.min(1.35, Number(parsed.proteinFactor) || 1)),
      lipidFactor: Math.max(0.65, Math.min(1.35, Number(parsed.lipidFactor) || 1)),
      carbFactor: Math.max(0.65, Math.min(1.35, Number(parsed.carbFactor) || 1)),
      summary: parsed.summary || `Detecció IA: ${Math.round(eatenPct * 100)}% de l'àpat ingerit.`
    };
  }

  async function analyzeMealPhotosAgent(day, mealKey) {
    const mData = day.meals && day.meals[mealKey];
    if (!mData || !mData.photoBefore || !mData.photoAfter) return;

    const diet = window.HUMT_DATA.hospitalDiets.find((d) => d.name === day.oralDietName) || window.HUMT_DATA.hospitalDiets[0];
    const mealWeights = { breakfast: 0.2, lunch: 0.4, snack: 0.1, dinner: 0.3 };
    const mealLabels = {
      breakfast: "Esmorzar (20%)",
      lunch: "Dinar (40%)",
      snack: "Berenar (10%)",
      dinner: "Sopar (30%)"
    };
    const mealInfo = { key: mealKey, weight: mealWeights[mealKey] || 0.25, label: mealLabels[mealKey] || mealKey };

    mData.aiAnalyzing = true;
    renderAll();

    let result = null;
    const apiKey = getGeminiApiKey();

    // 1. Si hi ha clau Gemini configurada i connexió, intenta usar Gemini Vision IA
    if (apiKey && navigator.onLine) {
      try {
        result = await callGeminiVisionMealAgent(apiKey, mData.photoBefore, mData.photoAfter, mealInfo, diet);
      } catch (e) {
        result = null;
      }
    }

    // 2. Motor de Visió per Computador Local (100% Offline, sincronitzat amb l'Entrenador NutriVision)
    if (!result) {
      let cal = { scaleFactor: 1.0, offsetBias: 0.0, emptyPlateFloorRatio: 0.18, proteinBias: 1.0, lipidBias: 1.0 };
      try {
        const rawCal = localStorage.getItem("nutrihumt_vision_calibration_v1");
        if (rawCal) {
          const parsedCal = JSON.parse(rawCal);
          cal.scaleFactor = Number(parsedCal.scaleFactor) || 1.0;
          cal.offsetBias = Number(parsedCal.offsetBias) || 0.0;
          cal.emptyPlateFloorRatio = Number(parsedCal.emptyPlateFloorRatio) || 0.18;
          cal.proteinBias = Number(parsedCal.proteinBias) || 1.0;
          cal.lipidBias = Number(parsedCal.lipidBias) || 1.0;
        }
      } catch (e) {}

      const beforeM = await extractDishMetricsFromDataUrl(mData.photoBefore);
      const afterM = await extractDishMetricsFromDataUrl(mData.photoAfter);

      const baseD = Math.max(0.06, beforeM.foodDensity);
      const emptyFloor = Math.min(0.1, baseD * cal.emptyPlateFloorRatio);
      const netBefore = Math.max(0.04, beforeM.foodDensity - emptyFloor);
      const netAfter = Math.max(0, afterM.foodDensity - emptyFloor);

      let rawEaten = Math.max(0, Math.min(1, 1 - netAfter / netBefore));
      const calibratedEaten = Math.max(0, Math.min(1, rawEaten * cal.scaleFactor + cal.offsetBias));
      const eatenPct = Math.round(calibratedEaten * 100) / 100;

      // Factors diferencials de proteïna, lípids i HC segons la reducció de cada senyal cromàtica/textural + calibratge entrenat
      const calcSpecFactor = (bVal, aVal, bias = 1.0) => {
        if (eatenPct <= 0.05 || eatenPct >= 0.95 || bVal <= 0.02) return 1.0;
        const specEaten = Math.max(0, Math.min(1, 1 - Math.max(0, aVal - emptyFloor * 0.7) / Math.max(0.02, bVal - emptyFloor * 0.7)));
        const ratio = (specEaten / Math.max(0.1, rawEaten)) * bias;
        return Math.round(Math.max(0.75, Math.min(1.25, ratio)) * 100) / 100;
      };

      const proteinFactor = calcSpecFactor(beforeM.proteinDensity, afterM.proteinDensity, cal.proteinBias);
      const lipidFactor = calcSpecFactor(beforeM.lipidDensity, afterM.lipidDensity, cal.lipidBias);
      const carbFactor = calcSpecFactor(beforeM.carbDensity, afterM.carbDensity, 1.0);

      let desc = "Safata gairebé íntegra (baixa ingesta)";
      if (eatenPct >= 0.85) desc = "Plat gairebé buit · Ingesta completa";
      else if (eatenPct >= 0.65) desc = "Bona reducció visual de l'àpat (~3/4 ingerit)";
      else if (eatenPct >= 0.4) desc = "Ingesta parcial (~meitat de la ració)";
      else if (eatenPct >= 0.15) desc = "Ingesta escassa (~1/4 de la ració)";

      result = {
        mode: "Visió CV Local",
        eatenPct,
        proteinFactor,
        lipidFactor,
        carbFactor,
        summary: desc
      };
    }

    mData.aiAnalyzing = false;
    mData.eatenPct = result.eatenPct;
    mData.aiAnalysis = {
      analyzedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      mode: result.mode,
      eatenPct: result.eatenPct,
      proteinFactor: result.proteinFactor,
      lipidFactor: result.lipidFactor,
      carbFactor: result.carbFactor,
      summary: result.summary
    };

    saveState();
    renderAll();
  }

  // =========================================================================
  // PANTALLA 6: VALORACIÓ D'INGESTA ORAL (1a VIA)
  // =========================================================================
  function renderScreen6Oral(patient, day, m) {
    const cb = document.getElementById("context-banner-screen-6");
    if (cb) cb.innerHTML = buildContextBannerHtml(day, m);

    document.getElementById("btn-screen6-oral-yes")?.classList.toggle("selected-yes", Boolean(day.oralActive));
    document.getElementById("btn-screen6-oral-no")?.classList.toggle("selected-no", !day.oralActive && day.oralEvaluated);

    // Panell de justificació quan NO pot fer Via Oral
    const noReasonPanel = document.getElementById("oral-no-reason-panel");
    if (noReasonPanel) {
      const showNo = !day.oralActive && Boolean(day.oralEvaluated);
      noReasonPanel.style.display = showNo ? "block" : "none";
      setVal("sel-oral-no-reason", day.oralNoReason || "");
      setVal("inp-oral-no-other", day.oralNoReasonOther || "");
      const wrapOther = document.getElementById("wrap-oral-no-other");
      if (wrapOther) wrapOther.style.display = day.oralNoReason === "altres" ? "flex" : "none";
    }

    // Estudi de Disfàgia (sempre accessible a Pantalla 6)
    setVal("sel-dysphagia-study", day.dysphagiaStudy || "no");
    setVal("sel-mecvv-liquids", day.mecvvLiquids || "");
    setVal("sel-mecvv-nectar", day.mecvvNectar || "");
    setVal("sel-mecvv-pudding", day.mecvvPudding || "");
    setVal("sel-logopedia-eval", day.logopediaEval || "no");
    setVal("sel-fees-eval", day.feesEval || "no");
    const dysDetails = document.getElementById("dysphagia-study-details");
    if (dysDetails) dysDetails.style.display = day.dysphagiaStudy === "yes" ? "block" : "none";

    const panel = document.getElementById("oral-config-panel");
    panel.style.display = day.oralActive ? "block" : "none";

    if (!day.oralActive) return;

    // Sub-pestanya activa de Via Oral ("diet" vs "foods")
    const oralSub = day.oralSubtab === "foods" ? "foods" : "diet";
    const dietPanel = document.getElementById("oral-panel-diet");
    const foodsPanel = document.getElementById("oral-panel-foods");
    if (dietPanel) dietPanel.style.display = oralSub === "diet" ? "block" : "none";
    if (foodsPanel) foodsPanel.style.display = oralSub === "foods" ? "block" : "none";
    document.getElementById("subtab-oral-diet")?.classList.toggle("active", oralSub === "diet");
    document.getElementById("subtab-oral-foods")?.classList.toggle("active", oralSub === "foods");
    const customCount = (day.oralCustomFoods || []).length;
    const foodsTabBtn = document.getElementById("subtab-oral-foods");
    if (foodsTabBtn) {
      foodsTabBtn.textContent = `🥣 Aliments Concrets per Àpat (+ Manual)${customCount > 0 ? ` (${customCount})` : ""}`;
    }

    renderOralCustomFoods(day, m);

    const hasCloudKey = Boolean(getGeminiApiKey());
    const modeBadge = document.getElementById("badge-photo-agent-mode");
    if (modeBadge) {
      modeBadge.className = `badge ${hasCloudKey ? "badge-success" : "badge-info"}`;
      modeBadge.textContent = hasCloudKey ? "🤖 Agent Gemini Vision + CV" : "🤖 Agent Visió Local Actiu";
    }

    const dietSelect = document.getElementById("inp-oral-diet");
    if (dietSelect) {
      dietSelect.innerHTML = window.HUMT_DATA.hospitalDiets
        .map(
          (d) =>
            `<option value="${d.name}" ${d.name === day.oralDietName ? "selected" : ""}>${d.name} (${fmt(d.kcal, 0)} kcal · ${fmt(d.protein, 1)}g Prot · ${d.group.split("·")[1].trim()})</option>`
        )
        .join("");
    }

    const d = m.oralTray.diet;
    const bannerEl = document.getElementById("oral-diet-detail-banner");
    if (bannerEl && d) {
      const pct = m.oralTray.globalEatenPct;
      let alertBadge = `<span class="badge badge-danger">🚨 Ingesta safata insuficient (<50%)</span>`;
      if (pct >= 75) alertBadge = `<span class="badge badge-success">✅ Bona ingesta (≥75%)</span>`;
      else if (pct >= 50) alertBadge = `<span class="badge badge-warning">⚠️ Ingesta regular (50-75%)</span>`;

      bannerEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <strong>${d.name}</strong> (100% = ${fmt(d.kcal, 0)} kcal · ${fmt(d.protein, 1)}g Prot · ${fmt(d.lipids, 1)}g Líp) ·
            <strong>Ingerit: ${fmt(pct, 0)}%</strong> ${alertBadge}
          </div>
          <div style="font-weight:800; color:var(--primary-dark);">
            Safata: +${fmt(m.oralTray.kcal, 0)} kcal · +${fmt(m.oralTray.proteinG, 1)}g Prot · +${fmt(m.oralTray.lipidsG, 1)}g Líp
          </div>
        </div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;"><strong>Menú tipus:</strong> ${d.menu}</div>
      `;
    }

    // Resum Global de l'Agent d'Ingesta per Fotos
    const agentSummaryEl = document.getElementById("photo-agent-global-summary");
    if (agentSummaryEl) {
      const analyzedMeals = m.oralTray.meals.filter((ml) => ml.photoBefore && ml.photoAfter);
      const photoKcal = analyzedMeals.reduce((acc, ml) => acc + ml.kcal, 0);
      const photoProt = analyzedMeals.reduce((acc, ml) => acc + ml.proteinG, 0);
      const photoLip = analyzedMeals.reduce((acc, ml) => acc + ml.lipidsG, 0);

      agentSummaryEl.innerHTML = `
        <div class="photo-agent-summary-banner">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="color:var(--primary-dark); font-size:13px;">🤖 Agent Detector d'Ingesta (Fotos Abans / Després)</strong>
              <div style="font-size:11.5px; color:var(--text-muted);">
                Insereix la <strong>Foto Abans</strong> i la <strong>Foto Després</strong> a cada àpat: l'agent calcula automàticament les Kcal, Proteïnes i Lípids ingerits.
              </div>
            </div>
            <span class="badge ${analyzedMeals.length > 0 ? "badge-success" : "badge-info"}">
              📷 ${analyzedMeals.length}/4 àpats amb fotos
            </span>
          </div>
          ${
            analyzedMeals.length > 0
              ? `<div class="photo-agent-macros-bar" style="margin-top:8px;">
                   <span>Detectat per fotos (${analyzedMeals.length} àpats):</span>
                   <strong>🔥 ${fmt(photoKcal, 0)} kcal</strong>
                   <strong>🥩 ${fmt(photoProt, 1)} g Prot</strong>
                   <strong>💧 ${fmt(photoLip, 1)} g Lípids</strong>
                 </div>`
              : ""
          }
        </div>
      `;
    }

    const wrapper = document.getElementById("comstock-meals-wrapper");
    if (wrapper) wrapper.style.display = day.comstockExpanded ? "block" : "none";

    const mealsContainer = document.getElementById("comstock-meals-container");
    if (mealsContainer && day.comstockExpanded) {
      const levels = [
        { val: 0, label: "0%" },
        { val: 0.25, label: "25%" },
        { val: 0.5, label: "50%" },
        { val: 0.75, label: "75%" },
        { val: 1.0, label: "100%" }
      ];

      mealsContainer.innerHTML = m.oralTray.meals
        .map((meal) => {
          const mState = (day.meals && day.meals[meal.key]) || {};
          const curPct = Number(mState.eatenPct ?? 0);
          const ai = meal.aiAnalysis;
          const hasBothPhotos = Boolean(meal.photoBefore && meal.photoAfter);

          // Botó Comstock més proper
          let closestLvl = levels[0].val;
          let minDiff = 999;
          levels.forEach((l) => {
            const diff = Math.abs(curPct - l.val);
            if (diff < minDiff) {
              minDiff = diff;
              closestLvl = l.val;
            }
          });

          const aiCardHtml = mState.aiAnalyzing
            ? `<div class="meal-ai-result-box">
                 <span>🤖 <strong>Analitzant fotos Abans / Després...</strong></span>
               </div>`
            : hasBothPhotos
            ? `<div class="meal-ai-result-box">
                 <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                   <span style="font-weight:800; color:var(--primary-dark);">
                     🤖 Agent IA: ${Math.round(curPct * 100)}% ingerit
                   </span>
                   <div style="display:flex; gap:4px;">
                     <button type="button" class="btn btn-sm btn-outline btn-reanalyze-meal" data-meal="${meal.key}" style="padding:2px 7px; font-size:11px;">
                       🔄 Analitzar
                     </button>
                     <button type="button" class="btn btn-sm btn-danger-outline btn-clear-meal-photos" data-meal="${meal.key}" style="padding:2px 7px; font-size:11px;" title="Esborrar fotos">
                       🗑️
                     </button>
                   </div>
                 </div>
                 <div class="meal-ai-macros-pills">
                   <span class="ai-macro-pill kcal">🔥 ${fmt(meal.kcal, 0)} kcal</span>
                   <span class="ai-macro-pill prot">🥩 ${fmt(meal.proteinG, 1)} g Prot</span>
                   <span class="ai-macro-pill lip">💧 ${fmt(meal.lipidsG, 1)} g Líp</span>
                   <span class="ai-macro-pill carb">🍞 ${fmt(meal.carbsG, 1)} g HC</span>
                 </div>
                 ${ai && ai.summary ? `<div style="font-size:11px; color:var(--text-muted); margin-top:4px;">${ai.summary} (${ai.mode})</div>` : ""}
                 <div style="display:flex; align-items:center; gap:8px; margin-top:6px;">
                   <span style="font-size:10.5px; font-weight:700; color:var(--text-muted);">Ajust fi:</span>
                   <input type="range" class="meal-ai-slider" data-meal="${meal.key}" min="0" max="100" step="5" value="${Math.round(curPct * 100)}" style="flex:1;">
                   <span style="font-size:11px; font-weight:800; min-width:34px; text-align:right;">${Math.round(curPct * 100)}%</span>
                 </div>
               </div>`
            : meal.photoBefore || meal.photoAfter
            ? `<div class="meal-ai-result-box pending">
                 <span>📷 Falta pujar la <strong>${meal.photoBefore ? "Foto Després" : "Foto Abans"}</strong> perquè l'Agent IA calculi Kcal, Proteïnes i Lípids.</span>
               </div>`
            : "";

          return `
            <div class="meal-card">
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:12.5px; font-weight:700; gap:4px; flex-wrap:wrap;">
                <span>🍽️ ${meal.label}</span>
                <span style="color:var(--primary-dark); font-size:11.5px;">
                  🔥 ${fmt(meal.kcal, 0)} kcal · 🥩 ${fmt(meal.proteinG, 1)}g P · 💧 ${fmt(meal.lipidsG, 1)}g L
                </span>
              </div>
              <div class="comstock-options">
                ${levels
                  .map((lvl) => {
                    const isSel = Math.abs(closestLvl - lvl.val) < 0.01;
                    const deg = lvl.val * 360;
                    return `
                      <button type="button" class="comstock-btn ${isSel ? "selected" : ""}" data-meal="${meal.key}" data-val="${lvl.val}">
                        <div class="plate-icon" style="background: conic-gradient(var(--primary) 0deg ${deg}deg, #f1f5f9 ${deg}deg 360deg);"></div>
                        <span>${lvl.label}</span>
                      </button>
                    `;
                  })
                  .join("")}
              </div>
              <div class="photo-upload-row">
                <label class="photo-slot ${meal.photoBefore ? "has-photo" : ""}">
                  <input type="file" accept="image/*" style="display:none;" class="meal-photo-input" data-meal="${meal.key}" data-side="photoBefore">
                  ${meal.photoBefore ? `<img src="${meal.photoBefore}"><span>📷 Abans ✓</span>` : `<span>📷 + Foto Abans</span>`}
                </label>
                <label class="photo-slot ${meal.photoAfter ? "has-photo" : ""}">
                  <input type="file" accept="image/*" style="display:none;" class="meal-photo-input" data-meal="${meal.key}" data-side="photoAfter">
                  ${meal.photoAfter ? `<img src="${meal.photoAfter}"><span>📷 Després ✓</span>` : `<span>📷 + Foto Després</span>`}
                </label>
              </div>
              ${aiCardHtml}
            </div>
          `;
        })
        .join("");

      mealsContainer.querySelectorAll(".comstock-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-meal");
          day.meals[k].eatenPct = Number(btn.getAttribute("data-val"));
          if (day.meals[k].aiAnalysis) {
            day.meals[k].aiAnalysis.eatenPct = day.meals[k].eatenPct;
            day.meals[k].aiAnalysis.proteinFactor = 1;
            day.meals[k].aiAnalysis.lipidFactor = 1;
            day.meals[k].aiAnalysis.carbFactor = 1;
            day.meals[k].aiAnalysis.summary = "Ajustat manualment per escala Comstock";
          }
          saveState();
          renderAll();
        });
      });

      mealsContainer.querySelectorAll(".meal-ai-slider").forEach((slider) => {
        slider.addEventListener("change", (ev) => {
          const k = slider.getAttribute("data-meal");
          const newPct = Number(ev.target.value) / 100;
          day.meals[k].eatenPct = newPct;
          if (day.meals[k].aiAnalysis) {
            day.meals[k].aiAnalysis.eatenPct = newPct;
          }
          saveState();
          renderAll();
        });
      });

      mealsContainer.querySelectorAll(".btn-reanalyze-meal").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-meal");
          analyzeMealPhotosAgent(day, k);
        });
      });

      mealsContainer.querySelectorAll(".btn-clear-meal-photos").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-meal");
          day.meals[k].photoBefore = null;
          day.meals[k].photoAfter = null;
          day.meals[k].aiAnalysis = null;
          saveState();
          renderAll();
        });
      });

      mealsContainer.querySelectorAll(".meal-photo-input").forEach((inp) => {
        inp.addEventListener("change", (ev) => {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          const k = inp.getAttribute("data-meal");
          const side = inp.getAttribute("data-side");
          const reader = new FileReader();
          reader.onload = (le) => {
            resizeImageDataUrl(le.target.result, 420, (url) => {
              day.meals[k][side] = url;
              saveState();
              if (day.meals[k].photoBefore && day.meals[k].photoAfter) {
                analyzeMealPhotosAgent(day, k);
              } else {
                renderAll();
              }
            });
          };
          reader.readAsDataURL(file);
        });
      });
    }

    renderSupplementsList(day);
  }

  function updateFoodCatalogPreview() {
    const sel = document.getElementById("sel-food-item");
    const qtyEl = document.getElementById("inp-food-qty");
    const prevEl = document.getElementById("food-item-preview");
    if (!sel || !prevEl) return;
    const foods = window.HUMT_DATA.commonOralFoods || [];
    const item = foods.find((f) => f.id === sel.value) || foods[0];
    const qty = Math.max(0.25, Number(qtyEl?.value) || 1);
    if (!item) {
      prevEl.textContent = "";
      return;
    }
    prevEl.innerHTML = `Orientatiu (${qty}× ${item.portion}): 🔥 <strong>${fmt(item.kcal * qty, 0)} kcal</strong> · 🥩 <strong>${fmt(item.protein * qty, 1)} g Prot</strong> · 💧 <strong>${fmt(item.lipids * qty, 1)} g Líp</strong> · 🍞 ${fmt(item.carbs * qty, 1)} g HC`;
  }

  function renderOralCustomFoods(day, m) {
    setVal("sel-oral-foods-mode", day.oralFoodsMode || "foods_only");
    const sel = document.getElementById("sel-food-item");
    if (sel && sel.options.length === 0) {
      const foods = window.HUMT_DATA.commonOralFoods || [];
      const groups = [...new Set(foods.map((f) => f.group))];
      sel.innerHTML = groups
        .map(
          (g) => `
          <optgroup label="${g}">
            ${foods
              .filter((f) => f.group === g)
              .map((f) => `<option value="${f.id}">${f.name} — ${f.portion} (${f.kcal} kcal · ${f.protein}g P · ${f.lipids}g L)</option>`)
              .join("")}
          </optgroup>
        `
        )
        .join("");
    }
    updateFoodCatalogPreview();

    const listEl = document.getElementById("oral-custom-foods-list");
    if (!listEl) return;
    const items = Array.isArray(day.oralCustomFoods) ? day.oralCustomFoods : [];
    if (items.length === 0) {
      listEl.innerHTML = `<div style="font-size:12.5px; color:var(--text-muted); padding:10px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px;">Encara no has afegit cap aliment concret avui. Tria un aliment de la llista (ex: <em>iogurt, truita, suc, brou...</em>) o introdueix-ne un manualment.</div>`;
      return;
    }

    const mealMeta = [
      { key: "breakfast", label: "☕ Esmorzar" },
      { key: "lunch", label: "🍽️ Dinar" },
      { key: "snack", label: "🍎 Berenar" },
      { key: "dinner", label: "🌙 Sopar" }
    ];

    const groupedHtml = mealMeta
      .map((mm) => {
        const sub = items.map((it, idx) => ({ ...it, _idx: idx })).filter((it) => (it.mealKey || "lunch") === mm.key);
        if (!sub.length) return "";
        const mKcal = sub.reduce((a, x) => a + (Number(x.kcal) || 0) * (Number(x.qty) || 1), 0);
        const mProt = sub.reduce((a, x) => a + (Number(x.protein) || 0) * (Number(x.qty) || 1), 0);
        const mLip = sub.reduce((a, x) => a + (Number(x.lipids) || 0) * (Number(x.qty) || 1), 0);
        return `
          <div style="border:1px solid var(--border); border-radius:8px; padding:10px; background:#fff; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px; padding-bottom:5px; border-bottom:1px solid #f1f5f9;">
              <strong style="font-size:13px; color:var(--primary-dark);">${mm.label}</strong>
              <span style="font-size:12px; font-weight:800; color:#0f172a;">🔥 ${fmt(mKcal, 0)} kcal · 🥩 ${fmt(mProt, 1)}g P · 💧 ${fmt(mLip, 1)}g L</span>
            </div>
            ${sub
              .map((it) => {
                const q = Number(it.qty) || 1;
                return `
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:5px 0; border-bottom:1px dashed #f1f5f9; font-size:12.5px; flex-wrap:wrap;">
                    <div>
                      <strong>${q !== 1 ? `${q}× ` : ""}${it.name}</strong>
                      ${it.isManual ? `<span class="badge badge-warning" style="font-size:10px; margin-left:4px;">Manual</span>` : ""}
                      <span style="color:var(--text-muted); font-size:11.5px; margin-left:6px;">
                        ${fmt((Number(it.kcal) || 0) * q, 0)} kcal · ${fmt((Number(it.protein) || 0) * q, 1)}g Prot · ${fmt((Number(it.lipids) || 0) * q, 1)}g Líp
                      </span>
                    </div>
                    <button type="button" class="btn btn-sm btn-danger-outline btn-del-custom-food" data-food-idx="${it._idx}" style="padding:2px 7px; font-size:11px;">✕</button>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      })
      .join("");

    const cf = m.oralTray.customFoods;
    const modeNote =
      (day.oralFoodsMode || "foods_only") === "foods_only"
        ? "Mode actiu: <strong>Només aliments concrets</strong> (no suma la safata hospitalària)."
        : "Mode actiu: <strong>Sumat a la safata hospitalària</strong>.";

    listEl.innerHTML = `
      ${groupedHtml}
      <div style="padding:10px 12px; background:#f0fdfa; border:1.5px solid #5eead4; border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="font-size:12px; color:#115e59;">${modeNote}</div>
        <div style="font-size:13px; font-weight:800; color:#134e4a;">
          Total Aliments: 🔥 ${fmt(cf.kcal, 0)} kcal · 🥩 ${fmt(cf.proteinG, 1)}g Prot · 💧 ${fmt(cf.lipidsG, 1)}g Líp
        </div>
      </div>
    `;

    listEl.querySelectorAll(".btn-del-custom-food").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-food-idx"));
        day.oralCustomFoods.splice(idx, 1);
        saveState();
        renderAll();
      });
    });
  }

  function renderSupplementsList(day) {
    const container = document.getElementById("supplements-active-list");
    if (!container) return;

    if (!day.supplements || day.supplements.length === 0) {
      container.innerHTML = `<div style="font-size:12.5px; color:var(--text-light);">Cap suplement ni mòdul afegit.</div>`;
      return;
    }

    container.innerHTML = day.supplements
      .map((s, idx) => {
        const prod = window.HUMT_DATA.supplementsAndModules.find((p) => p.id === s.id) || window.HUMT_DATA.supplementsAndModules[0];
        const units = Number(s.units) || 0;
        const realUnits = s.realUnits !== undefined && s.realUnits !== null ? Number(s.realUnits) : units;
        return `
          <div class="supp-row">
            <select class="form-control supp-select" data-idx="${idx}">
              ${window.HUMT_DATA.supplementsAndModules
                .map((p) => `<option value="${p.id}" ${p.id === s.id ? "selected" : ""}>${p.name} (${p.perUnit.kcal} kcal · ${p.perUnit.protein}g Prot / ${p.unitLabel})</option>`)
                .join("")}
            </select>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <div class="input-addon" style="flex:1; min-width:95px;" title="Unitats pautades">
                <input type="number" step="0.5" min="0" max="20" class="form-control supp-units" data-idx="${idx}" value="${units}">
                <span class="addon-unit">paut.</span>
              </div>
              <div class="input-addon" style="flex:1; min-width:95px;" title="Unitats ingerides REALMENT">
                <input type="number" step="0.5" min="0" max="20" class="form-control supp-real-units" data-idx="${idx}" value="${realUnits}">
                <span class="addon-unit">reals</span>
              </div>
            </div>
            <div style="font-size:12px; font-weight:700; color:var(--primary-dark);">
              Real: +${fmt(prod.perUnit.kcal * realUnits, 0)} kcal · +${fmt(prod.perUnit.protein * realUnits, 1)}g P
              ${realUnits !== units ? `<span class="badge badge-warning" style="margin-left:4px;">${units > 0 ? Math.round((realUnits / units) * 100) : 0}%</span>` : ""}
            </div>
            <button type="button" class="btn btn-sm btn-danger-outline supp-remove" data-idx="${idx}">✕</button>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".supp-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        day.supplements[Number(sel.getAttribute("data-idx"))].id = sel.value;
        saveState();
        renderAll();
      });
    });
    container.querySelectorAll(".supp-units").forEach((inp) => {
      inp.addEventListener("input", () => {
        const s = day.supplements[Number(inp.getAttribute("data-idx"))];
        const prevUnits = Number(s.units) || 0;
        const nextUnits = Number(inp.value) || 0;
        if (s.realUnits === undefined || s.realUnits === null || Number(s.realUnits) === prevUnits) {
          s.realUnits = nextUnits;
        }
        s.units = nextUnits;
        saveState();
        renderAll();
      });
    });
    container.querySelectorAll(".supp-real-units").forEach((inp) => {
      inp.addEventListener("input", () => {
        day.supplements[Number(inp.getAttribute("data-idx"))].realUnits = Number(inp.value) || 0;
        saveState();
        renderAll();
      });
    });
    container.querySelectorAll(".supp-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        day.supplements.splice(Number(btn.getAttribute("data-idx")), 1);
        saveState();
        renderAll();
      });
    });
  }

  // =========================================================================
  // PANTALLA 7: VALORACIÓ DE NUTRICIÓ ENTERAL (2a VIA)
  // =========================================================================
  function renderScreen7NE(patient, day, m) {
    const cb = document.getElementById("context-banner-screen-7");
    if (cb) cb.innerHTML = buildContextBannerHtml(day, m);

    document.getElementById("btn-screen7-ne-yes")?.classList.toggle("selected-yes", Boolean(day.neActive));
    document.getElementById("btn-screen7-ne-no")?.classList.toggle("selected-no", !day.neActive && day.neEvaluated);

    const neNoPanel = document.getElementById("ne-no-reason-panel");
    if (neNoPanel) {
      const showNo = !day.neActive && Boolean(day.neEvaluated);
      neNoPanel.style.display = showNo ? "block" : "none";
      setVal("sel-ne-no-reason", day.neNoReason || "");
      setVal("inp-ne-no-other", day.neNoReasonOther || "");
      const wrapOther = document.getElementById("wrap-ne-no-other");
      if (wrapOther) wrapOther.style.display = day.neNoReason === "altres" ? "flex" : "none";
    }

    const panel = document.getElementById("ne-config-panel");
    panel.style.display = day.neActive ? "block" : "none";

    if (!day.neActive) return;

    const neSelect = document.getElementById("inp-ne-formula");
    if (neSelect) {
      neSelect.innerHTML = window.HUMT_DATA.enteralFormulas
        .map(
          (f) =>
            `<option value="${f.id}" ${f.id === day.neFormulaId ? "selected" : ""}>${f.name} — ${f.category} (${f.kcalPerMl} kcal/ml · ${f.per100ml.protein}g Prot/100ml)</option>`
        )
        .join("");
    }
    const neH = m.ne.infusionHours || 24;
    setVal("sel-ne-infusion-hours", String(neH));
    setVal("inp-ne-vol", day.neVolume24hMl);
    setVal("inp-ne-rate", fmt(day.neVolume24hMl / neH, 1));
    setVal("inp-free-water", day.freeWaterMl);
    setVal("inp-ne-actual-vol", m.ne.formulaVolumeMl);

    const neBadge = document.getElementById("badge-ne-real-pct");
    if (neBadge) {
      const pct = Math.round(m.ne.deliveryPct);
      neBadge.className = `badge ${pct >= 80 ? "badge-success" : pct >= 50 ? "badge-warning" : "badge-danger"}`;
      neBadge.textContent = `${pct}% del pautat`;
    }

    const f = m.ne.formula;
    const details = document.getElementById("ne-formula-details");
    if (details && f) {
      const hasGap = Math.abs(m.ne.formulaVolumeMl - m.ne.prescribedVolumeMl) >= 1;
      details.innerHTML = `
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span><strong>${f.name}</strong> (${f.presentation}) · Infusió en <strong>${neH}h</strong> · Fibra: ${f.fiberLabel}</span>
          <span class="badge badge-info">${f.indication}</span>
        </div>
        ${
          hasGap
            ? `<div style="margin-top:6px; font-size:12px; color:var(--text-muted);">
                 📝 Pautat (${fmt(m.ne.prescribedVolumeMl, 0)} ml/${neH}h · ${fmt(m.ne.rateMlHr24, 1)} ml/h): ${fmt(m.ne.prescribedKcal, 0)} kcal · ${fmt(m.ne.prescribedProteinG, 1)} g Prot
               </div>`
            : ""
        }
        <div style="margin-top:4px; font-weight:800; color:var(--primary-dark);">
          ✅ Entrada REAL (${fmt(m.ne.formulaVolumeMl, 0)} ml · ${fmt(m.ne.actualRateMlHr24, 1)} ml/h en ${neH}h):
          +${fmt(m.ne.kcal, 0)} kcal · +${fmt(m.ne.proteinG, 1)} g Prot · +${fmt(m.ne.carbsG, 1)} g HC · +${fmt(m.ne.lipidsG, 1)} g Líp · +${fmt(m.ne.fiberG, 1)} g Fibra
        </div>
      `;
    }
  }

  // =========================================================================
  // PANTALLA 8: VALORACIÓ DE NUTRICIÓ PARENTERAL (3a VIA)
  // =========================================================================
  function renderScreen8NP(patient, day, m) {
    const cb = document.getElementById("context-banner-screen-8");
    if (cb) cb.innerHTML = buildContextBannerHtml(day, m);

    document.getElementById("btn-screen8-np-yes")?.classList.toggle("selected-yes", Boolean(day.npActive));
    document.getElementById("btn-screen8-np-no")?.classList.toggle("selected-no", !day.npActive && day.npEvaluated);

    const panel = document.getElementById("np-config-panel");
    panel.style.display = day.npActive ? "block" : "none";

    if (!day.npActive) return;

    setVal("inp-np-type", day.npType || "Nutrició parenteral farmàcia");
    setVal("inp-np-vol", day.npTotalVolumeMl);
    setVal("inp-np-aminoven", day.npAminovenG);
    setVal("inp-np-glucose", day.npGlucoseG);
    setVal("inp-np-smoflipid", day.npSmoflipidG);
    setVal("inp-np-na", day.npNa ?? 80);
    setVal("inp-np-k", day.npK ?? 60);
    setVal("inp-np-cl", day.npCl ?? 70);
    setVal("inp-np-p", day.npP ?? 20);
    setVal("inp-np-ca", day.npCa ?? 9);
    setVal("inp-np-vit", day.npVitaminsMl ?? 5);
    setVal("inp-np-oligo", day.npTraceElementsMl ?? 10);
    setVal("inp-np-actual-vol", Math.round(m.np.volumeMl));

    const npBadge = document.getElementById("badge-np-real-pct");
    if (npBadge) {
      const pct = Math.round(m.np.actualPct);
      npBadge.className = `badge ${pct >= 80 ? "badge-success" : pct >= 50 ? "badge-warning" : "badge-danger"}`;
      npBadge.textContent = `${pct}% de la bossa`;
    }

    const npSum = document.getElementById("np-calc-summary");
    if (npSum) {
      const hasGap = Math.round(m.np.actualPct) !== 100;
      npSum.innerHTML = `
        Aminoven 15%: <strong>${fmt(m.np.proteinG, 1)} g</strong> ·
        Glucosa: <strong>${fmt(m.np.carbsG, 1)} g</strong> ·
        Smoflipid 20%: <strong>${fmt(m.np.lipidsG, 1)} g</strong><br>
        ${hasGap ? `<span style="font-size:12px; color:var(--text-muted);">📝 Bossa pautada (100%): ${fmt(m.np.prescribedKcal, 0)} kcal · ${fmt(m.np.prescribedProteinG, 1)} g Prot</span><br>` : ""}
        <strong style="color:var(--primary-dark);">✅ TOTAL NP REAL (${Math.round(m.np.actualPct)}%): +${fmt(m.np.kcal, 0)} kcal</strong> |
        Kcal no proteiques: <strong>${fmt(m.np.nonProteinKcal, 0)} kcal</strong> |
        Ràtio Lípids/Glucosa: <strong>${fmt(m.np.lipidsToGlucoseRatio, 3)}</strong> |
        Kcal no prot / g N: <strong>${fmt(m.np.nonProtKcalPerGNitrogen, 0)}</strong>
      `;
    }
  }

  // =========================================================================
  // PANTALLA 7: MONITORITZACIÓ TOLERÀNCIA GI I METABÒLICA
  // =========================================================================
  function getPreviousDay(patient, day) {
    const idx = patient.days.indexOf(day);
    return idx > 0 ? patient.days[idx - 1] : null;
  }

  function buildGiAlerts(day) {
    const out = [];
    const vrg = Number(day.giVrgMl) || 0;
    const constip = Number(day.giConstipationDays) || 0;
    const diar = Number(day.giDiarrheaCount) || 0;
    if (vrg > 500) {
      out.push({ lvl: "danger", txt: `<strong>Retenció gàstrica ${vrg} ml (&gt; 500 ml):</strong> aturar/reduir temporalment la NE, iniciar procinètics (metoclopramida / eritromicina) i revalorar en 6 h. Si persisteix, valorar sonda postpilòrica (SNJ).` });
    } else if (vrg > 250) {
      out.push({ lvl: "warning", txt: `<strong>Retenció gàstrica ${vrg} ml (250-500 ml):</strong> mantenir NE, capçal a 30-45°, valorar procinètics i controls de VRG.` });
    }
    if (day.giVomiting === "yes" || day.giVomiting === "vomiting") {
      out.push({ lvl: "danger", txt: "<strong>Nàusees / vòmits (Sí):</strong> reduir velocitat NE, valorar procinètics, comprovar posició de la sonda; valorar SNJ si persisteix." });
    } else if (day.giVomiting === "nausea") {
      out.push({ lvl: "warning", txt: "<strong>Nàusees / plenitud:</strong> no augmentar la velocitat de NE; valorar procinètics." });
    }
    if (constip >= 3) {
      out.push({
        lvl: constip >= 5 ? "danger" : "warning",
        txt: `<strong>Estrenyiment (${constip} dies sense deposició):</strong> iniciar/intensificar laxants (lactulosa, polietilenglicol), assegurar hidratació i valorar fórmula amb fibra.${day.giOpioids ? " En tractament amb opiacis: valorar metilnaltrexona / naloxona oral." : ""}`
      });
    }
    if (diar >= 3) {
      out.push({ lvl: diar >= 5 ? "danger" : "warning", txt: `<strong>Diarrea (${diar} deposicions líquides/24h):</strong> no aturar la NE de forma sistemàtica; descartar <em>C. difficile</em>, revisar fàrmacs (laxants, antibiòtics, sorbitol), valorar fórmula amb fibra soluble o peptídica i reduir velocitat.` });
    }
    if (day.giDistension === "ileus") {
      out.push({ lvl: "danger", txt: "<strong>Sospita d'ili paralític / PIA elevada:</strong> aturar NE o mantenir-la tròfica (10-20 ml/h), mesurar pressió intraabdominal i valorar Nutrició Parenteral si no s'arriba als requeriments." });
    } else if (day.giDistension === "mild") {
      out.push({ lvl: "warning", txt: "<strong>Distensió abdominal lleu-moderada:</strong> no progressar la NE fins a millora; vigilar VRG i PIA." });
    }
    return out;
  }

  function buildLabAlerts(day) {
    const out = [];
    const phos = numOrNull(day.labPhosphate);
    const ast = numOrNull(day.labAst);
    const alt = numOrNull(day.labAlt);
    const ggt = numOrNull(day.labGgt);
    const fa = numOrNull(day.labFa);
    const tg = numOrNull(day.labTg);
    const fer = numOrNull(day.labFerritin);
    const tsi = numOrNull(day.labTsi);
    const iron = numOrNull(day.labIron);
    const vitd = numOrNull(day.labVitD);
    const thi = numOrNull(day.labThiamine);
    const pre = numOrNull(day.labPrealbumin);
    if (phos !== null) {
      if (phos < 1.5) out.push({ lvl: "danger", txt: `<strong>Hipofosfatèmia greu (${fmt(phos, 1)} mg/dL &lt; 1,5):</strong> risc alt de Síndrome de Realimentació. Reposar fosfat EV, limitar aport energètic i administrar tiamina.` });
      else if (phos < 2.5) out.push({ lvl: "warning", txt: `<strong>Hipofosfatèmia (${fmt(phos, 1)} mg/dL &lt; 2,5):</strong> reposar fosfat i vigilar progressió calòrica.` });
    }
    if ((ast !== null && ast > 120) || (alt !== null && alt > 120)) {
      out.push({ lvl: "warning", txt: `<strong>Elevació de transaminases</strong> (AST ${ast ?? "-"} / ALT ${alt ?? "-"} U/L): revisar fàrmacs, sobrecàrrega calòrica o hepatopatia associada a NP.` });
    }
    if ((ggt !== null && ggt > 150) || (fa !== null && fa > 250)) {
      out.push({ lvl: "warning", txt: `<strong>Patró de colèstasi</strong> (gGT ${ggt ?? "-"} / FA ${fa ?? "-"} U/L): valorar nutrició enteral tròfica, reduir lípids/glucosa en NP i revisar causa biliar.` });
    }
    if (tg !== null) {
      if (tg > 1000) out.push({ lvl: "danger", txt: `<strong>Triglicèrids ${tg} mg/dL (&gt; 1000):</strong> suspendre lípids (Smoflipid i propofol si és possible).` });
      else if (tg > 400) out.push({ lvl: "danger", txt: `<strong>Triglicèrids ${tg} mg/dL (&gt; 400):</strong> reduir l'aport de lípids (NP / propofol / clevidipino) i controlar en 48-72 h.` });
      else if (tg > 200) out.push({ lvl: "warning", txt: `<strong>Triglicèrids ${tg} mg/dL:</strong> lleugerament elevats; vigilar aport lipídic.` });
      else out.push({ lvl: "success", txt: `Triglicèrids ${tg} mg/dL: correctes.` });
    }
    if (tsi !== null || fer !== null || iron !== null) {
      const ironDef = tsi !== null && tsi < 20 && fer !== null && fer < 100;
      const functional = tsi !== null && tsi < 20 && fer !== null && fer >= 100;
      if (ironDef) out.push({ lvl: "danger", txt: `<strong>Ferropènia absoluta</strong> (IST ${tsi}% &lt; 20% i Ferritina ${fer} ng/mL &lt; 100): valorar ferro EV.` });
      else if (functional) out.push({ lvl: "warning", txt: `<strong>Possible ferropènia funcional / inflamatòria</strong> (IST ${tsi}% &lt; 20% amb Ferritina ${fer} ng/mL): interpretar amb PCR; si ferritina &lt; 300 valorar ferro EV.` });
      else out.push({ lvl: "info", txt: `Estudi de ferro: Fe ${iron ?? "-"} µg/dL · Ferritina ${fer ?? "-"} ng/mL · Transferrina ${day.labTransferrin ?? "-"} mg/dL · IST ${tsi ?? "-"}%.` });
    }
    if (vitd !== null) {
      if (vitd < 12) out.push({ lvl: "danger", txt: `<strong>Vitamina D ${vitd} ng/mL (dèficit greu &lt; 12):</strong> suplementar segons protocol.` });
      else if (vitd < 20) out.push({ lvl: "warning", txt: `<strong>Vitamina D ${vitd} ng/mL (dèficit &lt; 20):</strong> valorar suplementació.` });
      else if (vitd < 30) out.push({ lvl: "info", txt: `Vitamina D ${vitd} ng/mL (insuficiència 20-30).` });
      else out.push({ lvl: "success", txt: `Vitamina D ${vitd} ng/mL: correcta.` });
    }
    if (thi !== null) {
      if (thi < 70) out.push({ lvl: day.labThiamineSupp === "no" ? "danger" : "warning", txt: `<strong>Tiamina ${thi} nmol/L (baixa):</strong> ${day.labThiamineSupp === "no" ? "iniciar tiamina 100-300 mg/dia EV" : "mantenir suplementació activa"}.` });
      else out.push({ lvl: "success", txt: `Tiamina ${thi} nmol/L: correcta${day.labThiamineSupp !== "no" ? " (amb suplementació)" : ""}.` });
    }
    if (pre !== null) {
      if (pre < 10) out.push({ lvl: "danger", txt: `<strong>Prealbúmina ${pre} mg/dL (&lt; 10):</strong> desnutrició proteica greu (interpretar amb PCR).` });
      else if (pre < 15) out.push({ lvl: "warning", txt: `<strong>Prealbúmina ${pre} mg/dL (10-15):</strong> desnutrició proteica moderada (interpretar amb PCR).` });
    }
    return out;
  }

  function alertsToHtml(list) {
    return list.map((a) => `<div class="alert-box alert-${a.lvl}" style="margin-top:8px;">${a.txt}</div>`).join("");
  }

  // =========================================================================
  // PANTALLA 9: MONITORITZACIÓ DE TOLERÀNCIA GI I METABÒLICA
  // =========================================================================
  function renderScreen9Monitoring(patient, day, m) {
    // Sub-pestanyes del Pas 9 (9A Tolerància GI només Admin · 9B Metabòlica per a tots)
    const isAdminUser = window.PHOENIX_AUTH ? window.PHOENIX_AUTH.isAdmin() : true;
    const activeSub = isAdminUser && day.monitoringSubtab === "gi" ? "gi" : "metabolic";
    const giPanel = document.getElementById("s9-panel-gi");
    const metPanel = document.getElementById("s9-panel-metabolic");
    if (giPanel) giPanel.style.display = activeSub === "gi" ? "block" : "none";
    if (metPanel) metPanel.style.display = activeSub === "metabolic" ? "block" : "none";
    document.getElementById("subtab-s9-gi")?.classList.toggle("active", activeSub === "gi");
    document.getElementById("subtab-s9-metabolic")?.classList.toggle("active", activeSub === "metabolic");

    // Inputs GI
    setVal("inp-gi-vrg", day.giVrgMl || "");
    setVal("inp-gi-vomiting", day.giVomiting === "yes" || day.giVomiting === "vomiting" || day.giVomiting === "nausea" ? "yes" : "no");
    setVal("inp-gi-constipation-days", day.giConstipationDays || "");
    setVal("inp-gi-opioids", day.giOpioids ? "true" : "false");
    setVal("inp-gi-diarrhea-count", day.giDiarrheaCount || "");
    setVal("inp-gi-distension", day.giDistension || "normal");
    // Inputs metabòlics
    const v = (x) => (x === null || x === undefined ? "" : x);
    setVal("inp-lab-urea-plasma", v(day.labUreaPlasma));
    setVal("inp-lab-creatinine", v(day.labCreatinine));
    setVal("inp-urea-24h", v(day.urea24hG));
    setVal("inp-gly-mean", v(day.glyMean));
    setVal("inp-gly-max", v(day.glyMax));
    setVal("inp-insulin-24h", v(day.insulin24h));
    setVal("inp-lab-phosphate", v(day.labPhosphate));
    setVal("inp-lab-ast", v(day.labAst));
    setVal("inp-lab-alt", v(day.labAlt));
    setVal("inp-lab-ggt", v(day.labGgt));
    setVal("inp-lab-fa", v(day.labFa));
    setVal("inp-lab-tg", v(day.labTg));
    setVal("inp-lab-iron", v(day.labIron));
    setVal("inp-lab-ferritin", v(day.labFerritin));
    setVal("inp-lab-transferrin", v(day.labTransferrin));
    setVal("inp-lab-tsi", v(day.labTsi));
    setVal("inp-lab-vitd", v(day.labVitD));
    setVal("inp-lab-thiamine", v(day.labThiamine));
    setVal("inp-lab-thiamine-supp", day.labThiamineSupp || "no");
    setVal("inp-lab-pcr", v(day.labPcr));
    setVal("inp-lab-albumin", v(day.labAlbumin));
    setVal("inp-lab-prealbumin", v(day.labPrealbumin));

    // 2. UCR i Balanç Nitrogenat
    const ucrEl = document.getElementById("ucr-and-nbal-results");
    if (ucrEl) {
      let html = "";
      if (m.ucr) {
        const prev = getPreviousDay(patient, day);
        const prevM = prev ? computeMetrics(patient, prev) : null;
        let trend = "";
        if (prevM && prevM.ucr) {
          const diff = m.ucr.ucrSI - prevM.ucr.ucrSI;
          trend = ` · ${diff > 0 ? "▲" : diff < 0 ? "▼" : "="} ${fmt(Math.abs(diff), 0)} vs dia ${prev.dayNumber}`;
        }
        html += `
          <div class="calc-stat-box highlight">
            <div class="stat-title">UCR (Urea / Creatinina)</div>
            <div class="stat-num">${fmt(m.ucr.ucrSI, 0)}</div>
            <div class="stat-formula">Urea (mmol/L) / Creat (µmol/L) × 1000${trend}</div>
          </div>
          <div class="calc-stat-box">
            <div class="stat-title">RÀTIO UREA/Cr (mg/dL)</div>
            <div class="stat-num">${fmt(m.ucr.ratioMgDl, 1)}</div>
            <div class="stat-formula">${fmt(m.ucr.ureaMgDl, 0)} / ${fmt(m.ucr.creatMgDl, 2)} mg/dL</div>
          </div>
          <div class="calc-stat-box">
            <div class="stat-title">BUN / Cr</div>
            <div class="stat-num" style="color:${m.ucr.bunCr > 20 ? "var(--danger)" : "var(--text)"}">${fmt(m.ucr.bunCr, 1)}</div>
            <div class="stat-formula">BUN = Urea / 2,14 = ${fmt(m.ucr.bun, 1)} mg/dL ${m.ucr.bunCr > 20 ? "· &gt; 20: catabolisme / prerenal" : ""}</div>
          </div>`;
      } else {
        html += `<div class="calc-stat-box"><div class="stat-title">UCR</div><div class="stat-num">—</div><div class="stat-formula">Introdueix Urea i Creatinina plasmàtiques</div></div>`;
      }
      if (m.nitrogen.hasUrea24h) {
        html += `
          <div class="calc-stat-box highlight">
            <div class="stat-title">BALANÇ NITROGENAT</div>
            <div class="stat-num">${fmt(m.nitrogen.balance, 1)} g N/24h</div>
            <div class="stat-formula">N aportat ${fmt(m.nitrogen.nitrogenIntakeG, 1)} g (${fmt(m.totals.proteinG, 1)} g Prot / 6,25) − (${fmt(m.nitrogen.urea24hG, 1)} + 4)<br><span class="badge ${m.nitrogen.badgeClass}">${m.nitrogen.status}</span></div>
          </div>`;
      } else {
        html += `<div class="calc-stat-box"><div class="stat-title">BALANÇ NITROGENAT</div><div class="stat-num">—</div><div class="stat-formula">Introdueix la urea en orina de 24h</div></div>`;
      }
      ucrEl.innerHTML = html;
    }

    // 3. Taula històrica real de cada dia del pacient (es desa directament a cada dia)
    const theadEl = document.getElementById("weekly-glycemia-thead");
    const tb = document.getElementById("weekly-glycemia-tbody");
    if (tb) {
      const rows = m.weekly.rows || [];
      if (theadEl) {
        theadEl.innerHTML = `
          <tr>
            <th>Historial diari</th>
            ${rows
              .map((r) => {
                const lbl = r.location === "PRE_UCI" ? `Pre ${Math.abs(r.dayNumber)}` : `Dia ${r.dayNumber}`;
                const dtShort = r.date ? r.date.slice(5).split("-").reverse().join("/") : "";
                return `<th class="num" style="${r.isActive ? "background:var(--primary-soft); color:var(--primary-dark);" : ""}">
                  ${lbl}${r.isActive ? " ★" : ""}${dtShort ? `<div style="font-size:10px; font-weight:600; color:var(--text-muted);">${dtShort}</div>` : ""}
                </th>`;
              })
              .join("")}
            <th class="num">Mitjana 7d</th>
          </tr>
        `;
      }
      const cellIn = (field, dIdx, val, isAct) =>
        `<td class="num" style="${isAct ? "background:var(--primary-soft);" : ""}"><input type="number" class="form-control weekly-gly-input" data-field="${field}" data-day-idx="${dIdx}" step="1" min="0" value="${val === null ? "" : val}" style="width:70px; text-align:right; padding:4px 6px; ${isAct ? "font-weight:800;" : ""}"></td>`;

      tb.innerHTML = `
        <tr>
          <td><strong>Glicèmia mitjana (mg/dL)</strong></td>
          ${rows.map((r) => cellIn("glyMean", r.dayIndex, r.glyMean, r.isActive)).join("")}
          <td class="num"><strong>${m.weekly.glyMean7d === null ? "—" : fmt(m.weekly.glyMean7d, 0)}</strong></td>
        </tr>
        <tr>
          <td><strong>Glicèmia màxima (mg/dL)</strong></td>
          ${rows.map((r) => cellIn("glyMax", r.dayIndex, r.glyMax, r.isActive)).join("")}
          <td class="num">—</td>
        </tr>
        <tr>
          <td><strong>Insulina 24h (UI/24h)</strong></td>
          ${rows.map((r) => cellIn("insulin24h", r.dayIndex, r.insulin, r.isActive)).join("")}
          <td class="num"><strong>${m.weekly.insulinMean7d === null ? "—" : fmt(m.weekly.insulinMean7d, 1)}</strong></td>
        </tr>
      `;
      tb.querySelectorAll(".weekly-gly-input").forEach((inp) => {
        const persistCell = (doRender) => {
          const dIdx = Number(inp.getAttribute("data-day-idx"));
          const f = inp.getAttribute("data-field");
          const targetDay = patient.days && patient.days[dIdx];
          if (targetDay && (f === "glyMean" || f === "glyMax" || f === "insulin24h")) {
            targetDay[f] = numOrNull(inp.value);
            targetDay.updatedAt = new Date().toISOString();
            saveState();
            if (doRender) renderAll();
          }
        };
        inp.addEventListener("input", () => persistCell(false));
        inp.addEventListener("change", () => persistCell(true));
      });
    }

    // Índex de Resistència a la Insulina
    const iriEl = document.getElementById("insulin-resistance-results");
    if (iriEl) {
      const iri = m.iri;
      const trend = m.weekly.insulinTrendPct;
      let trendTxt = "Calen ≥ 4 dies amb insulina registrada";
      let trendColor = "var(--text)";
      if (trend !== null) {
        if (trend <= -20) {
          trendTxt = `▼ ${fmt(Math.abs(trend), 0)}% · Millora de la sensibilitat (cap a fase anabòlica)`;
          trendColor = "var(--success, #15803d)";
        } else if (trend >= 20) {
          trendTxt = `▲ ${fmt(trend, 0)}% · Augment de la resistència a la insulina`;
          trendColor = "var(--danger)";
        } else trendTxt = `${trend > 0 ? "▲" : "▼"} ${fmt(Math.abs(trend), 0)}% · Requeriments estables`;
      }
      iriEl.innerHTML = `
        <div class="calc-stat-box highlight">
          <div class="stat-title">IRI · UI INSULINA / g HC</div>
          <div class="stat-num">${iri && iri.perGCarbs !== null ? fmt(iri.perGCarbs, 2) : "—"}</div>
          <div class="stat-formula">${iri ? `${fmt(iri.totalInsulin, 0)} UI / ${fmt(m.totals.carbsG, 0)} g HC aportats (totes les vies)` : "Introdueix la insulina 24h d'avui"}</div>
        </div>
        <div class="calc-stat-box">
          <div class="stat-title">INSULINA / kg / DIA</div>
          <div class="stat-num">${iri && iri.perKg !== null ? fmt(iri.perKg, 2) : "—"} UI/kg</div>
          <div class="stat-formula">Mitjana 7d: ${m.weekly.insulinPerKg7d === null ? "—" : fmt(m.weekly.insulinPerKg7d, 2) + " UI/kg/d"}</div>
        </div>
        <div class="calc-stat-box">
          <div class="stat-title">TENDÈNCIA 7 DIES (${m.weekly.daysRecorded} dies)</div>
          <div class="stat-num" style="font-size:14px; color:${trendColor};">${trendTxt}</div>
          <div class="stat-formula">Glicèmia mitjana 7d: ${m.weekly.glyMean7d === null ? "—" : fmt(m.weekly.glyMean7d, 0) + " mg/dL"}${numOrNull(day.glyMax) !== null && day.glyMax > 180 ? ` · <span style="color:var(--danger);">Màx avui ${day.glyMax} &gt; 180</span>` : ""}</div>
        </div>
      `;
    }

    // 4. Analítica diària / setmanal / metabòlica
    const labsEl = document.getElementById("weekly-labs-alerts");
    if (labsEl) {
      const labs = buildLabAlerts(day);
      labsEl.innerHTML = labs.length ? alertsToHtml(labs) : `<div style="font-size:12.5px; color:var(--text-light);">Introdueix els paràmetres analítics diaris o setmanals per veure'n la interpretació.</div>`;
    }
  }

  // =========================================================================
  // PANTALLA 10: BALANÇ FINAL DEL DIA I NOTA SAP
  // =========================================================================
  function renderScreen10Balance(patient, day, m) {
    const sTitle = document.getElementById("screen-10-title") || document.getElementById("screen-9-title");
    if (sTitle) sTitle.textContent = `📊 Balanç Final · Dia ${day.dayNumber} (${day.location}) i Nota SAP`;

    const pvrBanner = document.getElementById("prescribed-vs-real-banner");
    if (pvrBanner) {
      const defKcal = Math.round(m.totals.deficitKcal || 0);
      const defTxt = defKcal >= 0 ? `+${fmt(defKcal, 0)} kcal` : `${fmt(defKcal, 0)} kcal`;
      pvrBanner.innerHTML = `
        <div class="calc-results-grid">
          <div class="calc-stat-box">
            <div class="stat-title">🎯 OBJECTIU 24H</div>
            <div class="stat-num">${fmt(m.targets.energyKcal, 0)} kcal</div>
            <div class="stat-formula">${fmt(m.targets.proteinG, 1)} g Proteïnes</div>
          </div>
          <div class="calc-stat-box">
            <div class="stat-title">📝 PAUTAT (100%)</div>
            <div class="stat-num">${fmt(m.prescribed.totalKcal, 0)} kcal</div>
            <div class="stat-formula">${fmt(m.prescribed.proteinG, 1)} g Prot (incl. no nutr.)</div>
          </div>
          <div class="calc-stat-box highlight">
            <div class="stat-title">✅ ENTRADA REAL 24H</div>
            <div class="stat-num">${fmt(m.totals.kcal, 0)} kcal</div>
            <div class="stat-formula">${fmt(m.totals.proteinG, 1)} g Prot · ${fmt(m.totals.kcalAdequacyPct, 0)}% obj.</div>
          </div>
          <div class="calc-stat-box">
            <div class="stat-title">⚖️ BALANÇ / DÈFICIT</div>
            <div class="stat-num" style="color:${defKcal < -300 ? "var(--danger)" : "var(--primary-dark)"};">${defTxt}</div>
            <div class="stat-formula">Real vs Pautat: ${fmt(m.prescribed.realVsPrescribedKcalPct, 0)}%</div>
          </div>
        </div>
      `;
    }

    const tbody = document.getElementById("global-balance-tbody");
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td><strong>Volum (ml)</strong></td>
          <td class="num">${fmt(m.nonNutr.volumeMl, 0)}</td>
          <td class="num">-</td>
          <td class="num">${fmt(m.supplements.volumeMl, 0)}</td>
          <td class="num">${fmt(m.ne.totalVolumeMl, 0)}</td>
          <td class="num">${fmt(m.np.volumeMl, 0)}</td>
          <td class="num"><strong>${fmt(m.totals.volumeMl, 0)} ml</strong></td>
          <td class="num">${fmt(m.totals.volumePerKg, 1)} ml/kg</td>
          <td class="num">25-35 ml/kg</td>
          <td class="num"><span class="badge badge-info">Hidratació</span></td>
        </tr>
        <tr>
          <td><strong>Energia (kcal)</strong></td>
          <td class="num">${fmt(m.nonNutr.kcal, 0)}</td>
          <td class="num">${fmt(m.oralTray.kcal, 0)}</td>
          <td class="num">${fmt(m.supplements.kcal, 0)}</td>
          <td class="num">${fmt(m.ne.kcal, 0)}</td>
          <td class="num">${fmt(m.np.kcal, 0)}</td>
          <td class="num"><strong>${fmt(m.totals.kcal, 0)} kcal</strong></td>
          <td class="num"><strong>${fmt(m.totals.kcalPerKg, 1)} kcal/kg</strong></td>
          <td class="num">${fmt(m.targets.energyKcal, 0)} kcal</td>
          <td class="num">${getAdequacyBadge(m.totals.kcalAdequacyPct)}</td>
        </tr>
        <tr>
          <td><strong>Proteïnes (g)</strong></td>
          <td class="num">0,0</td>
          <td class="num">${fmt(m.oralTray.proteinG, 1)}</td>
          <td class="num">${fmt(m.supplements.proteinG, 1)}</td>
          <td class="num">${fmt(m.ne.proteinG, 1)}</td>
          <td class="num">${fmt(m.np.proteinG, 1)}</td>
          <td class="num"><strong>${fmt(m.totals.proteinG, 1)} g</strong></td>
          <td class="num"><strong>${fmt(m.totals.proteinPerKg, 2)} g/kg</strong></td>
          <td class="num">${fmt(m.targets.proteinG, 1)} g</td>
          <td class="num">${getAdequacyBadge(m.totals.proteinAdequacyPct)}</td>
        </tr>
        <tr>
          <td><strong>Hidrats de Carboni (g)</strong></td>
          <td class="num">${fmt(m.nonNutr.carbsG, 1)}</td>
          <td class="num">${fmt(m.oralTray.carbsG, 1)}</td>
          <td class="num">${fmt(m.supplements.carbsG, 1)}</td>
          <td class="num">${fmt(m.ne.carbsG, 1)}</td>
          <td class="num">${fmt(m.np.carbsG, 1)}</td>
          <td class="num"><strong>${fmt(m.totals.carbsG, 1)} g</strong></td>
          <td class="num"><strong>${fmt(m.totals.glucoseOxidationRateMgKgMin, 2)} mg/kg/min</strong></td>
          <td class="num">≤ 4-5 mg/kg/min</td>
          <td class="num">
            ${
              m.totals.glucoseOxidationRateMgKgMin > 5
                ? '<span class="badge badge-danger">> 5 mg/kg/min Excés!</span>'
                : '<span class="badge badge-success">Correcte</span>'
            }
          </td>
        </tr>
        <tr>
          <td><strong>Lípids (g)</strong></td>
          <td class="num">${fmt(m.nonNutr.lipidsG, 1)}</td>
          <td class="num">${fmt(m.oralTray.lipidsG, 1)}</td>
          <td class="num">${fmt(m.supplements.lipidsG, 1)}</td>
          <td class="num">${fmt(m.ne.lipidsG, 1)}</td>
          <td class="num">${fmt(m.np.lipidsG, 1)}</td>
          <td class="num"><strong>${fmt(m.totals.lipidsG, 1)} g</strong></td>
          <td class="num"><strong>${fmt(m.totals.lipidsPerKg, 2)} g/kg</strong></td>
          <td class="num">${fmt(m.targets.lipidsG, 1)} g</td>
          <td class="num">
            ${
              m.totals.lipidsPerKg > 1.5
                ? '<span class="badge badge-danger">> 1,5 g/kg Excés!</span>'
                : getAdequacyBadge(m.totals.lipidsAdequacyPct)
            }
          </td>
        </tr>
        <tr>
          <td><strong>Fibra (g)</strong></td>
          <td class="num">0,0</td>
          <td class="num">${fmt(m.oralTray.fiberG, 1)}</td>
          <td class="num">${fmt(m.supplements.fiberG, 1)}</td>
          <td class="num">${fmt(m.ne.fiberG, 1)}</td>
          <td class="num">0,0</td>
          <td class="num"><strong>${fmt(m.totals.fiberG, 1)} g</strong></td>
          <td class="num">-</td>
          <td class="num">15-30 g</td>
          <td class="num"><span class="badge badge-info">Fibra</span></td>
        </tr>
      `;
    }

    const alertsBox = document.getElementById("metabolic-alerts-box");
    if (alertsBox) {
      const msgs = [];
      if (m.totals.glucoseOxidationRateMgKgMin > 5.0) {
        msgs.push(`<div class="alert-box alert-danger">🚨 <strong>Sobrecàrrega d'Hidrats de Carboni (${fmt(m.totals.glucoseOxidationRateMgKgMin, 2)} mg/kg/min):</strong> Supera el límit recomanat de 4-5 mg/kg/min.</div>`);
      }
      if (m.totals.lipidsPerKg > 1.5) {
        msgs.push(`<div class="alert-box alert-danger">🚨 <strong>Excés de Lípids (${fmt(m.totals.lipidsPerKg, 2)} g/kg/dia):</strong> Supera el límit de seguretat d'1,5 g/kg/dia.</div>`);
      }
      alertsBox.innerHTML = msgs.join("");
    }

    setVal("inp-clinical-notes", day.clinicalNotes || "");

    const sumBox = document.getElementById("final-metabolic-summary-box");
    if (sumBox) {
      const gi = buildGiAlerts(day);
      const labs = buildLabAlerts(day).filter((a) => a.lvl === "danger" || a.lvl === "warning");
      sumBox.innerHTML = `
        <div style="margin-bottom:6px;"><strong>Pes del dia / Pes de treball:</strong> ${fmt(m.anthropometry.actualWeight, 1)} / ${fmt(m.anthropometry.workWeight, 1)} kg</div>
        <div style="margin-bottom:6px;"><strong>Cribratge Ingrés:</strong> NRS-2002: <span class="badge ${m.nrs2002.isHighRisk ? "badge-danger" : "badge-success"}">${m.nrs2002.total}/7 (${m.nrs2002.isHighRisk ? "Risc Alt" : "Risc Baix"})</span> · mNUTRIC: <span class="badge ${m.nutricScore.isHighRisk ? "badge-danger" : "badge-success"}">${m.nutricScore.total}/9 (${m.nutricScore.isHighRisk ? "Risc Alt" : "Risc Baix"})</span>${m.glim.glimEnabled ? ` · GLIM: <span class="badge ${m.glim.badgeClass}">${m.glim.diagnosisLabel}</span>` : ""}</div>
        <div style="margin-bottom:6px;"><strong>Balanç nitrogenat:</strong> ${m.nitrogen.hasUrea24h ? `${fmt(m.nitrogen.balance, 1)} g/24h <span class="badge ${m.nitrogen.badgeClass}">${m.nitrogen.status}</span>` : "No registrat"}</div>
        <div style="margin-bottom:6px;"><strong>UCR:</strong> ${m.ucr ? `${fmt(m.ucr.ucrSI, 0)} (BUN/Cr ${fmt(m.ucr.bunCr, 1)})` : "No registrat"}</div>
        <div style="margin-bottom:6px;"><strong>Resistència insulina:</strong> ${m.iri ? `${fmt(m.iri.totalInsulin, 0)} UI/24h · ${m.iri.perGCarbs !== null ? fmt(m.iri.perGCarbs, 2) + " UI/g HC" : "-"} · ${m.iri.perKg !== null ? fmt(m.iri.perKg, 2) + " UI/kg" : "-"}` : "No registrat"}${m.weekly.insulinTrendPct !== null ? ` · Tendència 7d ${m.weekly.insulinTrendPct > 0 ? "+" : ""}${fmt(m.weekly.insulinTrendPct, 0)}%` : ""}</div>
        <div style="margin-bottom:6px;"><strong>Tolerància GI:</strong> ${gi.length ? `<span class="badge badge-warning">${gi.length} incidència(es)</span>` : '<span class="badge badge-success">Correcta</span>'}</div>
        <div><strong>Analítica diària/setmanal:</strong> ${labs.length ? `<span class="badge badge-danger">${labs.length} alerta(es)</span>` : "Sense alertes"}</div>
      `;
    }

    const noteEl = document.getElementById("clinical-note-textarea");
    if (noteEl) {
      noteEl.value = buildClinicalNoteText(patient, day, m);
    }
  }

  function buildClinicalNoteText(patient, day, m) {
    const lines = [];
    lines.push(`=== VALORACIÓ I PAUTA NUTRICIONAL (${day.location} - Dia ${day.dayNumber}: ${day.date || "Avui"}) ===`);
    lines.push(`Pacient: ${patient.name} (${patient.sex === "M" ? "Home" : "Dona"}, ${patient.age}a) ${patient.nhc ? "· NHC: " + patient.nhc : ""}`);
    lines.push(
      `Valoració Ingrés: Talla ${patient.heightCm} cm | Pes ingrés: ${fmt(patient.admissionWeightKg, 1)} kg (Habitual: ${fmt(patient.habitualWeightKg, 1)} kg, ${
        m.anthropometry.weightChangeKg < 0
          ? `Pèrdua: ${fmt(m.anthropometry.weightLossPct, 1)}%`
          : m.anthropometry.weightChangeKg > 0
          ? `Guany: +${fmt(m.anthropometry.weightGainPct, 1)}%, sense pèrdua de pes`
          : "sense pèrdua de pes"
      }) | IMC: ${fmt(m.anthropometry.bmi, 1)} kg/m²`
    );
    lines.push(
      `Cribratge Ingrés: NRS-2002: ${m.nrs2002.total}/7 (${m.nrs2002.isHighRisk ? "RISC ALT" : "Risc Baix"}) | NUTRIC Score: ${m.nutricScore.total}/9 (${m.nutricScore.isHighRisk ? "RISC ALT" : "Risc Baix"})${
        m.glim.glimEnabled ? ` | GLIM: ${m.glim.diagnosisLabel}` : ""
      }`
    );
    const cciCfs = computeCharlsonAndCfs(patient);
    lines.push(
      `Comorbiditat i Fragilitat Basal: Índex Charlson ${cciCfs.cciTotal} pts (edat +${cciCfs.cciAgePts}, comorb. +${cciCfs.cciComorbPts}; surv. 10a ~${cciCfs.surv10yPct}%) | Fragilitat Clínica CFS: ${cciCfs.cfsScore}/9 (${cciCfs.cfsLabel})`
    );
    if (m.ewgsop2.ewgsopEnabled) {
      const ewDetails = [`SARC-F ${m.ewgsop2.sarcfTotal}/10`];
      if (m.ewgsop2.handgripKg !== null) ewDetails.push(`Dinamometria ${fmt(m.ewgsop2.handgripKg, 1)} kg`);
      if (m.ewgsop2.chairSec !== null) ewDetails.push(`Test cadira ${fmt(m.ewgsop2.chairSec, 1)} s`);
      if (m.ewgsop2.calfCm !== null) ewDetails.push(`Panxell ${fmt(m.ewgsop2.calfCm, 1)} cm`);
      if (m.ewgsop2.asmi !== null) ewDetails.push(`ASMI ${fmt(m.ewgsop2.asmi, 1)} kg/m²`);
      if (m.ewgsop2.gaitSpeed !== null) ewDetails.push(`Marxa ${fmt(m.ewgsop2.gaitSpeed, 2)} m/s`);
      if (m.ewgsop2.sppb !== null) ewDetails.push(`SPPB ${m.ewgsop2.sppb}/12`);
      lines.push(`Sarcopènia (EWGSOP2): ${m.ewgsop2.diagnosisLabel} [${ewDetails.join(", ")}]`);
    }
    lines.push(
      `Pes del dia: ${fmt(m.anthropometry.actualWeight, 1)} kg | Pes Ideal: ${fmt(m.anthropometry.idealWeight, 1)} kg | PES DE TREBALL: ${fmt(m.anthropometry.workWeight, 1)} kg ${m.anthropometry.isObeseAdjusted ? "(Pes Ajustat per IMC>30)" : "(Pes a l'ingrés)"}`
    );
    lines.push("");
    const phaseNameMap = { aguda: "Aguda", aguda_estable: "Aguda estable", estable: "Estable" };
    const phaseTxt = phaseNameMap[day.clinicalPhase] || day.phaseLabel || "";
    lines.push(`OBJECTIUS DEL DIA ${day.dayNumber} (${day.location === "PRE_UCI" ? "Pre-UCI" : day.location} · Fase ${phaseTxt}${day.phaseLabel ? " - " + day.phaseLabel : ""}):`);
    lines.push(
      `- Energia: ${fmt(m.targets.energyKcal, 0)} kcal/dia (${day.energyMethod === "ic" ? `${day.icPercentTarget}% CI` : `${day.kcalPerKgTarget} kcal/kg`}) | Proteïnes: ${fmt(m.targets.proteinG, 1)} g/dia (${day.proteinPerKgTarget} g/kg) | Lípids: ${fmt(m.targets.lipidsG, 1)} g/dia`
    );
    lines.push("");
    lines.push(`VIES D'APORTACIÓ PAUTADES:`);
    if (m.nonNutr.kcal > 0) {
      const parts = [];
      const drugTxt = (name, rate, hours, vol) =>
        Number(vol) > 0 ? `${name} ${Number(rate) > 0 ? `${fmt(rate, 1)} ml/h × ${hours}h = ` : ""}${fmt(vol, 0)} ml` : null;
      parts.push(drugTxt(`SG ${Math.round((day.sgConcentration || 0) * 100)}%`, day.sgRateMlH, day.sgHours, day.sgVolumeMl));
      if (day.location === "UCI") {
        parts.push(drugTxt("Propofol", day.propofolRateMlH, day.propofolHours, day.propofolVolumeMl));
        parts.push(drugTxt("Citrat 4%", day.citrateRateMlH, day.citrateHours, day.citrateVolumeMl));
        parts.push(drugTxt("Clevidipino", day.clevidipineRateMlH, day.clevidipineHours, day.clevidipineVolumeMl));
      }
      if (Number(day.lactuloseUnits) > 0) parts.push(`Lactulosa ${day.lactuloseUnits} u`);
      lines.push(
        `• Aports no nutricionals (${parts.filter(Boolean).join(", ")}): ${fmt(m.nonNutr.kcal, 0)} kcal (${fmt(m.nonNutr.carbsG, 1)}g gluc, ${fmt(m.nonNutr.lipidsG, 1)}g líp)`
      );
    }
    if (day.oralActive && m.oralTray.useCustomOnly) {
      const fNames = (day.oralCustomFoods || []).map((f) => `${Number(f.qty) !== 1 ? f.qty + "x " : ""}${f.name}`).join(", ");
      lines.push(
        `• Via Oral (Aliments concrets: ${fNames}) -> ${fmt(m.oralTray.kcal, 0)} kcal, ${fmt(m.oralTray.proteinG, 1)} g Prot i ${fmt(m.oralTray.lipidsG, 1)} g Líp`
      );
    } else if (day.oralActive && m.oralTray.diet) {
      const extraTxt =
        day.oralFoodsMode === "add_to_tray" && (day.oralCustomFoods || []).length > 0
          ? ` + Aliments concrets (${(day.oralCustomFoods || []).map((f) => f.name).join(", ")})`
          : "";
      lines.push(
        `• Via Oral: Dieta ${m.oralTray.diet.name} (Ingesta Comstock ${fmt(m.oralTray.globalEatenPct, 0)}%${extraTxt}) -> ${fmt(m.oralTray.kcal, 0)} kcal i ${fmt(m.oralTray.proteinG, 1)} g Prot`
      );
    } else if (day.oralEvaluated && day.oralNoReason) {
      const oMap = {
        vmi: "Ventilació mecànica",
        disfagia: "Disfàgia",
        ci_ne: "Contraindicació de nutrició enteral",
        proc_quir: "Procediment quirúrgic",
        postop: "Postoperatori immediat",
        inestab_hemo: "Inestabilitat hemodinàmica",
        altres: day.oralNoReasonOther || "Altres"
      };
      lines.push(`• Via Oral NO indicada (Motiu: ${oMap[day.oralNoReason] || day.oralNoReason})`);
    }
    if (day.dysphagiaStudy === "yes") {
      lines.push(
        `• Estudi Disfàgia: SÍ (mMECV-V: Líquids=${day.mecvvLiquids || "-"}, Nèctar=${day.mecvvNectar || "-"}, Púding=${day.mecvvPudding || "-"} | Logopèdia: ${day.logopediaEval === "yes" ? "Sí" : "No"} | FEES: ${day.feesEval === "yes" ? "Sí" : "No"})`
      );
    }
    if (m.supplements.items.length > 0) {
      const desc = m.supplements.items
        .map((it) => (it.realUnits !== it.units ? `${it.realUnits}/${it.units}x ${it.product.name}` : `${it.realUnits}x ${it.product.name}`))
        .join(" + ");
      lines.push(`• Suplements / Mòduls reals (${desc}): ${fmt(m.supplements.kcal, 0)} kcal i ${fmt(m.supplements.proteinG, 1)} g Prot`);
    }
    if (day.neActive && m.ne.formula) {
      const neH = m.ne.infusionHours || 24;
      const neGapTxt =
        Math.abs(m.ne.formulaVolumeMl - m.ne.prescribedVolumeMl) >= 1
          ? `Pautat ${fmt(m.ne.prescribedVolumeMl, 0)} ml/${neH}h -> REAL ${fmt(m.ne.formulaVolumeMl, 0)} ml (${fmt(m.ne.deliveryPct, 0)}%)`
          : `${fmt(m.ne.formulaVolumeMl, 0)} ml/${neH}h (${fmt(m.ne.rateMlHr24, 1)} ml/h)`;
      lines.push(
        `• Nutrició Enteral (${m.ne.formula.name}): ${neGapTxt} -> ${fmt(m.ne.kcal, 0)} kcal i ${fmt(m.ne.proteinG, 1)} g Prot`
      );
    } else if (day.neEvaluated && day.neNoReason) {
      const nMap = {
        obstruccio: "Obstrucció",
        postop: "Postoperatori immediat",
        proc_quir: "Procediment quirúrgic",
        inestab_hemo: "Inestabilitat hemodinàmica",
        vmi: "Ventilació mecànica",
        disfagia: "Disfàgia",
        ci_ne: "Contraindicació de nutrició enteral",
        altres: day.neNoReasonOther || "Altres"
      };
      lines.push(`• Nutrició Enteral NO pautada (Motiu: ${nMap[day.neNoReason] || day.neNoReason})`);
    }
    if (day.npActive) {
      const npGapTxt =
        Math.round(m.np.actualPct) !== 100
          ? `Vol pautat ${fmt(m.np.prescribedVolumeMl, 0)} ml -> REAL ${fmt(m.np.volumeMl, 0)} ml (${Math.round(m.np.actualPct)}%)`
          : `Vol ${fmt(m.np.volumeMl, 0)} ml (100%)`;
      lines.push(
        `• Nutrició Parenteral (${day.npType}): Aminoven ${fmt(m.np.proteinG, 1)}g, Glucosa ${fmt(m.np.carbsG, 1)}g, Smoflipid ${fmt(m.np.lipidsG, 1)}g (${npGapTxt}) -> ${fmt(m.np.kcal, 0)} kcal i ${fmt(m.np.proteinG, 1)} g Prot`
      );
    }
    lines.push("");
    lines.push(`BALANÇ TOTAL REAL DEL DIA (24H):`);
    lines.push(
      `- Pautat Total (100%): ${fmt(m.prescribed.totalKcal, 0)} kcal | ${fmt(m.prescribed.proteinG, 1)} g Prot`
    );
    lines.push(
      `- Energia REAL Administrada: ${fmt(m.totals.kcal, 0)} kcal/24h (${fmt(m.totals.kcalPerKg, 1)} kcal/kg) -> ${fmt(m.totals.kcalAdequacyPct, 0)}% de l'objectiu (Balanç: ${m.totals.deficitKcal >= 0 ? "+" : ""}${fmt(m.totals.deficitKcal, 0)} kcal)`
    );
    lines.push(
      `- Proteïnes REALS Administrades: ${fmt(m.totals.proteinG, 1)} g/24h (${fmt(m.totals.proteinPerKg, 2)} g/kg) -> ${fmt(m.totals.proteinAdequacyPct, 0)}% de l'objectiu`
    );
    lines.push(
      `- Taxa oxidació HC: ${fmt(m.totals.glucoseOxidationRateMgKgMin, 2)} mg/kg/min | Lípids: ${fmt(m.totals.lipidsPerKg, 2)} g/kg`
    );
    lines.push("");
    lines.push(`MONITORITZACIÓ TOLERÀNCIA GI:`);
    const vomTxt = { no: "No", yes: "Sí", nausea: "Sí", vomiting: "Sí" }[day.giVomiting] || "No";
    const disTxt = { normal: "Abdomen tou", mild: "Distensió lleu-moderada", ileus: "Sospita d'ili / PIA elevada" }[day.giDistension] || "Abdomen tou";
    lines.push(
      `- VRG màx: ${day.giVrgMl || 0} ml | Nàusees/vòmits: ${vomTxt} | Dies sense deposició: ${day.giConstipationDays || 0}${day.giOpioids ? " (amb opiacis)" : ""} | Deposicions líquides: ${day.giDiarrheaCount || 0}/24h | ${disTxt}`
    );
    lines.push("");
    lines.push(`MONITORITZACIÓ METABÒLICA:`);
    lines.push(
      `- Balanç nitrogenat: ${m.nitrogen.hasUrea24h ? `${fmt(m.nitrogen.balance, 1)} g/24h (${m.nitrogen.status}; urea orina ${fmt(m.nitrogen.urea24hG, 1)} g/24h)` : "no registrat"}`
    );
    if (m.ucr) {
      lines.push(
        `- Urea ${fmt(m.ucr.ureaMgDl, 0)} mg/dL, Creatinina ${fmt(m.ucr.creatMgDl, 2)} mg/dL -> UCR ${fmt(m.ucr.ucrSI, 0)} | Urea/Cr ${fmt(m.ucr.ratioMgDl, 1)} | BUN/Cr ${fmt(m.ucr.bunCr, 1)}`
      );
    }
    if (m.iri || numOrNull(day.glyMean) !== null) {
      lines.push(
        `- Glicèmia mitjana ${day.glyMean ?? "-"} mg/dL (màx ${day.glyMax ?? "-"}) | Insulina ${m.iri ? fmt(m.iri.totalInsulin, 0) : "-"} UI/24h | IRI: ${m.iri && m.iri.perGCarbs !== null ? fmt(m.iri.perGCarbs, 2) + " UI/g HC" : "-"}, ${m.iri && m.iri.perKg !== null ? fmt(m.iri.perKg, 2) + " UI/kg/d" : "-"}${m.weekly.insulinTrendPct !== null ? ` | Tendència insulina 7d: ${m.weekly.insulinTrendPct > 0 ? "+" : ""}${fmt(m.weekly.insulinTrendPct, 0)}%` : ""}`
      );
    }
    const labParts = [];
    if (numOrNull(day.labPhosphate) !== null) labParts.push(`Fosfat ${day.labPhosphate} mg/dL`);
    if (numOrNull(day.labAst) !== null) labParts.push(`AST ${day.labAst} U/L`);
    if (numOrNull(day.labAlt) !== null) labParts.push(`ALT ${day.labAlt} U/L`);
    if (numOrNull(day.labGgt) !== null) labParts.push(`gGT ${day.labGgt} U/L`);
    if (numOrNull(day.labFa) !== null) labParts.push(`FA ${day.labFa} U/L`);
    if (numOrNull(day.labTg) !== null) labParts.push(`TG ${day.labTg} mg/dL`);
    if (numOrNull(day.labIron) !== null) labParts.push(`Fe ${day.labIron} µg/dL`);
    if (numOrNull(day.labFerritin) !== null) labParts.push(`Ferritina ${day.labFerritin} ng/mL`);
    if (numOrNull(day.labTransferrin) !== null) labParts.push(`Transferrina ${day.labTransferrin} mg/dL`);
    if (numOrNull(day.labTsi) !== null) labParts.push(`IST ${day.labTsi}%`);
    if (numOrNull(day.labVitD) !== null) labParts.push(`Vit D ${day.labVitD} ng/mL`);
    if (numOrNull(day.labThiamine) !== null) labParts.push(`Tiamina ${day.labThiamine} nmol/L`);
    if (day.labThiamineSupp && day.labThiamineSupp !== "no") labParts.push(`suplementació tiamina ${day.labThiamineSupp}`);
    if (numOrNull(day.labPcr) !== null) labParts.push(`PCR ${day.labPcr} mg/L`);
    if (numOrNull(day.labAlbumin) !== null) labParts.push(`Albúmina ${day.labAlbumin} g/L`);
    if (numOrNull(day.labPrealbumin) !== null) labParts.push(`Prealbúmina ${day.labPrealbumin} mg/dL`);
    if (labParts.length) lines.push(`- Analítica diària/setmanal: ${labParts.join(" | ")}`);
    if (day.clinicalNotes) {
      lines.push(`- Observacions: ${day.clinicalNotes}`);
    }
    return lines.join("\n");
  }

  // =========================================================================
  // EXPORTACIÓ DIRECTA A REDCap (ESTUDI UCI >72h -> PLANTA 7 DIES, PSEUDOANONIMITZAT)
  // =========================================================================
  function exportPatientToRedcapCsv(patient) {
    const defaultCode = patient.studyCode || "PHX-001";
    const studyCode = prompt(
      "📊 Exportació REDCap (Estudi UCI >72h → Planta 7 dies)\n\n" +
        "Per complir amb el CEIC/RGPD, no s'exporta ni el nom ni l'NHC.\n" +
        "Introdueix el codi pseudoanonimitzat del pacient (record_id):",
      defaultCode
    );
    if (!studyCode || !studyCode.trim()) return;
    const recordId = studyCode.trim();
    patient.studyCode = recordId;
    saveState();

    const toDmy = (iso) => {
      if (!iso || typeof iso !== "string") return "";
      const parts = iso.split("-");
      return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : iso;
    };
    const r0 = (v) => (v === null || v === undefined || isNaN(v) ? "" : Math.round(Number(v)));
    const r1 = (v) => (v === null || v === undefined || isNaN(v) ? "" : Math.round(Number(v) * 10) / 10);
    const csvQ = (v) => `"${String(v === undefined || v === null ? "" : v).replace(/"/g, '""')}"`;

    const allDays = patient.days || [];
    const uciDays = allDays.filter((d) => d.location !== "PLANTA");
    const plantaDays = allDays.filter((d) => d.location === "PLANTA").slice(0, 7);
    const firstDay = allDays[0] || getActiveDay(patient);
    const mFirst = computeMetrics(patient, firstDay);

    const glimMap = { no_malnutrition: 0, moderate: 1, severe: 2, not_evaluated: 3 };
    const ewMap = {
      no_sarcopenia: 0,
      screening_positive: 0,
      low_muscle_mass_only: 0,
      probable_sarcopenia: 1,
      confirmed_sarcopenia: 2,
      severe_sarcopenia: 3,
      not_evaluated: 4
    };

    const cols = [
      "record_id",
      "redcap_repeat_instrument",
      "redcap_repeat_instance",
      // Formulari 1 (Basals UCI)
      "data_ingres_uci",
      "edat_anys",
      "sexe",
      "comorbiditats_detall___1",
      "comorbiditats_detall___9",
      "talla_cm",
      "pes_habitual_kg",
      "pes_ingres_uci_kg",
      "pes_treball_uci_kg",
      "fosfat_ingres_mgdl",
      "risc_refeeding",
      "nrs_nutricional",
      "nrs_malaltia",
      "nrs_edat",
      "mnutric_total",
      "glim_ingres_uci",
      "bia_ing_asmi",
      "panxell_ingres_cm",
      // Formulari 3 (Alta UCI i Valoració Planta)
      "data_alta_uci",
      "dies_estada_uci",
      "pes_planta_si",
      "pes_planta_kg",
      "handgrip_planta_kg",
      "sarcopenia_planta",
      // Formulari 2 (Repetitiu Diari UCI)
      "uci_dia_num",
      "uci_data_dia",
      "uci_via_dia___1",
      "uci_via_dia___2",
      "uci_via_dia___3",
      "uci_via_dia___4",
      "uci_via_dia___6",
      "uci_metode_obj",
      "uci_obj_kcal",
      "uci_obj_prot",
      "uci_nonutr_sg_kcal",
      "uci_nonutr_propofol_kcal",
      "uci_nonutr_citrat_kcal",
      "uci_nonutr_altres_kcal",
      "uci_pautat_kcal",
      "uci_pautat_prot",
      "uci_real_oral_kcal",
      "uci_real_ne_kcal",
      "uci_real_np_kcal",
      "uci_real_total_prot",
      "uci_real_total_lip",
      "uci_glucemia_mitjana",
      "uci_insulina_24h",
      // Formulari 4 (Repetitiu Dies 1-7 Planta)
      "planta_dia_num",
      "planta_data_dia",
      "planta_via_dia___1",
      "planta_via_dia___2",
      "planta_via_dia___3",
      "planta_via_dia___4",
      "planta_via_dia___5",
      "planta_comstock_pct",
      "planta_sno_pautats",
      "planta_sno_reals",
      "planta_obj_kcal",
      "planta_obj_prot",
      "planta_nonutr_sg_kcal",
      "planta_real_oral_kcal",
      "planta_real_sno_kcal",
      "planta_real_ne_kcal",
      "planta_real_np_kcal",
      "planta_real_total_prot",
      "planta_real_total_lip"
    ];

    const makeEmptyRow = () => {
      const o = {};
      cols.forEach((c) => (o[c] = ""));
      o.record_id = recordId;
      return o;
    };

    const rows = [];

    // Fila 1: Dades basals (F1) + Alta UCI/Planta (F3)
    const baseRow = makeEmptyRow();
    baseRow.data_ingres_uci = toDmy(firstDay.date);
    baseRow.edat_anys = patient.age || "";
    baseRow.sexe = patient.sex === "M" ? 1 : patient.sex === "F" ? 2 : "";
    baseRow.comorbiditats_detall___1 = patient.diabetes ? 1 : 0;
    baseRow.comorbiditats_detall___9 = patient.dysphagia ? 1 : 0;
    baseRow.talla_cm = r1(patient.heightCm);
    baseRow.pes_habitual_kg = r1(patient.habitualWeightKg);
    baseRow.pes_ingres_uci_kg = r1(patient.admissionWeightKg);
    baseRow.pes_treball_uci_kg = r1(mFirst.anthropometry.workWeight);
    baseRow.fosfat_ingres_mgdl = r1(patient.admissionPhosphateMgDl);
    baseRow.risc_refeeding = mFirst.refeedingRisk ? 1 : 0;
    baseRow.nrs_nutricional = mFirst.nrs2002.nutritionalScore;
    baseRow.nrs_malaltia = mFirst.nrs2002.diseaseScore;
    baseRow.nrs_edat = mFirst.nrs2002.ageScore;
    baseRow.mnutric_total = mFirst.nutricScore.total;
    baseRow.glim_ingres_uci = glimMap[mFirst.glim.diagnosis] ?? 3;
    baseRow.bia_ing_asmi = patient.ewgsopAsmi ?? "";
    baseRow.panxell_ingres_cm = patient.ewgsopCalfCm ?? "";

    if (plantaDays.length > 0) {
      const p1 = plantaDays[0];
      baseRow.data_alta_uci = toDmy(p1.date);
      baseRow.dies_estada_uci = uciDays.length || "";
      baseRow.pes_planta_si = p1.actualWeightKg ? 1 : 0;
      baseRow.pes_planta_kg = p1.actualWeightKg ? r1(p1.actualWeightKg) : "";
    }
    baseRow.handgrip_planta_kg = patient.ewgsopHandgripKg ?? "";
    baseRow.sarcopenia_planta = ewMap[mFirst.ewgsop2.diagnosis] ?? 4;
    rows.push(baseRow);

    // Files repetitives UCI (F2)
    uciDays.forEach((d, idx) => {
      const m = computeMetrics(patient, d);
      const r = makeEmptyRow();
      r.redcap_repeat_instrument = "f2_seguiment_diari_uci";
      r.redcap_repeat_instance = idx + 1;
      r.uci_dia_num = idx + 1;
      r.uci_data_dia = toDmy(d.date);
      const hasAny = d.oralActive || m.supplements.items.length > 0 || d.neActive || d.npActive;
      r.uci_via_dia___1 = d.oralActive ? 1 : 0;
      r.uci_via_dia___2 = m.supplements.items.length > 0 ? 1 : 0;
      r.uci_via_dia___3 = d.neActive ? 1 : 0;
      r.uci_via_dia___4 = d.npActive ? 1 : 0;
      r.uci_via_dia___6 = hasAny ? 0 : 1;
      r.uci_metode_obj = d.energyMethod === "ic" ? 2 : 1;
      r.uci_obj_kcal = r0(m.targets.energyKcal);
      r.uci_obj_prot = r1(m.targets.proteinG);

      const sgKcal = (Number(d.sgConcentration) || 0.05) * (Number(d.sgVolumeMl) || 0) * 4;
      const propKcal = (Number(d.propofolVolumeMl) || 0) * 1.1;
      const citKcal = ((Number(d.citrateVolumeMl) || 0) * 12) / 100;
      const altKcal = (Number(d.clevidipineVolumeMl) || 0) * 2 + (Number(d.lactuloseUnits) || 0) * 40;
      r.uci_nonutr_sg_kcal = r0(sgKcal);
      r.uci_nonutr_propofol_kcal = r0(propKcal);
      r.uci_nonutr_citrat_kcal = r0(citKcal);
      r.uci_nonutr_altres_kcal = r0(altKcal);

      r.uci_pautat_kcal = r0(m.prescribed.nutrKcal);
      r.uci_pautat_prot = r1(m.prescribed.proteinG);
      r.uci_real_oral_kcal = r0(m.oralTray.kcal + m.supplements.kcal);
      r.uci_real_ne_kcal = r0(m.ne.kcal);
      r.uci_real_np_kcal = r0(m.np.kcal);
      r.uci_real_total_prot = r1(m.totals.proteinG);
      r.uci_real_total_lip = r1(m.totals.lipidsG);
      r.uci_glucemia_mitjana = d.glyMean ?? "";
      r.uci_insulina_24h = m.iri ? r0(m.iri.totalInsulin) : "";
      rows.push(r);
    });

    // Files repetitives Planta Dies 1-7 (F4)
    plantaDays.forEach((d, idx) => {
      const m = computeMetrics(patient, d);
      const r = makeEmptyRow();
      r.redcap_repeat_instrument = "f4_seguiment_diari_planta_7d";
      r.redcap_repeat_instance = idx + 1;
      r.planta_dia_num = idx + 1;
      r.planta_data_dia = toDmy(d.date);
      const hasAny = d.oralActive || m.supplements.items.length > 0 || d.neActive || d.npActive;
      r.planta_via_dia___1 = d.oralActive ? 1 : 0;
      r.planta_via_dia___2 = m.supplements.items.length > 0 ? 1 : 0;
      r.planta_via_dia___3 = d.neActive ? 1 : 0;
      r.planta_via_dia___4 = d.npActive ? 1 : 0;
      r.planta_via_dia___5 = hasAny ? 0 : 1;
      if (d.oralActive) {
        const pct = m.oralTray.globalEatenPct;
        r.planta_comstock_pct = pct >= 88 ? 100 : pct >= 63 ? 75 : pct >= 38 ? 50 : pct >= 13 ? 25 : 0;
      }
      r.planta_sno_pautats = r1(m.supplements.prescribedUnitsTotal);
      r.planta_sno_reals = r1(m.supplements.realUnitsTotal);
      r.planta_obj_kcal = r0(m.targets.energyKcal);
      r.planta_obj_prot = r1(m.targets.proteinG);
      r.planta_nonutr_sg_kcal = r0(m.nonNutr.kcal);
      r.planta_real_oral_kcal = r0(m.oralTray.kcal);
      r.planta_real_sno_kcal = r0(m.supplements.kcal);
      r.planta_real_ne_kcal = r0(m.ne.kcal);
      r.planta_real_np_kcal = r0(m.np.kcal);
      r.planta_real_total_prot = r1(m.totals.proteinG);
      r.planta_real_total_lip = r1(m.totals.lipidsG);
      rows.push(r);
    });

    const csvContent =
      [cols.map(csvQ).join(","), ...rows.map((row) => cols.map((c) => csvQ(row[c])).join(","))].join("\n") + "\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `REDCap_Import_${recordId}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  // =========================================================================
  // MODALS DE SUPORT (GRÀFICA EVOLUTIVA INTERACTIVA I CATÀLEG HUMT)
  // =========================================================================
  const evoChartState = {
    mode: "energy", // energy | protein | adequacy
    showDayTarget: true,
    ref15: false,
    ref20: false,
    ref25: false,
    ref30: false,
    pref12: false,
    pref15: false,
    pref18: false,
    pref20: false,
    // Paràmetres nutricionals i d'adequació (panell inferior sincronitzat)
    proteinTotal: false,
    adequacyKcal: false,
    adequacyProt: false,
    deficitKcal: false,
    volumeTotal: false,
    nBalance: false,
    ucr: false,
    // Paràmetres clínics i glicèmia
    weight: false,
    glyMean: false,
    glyMax: false,
    insulin: false,
    iri: false,
    // Analítica diària / setmanal
    phosphate: false,
    ast: false,
    alt: false,
    ggt: false,
    fa: false,
    tg: false,
    pcr: false,
    albumin: false,
    prealbumin: false,
    iron: false,
    ferritin: false,
    transferrin: false,
    tsi: false,
    vitd: false,
    thiamine: false
  };

  function renderModals(patient, day) {
    const modeBarEl = document.getElementById("evolution-mode-bar");
    const chartEl = document.getElementById("evolution-svg-chart");
    const legendEl = document.getElementById("evolution-legend-bar");
    const varsEl = document.getElementById("evolution-vars-selector");
    const list = patient.days.map((d) => ({ day: d, metrics: computeMetrics(patient, d) }));
    const mode = evoChartState.mode || "energy";

    const intakeColors = [
      { key: "nonNutr", label: "No Nutricionals", color: "#8b5cf6" },
      { key: "oral", label: "Via Oral (Safata)", color: "#10b981" },
      { key: "sno", label: "Suplements Orals (SNO)", color: "#f59e0b" },
      { key: "ne", label: "Nutrició Enteral (NE)", color: "#38bdf8" },
      { key: "np", label: "Nutrició Parenteral (NP)", color: "#f472b6" }
    ];

    const energyRefDefs = [
      { key: "ref15", valKg: 15, label: "15 kcal/kg", color: "#d97706" },
      { key: "ref20", valKg: 20, label: "20 kcal/kg", color: "#0d9488" },
      { key: "ref25", valKg: 25, label: "25 kcal/kg", color: "#2563eb" },
      { key: "ref30", valKg: 30, label: "30 kcal/kg", color: "#7c3aed" }
    ];

    const proteinRefDefs = [
      { key: "pref12", valKg: 1.2, label: "1,2 g/kg", color: "#d97706" },
      { key: "pref15", valKg: 1.5, label: "1,5 g/kg", color: "#0d9488" },
      { key: "pref18", valKg: 1.8, label: "1,8 g/kg", color: "#2563eb" },
      { key: "pref20", valKg: 2.0, label: "2,0 g/kg", color: "#7c3aed" }
    ];

    const overlayVarDefs = [
      // Grup 1: Nutrició i Adequació
      { group: "nutr", key: "proteinTotal", label: "🥩 Proteïnes totals (g/24h)", short: "Proteïnes", unit: "g", color: "#0f766e", dec: 1, getVal: (d, dm) => numOrNull(dm.totals.proteinG) },
      { group: "nutr", key: "adequacyKcal", label: "🎯 % Adequació Kcal", short: "Adeq. Kcal", unit: "%", color: "#1d4ed8", dec: 0, getVal: (d, dm) => numOrNull(dm.totals.kcalAdequacyPct) },
      { group: "nutr", key: "adequacyProt", label: "🎯 % Adequació Proteïnes", short: "Adeq. Prot", unit: "%", color: "#15803d", dec: 0, getVal: (d, dm) => numOrNull(dm.totals.proteinAdequacyPct) },
      { group: "nutr", key: "deficitKcal", label: "⚡ Balanç/Dèficit Kcal", short: "Balanç Kcal", unit: "kcal", color: "#b45309", dec: 0, getVal: (d, dm) => numOrNull(dm.totals.deficitKcal) },
      { group: "nutr", key: "volumeTotal", label: "💧 Volum total (ml/24h)", short: "Volum", unit: "ml", color: "#0369a1", dec: 0, getVal: (d, dm) => (dm.totals.volumeMl > 0 ? dm.totals.volumeMl : null) },
      { group: "nutr", key: "nBalance", label: "🧪 Balanç Nitrogenat (g/24h)", short: "Balanç N", unit: "g", color: "#6d28d9", dec: 1, getVal: (d, dm) => (dm.nitrogen.hasUrea24h ? dm.nitrogen.balance : null) },
      { group: "nutr", key: "ucr", label: "📈 UCR (Urea/Creatinina)", short: "UCR", unit: "", color: "#9333ea", dec: 0, getVal: (d, dm) => (dm.ucr ? dm.ucr.ucrSI : null) },
      // Grup 2: Clínica i Glicèmia
      { group: "clin", key: "weight", label: "⚖️ Pes del dia (kg)", short: "Pes", unit: "kg", color: "#0f172a", dec: 1, getVal: (d, dm) => numOrNull(dm.anthropometry.actualWeight) },
      { group: "clin", key: "glyMean", label: "🩸 Glicèmia mitjana (mg/dL)", short: "Glic. mitj.", unit: "mg/dL", color: "#c2410c", dec: 0, getVal: (d) => numOrNull(d.glyMean) },
      { group: "clin", key: "glyMax", label: "🩸 Glicèmia màxima (mg/dL)", short: "Glic. màx.", unit: "mg/dL", color: "#dc2626", dec: 0, getVal: (d) => numOrNull(d.glyMax) },
      { group: "clin", key: "insulin", label: "💉 Insulina 24h (UI)", short: "Insulina", unit: "UI", color: "#7e22ce", dec: 0, getVal: (d) => numOrNull(d.insulin24h) },
      { group: "clin", key: "iri", label: "📊 IRI (UI/g HC)", short: "IRI", unit: "UI/g", color: "#a21caf", dec: 2, getVal: (d, dm) => (dm.iri && dm.iri.perGCarbs !== null ? dm.iri.perGCarbs : null) },
      // Grup 3: Analítica Diària / Setmanal (colors d'alt contrast, Fosfat en indigo fosc #4338ca ben diferent de Via Oral/NE)
      { group: "lab", key: "phosphate", label: "🦴 Fosfat (mg/dL)", short: "Fosfat", unit: "mg/dL", color: "#4338ca", dec: 1, getVal: (d) => numOrNull(d.labPhosphate) },
      { group: "lab", key: "ast", label: "🧬 AST (U/L)", short: "AST", unit: "U/L", color: "#9f1239", dec: 0, getVal: (d) => numOrNull(d.labAst) },
      { group: "lab", key: "alt", label: "🧬 ALT (U/L)", short: "ALT", unit: "U/L", color: "#e11d48", dec: 0, getVal: (d) => numOrNull(d.labAlt) },
      { group: "lab", key: "ggt", label: "🧪 gGT (U/L)", short: "gGT", unit: "U/L", color: "#6b21a8", dec: 0, getVal: (d) => numOrNull(d.labGgt) },
      { group: "lab", key: "fa", label: "🧪 FA (U/L)", short: "FA", unit: "U/L", color: "#86198f", dec: 0, getVal: (d) => numOrNull(d.labFa) },
      { group: "lab", key: "tg", label: "💧 Triglicèrids (mg/dL)", short: "TG", unit: "mg/dL", color: "#d97706", dec: 0, getVal: (d) => numOrNull(d.labTg) },
      { group: "lab", key: "pcr", label: "🔥 PCR (mg/L)", short: "PCR", unit: "mg/L", color: "#b91c1c", dec: 1, getVal: (d) => numOrNull(d.labPcr) },
      { group: "lab", key: "albumin", label: "🧪 Albúmina (g/L)", short: "Albúmina", unit: "g/L", color: "#0e7490", dec: 1, getVal: (d) => numOrNull(d.labAlbumin) },
      { group: "lab", key: "prealbumin", label: "🧬 Prealbúmina (mg/dL)", short: "Prealbúm.", unit: "mg/dL", color: "#047857", dec: 1, getVal: (d) => numOrNull(d.labPrealbumin) },
      { group: "lab", key: "iron", label: "🧲 Ferro (µg/dL)", short: "Ferro", unit: "µg/dL", color: "#475569", dec: 0, getVal: (d) => numOrNull(d.labIron) },
      { group: "lab", key: "ferritin", label: "🧲 Ferritina (ng/mL)", short: "Ferritina", unit: "ng/mL", color: "#1e293b", dec: 0, getVal: (d) => numOrNull(d.labFerritin) },
      { group: "lab", key: "transferrin", label: "🧲 Transferrina (mg/dL)", short: "Transferr.", unit: "mg/dL", color: "#64748b", dec: 0, getVal: (d) => numOrNull(d.labTransferrin) },
      { group: "lab", key: "tsi", label: "🧲 IST (%)", short: "IST", unit: "%", color: "#0284c7", dec: 0, getVal: (d) => numOrNull(d.labTsi) },
      { group: "lab", key: "vitd", label: "☀️ Vitamina D (ng/mL)", short: "Vit D", unit: "ng/mL", color: "#a16207", dec: 0, getVal: (d) => numOrNull(d.labVitD) },
      { group: "lab", key: "thiamine", label: "💊 Tiamina B1 (nmol/L)", short: "Tiamina", unit: "nmol/L", color: "#166534", dec: 0, getVal: (d) => numOrNull(d.labThiamine) }
    ];

    const activeOverlays = overlayVarDefs.filter((ov) => evoChartState[ov.key]);

    // 0. Targetes automàtiques d'Anàlisi de Tendències, Transicions Metabòliques i Empitjoraments
    const insightsEl = document.getElementById("evolution-clinical-insights");
    if (insightsEl) {
      const uciList = list.filter((x) => x.day.location === "UCI");
      const plantaList = list.filter((x) => x.day.location === "PLANTA");
      const avgOf = (arr, fn) => (arr.length ? arr.reduce((a, x) => a + fn(x), 0) / arr.length : null);

      const uciKcalPct = avgOf(uciList, (x) => x.metrics.totals.kcalAdequacyPct);
      const uciProtPct = avgOf(uciList, (x) => x.metrics.totals.proteinAdequacyPct);
      const plKcalPct = avgOf(plantaList, (x) => x.metrics.totals.kcalAdequacyPct);
      const plProtPct = avgOf(plantaList, (x) => x.metrics.totals.proteinAdequacyPct);
      const allKcalPct = avgOf(list, (x) => x.metrics.totals.kcalAdequacyPct) || 0;
      const allProtPct = avgOf(list, (x) => x.metrics.totals.proteinAdequacyPct) || 0;

      const cumDefKcal = list.reduce((a, x) => a + (x.metrics.totals.deficitKcal || 0), 0);
      const cumDefProt = list.reduce((a, x) => a + ((x.metrics.totals.proteinG || 0) - (x.metrics.targets.proteinG || 0)), 0);

      // Detecció automàtica de transicions metabòliques i signes d'empitjorament
      const trendBadges = [];
      const pcrPts = list.map((x) => numOrNull(x.day.labPcr)).filter((v) => v !== null);
      const phosPts = list.map((x) => numOrNull(x.day.labPhosphate)).filter((v) => v !== null);
      const insPts = list.map((x) => numOrNull(x.day.insulin24h)).filter((v) => v !== null);
      const glyPts = list.map((x) => numOrNull(x.day.glyMean)).filter((v) => v !== null);
      const ucrPts = list.map((x) => (x.metrics.ucr ? x.metrics.ucr.ucrSI : null)).filter((v) => v !== null);
      const nBalPts = list.map((x) => (x.metrics.nitrogen.hasUrea24h ? x.metrics.nitrogen.balance : null)).filter((v) => v !== null);

      if (insPts.length >= 2) {
        const dIns = ((insPts[insPts.length - 1] - insPts[0]) / Math.max(1, insPts[0])) * 100;
        if (dIns <= -20) trendBadges.push({ bg: "#dcfce7", col: "#15803d", txt: `🟢 Transició anabòlica: Insulina ${fmt(dIns, 0)}%` });
        else if (dIns >= 30) trendBadges.push({ bg: "#fee2e2", col: "#b91c1c", txt: `🔴 Resistència insulina en ascens (+${fmt(dIns, 0)}%)` });
      }
      if (pcrPts.length >= 2) {
        const lastP = pcrPts[pcrPts.length - 1];
        const prevP = pcrPts[pcrPts.length - 2];
        if (lastP > 100 && lastP > prevP * 1.25) trendBadges.push({ bg: "#fee2e2", col: "#b91c1c", txt: `🔴 Repunt inflamatori: PCR ${fmt(prevP, 0)} → ${fmt(lastP, 0)} mg/L` });
        else if (prevP > 40 && lastP < prevP * 0.7) trendBadges.push({ bg: "#dcfce7", col: "#15803d", txt: `🟢 Resolució inflamatòria: PCR ${fmt(prevP, 0)} → ${fmt(lastP, 0)}` });
      }
      if (phosPts.some((v) => v < 2.5)) {
        const minPh = Math.min(...phosPts);
        trendBadges.push({ bg: "#fef3c7", col: "#b45309", txt: `⚠️ Hipofosfatèmia detectada (mín ${fmt(minPh, 1)} mg/dL · vigilar refeeding)` });
      }
      if (glyPts.some((v) => v > 180)) {
        trendBadges.push({ bg: "#ffedd5", col: "#c2410c", txt: `⚠️ Hiperglucèmia >180 mg/dL en seguiment` });
      }
      if (ucrPts.length && ucrPts[ucrPts.length - 1] > 140) {
        trendBadges.push({ bg: "#fee2e2", col: "#b91c1c", txt: `🔴 Catabolisme elevat (UCR ${fmt(ucrPts[ucrPts.length - 1], 0)})` });
      }
      if (nBalPts.length && nBalPts[nBalPts.length - 1] > 2) {
        trendBadges.push({ bg: "#dcfce7", col: "#15803d", txt: `🟢 Balanç N anabòlic (+${fmt(nBalPts[nBalPts.length - 1], 1)} g/24h)` });
      }
      if (uciKcalPct !== null && plKcalPct !== null && plKcalPct < uciKcalPct - 12) {
        trendBadges.push({ bg: "#fef3c7", col: "#92400e", txt: `📉 Caiguda en transició UCI → Planta (${fmt(uciKcalPct, 0)}% → ${fmt(plKcalPct, 0)}% Kcal)` });
      }

      insightsEl.innerHTML = `
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:10px 12px;">
          <div style="font-size:10.5px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">🎯 Adequació Mitjana (${list.length} dies)</div>
          <div style="font-size:14px; font-weight:800; color:#0f172a; margin-top:2px;">
            Kcal: <span style="color:${allKcalPct >= 80 ? "#15803d" : allKcalPct >= 65 ? "#d97706" : "#dc2626"};">${fmt(allKcalPct, 0)}%</span> ·
            Prot: <span style="color:${allProtPct >= 80 ? "#15803d" : allProtPct >= 65 ? "#d97706" : "#dc2626"};">${fmt(allProtPct, 0)}%</span>
          </div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
            ${uciKcalPct !== null ? `UCI (${uciList.length}d): <strong>${fmt(uciKcalPct, 0)}%</strong> Kcal / <strong>${fmt(uciProtPct, 0)}%</strong> Prot` : "Sense dies UCI"}
            ${plKcalPct !== null ? ` · Planta (${plantaList.length}d): <strong>${fmt(plKcalPct, 0)}%</strong> Kcal / <strong>${fmt(plProtPct, 0)}%</strong> Prot` : ""}
          </div>
        </div>
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:10px 12px;">
          <div style="font-size:10.5px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">⚡ Balanç Acumulat Estada</div>
          <div style="font-size:14px; font-weight:800; color:${cumDefKcal < -2000 ? "#dc2626" : cumDefKcal < 0 ? "#b45309" : "#15803d"}; margin-top:2px;">
            ${cumDefKcal >= 0 ? "+" : ""}${fmt(cumDefKcal, 0)} kcal · ${cumDefProt >= 0 ? "+" : ""}${fmt(cumDefProt, 0)} g Prot
          </div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
            ${cumDefKcal < -4000 ? "🚨 Dèficit energètic acumulat important" : cumDefKcal < 0 ? "Dèficit calòric acumulat respecte als objectius" : "✅ Cobertura acumulada assolida"}
          </div>
        </div>
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:10px 12px;">
          <div style="font-size:10.5px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">🔬 Transicions i Alertes Metabòliques</div>
          <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
            ${
              trendBadges.length > 0
                ? trendBadges
                    .map((b) => `<span style="font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:999px; background:${b.bg}; color:${b.col};">${b.txt}</span>`)
                    .join("")
                : `<span style="font-size:11.5px; color:var(--text-muted);">Registra paràmetres metabòlics (PCR, Fosfat, Insulina, UCR) per detectar transicions automàticament.</span>`
            }
          </div>
        </div>
      `;
    }

    // Barra superior de mode principal + Perfils Clínics ràpids (1 clic)
    if (modeBarEl) {
      const modes = [
        { id: "energy", label: "🔥 Energia (kcal/24h)" },
        { id: "protein", label: "🥩 Proteïnes (g/24h)" },
        { id: "adequacy", label: "📊 % Adequació (Kcal i Prot)" }
      ];
      modeBarEl.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
          ${modes
            .map(
              (md) => `
              <button type="button" class="btn btn-sm ${mode === md.id ? "btn-primary" : "btn-outline"} evo-mode-btn" data-evo-mode="${md.id}" style="font-weight:800;">
                ${md.label}
              </button>
            `
            )
            .join("")}
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
          <span style="font-size:11px; font-weight:800; color:var(--text-muted);">Perfils ràpids:</span>
          <button type="button" class="btn btn-sm btn-soft-green evo-preset-btn" data-evo-preset="catab" style="font-size:11px;">🔥 Catabolisme / Anabolisme</button>
          <button type="button" class="btn btn-sm btn-soft-green evo-preset-btn" data-evo-preset="refeed" style="font-size:11px;">🦴 Refeeding / Hepàtic</button>
          <button type="button" class="btn btn-sm btn-soft-green evo-preset-btn" data-evo-preset="trans" style="font-size:11px;">🏥 Transició UCI→Planta</button>
          ${
            activeOverlays.length > 0
              ? `<button type="button" class="btn btn-sm btn-danger-outline" id="btn-evo-clear-vars" style="font-size:11px;">✕ Netejar (${activeOverlays.length})</button>`
              : ""
          }
        </div>
      `;
      modeBarEl.querySelectorAll(".evo-mode-btn").forEach((b) => {
        b.addEventListener("click", () => {
          evoChartState.mode = b.getAttribute("data-evo-mode") || "energy";
          renderModals(patient, day);
        });
      });
      modeBarEl.querySelectorAll(".evo-preset-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const pr = b.getAttribute("data-evo-preset");
          overlayVarDefs.forEach((ov) => (evoChartState[ov.key] = false));
          if (pr === "catab") {
            evoChartState.mode = "energy";
            evoChartState.ucr = true;
            evoChartState.nBalance = true;
            evoChartState.pcr = true;
            evoChartState.insulin = true;
          } else if (pr === "refeed") {
            evoChartState.mode = "energy";
            evoChartState.phosphate = true;
            evoChartState.glyMean = true;
            evoChartState.ast = true;
            evoChartState.alt = true;
          } else if (pr === "trans") {
            evoChartState.mode = "adequacy";
            evoChartState.weight = true;
            evoChartState.prealbumin = true;
            evoChartState.albumin = true;
          }
          renderModals(patient, day);
        });
      });
      document.getElementById("btn-evo-clear-vars")?.addEventListener("click", () => {
        overlayVarDefs.forEach((ov) => (evoChartState[ov.key] = false));
        renderModals(patient, day);
      });
    }

    // Llegenda del panell nutricional superior
    if (legendEl) {
      if (mode === "adequacy") {
        legendEl.innerHTML = `
          <span style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; background:#fff; border:1px solid #e2e8f0; border-radius:999px; padding:3px 9px;">
            <span style="width:10px; height:10px; border-radius:3px; background:#0284c7; display:inline-block;"></span> % Adequació Energia (Kcal)
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; background:#fff; border:1px solid #e2e8f0; border-radius:999px; padding:3px 9px;">
            <span style="width:10px; height:10px; border-radius:3px; background:#0d9488; display:inline-block;"></span> % Adequació Proteïnes
          </span>
          <span style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; border-radius:999px; padding:3px 9px;">
            <span style="width:12px; height:10px; border-radius:2px; background:#bbf7d0; display:inline-block;"></span> Franja òptima 80–100%
          </span>
        `;
      } else {
        const shownRoutes = mode === "protein" ? intakeColors.filter((c) => c.key !== "nonNutr") : intakeColors;
        legendEl.innerHTML =
          shownRoutes
            .map(
              (ic) => `
              <span style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; background:#fff; border:1px solid #e2e8f0; border-radius:999px; padding:3px 9px;">
                <span style="width:10px; height:10px; border-radius:3px; background:${ic.color}; display:inline-block;"></span>
                ${ic.label}
              </span>
            `
            )
            .join("") +
          (evoChartState.showDayTarget
            ? `<span style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:800; background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; border-radius:999px; padding:3px 9px;">
                 <span style="width:14px; border-top:2.5px dashed #dc2626; display:inline-block;"></span>
                 Objectiu del dia (${mode === "protein" ? "g/kg" : "kcal/kg"})
               </span>`
            : "");
      }
    }

    if (chartEl) {
      // Gràfica més gran, clara i espaiada per analitzar tendències i transicions clíniques
      const padL = 66,
        padR = 142,
        padT = 56,
        padB = 60;
      const minColW = 108;
      const w = Math.max(1040, padL + padR + Math.max(1, list.length) * minColW);
      const plotW = w - padL - padR;
      const groupW = plotW / Math.max(1, list.length);
      const dayCenters = list.map((_, i) => padL + i * groupW + groupW / 2);

      // ======================== PANELL SUPERIOR (NUTRICIÓ) ========================
      const hTop = 395;
      const plotH = hTop - padT - padB;
      const refWorkWeight =
        list.length > 0 ? list[list.length - 1].metrics.anthropometry.workWeight || patient.admissionWeightKg || 70 : 70;

      let topGridSvg = "";
      let topRefLinesSvg = "";
      let topBarsSvg = "";
      let topTargetSvg = "";
      let yAxisTitle = "Energia (kcal / 24h)";

      // Bandes suaus d'ubicació (Pre-UCI / UCI / Planta), cinta de fase clínica superior i línies de transició
      let vGuidesTop = "";
      const phasePalette = {
        aguda: { bg: "#fee2e2", col: "#991b1b", txt: "Aguda" },
        aguda_estable: { bg: "#fef3c7", col: "#92400e", txt: "Ag. estable" },
        estable: { bg: "#dcfce7", col: "#166534", txt: "Estable" }
      };
      list.forEach(({ day: d }, i) => {
        const x0 = padL + i * groupW;
        const cx = dayCenters[i];
        if (d.location === "PRE_UCI") {
          vGuidesTop += `<rect x="${x0}" y="${padT}" width="${groupW}" height="${plotH}" fill="#fffbeb" opacity="0.65"/>`;
        } else if (d.location === "PLANTA") {
          vGuidesTop += `<rect x="${x0}" y="${padT}" width="${groupW}" height="${plotH}" fill="#f0f9ff" opacity="0.72"/>`;
        }
        vGuidesTop += `<line x1="${cx}" y1="${padT}" x2="${cx}" y2="${padT + plotH}" stroke="#f1f5f9" stroke-width="1"/>`;
        // Cinta superior de fase clínica
        const ph = phasePalette[d.clinicalPhase] || phasePalette.aguda;
        vGuidesTop += `<rect x="${cx - 32}" y="8" width="64" height="16" rx="8" fill="${ph.bg}"/>`;
        vGuidesTop += `<text x="${cx}" y="19" text-anchor="middle" font-size="8.8" font-weight="800" fill="${ph.col}">${ph.txt}</text>`;
        // Marcador vertical de transició d'ubicació (ex: UCI -> Planta)
        if (i > 0 && list[i - 1].day.location !== d.location) {
          const prevL = list[i - 1].day.location === "PRE_UCI" ? "Pre-UCI" : list[i - 1].day.location;
          const curL = d.location === "PRE_UCI" ? "Pre-UCI" : d.location;
          vGuidesTop += `<line x1="${x0}" y1="26" x2="${x0}" y2="${padT + plotH}" stroke="#0284c7" stroke-width="2" stroke-dasharray="5,4"/>`;
          vGuidesTop += `<rect x="${x0 - 46}" y="27" width="92" height="16" rx="4" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1"/>`;
          vGuidesTop += `<text x="${x0}" y="38" text-anchor="middle" font-size="8.8" font-weight="800" fill="#0369a1">🏥 ${prevL} → ${curL}</text>`;
        }
      });

      if (mode === "adequacy") {
        yAxisTitle = "Adequació (%)";
        const maxPct = Math.max(120, ...list.map((x) => Math.max(x.metrics.totals.kcalAdequacyPct, x.metrics.totals.proteinAdequacyPct) * 1.15));
        const roundedMax = Math.ceil(maxPct / 20) * 20;

        // Franja òptima 80% - 100%
        const y100 = padT + plotH - (100 / roundedMax) * plotH;
        const y80 = padT + plotH - (80 / roundedMax) * plotH;
        const y70 = padT + plotH - (70 / roundedMax) * plotH;
        topGridSvg += `<rect x="${padL}" y="${y100}" width="${plotW}" height="${Math.max(1, y80 - y100)}" fill="#dcfce7" opacity="0.55"/>`;

        const steps = 5;
        for (let s = 0; s <= steps; s++) {
          const val = (roundedMax / steps) * s;
          const y = padT + plotH - (val / roundedMax) * plotH;
          topGridSvg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
          topGridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b" font-weight="600">${fmt(val, 0)}%</text>`;
        }

        // Línies de referència 100% i 70%
        topRefLinesSvg += `<line x1="${padL}" y1="${y100}" x2="${w - padR}" y2="${y100}" stroke="#15803d" stroke-width="1.8" stroke-dasharray="6,4"/>`;
        topRefLinesSvg += `<rect x="${w - padR + 6}" y="${y100 - 9}" width="114" height="18" rx="4" fill="#dcfce7"/>`;
        topRefLinesSvg += `<text x="${w - padR + 12}" y="${y100 + 3.5}" font-size="10" font-weight="800" fill="#15803d">Objectiu 100%</text>`;

        topRefLinesSvg += `<line x1="${padL}" y1="${y70}" x2="${w - padR}" y2="${y70}" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,4"/>`;
        topRefLinesSvg += `<rect x="${w - padR + 6}" y="${y70 - 9}" width="114" height="18" rx="4" fill="#fef3c7"/>`;
        topRefLinesSvg += `<text x="${w - padR + 12}" y="${y70 + 3.5}" font-size="10" font-weight="800" fill="#b45309">Llindar 70%</text>`;

        const subW = Math.min(26, Math.max(14, groupW * 0.28));
        list.forEach(({ day: d, metrics: dm }, i) => {
          const cx = dayCenters[i];
          const kPct = Math.max(0, dm.totals.kcalAdequacyPct || 0);
          const pPct = Math.max(0, dm.totals.proteinAdequacyPct || 0);
          const kh = (kPct / roundedMax) * plotH;
          const ph = (pPct / roundedMax) * plotH;
          const ky = padT + plotH - kh;
          const py = padT + plotH - ph;

          topBarsSvg += `<rect x="${cx - subW - 2}" y="${ky}" width="${subW}" height="${Math.max(2, kh)}" fill="#0284c7" rx="3"><title>Dia ${d.dayNumber}: Energia ${fmt(kPct, 0)}% (${fmt(dm.totals.kcal, 0)} / ${fmt(dm.targets.energyKcal, 0)} kcal)</title></rect>`;
          topBarsSvg += `<text x="${cx - subW / 2 - 2}" y="${Math.max(padT + 10, ky - 5)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0369a1">${fmt(kPct, 0)}%</text>`;

          topBarsSvg += `<rect x="${cx + 2}" y="${py}" width="${subW}" height="${Math.max(2, ph)}" fill="#0d9488" rx="3"><title>Dia ${d.dayNumber}: Proteïnes ${fmt(pPct, 0)}% (${fmt(dm.totals.proteinG, 1)} / ${fmt(dm.targets.proteinG, 1)} g)</title></rect>`;
          topBarsSvg += `<text x="${cx + subW / 2 + 2}" y="${Math.max(padT + 10, py - 5)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0f766e">${fmt(pPct, 0)}%</text>`;
        });
      } else {
        const isProt = mode === "protein";
        yAxisTitle = isProt ? "Proteïnes (g / 24h)" : "Energia (kcal / 24h)";
        const activeRefDefs = isProt ? proteinRefDefs : energyRefDefs;
        const activeRefs = activeRefDefs.filter((r) => evoChartState[r.key]);
        const activeRefVals = activeRefs.map((r) => r.valKg * refWorkWeight);
        const rawMax = Math.max(
          isProt ? 120 : 2200,
          ...list.map((x) =>
            isProt
              ? Math.max(x.metrics.totals.proteinG, x.metrics.targets.proteinG) * 1.24
              : Math.max(x.metrics.totals.kcal, x.metrics.targets.energyKcal) * 1.24
          ),
          ...activeRefVals.map((v) => v * 1.15)
        );
        const stepBase = isProt ? 20 : 500;
        const roundedMax = Math.ceil(rawMax / stepBase) * stepBase;
        const barW = Math.min(54, Math.max(26, groupW * 0.5));

        const steps = 4;
        for (let s = 0; s <= steps; s++) {
          const val = (roundedMax / steps) * s;
          const y = padT + plotH - (val / roundedMax) * plotH;
          topGridSvg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
          topGridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748b" font-weight="600">${fmt(val, 0)}</text>`;
        }

        activeRefs.forEach((rf) => {
          const rv = rf.valKg * refWorkWeight;
          const ry = padT + plotH - (rv / roundedMax) * plotH;
          topRefLinesSvg += `<line x1="${padL}" y1="${ry}" x2="${w - padR}" y2="${ry}" stroke="${rf.color}" stroke-width="1.8" stroke-dasharray="6,4" opacity="0.9"/>`;
          topRefLinesSvg += `<rect x="${w - padR + 6}" y="${ry - 9}" width="116" height="18" rx="4" fill="${rf.color}" opacity="0.14"/>`;
          topRefLinesSvg += `<text x="${w - padR + 11}" y="${ry + 3.5}" font-size="9.5" font-weight="800" fill="${rf.color}">${rf.label} (${fmt(rv, 0)})</text>`;
        });

        const targetPts = [];
        list.forEach(({ day: d, metrics: dm }, i) => {
          const cx = dayCenters[i];
          const x = cx - barW / 2;
          let curY = padT + plotH;

          const segments = isProt
            ? [
                { val: dm.oralTray.proteinG, c: "#10b981", name: "Oral" },
                { val: dm.supplements.proteinG, c: "#f59e0b", name: "SNO" },
                { val: dm.ne.proteinG, c: "#38bdf8", name: "NE" },
                { val: dm.np.proteinG, c: "#f472b6", name: "NP" }
              ]
            : [
                { val: dm.nonNutr.kcal, c: "#8b5cf6", name: "No Nutr." },
                { val: dm.oralTray.kcal, c: "#10b981", name: "Oral" },
                { val: dm.supplements.kcal, c: "#f59e0b", name: "SNO" },
                { val: dm.ne.kcal, c: "#38bdf8", name: "NE" },
                { val: dm.np.kcal, c: "#f472b6", name: "NP" }
              ];

          segments.forEach((seg) => {
            if (seg.val > 0) {
              const bh = (seg.val / roundedMax) * plotH;
              curY -= bh;
              topBarsSvg += `<rect x="${x}" y="${curY}" width="${barW}" height="${Math.max(1.5, bh)}" fill="${seg.c}" rx="2"><title>Dia ${d.dayNumber} · ${seg.name}: ${fmt(seg.val, isProt ? 1 : 0)} ${isProt ? "g" : "kcal"}</title></rect>`;
            }
          });

          const tVal = isProt ? dm.targets.proteinG : dm.targets.energyKcal;
          const ty = padT + plotH - (tVal / roundedMax) * plotH;
          const perKg =
            dm.anthropometry.workWeight > 0
              ? tVal / dm.anthropometry.workWeight
              : Number(isProt ? d.proteinPerKgTarget : d.kcalPerKgTarget) || 0;
          const targetKey = isProt ? `${fmt(perKg, 1)}` : `${fmt(perKg, 0)}${d.energyMethod === "ic" ? "CI" : ""}`;
          const targetLbl = isProt
            ? `${fmt(perKg, 1)} g/kg`
            : d.energyMethod === "ic"
              ? `${fmt(perKg, 0)} (CI)`
              : `${fmt(perKg, 0)} kcal/kg`;
          const totalVal = isProt ? dm.totals.proteinG : dm.totals.kcal;
          targetPts.push({ cx, ty, barTopY: curY, targetKey, targetLbl, tVal, totalVal, dayNum: d.dayNumber });

          // Etiqueta total sobre la barra (si està massa a prop de la línia vermella d'objectiu, s'ajusta suaument per evitar xoc)
          let totLabelY = curY - 7;
          if (evoChartState.showDayTarget && Math.abs(totLabelY - (ty - 14)) < 18) {
            totLabelY = curY + 13 <= padT + plotH - 6 ? curY + 13 : Math.max(padT + 10, curY - 7);
          }
          const insideBar = totLabelY > curY;
          topBarsSvg += `<text x="${cx}" y="${Math.max(padT + 11, totLabelY)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${insideBar ? "#ffffff" : "#0f172a"}" ${insideBar ? 'style="paint-order:stroke; stroke:#0f172a; stroke-width:2.5px; stroke-linejoin:round;"' : ""}>${fmt(totalVal, isProt ? 1 : 0)}${isProt ? " g" : ""}</text>`;
        });

        // Línia vermella d'objectiu diari NETA I SENSE ATAPAÏMENT:
        // Mostra l'etiqueta vermella només el 1r dia, quan canvia l'objectiu kcal/kg (o g/kg) i l'últim dia si hi ha espai.
        if (evoChartState.showDayTarget && targetPts.length > 0) {
          if (targetPts.length === 1) {
            const pt = targetPts[0];
            topTargetSvg += `<line x1="${pt.cx - barW * 0.72}" y1="${pt.ty}" x2="${pt.cx + barW * 0.72}" y2="${pt.ty}" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="6,4"/>`;
          } else {
            topTargetSvg += `<polyline fill="none" stroke="#ffffff" stroke-width="4.5" points="${targetPts.map((pt) => `${pt.cx},${pt.ty}`).join(" ")}"/>`;
            topTargetSvg += `<polyline fill="none" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6,4" points="${targetPts.map((pt) => `${pt.cx},${pt.ty}`).join(" ")}"/>`;
          }
          let lastLabeledIdx = -99;
          targetPts.forEach((pt, idx) => {
            const prevKey = idx > 0 ? targetPts[idx - 1].targetKey : null;
            const changed = idx === 0 || pt.targetKey !== prevKey;
            const isLastSpaced = idx === targetPts.length - 1 && idx - lastLabeledIdx >= 2;
            const showPill = changed || isLastSpaced;

            topTargetSvg += `<circle cx="${pt.cx}" cy="${pt.ty}" r="4.2" fill="#dc2626" stroke="#ffffff" stroke-width="1.5"><title>Dia ${pt.dayNum} · Objectiu: ${fmt(pt.tVal, isProt ? 1 : 0)} ${isProt ? "g" : "kcal"} (${pt.targetLbl}) · Real: ${fmt(pt.totalVal, isProt ? 1 : 0)} ${isProt ? "g" : "kcal"}</title></circle>`;
            if (showPill) {
              lastLabeledIdx = idx;
              const pillW = Math.max(58, pt.targetLbl.length * 6.2 + 12);
              const pillY = Math.max(12, pt.ty - 24);
              topTargetSvg += `<rect x="${pt.cx - pillW / 2}" y="${pillY}" width="${pillW}" height="17" rx="5" fill="#fef2f2" stroke="#f87171" stroke-width="1"/>`;
              topTargetSvg += `<text x="${pt.cx}" y="${pillY + 12}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b91c1c">${pt.targetLbl}</text>`;
            }
          });
        }
      }

      // Etiquetes d'eix X del panell superior
      let xAxisLabelsTop = "";
      list.forEach(({ day: d }, i) => {
        const cx = dayCenters[i];
        const locShort = d.location === "PRE_UCI" ? "Pre-UCI" : d.location;
        const dayLbl = d.location === "PRE_UCI" ? `Pre ${Math.abs(d.dayNumber)}` : `Dia ${d.dayNumber}`;
        const locColor = d.location === "UCI" ? "#dc2626" : d.location === "PRE_UCI" ? "#d97706" : "#0284c7";
        xAxisLabelsTop += `<text x="${cx}" y="${padT + plotH + 17}" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">${dayLbl}</text>`;
        xAxisLabelsTop += `<text x="${cx}" y="${padT + plotH + 31}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${locColor}">${locShort}</text>`;
        xAxisLabelsTop += `<text x="${cx}" y="${padT + plotH + 44}" text-anchor="middle" font-size="8.5" fill="#64748b">${(d.date || "").slice(5)}</text>`;
      });

      const topSvgHtml = `
        <svg viewBox="0 0 ${w} ${hTop}" style="width:100%; min-width:${Math.min(w, 720)}px; height:auto; background:#fff; border:1px solid var(--border); border-radius:10px; display:block;">
          ${vGuidesTop}
          ${topGridSvg}
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#94a3b8" stroke-width="1.2"/>
          <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#94a3b8" stroke-width="1.2"/>
          <text x="15" y="${padT + plotH / 2}" transform="rotate(-90 15 ${padT + plotH / 2})" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">${yAxisTitle}</text>
          ${topRefLinesSvg}
          ${topBarsSvg}
          ${topTargetSvg}
          ${xAxisLabelsTop}
        </svg>
      `;

      // ======================== PANELL INFERIOR DEDICAT (PARÀMETRES SELECCIONATS · ZERO SOL·LAPAMENT) ========================
      let lowerPanelHtml = "";
      if (activeOverlays.length > 0) {
        const hLow = Math.max(255, 205 + Math.min(5, activeOverlays.length) * 26);
        const lowPadT = 34;
        const lowPadB = 38;
        const lowPlotH = hLow - lowPadT - lowPadB;

        let lowGrid = "";
        // Bandes suaus d'ubicació i línies de transició també sincronitzades al panell inferior
        list.forEach(({ day: d }, i) => {
          const x0 = padL + i * groupW;
          if (d.location === "PRE_UCI") {
            lowGrid += `<rect x="${x0}" y="${lowPadT}" width="${groupW}" height="${lowPlotH}" fill="#fffbeb" opacity="0.5"/>`;
          } else if (d.location === "PLANTA") {
            lowGrid += `<rect x="${x0}" y="${lowPadT}" width="${groupW}" height="${lowPlotH}" fill="#f0f9ff" opacity="0.55"/>`;
          }
          if (i > 0 && list[i - 1].day.location !== d.location) {
            lowGrid += `<line x1="${x0}" y1="${lowPadT}" x2="${x0}" y2="${lowPadT + lowPlotH}" stroke="#0284c7" stroke-width="1.8" stroke-dasharray="5,4"/>`;
          }
        });
        for (let s = 0; s <= 4; s++) {
          const y = lowPadT + (lowPlotH / 4) * s;
          lowGrid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`;
        }
        dayCenters.forEach((cx) => {
          lowGrid += `<line x1="${cx}" y1="${lowPadT}" x2="${cx}" y2="${lowPadT + lowPlotH}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,3"/>`;
        });

        let lowCurvesSvg = "";
        let lowRightLegendSvg = "";
        let lowEmptyNotes = [];

        // Si només hi ha 1 variable activa, dibuixem el seu eix Y real a l'esquerra!
        let singleAxisLabels = "";

        activeOverlays.forEach((ov, ovIdx) => {
          const vals = list.map(({ day: d, metrics: dm }, i) => ({
            i,
            cx: dayCenters[i],
            dayNum: d.dayNumber,
            v: ov.getVal(d, dm)
          }));
          const valid = vals.filter((x) => x.v !== null && x.v !== undefined && !isNaN(x.v));

          const legY = lowPadT + 12 + ovIdx * 30;
          if (!valid.length) {
            lowEmptyNotes.push(ov.short);
            lowRightLegendSvg += `<rect x="${w - padR + 6}" y="${legY - 10}" width="116" height="24" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`;
            lowRightLegendSvg += `<text x="${w - padR + 12}" y="${legY + 1}" font-size="9.5" font-weight="800" fill="${ov.color}">${ov.short}</text>`;
            lowRightLegendSvg += `<text x="${w - padR + 12}" y="${legY + 11}" font-size="8.2" fill="#94a3b8">Sense dades</text>`;
            return;
          }

          const minV = Math.min(...valid.map((x) => x.v));
          const maxV = Math.max(...valid.map((x) => x.v));
          const span = maxV - minV > 0 ? maxV - minV : Math.max(1, Math.abs(maxV) * 0.25);
          const lowBound = minV >= 0 ? Math.max(0, minV - span * 0.22) : minV - span * 0.22;
          const highBound = maxV + span * 0.22;

          if (activeOverlays.length === 1) {
            for (let s = 0; s <= 4; s++) {
              const tickVal = lowBound + ((highBound - lowBound) / 4) * (4 - s);
              const y = lowPadT + (lowPlotH / 4) * s;
              singleAxisLabels += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" font-weight="700" fill="${ov.color}">${fmt(tickVal, ov.dec ?? 0)}</text>`;
            }
          }

          const pts = valid.map((x) => {
            const norm = (x.v - lowBound) / Math.max(0.0001, highBound - lowBound);
            const y = lowPadT + lowPlotH - 12 - norm * (lowPlotH - 24);
            return { cx: x.cx, y, v: x.v, dayNum: x.dayNum };
          });

          if (pts.length > 1) {
            // Halo blanc gruixut sota la línia perquè mai es confongui ni es perdi en creuar-se!
            lowCurvesSvg += `<polyline fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((pt) => `${pt.cx},${pt.y}`).join(" ")}"/>`;
            lowCurvesSvg += `<polyline fill="none" stroke="${ov.color}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((pt) => `${pt.cx},${pt.y}`).join(" ")}"/>`;
          }

          pts.forEach((pt) => {
            const valTxt = `${fmt(pt.v, ov.dec ?? 0)}${ov.unit ? " " + ov.unit : ""}`;
            const pillW = Math.max(40, valTxt.length * 5.8 + 10);
            // Alternar amunt/avall segons l'índex de la corba per evitar col·lisions entre 2+ variables
            const placeBelow = ovIdx % 2 === 1 || pt.y < lowPadT + 24;
            const pillY = placeBelow ? Math.min(lowPadT + lowPlotH - 16, pt.y + 8) : Math.max(lowPadT - 16, pt.y - 23);

            lowCurvesSvg += `<circle cx="${pt.cx}" cy="${pt.y}" r="4.8" fill="${ov.color}" stroke="#ffffff" stroke-width="1.8"><title>Dia ${pt.dayNum} · ${ov.short}: ${valTxt}</title></circle>`;
            lowCurvesSvg += `<rect x="${pt.cx - pillW / 2}" y="${pillY}" width="${pillW}" height="15" rx="4" fill="#ffffff" stroke="${ov.color}" stroke-width="1.1"/>`;
            lowCurvesSvg += `<text x="${pt.cx}" y="${pillY + 10.5}" text-anchor="middle" font-size="9" font-weight="800" fill="${ov.color}">${valTxt}</text>`;
          });

          lowRightLegendSvg += `<rect x="${w - padR + 6}" y="${legY - 10}" width="116" height="25" rx="5" fill="${ov.color}" opacity="0.10" stroke="${ov.color}" stroke-width="0.8"/>`;
          lowRightLegendSvg += `<circle cx="${w - padR + 15}" cy="${legY + 2}" r="4" fill="${ov.color}"/>`;
          lowRightLegendSvg += `<text x="${w - padR + 23}" y="${legY + 1}" font-size="9.5" font-weight="800" fill="${ov.color}">${ov.short}</text>`;
          lowRightLegendSvg += `<text x="${w - padR + 23}" y="${legY + 11.5}" font-size="8.2" font-weight="600" fill="#475569">${fmt(minV, ov.dec ?? 0)}–${fmt(maxV, ov.dec ?? 0)} ${ov.unit}</text>`;
        });

        let xAxisLabelsLow = "";
        list.forEach(({ day: d }, i) => {
          const cx = dayCenters[i];
          const dayLbl = d.location === "PRE_UCI" ? `Pre ${Math.abs(d.dayNumber)}` : `Dia ${d.dayNumber}`;
          xAxisLabelsLow += `<text x="${cx}" y="${lowPadT + lowPlotH + 17}" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">${dayLbl}</text>`;
        });

        const lowTitle =
          activeOverlays.length === 1
            ? `${activeOverlays[0].label} (escala real)`
            : `Evolució sincronitzada (${activeOverlays.length} paràmetres · escala pròpia per variable)`;

        lowerPanelHtml = `
          <div style="margin-top:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; padding:0 2px;">
              <span style="font-size:11.5px; font-weight:800; color:#1e293b;">📈 ${lowTitle}</span>
              ${lowEmptyNotes.length ? `<span style="font-size:11px; color:#b45309; font-weight:600;">ℹ️ Sense valors registrats encara: ${lowEmptyNotes.join(", ")}</span>` : ""}
            </div>
            <svg viewBox="0 0 ${w} ${hLow}" style="width:100%; min-width:${Math.min(w, 720)}px; height:auto; background:#ffffff; border:1.5px solid #cbd5e1; border-radius:10px; display:block;">
              ${lowGrid}
              <line x1="${padL}" y1="${lowPadT}" x2="${padL}" y2="${lowPadT + lowPlotH}" stroke="#94a3b8" stroke-width="1.2"/>
              <line x1="${padL}" y1="${lowPadT + lowPlotH}" x2="${w - padR}" y2="${lowPadT + lowPlotH}" stroke="#94a3b8" stroke-width="1.2"/>
              ${singleAxisLabels}
              ${activeOverlays.length > 1 ? `<text x="15" y="${lowPadT + lowPlotH / 2}" transform="rotate(-90 15 ${lowPadT + lowPlotH / 2})" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">Escala normalitzada</text>` : `<text x="14" y="${lowPadT + lowPlotH / 2}" transform="rotate(-90 14 ${lowPadT + lowPlotH / 2})" text-anchor="middle" font-size="9.5" font-weight="700" fill="${activeOverlays[0].color}">${activeOverlays[0].unit || activeOverlays[0].short}</text>`}
              ${lowCurvesSvg}
              ${lowRightLegendSvg}
              ${xAxisLabelsLow}
            </svg>
          </div>
        `;
      }

      chartEl.innerHTML = `${topSvgHtml}${lowerPanelHtml}`;
    }

    // Selector interactiu organitzat per blocs amb comptador de dies amb dades
    if (varsEl) {
      const chipStyle = (active, color, hasData = true) =>
        `display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border-radius:999px; font-size:11.5px; font-weight:700; cursor:pointer; border:1.5px solid ${
          active ? color : hasData ? "#cbd5e1" : "#e2e8f0"
        }; background:${active ? color + "1a" : hasData ? "#f8fafc" : "#ffffff"}; color:${active ? color : hasData ? "#1e293b" : "#94a3b8"}; transition:all 0.15s;`;

      const countDaysWithData = (ov) =>
        list.reduce((acc, { day: d, metrics: dm }) => {
          const val = ov.getVal(d, dm);
          return acc + (val !== null && val !== undefined && !isNaN(val) ? 1 : 0);
        }, 0);

      const renderGroupChips = (grp) =>
        overlayVarDefs
          .filter((ov) => ov.group === grp)
          .map((ov) => {
            const cnt = countDaysWithData(ov);
            const act = Boolean(evoChartState[ov.key]);
            return `
              <button type="button" class="evo-var-toggle" data-evo-key="${ov.key}" style="${chipStyle(act, ov.color, cnt > 0)}">
                <span style="width:8px; height:8px; border-radius:50%; background:${ov.color}; display:inline-block;"></span>
                ${act ? "✓" : "+"} ${ov.label}
                ${cnt > 0 ? `<span style="font-size:10px; opacity:0.8;">(${cnt}d)</span>` : ""}
              </button>
            `;
          })
          .join("");

      const activeRefDefs = mode === "protein" ? proteinRefDefs : energyRefDefs;
      const refSectionHtml =
        mode === "adequacy"
          ? ""
          : `
          <div style="margin-bottom:10px;">
            <div style="font-size:11px; font-weight:800; color:var(--primary-dark); text-transform:uppercase; margin-bottom:6px;">
              🎯 Línies d'Objectius (${mode === "protein" ? "g proteïna/kg" : "kcal/kg"})
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" class="evo-var-toggle" data-evo-key="showDayTarget" style="${chipStyle(evoChartState.showDayTarget, "#dc2626", true)}">
                ${evoChartState.showDayTarget ? "✓" : "+"} Objectiu del dia (${mode === "protein" ? "g/kg" : "kcal/kg"})
              </button>
              ${activeRefDefs
                .map(
                  (r) => `
                  <button type="button" class="evo-var-toggle" data-evo-key="${r.key}" style="${chipStyle(evoChartState[r.key], r.color, true)}">
                    ${evoChartState[r.key] ? "✓" : "+"} Línia ${r.label}
                  </button>
                `
                )
                .join("")}
            </div>
          </div>
        `;

      varsEl.innerHTML = `
        ${refSectionHtml}
        <div style="margin-bottom:10px;">
          <div style="font-size:11px; font-weight:800; color:var(--primary-dark); text-transform:uppercase; margin-bottom:6px;">
            🥗 Paràmetres Nutricionals i Adequació (Panell inferior)
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${renderGroupChips("nutr")}
          </div>
        </div>
        <div style="margin-bottom:10px;">
          <div style="font-size:11px; font-weight:800; color:var(--primary-dark); text-transform:uppercase; margin-bottom:6px;">
            🩺 Evolució Clínica i Control Glicèmic (Panell inferior)
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${renderGroupChips("clin")}
          </div>
        </div>
        <div>
          <div style="font-size:11px; font-weight:800; color:var(--primary-dark); text-transform:uppercase; margin-bottom:6px;">
            🧪 Analítica Diària / Setmanal (Panell inferior · sense sol·lapament amb barres)
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${renderGroupChips("lab")}
          </div>
        </div>
      `;

      varsEl.querySelectorAll(".evo-var-toggle").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-evo-key");
          if (k in evoChartState) {
            evoChartState[k] = !evoChartState[k];
            renderModals(patient, day);
          }
        });
      });
    }

    const enteralGrid = document.getElementById("catalog-enteral-grid");
    if (enteralGrid && enteralGrid.innerHTML.trim() === "") {
      const items = [
        ...window.HUMT_DATA.enteralFormulas.map((f) => ({
          title: f.name,
          badge: "Nutrició Enteral",
          sub: `${f.kcalPerMl} kcal/ml · Prot: ${f.per100ml.protein}g/100ml · Fibra: ${f.fiberLabel}`,
          ind: f.indication
        })),
        ...window.HUMT_DATA.supplementsAndModules.map((s) => ({
          title: s.name,
          badge: s.type === "modul" ? "Mòdul" : "Suplement Oral",
          sub: `Per ${s.unitLabel}: ${s.perUnit.kcal} kcal · Prot: ${s.perUnit.protein}g`,
          ind: s.indication
        }))
      ];
      enteralGrid.innerHTML = items
        .map(
          (it) => `
          <div style="border:1px solid var(--border); border-radius:8px; padding:10px; background:var(--surface-alt);">
            <span class="badge badge-info">${it.badge}</span>
            <div style="font-weight:700; margin-top:4px;">${it.title}</div>
            <div style="font-size:12px; color:var(--primary-dark); font-weight:600;">${it.sub}</div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">${it.ind}</div>
          </div>
        `
        )
        .join("");
    }

    const dietsTbody = document.getElementById("catalog-diets-tbody");
    if (dietsTbody) {
      const q = (state.dietSearchQuery || "").toLowerCase().trim();
      const filtered = window.HUMT_DATA.hospitalDiets.filter(
        (d) => !q || d.name.toLowerCase().includes(q) || d.indication.toLowerCase().includes(q) || d.group.toLowerCase().includes(q)
      );
      dietsTbody.innerHTML = filtered
        .map(
          (d) => `
          <tr>
            <td><strong>${d.name}</strong><br><small style="color:var(--text-light);">${d.group}</small></td>
            <td class="num"><strong>${fmt(d.kcal, 0)}</strong></td>
            <td class="num"><strong>${fmt(d.protein, 1)}g</strong></td>
            <td class="num">${fmt(d.lipids, 1)}g</td>
            <td class="num">${fmt(d.carbs, 1)}g</td>
            <td class="num">${fmt(d.fiber, 1)}g</td>
            <td style="font-size:11.5px;"><strong>${d.indication}</strong><br><span style="color:var(--text-muted);">${d.menu}</span></td>
          </tr>
        `
        )
        .join("");
    }

    const protoEl = document.getElementById("protocol-guides-container");
    if (protoEl && protoEl.innerHTML.trim() === "") {
      protoEl.innerHTML = window.HUMT_DATA.protocolGuides
        .map(
          (g) => `
          <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:var(--surface-alt);">
            <strong style="font-size:13.5px; color:var(--primary-dark);">📋 ${g.title}</strong>
            <div style="margin-top:8px;">
              ${g.items.map((it) => `<div style="margin-bottom:6px; font-size:12px;"><strong>• ${it.label}:</strong> ${it.detail}</div>`).join("")}
            </div>
          </div>
        `
        )
        .join("");
    }
  }

  // =========================================================================
  // ASSISTENT GUIAT INTEL·LIGENT (WIZARD BANNER & MODAL INTERACTIU)
  // =========================================================================
  function autoFillScalesFromAnthro(patient, day, m) {
    const loss = m.anthropometry.weightLossPct;
    const bmi = m.anthropometry.bmi;
    const age = Number(patient.age) || 0;

    // NRS-2002 nutricional
    if (loss > 15 || (bmi > 0 && bmi < 18.5)) patient.nrsNutritionalScore = 3;
    else if (loss > 10 || (bmi > 0 && bmi < 20.5)) patient.nrsNutritionalScore = 2;
    else if (loss > 5) patient.nrsNutritionalScore = 1;
    else patient.nrsNutritionalScore = 0;

    patient.nrsDiseaseScore = day.location === "UCI" ? 3 : 1;

    // GLIM
    if (loss > 10) patient.glimPhenoWeightLoss = "severe";
    else if (loss > 5) patient.glimPhenoWeightLoss = "moderate";
    else patient.glimPhenoWeightLoss = "none";

    if (bmi > 0) {
      const sevBmi = age >= 70 ? 20 : 18.5;
      const modBmi = age >= 70 ? 22 : 20;
      if (bmi < sevBmi) patient.glimPhenoBmi = "severe";
      else if (bmi < modBmi) patient.glimPhenoBmi = "moderate";
      else patient.glimPhenoBmi = "none";
    }

    if (patient.glimPhenoWeightLoss !== "none" || patient.glimPhenoBmi !== "none" || patient.glimPhenoMuscle !== "none") {
      patient.glimEnabled = true;
      if (day.location === "UCI") patient.glimEtioAcuteInflammation = true;
    }
  }

  function renderWizardBanner(patient, day, m) {
    const banner = document.getElementById("wizard-guide-banner");
    if (!banner) return;

    const scr = day.currentScreen || 1;
    const pct = Math.min(100, Math.round((scr / 10) * 100));

    const stepNames = [
      "",
      "👤 1. Pacient",
      "📏 2. Antropometria",
      "📊 3. Escales i Sarcopènia",
      `🎯 4. Objectius Dia ${day.dayNumber}`,
      "💉 5. No Nutricionals",
      "🍽️ 6. Via Oral",
      "🍼 7. Nutrició Enteral",
      "💧 8. Nutrició Parenteral",
      "🩺 9. Monitorització",
      "📋 10. Balanç i Nota SAP"
    ];

    let statusText = "";
    let actionHtml = "";

    if (scr === 1) {
      const ok = Boolean(patient.name && patient.sex && (patient.age > 0));
      statusText = ok ? `✅ ${patient.name} (${patient.age}a)` : "Nom, edat, sexe i ubicació";
      actionHtml = ok
        ? `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Següent →</button>`
        : `<button type="button" class="btn btn-sm btn-outline" id="wiz-banner-demo">⚡ Exemple</button>`;
    } else if (scr === 2) {
      const ok = Boolean(patient.heightCm >= 100 && patient.admissionWeightKg >= 25 && patient.habitualWeightKg >= 25);
      statusText = ok ? `⚖️ Pes Treball: ${fmt(m.anthropometry.workWeight, 1)} kg · IMC ${fmt(m.anthropometry.bmi, 1)}` : "Talla i pesos";
      if (ok) actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Següent →</button>`;
    } else if (scr === 3) {
      statusText = `NRS: ${m.nrs2002.total}/7 · NUTRIC: ${m.nutricScore.total}/9`;
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Següent →</button>`;
    } else if (scr === 4) {
      statusText = `${fmt(m.targets.energyKcal, 0)} kcal · ${fmt(m.targets.proteinG, 1)} g Prot`;
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Següent →</button>`;
    } else if (scr >= 5 && scr <= 8) {
      statusText = `Aportat: ${fmt(m.totals.kcal, 0)} / ${fmt(m.targets.energyKcal, 0)} kcal (${fmt(m.totals.kcalAdequacyPct, 0)}%)`;
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Següent →</button>`;
    } else if (scr === 9) {
      statusText = `Tolerància GI i control metabòlic`;
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-next">Veure Nota SAP →</button>`;
    } else if (scr === 10) {
      statusText = `✅ Cobertura: ${fmt(m.totals.kcalAdequacyPct, 0)}% Kcal · ${fmt(m.totals.proteinAdequacyPct, 0)}% Prot`;
      actionHtml = `<button type="button" class="btn btn-sm btn-primary" id="wiz-banner-copy">📋 Copiar Nota SAP</button>`;
    }

    banner.innerHTML = `
      <div class="wizard-banner-row">
        <div class="wizard-banner-status">
          <span>${stepNames[scr]}</span>
          <span style="color:var(--text-muted); font-weight:600;">· ${statusText}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge badge-info">${scr}/10</span>
          ${actionHtml}
        </div>
      </div>
      <div class="wizard-progress-track">
        <div class="wizard-progress-fill" style="width:${pct}%;"></div>
      </div>
    `;

    document.getElementById("wiz-banner-demo")?.addEventListener("click", () => {
      document.getElementById("btn-load-demo-patient")?.click();
    });
    document.getElementById("wiz-banner-copy")?.addEventListener("click", () => {
      document.getElementById("btn-copy-note")?.click();
    });
    document.getElementById("wiz-banner-next")?.addEventListener("click", () => {
      document.getElementById(`btn-next-from-${scr}`)?.click();
    });
  }

  let lastDayCreateTs = 0;

  function createNextDay(targetLocation) {
    const nowMs = Date.now();
    if (nowMs - lastDayCreateTs < 400) return;
    lastDayCreateTs = nowMs;

    const p = getActivePatient();
    const curDay = getActiveDay(p);
    const maxDay = Math.max(0, ...p.days.map((d) => Number(d.dayNumber) || 0));
    const nextNum = maxDay + 1;
    const nextD = JSON.parse(JSON.stringify(curDay));

    // Identificador únic propi del nou dia (evita col·lisions o duplicats fantasma en sincronització)
    nextD.dayUid = generateDayUid();
    nextD.dayNumber = nextNum;
    nextD.location = targetLocation;
    nextD.phaseLabel = targetLocation === "PLANTA" ? `Dia ${nextNum} Planta - Seguiment` : `Dia ${nextNum} UCI - Evolució`;
    nextD.isRetrospective = false;

    // Assignar automàticament el dia natural següent a l'última data registrada (evita xocs amb la data d'avui)
    const validDates = (p.days || [])
      .map((d) => d.date)
      .filter((dt) => typeof dt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dt))
      .sort();
    const latestDate = validDates.length > 0 ? validDates[validDates.length - 1] : null;
    nextD.date = latestDate ? addDaysIso(latestDate, 1) : todayLocalIso();

    nextD.updatedAt = new Date().toISOString();
    delete nextD.retroUpdatedAt;
    nextD.study = {};

    // La Valoració a l'Ingrés (Pantalles 1, 2 i 3) ja queda guardada del 1r dia!
    // Per tant, el nou dia s'obre directament a la Pantalla 4 (Objectius del Dia).
    nextD.objectivesCompleted = false;
    nextD.nonNutrEvaluated = false;
    nextD.oralEvaluated = false;
    nextD.neEvaluated = false;
    nextD.npEvaluated = false;
    nextD.monitoringVisited = false;
    nextD.currentScreen = 4;

    // Glicèmia, insulina, tolerància GI i analítica del nou dia es reinicien (cada dia desa els seus valors propis)
    nextD.glyMean = null;
    nextD.glyMax = null;
    nextD.insulin24h = null;
    nextD.labUreaPlasma = null;
    nextD.labCreatinine = null;
    nextD.urea24hG = null;
    nextD.labPhosphate = null;
    nextD.labAst = null;
    nextD.labAlt = null;
    nextD.labGgt = null;
    nextD.labFa = null;
    nextD.labTg = null;
    nextD.labIron = null;
    nextD.labFerritin = null;
    nextD.labTransferrin = null;
    nextD.labTsi = null;
    nextD.labVitD = null;
    nextD.labThiamine = null;
    nextD.labPcr = null;
    nextD.labAlbumin = null;
    nextD.labPrealbumin = null;
    nextD.giVrgMl = 0;
    nextD.giVomiting = "no";
    nextD.giDiarrheaCount = 0;
    nextD.giDistension = "normal";
    nextD.giConstipationDays = 0;
    nextD.oralCustomFoods = [];
    nextD.clinicalNotes = "";

    if (targetLocation === "PLANTA") {
      nextD.kcalPerKgTarget = 25;
      nextD.proteinPerKgTarget = 1.5;
      nextD.sgVolumeMl = 0;
      nextD.sgRateMlH = 0;
      nextD.propofolVolumeMl = 0;
      nextD.propofolRateMlH = 0;
      nextD.citrateVolumeMl = 0;
      nextD.citrateRateMlH = 0;
      nextD.clevidipineVolumeMl = 0;
      nextD.clevidipineRateMlH = 0;
      nextD.npActive = false;
    }

    clearDayKeyTombstone(p, nextD.date, nextD.location);
    p.days.push(nextD);
    sortAndRenumberDays(p, nextD);
    saveState();
    renderAll();
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  function sortAndRenumberDays(patient, focusDay) {
    if (!patient || !Array.isArray(patient.days)) return;
    patient.days.sort((a, b) => {
      const da = a.date || "9999-99-99";
      const db = b.date || "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      const order = { PRE_UCI: 0, UCI: 1, PLANTA: 2 };
      return (order[a.location] ?? 1) - (order[b.location] ?? 1);
    });
    let preCount = 0;
    let mainCount = 0;
    patient.days.forEach((d) => {
      if (d.location === "PRE_UCI") {
        preCount++;
        d.dayNumber = -preCount;
      } else {
        mainCount++;
        d.dayNumber = mainCount;
      }
    });
    // Actualitzar nutricPreIcuDays automàticament si hi ha dies Pre-UCI
    if (preCount > 0) {
      patient.nutricPreIcuDays = 1;
    }
    if (focusDay) {
      const idx = patient.days.indexOf(focusDay);
      if (idx >= 0) patient.activeDayIndex = idx;
    }
  }

  function createPreviousDay(targetLocation, dateStr) {
    const nowMs = Date.now();
    if (nowMs - lastDayCreateTs < 400) return;
    lastDayCreateTs = nowMs;

    const p = getActivePatient();
    const firstD = p.days[0] || getActiveDay(p);
    let chosenDate = dateStr;
    if (!chosenDate) {
      chosenDate = firstD && firstD.date ? addDaysIso(firstD.date, -1) : addDaysIso(todayLocalIso(), -1);
    }
    const loc = targetLocation || "PRE_UCI";

    // Si ja existeix un dia exactament amb la mateixa data i ubicació, obrir-lo en lloc de duplicar-lo
    const existingIdx = (p.days || []).findIndex((d) => d.date === chosenDate && (d.location || "UCI") === loc);
    if (existingIdx >= 0) {
      p.activeDayIndex = existingIdx;
      saveState({ skipSync: true, skipTimestamp: true });
      renderAll();
      alert(`ℹ️ Ja existeix un registre per a ${chosenDate} (${loc === "PRE_UCI" ? "Pre-UCI" : loc}). S'ha obert aquest dia.`);
      return;
    }

    const prevD = createBlankDay(
      1,
      loc,
      loc === "PRE_UCI" ? "Pre-UCI (Ingrés Hospital)" : loc === "PLANTA" ? "Dia previ Planta" : "Dia previ UCI",
      firstD ? firstD.actualWeightKg || p.admissionWeightKg || 75 : p.admissionWeightKg || 75,
      chosenDate
    );
    prevD.isRetrospective = true;
    prevD.currentScreen = 4;
    prevD.updatedAt = new Date().toISOString();
    if (loc === "PRE_UCI" || loc === "PLANTA") {
      prevD.clinicalPhase = "estable";
      prevD.kcalPerKgTarget = 25;
      prevD.proteinPerKgTarget = 1.5;
    }
    clearDayKeyTombstone(p, prevD.date, prevD.location);
    p.days.unshift(prevD);
    sortAndRenumberDays(p, prevD);
    saveState();
    renderAll();
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  function resizeImageDataUrl(dataUrl, maxWidth, callback) {
    const img = new Image();
    img.onload = function () {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.src = dataUrl;
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (document.activeElement === el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el.type !== "checkbox") return;
    el.value = val;
  }

  // =========================================================================
  // VINCULACIÓ D'EVENTS I TRANSICIONS DE PANTALLA
  // =========================================================================
  function bindEvents() {
    document.getElementById("patient-select")?.addEventListener("change", (e) => {
      state.currentPatientId = e.target.value;
      renderAll();
    });

    document.getElementById("btn-new-patient")?.addEventListener("click", () => {
      const name = prompt("Nom o identificador del nou pacient:", `Pacient ${state.patients.length + 1}`);
      if (!name) return;
      const newP = createNewPatient(name);
      state.patients.unshift(newP);
      state.currentPatientId = newP.id;
      saveState();
      renderAll();
    });

    document.getElementById("btn-delete-patient")?.addEventListener("click", () => {
      if (state.patients.length <= 1) {
        alert("Ha de quedar almenys un pacient.");
        return;
      }
      const p = getActivePatient();
      if (!confirm(`Vols eliminar el pacient "${p.name}"?`)) return;
      state.patients = state.patients.filter((x) => x.id !== p.id);
      state.currentPatientId = state.patients[0].id;
      saveState();
      renderAll();
    });

    document.getElementById("btn-add-day-prev")?.addEventListener("click", () => {
      const p = getActivePatient();
      const firstD = p.days[0] || getActiveDay(p);
      setVal("inp-prev-day-date", firstD && firstD.date ? addDaysIso(firstD.date, -1) : addDaysIso(todayLocalIso(), -1));
      setVal("sel-prev-day-loc", "PRE_UCI");
      document.getElementById("modal-add-prev-day")?.classList.add("open");
    });
    document.getElementById("btn-confirm-add-prev-day")?.addEventListener("click", () => {
      const loc = document.getElementById("sel-prev-day-loc")?.value || "PRE_UCI";
      const dt = document.getElementById("inp-prev-day-date")?.value || "";
      document.getElementById("modal-add-prev-day")?.classList.remove("open");
      createPreviousDay(loc, dt);
    });
    document.getElementById("btn-add-day-uci")?.addEventListener("click", () => createNextDay("UCI"));
    document.getElementById("btn-add-day-planta")?.addEventListener("click", () => createNextDay("PLANTA"));
    document.getElementById("btn-footer-next-uci")?.addEventListener("click", () => createNextDay("UCI"));
    document.getElementById("btn-footer-next-planta")?.addEventListener("click", () => createNextDay("PLANTA"));

    document.getElementById("btn-delete-day")?.addEventListener("click", () => {
      const p = getActivePatient();
      if (p.days.length <= 1) {
        alert("El pacient ha de tenir almenys el primer dia registrat.");
        return;
      }
      const removed = p.days[p.activeDayIndex];
      if (removed) {
        recordDayTombstone(p, removed, false);
      }
      p.days.splice(p.activeDayIndex, 1);
      const nextIdx = Math.min(Math.max(0, p.activeDayIndex - 1), p.days.length - 1);
      sortAndRenumberDays(p, p.days[nextIdx]);
      saveState();
      renderAll();
    });

    // Inputs Pantalla 1
    const bindPatientInput = (id, prop, isNum = false) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const p = getActivePatient();
        p[prop] = isNum ? Number(e.target.value) : e.target.value;
        if (prop === "admissionWeightKg" && p.days.length === 1) {
          p.days[0].actualWeightKg = Number(e.target.value);
        }
        if (prop === "heightCm" || prop === "admissionWeightKg" || prop === "habitualWeightKg" || prop === "age") {
          delete p._manualNrsNutr;
          delete p._manualGlimWeight;
          delete p._manualGlimBmi;
          delete p._manualGlimEnabled;
        }
        saveState();
        renderAll();
      });
    };

    // Inputs Pantalla 1: Introducció del Malalt
    bindPatientInput("inp-patient-name", "name", false);
    bindPatientInput("inp-patient-nhc", "nhc", false);
    bindPatientInput("inp-patient-sex", "sex", false);
    bindPatientInput("inp-patient-age", "age", true);

    document.getElementById("inp-patient-followup-status")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      const val = e.target.value || "active";
      p.followupStatus = val;
      p._manualFollowupActive = val === "active";
      p.updatedAt = new Date().toISOString();
      saveState();
      renderAll();
    });

    document.getElementById("inp-patient-initial-loc")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      if (d.location !== e.target.value) {
        recordDayTombstone(p, d, true);
        d.location = e.target.value;
        clearDayKeyTombstone(p, d.date, d.location);
      }
      d.phaseLabel = d.location === "PLANTA" ? `Dia ${d.dayNumber} Planta` : `Dia ${d.dayNumber} UCI`;
      delete p._manualNrsDis;
      delete p._manualGlimAcute;
      saveState();
      renderAll();
    });

    document.getElementById("inp-patient-diabetes")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      p.diabetes = e.target.value === "true";
      delete p._manualNutricComorb;
      saveState();
      renderAll();
    });
    document.getElementById("inp-patient-dysphagia")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      p.dysphagia = e.target.value === "true";
      delete p._manualNutricComorb;
      saveState();
      renderAll();
    });

    // Botons visuals tàctils a Pantalla 1 (Sexe, Ubicació, Diabetis, Disfàgia)
    document.querySelectorAll("[data-sync-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = getActivePatient();
        const selId = btn.getAttribute("data-sync-select");
        const val = btn.getAttribute("data-val");
        if (selId === "inp-patient-sex") {
          p.sex = val;
        } else if (selId === "inp-patient-initial-loc") {
          const d = getActiveDay(p);
          if (d.location !== val) {
            recordDayTombstone(p, d, true);
            d.location = val;
            clearDayKeyTombstone(p, d.date, d.location);
          }
          d.phaseLabel = val === "PLANTA" ? `Dia ${d.dayNumber} Planta` : `Dia ${d.dayNumber} UCI`;
          delete p._manualNrsDis;
          delete p._manualGlimAcute;
        }
        saveState();
        renderAll();
      });
    });

    const addAntecedentFromSelect = () => {
      const sel = document.getElementById("sel-antecedent-add");
      const val = sel ? sel.value : "";
      if (!val) return;
      const p = getActivePatient();
      syncAntecedentsFlags(p);
      if (val === "none") {
        p.antecedents = ["none"];
      } else {
        p.antecedents = p.antecedents.filter((x) => x !== "none");
        if (!p.antecedents.includes(val)) p.antecedents.push(val);
      }
      syncAntecedentsFlags(p);
      delete p._manualNutricComorb;
      if (sel) sel.value = "";
      saveState();
      renderAll();
    };
    document.getElementById("btn-add-antecedent")?.addEventListener("click", addAntecedentFromSelect);
    document.getElementById("sel-antecedent-add")?.addEventListener("change", addAntecedentFromSelect);

    // Indicador/botó per restaurar bolcat automàtic d'escales a Pantalla 3
    const resetAutoScales = () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      delete p._manualNrsNutr;
      delete p._manualNrsDis;
      delete p._manualNutricComorb;
      delete p._manualGlimWeight;
      delete p._manualGlimBmi;
      delete p._manualGlimAcute;
      delete p._manualGlimEnabled;
      const m = computeMetrics(p, d);
      autoFillScalesFromAnthro(p, d, m);
      saveState();
      renderAll();
    };
    document.getElementById("btn-auto-calc-scales")?.addEventListener("click", resetAutoScales);
    document.getElementById("badge-auto-sync-status")?.addEventListener("click", resetAutoScales);

    // Botons ràpids a la Pantalla 1 (Exemple o Nou)
    document.getElementById("btn-load-demo-patient")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      p.name = "Pacient Box 4 (Dona 61a Ingrés UCI)";
      p.nhc = "123456";
      p.sex = "F";
      p.age = 61;
      p.heightCm = 160;
      p.admissionWeightKg = 81.5;
      p.habitualWeightKg = 175.0;
      p.admissionPhosphateMgDl = 2.8;
      p.diabetes = true;
      p.dysphagia = false;
      p.nrsNutritionalScore = 1;
      p.nrsDiseaseScore = 3;
      p.nutricApache = 1;
      p.nutricSofa = 1;
      p.nutricComorbidities = 1;
      p.nutricPreIcuDays = 0;
      p.glimEnabled = true;
      p.glimPhenoWeightLoss = "severe";
      p.glimPhenoBmi = "none";
      p.glimPhenoMuscle = "moderate";
      p.glimEtioIntake = true;
      p.glimEtioGastro = false;
      p.glimEtioAcuteInflammation = true;
      p.glimEtioChronicInflammation = false;
      p.ewgsopEnabled = true;
      p.sarcfStrength = 1;
      p.sarcfWalking = 1;
      p.sarcfChair = 1;
      p.sarcfStairs = 1;
      p.sarcfFalls = 0;
      p.ewgsopClinicalSuspicion = true;
      p.ewgsopHandgripKg = 13.5;
      p.ewgsopChairSec = null;
      p.ewgsopStrengthStatus = "auto";
      p.ewgsopCalfCm = 29.5;
      p.ewgsopAsmi = null;
      p.ewgsopMassStatus = "auto";
      p.ewgsopGaitSpeed = null;
      p.ewgsopSppb = null;
      p.ewgsopPerfStatus = "auto";
      p.patientInfoCompleted = true;
      p.admissionCompleted = true;
      d.location = "UCI";
      d.actualWeightKg = 81.5;
      saveState();
      renderAll();
    });

    document.getElementById("btn-clear-patient")?.addEventListener("click", () => {
      if (!confirm("Vols reiniciar les dades del malalt actual per començar de zero?")) return;
      const p = getActivePatient();
      const d = getActiveDay(p);
      p.name = "";
      p.nhc = "";
      p.sex = "";
      p.age = null;
      p.heightCm = null;
      p.admissionWeightKg = null;
      p.habitualWeightKg = null;
      p.admissionPhosphateMgDl = 2.8;
      p.diabetes = false;
      p.dysphagia = false;
      p.nrsNutritionalScore = 0;
      p.nrsDiseaseScore = 3;
      p.nutricApache = 1;
      p.nutricSofa = 1;
      p.nutricComorbidities = 0;
      p.nutricPreIcuDays = 0;
      p.glimEnabled = false;
      p.glimPhenoWeightLoss = "none";
      p.glimPhenoBmi = "none";
      p.glimPhenoMuscle = "none";
      p.glimEtioIntake = false;
      p.glimEtioGastro = false;
      p.glimEtioAcuteInflammation = true;
      p.glimEtioChronicInflammation = false;
      p.ewgsopEnabled = false;
      p.sarcfStrength = 0;
      p.sarcfWalking = 0;
      p.sarcfChair = 0;
      p.sarcfStairs = 0;
      p.sarcfFalls = 0;
      p.ewgsopClinicalSuspicion = false;
      p.ewgsopHandgripKg = null;
      p.ewgsopChairSec = null;
      p.ewgsopStrengthStatus = "auto";
      p.ewgsopCalfCm = null;
      p.ewgsopAsmi = null;
      p.ewgsopMassStatus = "auto";
      p.ewgsopGaitSpeed = null;
      p.ewgsopSppb = null;
      p.ewgsopPerfStatus = "auto";
      p.patientInfoCompleted = false;
      p.admissionCompleted = false;
      d.currentScreen = 1;
      d.actualWeightKg = null;
      saveState();
      renderAll();
    });

    // TRANSICIÓ PANTALLA 1 -> PANTALLA 2 (Malalt -> Valoració nutricional ingrés)
    document.getElementById("btn-next-from-1")?.addEventListener("click", () => {
      const p = getActivePatient();
      const msgEl = document.getElementById("step-1-validation-msg");

      if (!p.name || !p.sex || !(p.age > 0)) {
        if (msgEl) {
          msgEl.style.display = "block";
          msgEl.textContent = "⚠️ Completa les dades obligatòries d'identificació del malalt (Nom, Sexe i Edat).";
        }
        return;
      }
      if (msgEl) msgEl.style.display = "none";
      p.patientInfoCompleted = true;
      goToScreen(2);
    });

    // Inputs Pantalla 2: Valoració Nutricional a l'Ingrés
    bindPatientInput("inp-patient-height", "heightCm", true);
    bindPatientInput("inp-admission-weight", "admissionWeightKg", true);
    bindPatientInput("inp-habitual-weight", "habitualWeightKg", true);
    bindPatientInput("inp-phosphate", "admissionPhosphateMgDl", true);

    // Inputs Escales de Risc Nutricional (NRS-2002 & NUTRIC Score)
    const bindPatientProp = (id, prop, isNum = false, manualFlag = null) => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        const p = getActivePatient();
        p[prop] = isNum ? Number(e.target.value) : e.target.value;
        if (manualFlag) p[manualFlag] = true;
        saveState();
        renderAll();
      });
    };

    bindPatientProp("sel-nrs-nutritional", "nrsNutritionalScore", true, "_manualNrsNutr");
    bindPatientProp("sel-nrs-disease", "nrsDiseaseScore", true, "_manualNrsDis");
    bindPatientProp("sel-nutric-apache", "nutricApache", true);
    bindPatientProp("sel-nutric-sofa", "nutricSofa", true);
    bindPatientProp("sel-nutric-comorb", "nutricComorbidities", true, "_manualNutricComorb");
    bindPatientProp("sel-nutric-preicu", "nutricPreIcuDays", true);

    // Inputs Criteris GLIM (Voluntaris)
    document.getElementById("chk-enable-glim")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      p.glimEnabled = e.target.checked;
      p._manualGlimEnabled = true;
      saveState();
      renderAll();
    });

    bindPatientProp("sel-glim-pheno-weight", "glimPhenoWeightLoss", false, "_manualGlimWeight");
    bindPatientProp("sel-glim-pheno-bmi", "glimPhenoBmi", false, "_manualGlimBmi");
    bindPatientProp("sel-glim-pheno-muscle", "glimPhenoMuscle", false);

    const bindGlimCheck = (id, prop, manualFlag = null) => {
      document.getElementById(id)?.addEventListener("change", (e) => {
        const p = getActivePatient();
        p[prop] = e.target.checked;
        if (manualFlag) p[manualFlag] = true;
        saveState();
        renderAll();
      });
    };
    bindGlimCheck("chk-glim-etio-intake", "glimEtioIntake");
    bindGlimCheck("chk-glim-etio-gastro", "glimEtioGastro");
    bindGlimCheck("chk-glim-etio-acute", "glimEtioAcuteInflammation", "_manualGlimAcute");
    bindGlimCheck("chk-glim-etio-chronic", "glimEtioChronicInflammation");

    // Inputs Cribatge i Diagnòstic de Sarcopènia (EWGSOP2)
    document.getElementById("chk-enable-ewgsop")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      p.ewgsopEnabled = e.target.checked;
      saveState();
      renderAll();
    });

    bindPatientProp("sel-sarcf-strength", "sarcfStrength", true);
    bindPatientProp("sel-sarcf-walking", "sarcfWalking", true);
    bindPatientProp("sel-sarcf-chair", "sarcfChair", true);
    bindPatientProp("sel-sarcf-stairs", "sarcfStairs", true);
    bindPatientProp("sel-sarcf-falls", "sarcfFalls", true);
    bindGlimCheck("chk-ewgsop-clinical-suspicion", "ewgsopClinicalSuspicion");

    const bindPatientNullableNum = (id, prop) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const p = getActivePatient();
        p[prop] = numOrNull(e.target.value);
        saveState();
        renderAll();
      });
    };

    bindPatientNullableNum("inp-ewgsop-handgrip", "ewgsopHandgripKg");
    bindPatientNullableNum("inp-ewgsop-chair-sec", "ewgsopChairSec");
    bindPatientProp("sel-ewgsop-strength-status", "ewgsopStrengthStatus", false);

    bindPatientNullableNum("inp-ewgsop-calf-cm", "ewgsopCalfCm");
    bindPatientNullableNum("inp-ewgsop-asmi", "ewgsopAsmi");
    bindPatientProp("sel-ewgsop-mass-status", "ewgsopMassStatus", false);

    bindPatientNullableNum("inp-ewgsop-gait", "ewgsopGaitSpeed");
    bindPatientNullableNum("inp-ewgsop-sppb", "ewgsopSppb");
    bindPatientProp("sel-ewgsop-perf-status", "ewgsopPerfStatus", false);

    // Sub-pestanyes de Valoració a l'Ingrés (Antropometria <-> Escales de Risc)
    document.getElementById("subtab-to-s2")?.addEventListener("click", () => goToScreen(2));
    document.getElementById("subtab-to-s3")?.addEventListener("click", () => goToScreen(3));
    document.getElementById("subtab2-to-s2")?.addEventListener("click", () => goToScreen(2));
    document.getElementById("subtab2-to-s3")?.addEventListener("click", () => goToScreen(3));

    // TRANSICIÓ PANTALLA 2 -> PANTALLA 3 (Antropometria -> Escales de nutrició)
    document.getElementById("btn-back-to-1")?.addEventListener("click", () => goToScreen(1));
    document.getElementById("btn-next-from-2")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const msgEl = document.getElementById("step-2-validation-msg");

      if (!(p.heightCm >= 100) || !(p.admissionWeightKg >= 25) || !(p.habitualWeightKg >= 25)) {
        if (msgEl) {
          msgEl.style.display = "block";
          msgEl.textContent = "⚠️ Completa la talla (cm), el pes a l'ingrés (kg) i el pes habitual (kg).";
        }
        return;
      }
      if (msgEl) msgEl.style.display = "none";

      p.admissionCompleted = true;
      if (p.days.length === 1 && (!d.actualWeightKg || d.actualWeightKg <= 0)) {
        d.actualWeightKg = p.admissionWeightKg;
      }
      goToScreen(3);
    });

    // TRANSICIÓ PANTALLA 3 -> PANTALLA 4 (Escales de nutrició -> Objectius del dia)
    document.getElementById("btn-back-to-2")?.addEventListener("click", () => goToScreen(2));
    document.getElementById("btn-next-from-3")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      p.admissionCompleted = true;
      if (p.days.length === 1 && (!d.actualWeightKg || d.actualWeightKg <= 0)) {
        d.actualWeightKg = p.admissionWeightKg;
      }
      goToScreen(4);
    });

    // Inputs Pantalla 2
    const bindDayInput = (id, prop, isNum = true) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        const d = getActiveDay();
        d[prop] = isNum ? Number(e.target.value) : e.target.value;
        saveState();
        renderAll();
      });
    };

    document.getElementById("inp-day-location")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      if (d.location !== e.target.value) {
        recordDayTombstone(p, d, true);
        d.location = e.target.value;
        clearDayKeyTombstone(p, d.date, d.location);
      }
      d.phaseLabel = d.location === "PLANTA" ? `Dia ${d.dayNumber} Planta` : `Dia ${d.dayNumber} UCI`;
      delete p._manualNrsDis;
      delete p._manualGlimAcute;
      saveState();
      renderAll();
    });
    bindDayInput("inp-day-clinical-phase", "clinicalPhase", false);
    bindDayInput("inp-day-phase", "phaseLabel", false);
    document.getElementById("inp-day-date")?.addEventListener("change", (e) => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const newDate = e.target.value;
      if (newDate && d.date !== newDate) {
        recordDayTombstone(p, d, true);
        d.date = newDate;
        clearDayKeyTombstone(p, d.date, d.location);
      }
      sortAndRenumberDays(p, d);
      saveState();
      renderAll();
    });
    bindDayInput("inp-actual-weight", "actualWeightKg", true);
    bindDayInput("inp-energy-method", "energyMethod", false);
    bindDayInput("inp-kcal-kg-target", "kcalPerKgTarget", true);
    bindDayInput("inp-ic-kcal", "icMeasuredKcal", true);
    bindDayInput("inp-ic-pct", "icPercentTarget", true);
    bindDayInput("inp-prot-kg-target", "proteinPerKgTarget", true);
    bindDayInput("inp-lip-kg-target", "lipidsPerKgTarget", true);

    // PANTALLA 3: APORTS NO NUTRICIONALS (ml/h × hores ↔ volum 24h)
    bindDayInput("inp-sg-conc", "sgConcentration", true);
    bindDayInput("inp-propofol-conc", "propofolConcentration", true);
    bindDayInput("inp-lactulose-units", "lactuloseUnits", true);
    NON_NUTR_DRUGS.forEach((dr) => {
      document.getElementById(`inp-${dr.key}-rate`)?.addEventListener("input", (e) => {
        const d = getActiveDay();
        d[dr.rate] = Number(e.target.value) || 0;
        const h = Number(d[dr.hours]) || 24;
        d[dr.vol] = Math.round(d[dr.rate] * h * 10) / 10;
        saveState();
        renderAll();
      });
      document.getElementById(`inp-${dr.key}-hours`)?.addEventListener("input", (e) => {
        const d = getActiveDay();
        const h = Math.min(24, Math.max(0, Number(e.target.value) || 0));
        d[dr.hours] = h || 24;
        if (Number(d[dr.rate]) > 0) d[dr.vol] = Math.round(d[dr.rate] * d[dr.hours] * 10) / 10;
        saveState();
        renderAll();
      });
      document.getElementById(`inp-${dr.key}-vol`)?.addEventListener("input", (e) => {
        const d = getActiveDay();
        d[dr.vol] = Number(e.target.value) || 0;
        const h = Number(d[dr.hours]) || 24;
        d[dr.rate] = Math.round((d[dr.vol] / h) * 100) / 100;
        saveState();
        renderAll();
      });
    });
    document.getElementById("btn-clear-non-nutr")?.addEventListener("click", () => {
      const d = getActiveDay();
      NON_NUTR_DRUGS.forEach((dr) => {
        d[dr.rate] = 0;
        d[dr.vol] = 0;
        d[dr.hours] = 24;
      });
      d.lactuloseUnits = 0;
      saveState();
      renderAll();
    });

    document.querySelectorAll("[data-preset-phase]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = getActiveDay();
        const key = btn.getAttribute("data-preset-phase");
        d.energyMethod = "weight";
        if (key === "refeed_d1") {
          d.location = "UCI";
          d.phaseLabel = `Dia ${d.dayNumber} UCI - Risc Refeeding (25%)`;
          d.kcalPerKgTarget = 10;
          d.proteinPerKgTarget = 1.0;
          d.lipidsPerKgTarget = 0.8;
        } else if (key === "uci_early") {
          d.location = "UCI";
          d.phaseLabel = `Dia ${d.dayNumber} UCI - Fase Aguda Precoç`;
          d.kcalPerKgTarget = 15;
          d.proteinPerKgTarget = 1.2;
          d.lipidsPerKgTarget = 0.8;
        } else if (key === "uci_stable") {
          d.location = "UCI";
          d.phaseLabel = `Dia ${d.dayNumber} UCI - Fase Estabilització`;
          d.kcalPerKgTarget = 20;
          d.proteinPerKgTarget = 1.5;
          d.lipidsPerKgTarget = 1.0;
        } else if (key === "uci_trrc") {
          d.location = "UCI";
          d.phaseLabel = `Dia ${d.dayNumber} UCI - Hipercatabòlic / TRRC`;
          d.kcalPerKgTarget = 25;
          d.proteinPerKgTarget = 1.8;
          d.lipidsPerKgTarget = 1.0;
        } else if (key === "planta_anabolic") {
          d.location = "PLANTA";
          d.phaseLabel = `Dia ${d.dayNumber} Planta`;
          d.kcalPerKgTarget = 30;
          d.proteinPerKgTarget = 1.8;
          d.lipidsPerKgTarget = 1.2;
        }
        saveState();
        renderAll();
      });
    });

    // TRANSICIONS PANTALLA 4 (Objectius del Dia)
    document.getElementById("btn-back-to-3")?.addEventListener("click", () => goToScreen(3));
    document.getElementById("btn-next-from-4")?.addEventListener("click", () => {
      const d = getActiveDay();
      if (!(d.kcalPerKgTarget > 0) || !(d.proteinPerKgTarget > 0)) {
        alert("Defineix uns objectius d'energia i proteïnes vàlids per a aquest dia.");
        return;
      }
      d.objectivesCompleted = true;
      goToScreen(5);
    });

    // TRANSICIONS PANTALLA 5 (Aports No Nutricionals)
    document.getElementById("btn-back-to-4")?.addEventListener("click", () => goToScreen(4));
    document.getElementById("btn-next-from-5")?.addEventListener("click", () => {
      getActiveDay().nonNutrEvaluated = true;
      goToScreen(6);
    });

    // PANTALLA 6: VIA ORAL (SÍ / NO)
    document.getElementById("btn-screen6-oral-yes")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      d.oralActive = true;
      d.oralEvaluated = true;
      d.comstockExpanded = true;
      if (p.dysphagia && d.oralDietName === "SEMILIQUIDA") d.oralDietName = "BASAL PASTOSA";
      else if (p.diabetes && d.oralDietName === "SEMILIQUIDA") d.oralDietName = "DIABÈTICA 1500";
      saveState();
      renderAll();
    });

    document.getElementById("btn-config-gemini-key")?.addEventListener("click", () => {
      const current = getGeminiApiKey();
      const input = prompt(
        "🤖 Agent IA de Visió Nutricional:\n\n" +
          "• Per defecte l'App utilitza el Motor de Visió per Computador Local (100% gratuït i sense connexió a internet).\n" +
          "• Si vols activar també l'Agent Gemini 2.5 Flash Vision al núvol, enganxa aquí la teva clau API de Google AI Studio (o deixa-ho buit per usar només el motor local):",
        current
      );
      if (input !== null) {
        setGeminiApiKey(input);
        renderAll();
      }
    });

    // Si marca NO a Via Oral -> Mostra el desplegable de justificació abans de passar a Enteral
    document.getElementById("btn-screen6-oral-no")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.oralActive = false;
      d.oralEvaluated = true;
      saveState();
      renderAll();
    });
    document.getElementById("sel-oral-no-reason")?.addEventListener("change", (e) => {
      const d = getActiveDay();
      d.oralNoReason = e.target.value;
      saveState();
      renderAll();
    });
    bindDayInput("inp-oral-no-other", "oralNoReasonOther", false);
    document.getElementById("btn-confirm-oral-no-next")?.addEventListener("click", () => {
      const d = getActiveDay();
      if (!d.oralNoReason) {
        alert("Selecciona el motiu pel qual no pot fer Via Oral.");
        return;
      }
      goToScreen(7);
    });

    // Estudi de Disfàgia (Pantalla 6)
    document.getElementById("sel-dysphagia-study")?.addEventListener("change", (e) => {
      getActiveDay().dysphagiaStudy = e.target.value;
      saveState();
      renderAll();
    });
    document.getElementById("sel-mecvv-liquids")?.addEventListener("change", (e) => {
      getActiveDay().mecvvLiquids = e.target.value;
      saveState();
      renderAll();
    });
    document.getElementById("sel-mecvv-nectar")?.addEventListener("change", (e) => {
      getActiveDay().mecvvNectar = e.target.value;
      saveState();
      renderAll();
    });
    document.getElementById("sel-mecvv-pudding")?.addEventListener("change", (e) => {
      getActiveDay().mecvvPudding = e.target.value;
      saveState();
      renderAll();
    });
    document.getElementById("sel-logopedia-eval")?.addEventListener("change", (e) => {
      getActiveDay().logopediaEval = e.target.value;
      saveState();
      renderAll();
    });
    document.getElementById("sel-fees-eval")?.addEventListener("change", (e) => {
      getActiveDay().feesEval = e.target.value;
      saveState();
      renderAll();
    });

    document.getElementById("btn-back-to-5")?.addEventListener("click", () => goToScreen(5));
    document.getElementById("btn-next-from-6")?.addEventListener("click", () => {
      getActiveDay().oralEvaluated = true;
      goToScreen(7);
    });
    document.getElementById("btn-skip-to-monitoring-from-6")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.oralEvaluated = true;
      d.neEvaluated = true;
      d.npEvaluated = true;
      goToScreen(9);
    });

    document.getElementById("inp-oral-diet")?.addEventListener("change", (e) => {
      getActiveDay().oralDietName = e.target.value;
      saveState();
      renderAll();
    });

    document.querySelectorAll("[data-quick-tray-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pct = Number(btn.getAttribute("data-quick-tray-pct"));
        const d = getActiveDay();
        ["breakfast", "lunch", "snack", "dinner"].forEach((k) => {
          if (d.meals[k]) d.meals[k].eatenPct = pct;
        });
        saveState();
        renderAll();
      });
    });

    document.getElementById("btn-toggle-comstock-meals")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.comstockExpanded = !d.comstockExpanded;
      saveState();
      renderAll();
    });

    document.getElementById("btn-add-supplement")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const defaultId = p.dysphagia ? "fresubin_2kcal_creme" : p.diabetes ? "glucerna_advance_1_6_200" : "ensure_plus_advance_200";
      d.supplements.push({ id: defaultId, units: 1 });
      saveState();
      renderAll();
    });

    document.getElementById("btn-auto-suggest-supp")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const m = computeMetrics(p, d);
      const defKcal = Math.max(0, m.targets.energyKcal - m.totals.kcal);
      const suppId = p.dysphagia ? "fresubin_2kcal_creme" : p.diabetes ? "glucerna_advance_1_6_200" : "ensure_plus_advance_200";
      if (defKcal >= 180) {
        const units = defKcal >= 500 ? 2 : 1;
        const ex = d.supplements.find((s) => s.id === suppId);
        if (ex) ex.units = units;
        else d.supplements.push({ id: suppId, units });
      }
      const m2 = computeMetrics(p, d);
      const defProt = m2.targets.proteinG - m2.totals.proteinG;
      if (defProt > 3) {
        const scoops = Math.min(8, Math.round(defProt / 2.2));
        const exP = d.supplements.find((s) => s.id === "protifar_scoop");
        if (exP) exP.units = scoops;
        else d.supplements.push({ id: suppId === "protifar_scoop" ? "protifar_scoop" : "protifar_scoop", units: scoops });
      }
      saveState();
      renderAll();
    });

    // PANTALLA 7: NUTRICIÓ ENTERAL (SÍ / NO)
    document.getElementById("btn-screen7-ne-yes")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      d.neActive = true;
      d.neEvaluated = true;
      if (!d.neVolume24hMl || d.neVolume24hMl === 0) {
        if (p.diabetes) d.neFormulaId = "glucerna_1_5";
        d.neVolume24hMl = 1000;
      }
      saveState();
      renderAll();
    });

    // Si marca NO a Nutrició Enteral -> Mostra el desplegable de justificació abans de passar a Parenteral
    document.getElementById("btn-screen7-ne-no")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.neActive = false;
      d.neEvaluated = true;
      saveState();
      renderAll();
    });
    document.getElementById("sel-ne-no-reason")?.addEventListener("change", (e) => {
      getActiveDay().neNoReason = e.target.value;
      saveState();
      renderAll();
    });
    bindDayInput("inp-ne-no-other", "neNoReasonOther", false);
    document.getElementById("btn-confirm-ne-no-next")?.addEventListener("click", () => {
      const d = getActiveDay();
      if (!d.neNoReason) {
        alert("Selecciona el motiu pel qual no es pauta Nutrició Enteral.");
        return;
      }
      goToScreen(8);
    });

    document.getElementById("sel-ne-infusion-hours")?.addEventListener("change", (e) => {
      const d = getActiveDay();
      d.neInfusionHours = Number(e.target.value) || 24;
      saveState();
      renderAll();
    });

    document.getElementById("btn-back-to-6")?.addEventListener("click", () => goToScreen(6));
    document.getElementById("btn-next-from-7")?.addEventListener("click", () => {
      getActiveDay().neEvaluated = true;
      goToScreen(8);
    });
    document.getElementById("btn-skip-to-monitoring-from-7")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.neEvaluated = true;
      d.npEvaluated = true;
      goToScreen(9);
    });

    bindDayInput("inp-ne-formula", "neFormulaId", false);
    document.getElementById("inp-ne-vol")?.addEventListener("input", (e) => {
      const d = getActiveDay();
      const prevVol = Number(d.neVolume24hMl) || 0;
      const nextVol = Number(e.target.value) || 0;
      if (d.neActualVolume24hMl === null || d.neActualVolume24hMl === undefined || Number(d.neActualVolume24hMl) === prevVol) {
        d.neActualVolume24hMl = null;
      }
      d.neVolume24hMl = nextVol;
      saveState();
      renderAll();
    });
    bindDayInput("inp-free-water", "freeWaterMl", true);

    document.getElementById("inp-ne-rate")?.addEventListener("input", (e) => {
      const d = getActiveDay();
      const prevVol = Number(d.neVolume24hMl) || 0;
      const rate = Number(e.target.value) || 0;
      const neH = [24, 21, 19].includes(Number(d.neInfusionHours)) ? Number(d.neInfusionHours) : 24;
      if (d.neActualVolume24hMl === null || d.neActualVolume24hMl === undefined || Number(d.neActualVolume24hMl) === prevVol) {
        d.neActualVolume24hMl = null;
      }
      d.neVolume24hMl = Math.round(rate * neH);
      saveState();
      renderAll();
    });

    document.getElementById("inp-ne-actual-vol")?.addEventListener("input", (e) => {
      const d = getActiveDay();
      d.neActualVolume24hMl = e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0);
      saveState();
      renderAll();
    });

    document.querySelectorAll("[data-ne-real-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = getActiveDay();
        const pct = Number(btn.getAttribute("data-ne-real-pct"));
        d.neActualVolume24hMl = pct === 100 ? null : Math.round(((Number(d.neVolume24hMl) || 0) * pct) / 100);
        saveState();
        renderAll();
      });
    });

    document.getElementById("btn-add-protifar-ne")?.addEventListener("click", () => {
      const d = getActiveDay();
      const ex = d.supplements.find((s) => s.id === "protifar_scoop");
      if (ex) ex.units += 2;
      else d.supplements.push({ id: "protifar_scoop", units: 3 });
      saveState();
      renderAll();
    });

    document.getElementById("btn-auto-ne-card")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const m = computeMetrics(p, d);
      const f = m.ne.formula;
      if (!f) return;
      const otherKcal = m.nonNutr.kcal + m.oralTray.kcal + m.supplements.kcal + m.np.kcal;
      const neededKcal = Math.max(0, m.targets.energyKcal - otherKcal);
      d.neVolume24hMl = Math.round(((neededKcal / f.per100ml.kcal) * 100) / 25) * 25;
      d.neActualVolume24hMl = null;

      const mAfter = computeMetrics(p, d);
      const protDef = mAfter.targets.proteinG - mAfter.totals.proteinG;
      if (protDef > 3) {
        const scoops = Math.round(protDef / 2.2);
        const ex = d.supplements.find((s) => s.id === "protifar_scoop");
        if (ex) ex.units += scoops;
        else d.supplements.push({ id: "protifar_scoop", units: scoops });
      }
      saveState();
      renderAll();
    });

    // PANTALLA 8: NUTRICIÓ PARENTERAL (SÍ / NO)
    document.getElementById("btn-screen8-np-yes")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.npActive = true;
      d.npEvaluated = true;
      saveState();
      renderAll();
    });

    // Si marca NO a Nutrició Parenteral -> Obre directament la Pantalla 9 (Monitorització GI i Metabòlica)
    document.getElementById("btn-screen8-np-no")?.addEventListener("click", () => {
      const d = getActiveDay();
      d.npActive = false;
      d.npEvaluated = true;
      goToScreen(9);
    });

    document.getElementById("btn-back-to-7")?.addEventListener("click", () => goToScreen(7));
    document.getElementById("btn-next-from-8")?.addEventListener("click", () => {
      getActiveDay().npEvaluated = true;
      goToScreen(9);
    });

    bindDayInput("inp-np-type", "npType", false);
    bindDayInput("inp-np-vol", "npTotalVolumeMl", true);
    bindDayInput("inp-np-aminoven", "npAminovenG", true);
    bindDayInput("inp-np-glucose", "npGlucoseG", true);
    bindDayInput("inp-np-smoflipid", "npSmoflipidG", true);
    bindDayInput("inp-np-na", "npNa", true);
    bindDayInput("inp-np-k", "npK", true);
    bindDayInput("inp-np-cl", "npCl", true);
    bindDayInput("inp-np-p", "npP", true);
    bindDayInput("inp-np-ca", "npCa", true);
    bindDayInput("inp-np-vit", "npVitaminsMl", true);
    bindDayInput("inp-np-oligo", "npTraceElementsMl", true);

    document.getElementById("btn-auto-np")?.addEventListener("click", () => {
      const p = getActivePatient();
      const d = getActiveDay(p);
      const m = computeMetrics(p, d);
      const otherKcal = m.nonNutr.kcal + m.oralTray.kcal + m.supplements.kcal + m.ne.kcal;
      const otherProt = m.oralTray.proteinG + m.supplements.proteinG + m.ne.proteinG;
      const neededKcal = Math.max(400, m.targets.energyKcal - otherKcal);
      const neededProt = Math.max(25, m.targets.proteinG - otherProt);

      const protG = Math.round(neededProt * 2) / 2;
      const nonProtKcal = Math.max(200, neededKcal - protG * 4);
      d.npAminovenG = protG;
      d.npGlucoseG = Math.round((nonProtKcal * 0.7) / 4 / 5) * 5;
      d.npSmoflipidG = Math.round((nonProtKcal * 0.3) / 9 / 5) * 5;
      d.npTotalVolumeMl = Math.round((protG / 0.15 + d.npGlucoseG / 0.3 + d.npSmoflipidG / 0.2) / 10) * 10;
      saveState();
      renderAll();
    });

    // PANTALLA 7: MONITORITZACIÓ GI I METABÒLICA
    const bindNullableNum = (id, prop) => {
      document.getElementById(id)?.addEventListener("input", (e) => {
        getActiveDay()[prop] = numOrNull(e.target.value);
        saveState();
        renderAll();
      });
    };
    bindDayInput("inp-gi-vrg", "giVrgMl", true);
    bindDayInput("inp-gi-vomiting", "giVomiting", false);
    bindDayInput("inp-gi-constipation-days", "giConstipationDays", true);
    bindDayInput("inp-gi-diarrhea-count", "giDiarrheaCount", true);
    bindDayInput("inp-gi-distension", "giDistension", false);
    document.getElementById("inp-gi-opioids")?.addEventListener("change", (e) => {
      getActiveDay().giOpioids = e.target.value === "true";
      saveState();
      renderAll();
    });
    [
      ["inp-lab-urea-plasma", "labUreaPlasma"],
      ["inp-lab-creatinine", "labCreatinine"],
      ["inp-urea-24h", "urea24hG"],
      ["inp-gly-mean", "glyMean"],
      ["inp-gly-max", "glyMax"],
      ["inp-insulin-24h", "insulin24h"],
      ["inp-lab-phosphate", "labPhosphate"],
      ["inp-lab-ast", "labAst"],
      ["inp-lab-alt", "labAlt"],
      ["inp-lab-ggt", "labGgt"],
      ["inp-lab-fa", "labFa"],
      ["inp-lab-tg", "labTg"],
      ["inp-lab-iron", "labIron"],
      ["inp-lab-ferritin", "labFerritin"],
      ["inp-lab-transferrin", "labTransferrin"],
      ["inp-lab-tsi", "labTsi"],
      ["inp-lab-vitd", "labVitD"],
      ["inp-lab-thiamine", "labThiamine"],
      ["inp-lab-pcr", "labPcr"],
      ["inp-lab-albumin", "labAlbumin"],
      ["inp-lab-prealbumin", "labPrealbumin"]
    ].forEach(([id, prop]) => bindNullableNum(id, prop));
    bindDayInput("inp-lab-thiamine-supp", "labThiamineSupp", false);

    // PANTALLA 9: SUB-PANTALLES (9A GI només Admin · 9B Metabòlica)
    document.getElementById("subtab-s9-gi")?.addEventListener("click", () => {
      if (window.PHOENIX_AUTH && !window.PHOENIX_AUTH.isAdmin()) return;
      getActiveDay().monitoringSubtab = "gi";
      saveState();
      renderAll();
    });
    document.getElementById("subtab-s9-metabolic")?.addEventListener("click", () => {
      getActiveDay().monitoringSubtab = "metabolic";
      saveState();
      renderAll();
    });
    document.getElementById("btn-s9-go-metabolic")?.addEventListener("click", () => {
      getActiveDay().monitoringSubtab = "metabolic";
      saveState();
      renderAll();
    });
    document.getElementById("btn-back-to-8")?.addEventListener("click", () => goToScreen(8));
    document.getElementById("btn-next-from-9")?.addEventListener("click", () => {
      getActiveDay().monitoringVisited = true;
      goToScreen(10);
    });

    // PANTALLA 10: BALANÇ FINAL I NOTA SAP
    document.getElementById("inp-np-actual-vol")?.addEventListener("input", (e) => {
      const d = getActiveDay();
      const prescVol = Number(d.npTotalVolumeMl) || 0;
      const realVol = Math.max(0, Number(e.target.value) || 0);
      d.npActualPct = prescVol > 0 ? Math.round((realVol / prescVol) * 1000) / 10 : 100;
      saveState();
      renderAll();
    });

    document.querySelectorAll("[data-np-real-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = getActiveDay();
        d.npActualPct = Number(btn.getAttribute("data-np-real-pct"));
        saveState();
        renderAll();
      });
    });

    document.getElementById("btn-back-to-9")?.addEventListener("click", () => goToScreen(9));
    bindDayInput("inp-clinical-notes", "clinicalNotes", false);

    document.getElementById("btn-export-redcap-csv")?.addEventListener("click", () => {
      exportPatientToRedcapCsv(getActivePatient());
    });

    document.getElementById("btn-copy-note")?.addEventListener("click", () => {
      const txt = document.getElementById("clinical-note-textarea")?.value || "";
      navigator.clipboard.writeText(txt).then(() => {
        const btn = document.getElementById("btn-copy-note");
        const orig = btn.innerHTML;
        btn.innerHTML = "✅ Nota copiada!";
        setTimeout(() => (btn.innerHTML = orig), 2000);
      });
    });

    // Modals
    document.getElementById("btn-open-evolution-modal")?.addEventListener("click", () => {
      renderModals(getActivePatient(), getActiveDay());
      document.getElementById("modal-evolution")?.classList.add("open");
    });
    document.getElementById("btn-evo-fullscreen")?.addEventListener("click", () => {
      const winEl = document.getElementById("evo-modal-window");
      const btn = document.getElementById("btn-evo-fullscreen");
      if (!winEl) return;
      const isFull = winEl.getAttribute("data-fullscreen") === "1";
      if (isFull) {
        winEl.setAttribute("data-fullscreen", "0");
        winEl.style.width = "96vw";
        winEl.style.maxWidth = "1440px";
        winEl.style.height = "";
        winEl.style.maxHeight = "94vh";
        winEl.style.borderRadius = "";
        if (btn) btn.textContent = "⛶ Pantalla completa";
      } else {
        winEl.setAttribute("data-fullscreen", "1");
        winEl.style.width = "100vw";
        winEl.style.maxWidth = "100vw";
        winEl.style.height = "100vh";
        winEl.style.maxHeight = "100vh";
        winEl.style.borderRadius = "0";
        if (btn) btn.textContent = "🗗 Sortir pantalla completa";
      }
    });
    document.getElementById("btn-open-catalog-modal")?.addEventListener("click", () => {
      document.getElementById("modal-catalog")?.classList.add("open");
    });
    document.getElementById("btn-open-lab-checklist")?.addEventListener("click", () => {
      openLabChecklistModal();
    });

    // PANTALLA 6: SUB-PESTANYES I ALIMENTS CONCRETS PER ÀPAT (+ MANUAL)
    document.getElementById("subtab-oral-diet")?.addEventListener("click", () => {
      getActiveDay().oralSubtab = "diet";
      saveState();
      renderAll();
    });
    document.getElementById("subtab-oral-foods")?.addEventListener("click", () => {
      getActiveDay().oralSubtab = "foods";
      saveState();
      renderAll();
    });
    document.getElementById("sel-oral-foods-mode")?.addEventListener("change", (e) => {
      getActiveDay().oralFoodsMode = e.target.value || "foods_only";
      saveState();
      renderAll();
    });
    document.getElementById("btn-food-mode-catalog")?.addEventListener("click", () => {
      document.getElementById("food-add-catalog-box").style.display = "block";
      document.getElementById("food-add-manual-box").style.display = "none";
      document.getElementById("btn-food-mode-catalog").className = "btn btn-sm btn-primary";
      document.getElementById("btn-food-mode-manual").className = "btn btn-sm btn-outline";
    });
    document.getElementById("btn-food-mode-manual")?.addEventListener("click", () => {
      document.getElementById("food-add-catalog-box").style.display = "none";
      document.getElementById("food-add-manual-box").style.display = "block";
      document.getElementById("btn-food-mode-catalog").className = "btn btn-sm btn-outline";
      document.getElementById("btn-food-mode-manual").className = "btn btn-sm btn-primary";
    });
    document.getElementById("sel-food-item")?.addEventListener("change", updateFoodCatalogPreview);
    document.getElementById("inp-food-qty")?.addEventListener("input", updateFoodCatalogPreview);
    document.getElementById("btn-add-catalog-food")?.addEventListener("click", () => {
      const d = getActiveDay();
      const mealKey = document.getElementById("sel-food-meal")?.value || "lunch";
      const foodId = document.getElementById("sel-food-item")?.value;
      const qty = Math.max(0.25, Number(document.getElementById("inp-food-qty")?.value) || 1);
      const prod = (window.HUMT_DATA.commonOralFoods || []).find((f) => f.id === foodId);
      if (!prod) return;
      if (!Array.isArray(d.oralCustomFoods)) d.oralCustomFoods = [];
      d.oralCustomFoods.push({
        id: "cf_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        mealKey,
        foodId: prod.id,
        name: `${prod.name} (${prod.portion})`,
        qty,
        kcal: prod.kcal,
        protein: prod.protein,
        lipids: prod.lipids,
        carbs: prod.carbs,
        fiber: prod.fiber || 0,
        isManual: false
      });
      d.oralActive = true;
      d.oralEvaluated = true;
      saveState();
      renderAll();
    });
    document.getElementById("btn-add-manual-food")?.addEventListener("click", () => {
      const d = getActiveDay();
      const mealKey = document.getElementById("sel-manual-food-meal")?.value || "lunch";
      const name = (document.getElementById("inp-manual-food-name")?.value || "").trim();
      const kcal = Math.max(0, Number(document.getElementById("inp-manual-food-kcal")?.value) || 0);
      const protein = Math.max(0, Number(document.getElementById("inp-manual-food-prot")?.value) || 0);
      const lipids = Math.max(0, Number(document.getElementById("inp-manual-food-lip")?.value) || 0);
      const carbsRaw = document.getElementById("inp-manual-food-carbs")?.value;
      const carbs =
        carbsRaw !== "" && carbsRaw !== undefined
          ? Math.max(0, Number(carbsRaw) || 0)
          : Math.max(0, Math.round(((kcal - protein * 4 - lipids * 9) / 4) * 10) / 10);
      if (!name) {
        alert("⚠️ Escriu el nom de l'aliment manual.");
        return;
      }
      if (!Array.isArray(d.oralCustomFoods)) d.oralCustomFoods = [];
      d.oralCustomFoods.push({
        id: "cf_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        mealKey,
        foodId: "manual",
        name,
        qty: 1,
        kcal,
        protein,
        lipids,
        carbs,
        fiber: 0,
        isManual: true
      });
      document.getElementById("inp-manual-food-name").value = "";
      document.getElementById("inp-manual-food-kcal").value = "";
      document.getElementById("inp-manual-food-prot").value = "";
      document.getElementById("inp-manual-food-lip").value = "";
      document.getElementById("inp-manual-food-carbs").value = "";
      d.oralActive = true;
      d.oralEvaluated = true;
      saveState();
      renderAll();
    });

    const closeModalById = (id) => {
      document.getElementById(id)?.classList.remove("open");
    };

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      const mId = btn.getAttribute("data-close-modal");
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeModalById(mId);
      });
    });

    document.getElementById("btn-close-evolution-modal")?.addEventListener("click", () => closeModalById("modal-evolution"));
    document.getElementById("btn-close-catalog-modal")?.addEventListener("click", () => closeModalById("modal-catalog"));

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove("open");
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.open").forEach((b) => b.classList.remove("open"));
      }
    });

    document.getElementById("diet-search-input")?.addEventListener("input", (e) => {
      state.dietSearchQuery = e.target.value;
      renderModals(getActivePatient(), getActiveDay());
    });

    document.getElementById("btn-print-report")?.addEventListener("click", () => window.print());
  }

  // =========================================================================
  // CHECKLIST SETMANAL D'ANALÍTICA DE CONTROL NUTRICIONAL I ORINA DE 24H
  // =========================================================================
  let checklistFilter = "pending"; // pending | all | ok
  let checklistExpandedPatId = null;
  let checklistSelectedDayIdxByPat = {};

  function hasNutritionalLabOnDay(d) {
    if (!d) return false;
    return [
      "labPhosphate",
      "labAst",
      "labAlt",
      "labGgt",
      "labFa",
      "labTg",
      "labIron",
      "labFerritin",
      "labTransferrin",
      "labTsi",
      "labVitD",
      "labThiamine",
      "labPcr",
      "labAlbumin",
      "labPrealbumin"
    ].some((k) => numOrNull(d[k]) !== null);
  }

  function daysBetweenIso(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    const t1 = Date.parse(fromIso + "T12:00:00");
    const t2 = Date.parse(toIso + "T12:00:00");
    if (isNaN(t1) || isNaN(t2)) return null;
    return Math.max(0, Math.round((t2 - t1) / 86400000));
  }

  function getPatientFollowupStatus(patient) {
    if (!patient) {
      return { code: "active", isClosed: false, isExitus: false, label: "En seguiment actiu" };
    }
    const desti = String(patient.study?.desti_alta_hosp || "");
    const hasAltaDate = Boolean(patient.study?.data_alta_hosp && String(patient.study.data_alta_hosp).trim());

    let code = "active";
    if (patient.followupStatus === "exitus") {
      code = "exitus";
    } else if (patient.followupStatus === "finished") {
      code = "finished";
    } else if (!patient._manualFollowupActive) {
      if (desti === "4" || desti === "5") code = "exitus";
      else if (desti === "1" || desti === "2" || desti === "3" || hasAltaDate) code = "finished";
    }

    if (code === "exitus") {
      return { code: "exitus", isClosed: true, isExitus: true, label: "Èxitus" };
    }
    if (code === "finished") {
      return { code: "finished", isClosed: true, isExitus: false, label: "Registre finalitzat / Alta" };
    }
    return { code: "active", isClosed: false, isExitus: false, label: "En seguiment actiu" };
  }

  function evaluatePatientLabChecklist(patient) {
    const days = Array.isArray(patient.days) ? patient.days : [];
    const followup = getPatientFollowupStatus(patient);
    const today = todayLocalIso();
    const latestDayDate = days.reduce((mx, d) => (d.date && d.date > mx ? d.date : mx), "") || today;
    const refDate = latestDayDate > today ? latestDayDate : today;

    let lastLabDate = null;
    let lastLabDayNum = null;
    let lastUrineDate = null;
    let lastUrineDayNum = null;

    days.forEach((d) => {
      const dt = d.date || today;
      if (hasNutritionalLabOnDay(d)) {
        if (!lastLabDate || dt >= lastLabDate) {
          lastLabDate = dt;
          lastLabDayNum = d.dayNumber;
        }
      }
      if (numOrNull(d.urea24hG) !== null) {
        if (!lastUrineDate || dt >= lastUrineDate) {
          lastUrineDate = dt;
          lastUrineDayNum = d.dayNumber;
        }
      }
    });

    const daysSinceLab = lastLabDate ? daysBetweenIso(lastLabDate, refDate) : null;
    const daysSinceUrine = lastUrineDate ? daysBetweenIso(lastUrineDate, refDate) : null;
    const labPending = followup.isClosed ? false : daysSinceLab === null || daysSinceLab >= 7;
    const urinePending = followup.isClosed ? false : daysSinceUrine === null || daysSinceUrine >= 7;
    const anyPending = !followup.isClosed && (labPending || urinePending);

    return {
      patient,
      followup,
      totalDays: days.length,
      lastLabDate,
      lastLabDayNum,
      daysSinceLab,
      labPending,
      lastUrineDate,
      lastUrineDayNum,
      daysSinceUrine,
      urinePending,
      anyPending
    };
  }

  function updateLabChecklistBadge() {
    const realPats = (state.patients || []).filter((p) => p.name || p.sex || p.age || p.nhcHash);
    const pendingCount = realPats.filter((p) => evaluatePatientLabChecklist(p).anyPending).length;
    const badge = document.getElementById("lab-checklist-badge");
    if (badge) {
      badge.textContent = String(pendingCount);
      badge.style.display = pendingCount > 0 ? "inline-block" : "none";
    }
    const drawerBadge = document.getElementById("drawer-lab-checklist-badge");
    if (drawerBadge) {
      drawerBadge.innerHTML =
        pendingCount > 0
          ? `<span style="background:#dc2626; color:#fff; padding:1px 7px; border-radius:999px; font-size:11px; font-weight:800;">${pendingCount} pend.</span>`
          : "✅";
    }
  }

  function openLabChecklistModal() {
    renderLabChecklistModal();
    document.getElementById("modal-lab-checklist")?.classList.add("open");
  }

  function renderLabChecklistModal() {
    const body = document.getElementById("lab-checklist-body");
    if (!body) return;
    const allEval = (state.patients || [])
      .filter((p) => p.name || p.sex || p.age || p.nhcHash)
      .map(evaluatePatientLabChecklist);

    const pendingList = allEval.filter((x) => !x.followup.isClosed && x.anyPending);
    const okList = allEval.filter((x) => !x.followup.isClosed && !x.anyPending);
    const closedList = allEval.filter((x) => x.followup.isClosed);
    const shown =
      checklistFilter === "pending"
        ? pendingList
        : checklistFilter === "ok"
        ? okList
        : checklistFilter === "closed"
        ? closedList
        : allEval;

    const fmtDateShort = (iso) => (iso && iso.length >= 10 ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "—");
    const vOrEmpty = (x) => (x === null || x === undefined ? "" : x);

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${checklistFilter === "pending" ? "btn-primary" : "btn-outline"} chk-filter-btn" data-chk-filter="pending">⚠️ Pendents (${pendingList.length})</button>
          <button type="button" class="btn btn-sm ${checklistFilter === "ok" ? "btn-primary" : "btn-outline"} chk-filter-btn" data-chk-filter="ok">✅ Al dia (${okList.length})</button>
          <button type="button" class="btn btn-sm ${checklistFilter === "closed" ? "btn-primary" : "btn-outline"} chk-filter-btn" data-chk-filter="closed">🏁 Finalitzats / Èxitus (${closedList.length})</button>
          <button type="button" class="btn btn-sm ${checklistFilter === "all" ? "btn-primary" : "btn-outline"} chk-filter-btn" data-chk-filter="all">📋 Tots (${allEval.length})</button>
        </div>
        <span style="font-size:11.5px; color:var(--text-muted); font-weight:600;">Control setmanal (&lt; 7 dies) només en pacients actius</span>
      </div>

      ${
        shown.length === 0
          ? `<div style="padding:20px; text-align:center; background:#fff; border:1px solid var(--border); border-radius:10px; color:#15803d; font-weight:700;">
               ${checklistFilter === "pending" ? "🎉 Tots els pacients actius tenen l'analítica nutricional i l'orina de 24h al dia!" : "Cap pacient en aquesta vista."}
             </div>`
          : shown
              .map((ev) => {
                const p = ev.patient;
                const code = p.study?.record_id || p.studyCode || "";
                const days = p.days || [];
                const defaultDayIdx =
                  checklistSelectedDayIdxByPat[p.id] !== undefined && checklistSelectedDayIdxByPat[p.id] < days.length
                    ? checklistSelectedDayIdxByPat[p.id]
                    : Math.max(0, days.length - 1);
                const selDay = days[defaultDayIdx] || days[0];
                const isExpanded = checklistExpandedPatId === p.id;
                const isClosed = ev.followup.isClosed;

                const statusBadgesHtml = isClosed
                  ? `
                    <span class="badge" style="background:${ev.followup.isExitus ? "#1e293b" : "#475569"}; color:#fff;">
                      ${ev.followup.isExitus ? "⚫ Èxitus · Sense analítiques pendents" : "🏁 Registre finalitzat / Alta · Sense pendents"}
                    </span>
                    <span class="badge" style="background:#f1f5f9; color:#475569;">
                      Analítica: ${ev.lastLabDate ? fmtDateShort(ev.lastLabDate) : "Sense registre"}
                    </span>
                    <span class="badge" style="background:#f1f5f9; color:#475569;">
                      Orina 24h: ${ev.lastUrineDate ? fmtDateShort(ev.lastUrineDate) : "Sense registre"}
                    </span>
                  `
                  : `
                    ${
                      ev.labPending
                        ? `<span class="badge badge-danger">⚠️ Analítica nutricional: ${ev.lastLabDate ? `fa ${ev.daysSinceLab} dies (${fmtDateShort(ev.lastLabDate)})` : "CAP REGISTRADA"}</span>`
                        : `<span class="badge badge-success">✅ Analítica: fa ${ev.daysSinceLab}d (${fmtDateShort(ev.lastLabDate)})</span>`
                    }
                    ${
                      ev.urinePending
                        ? `<span class="badge badge-danger">⚠️ Orina 24h: ${ev.lastUrineDate ? `fa ${ev.daysSinceUrine} dies (${fmtDateShort(ev.lastUrineDate)})` : "CAP REGISTRADA"}</span>`
                        : `<span class="badge badge-success">✅ Orina 24h: fa ${ev.daysSinceUrine}d (${fmtDateShort(ev.lastUrineDate)})</span>`
                    }
                  `;

                const inlineFormHtml =
                  isExpanded && selDay
                    ? `
                    <div style="margin-top:10px; padding:12px; background:#f0fdfa; border:1.5px solid #5eead4; border-radius:10px;">
                      <div style="font-size:12px; font-weight:800; color:#115e59; margin-bottom:8px;">
                        ✏️ Entrada retrospectiva directa sobre: <strong>Dia ${selDay.dayNumber} · ${selDay.location === "PRE_UCI" ? "Pre-UCI" : selDay.location} (${fmtDateShort(selDay.date)})</strong>
                      </div>
                      <div class="form-grid" style="grid-template-columns:repeat(auto-fit, minmax(125px, 1fr)); gap:8px;">
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Urea Orina 24h (g)</label><input type="number" step="0.5" class="form-control form-control-sm chk-in" data-field="urea24hG" value="${vOrEmpty(selDay.urea24hG)}" placeholder="20"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Urea Sang (mg/dL)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labUreaPlasma" value="${vOrEmpty(selDay.labUreaPlasma)}" placeholder="65"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Creatinina (mg/dL)</label><input type="number" step="0.05" class="form-control form-control-sm chk-in" data-field="labCreatinine" value="${vOrEmpty(selDay.labCreatinine)}" placeholder="0.8"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Fosfat (mg/dL)</label><input type="number" step="0.1" class="form-control form-control-sm chk-in" data-field="labPhosphate" value="${vOrEmpty(selDay.labPhosphate)}" placeholder="3.2"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">AST (U/L)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labAst" value="${vOrEmpty(selDay.labAst)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">ALT (U/L)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labAlt" value="${vOrEmpty(selDay.labAlt)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">gGT (U/L)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labGgt" value="${vOrEmpty(selDay.labGgt)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">FA (U/L)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labFa" value="${vOrEmpty(selDay.labFa)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Triglicèrids (mg/dL)</label><input type="number" step="5" class="form-control form-control-sm chk-in" data-field="labTg" value="${vOrEmpty(selDay.labTg)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">PCR (mg/L)</label><input type="number" step="0.5" class="form-control form-control-sm chk-in" data-field="labPcr" value="${vOrEmpty(selDay.labPcr)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Albúmina (g/L)</label><input type="number" step="0.5" class="form-control form-control-sm chk-in" data-field="labAlbumin" value="${vOrEmpty(selDay.labAlbumin)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Prealbúmina (mg/dL)</label><input type="number" step="0.5" class="form-control form-control-sm chk-in" data-field="labPrealbumin" value="${vOrEmpty(selDay.labPrealbumin)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Ferro (µg/dL)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labIron" value="${vOrEmpty(selDay.labIron)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Ferritina (ng/mL)</label><input type="number" step="5" class="form-control form-control-sm chk-in" data-field="labFerritin" value="${vOrEmpty(selDay.labFerritin)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Transferrina (mg/dL)</label><input type="number" step="5" class="form-control form-control-sm chk-in" data-field="labTransferrin" value="${vOrEmpty(selDay.labTransferrin)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">IST (%)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labTsi" value="${vOrEmpty(selDay.labTsi)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Vitamina D (ng/mL)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labVitD" value="${vOrEmpty(selDay.labVitD)}"></div>
                        <div class="form-group" style="margin:0;"><label style="font-size:11px;">Tiamina B1 (nmol/L)</label><input type="number" step="1" class="form-control form-control-sm chk-in" data-field="labThiamine" value="${vOrEmpty(selDay.labThiamine)}"></div>
                      </div>
                      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">
                        <button type="button" class="btn btn-sm btn-outline btn-chk-cancel">Tancar</button>
                        <button type="button" class="btn btn-sm btn-primary btn-chk-save-inline" data-pat-id="${p.id}" data-day-idx="${defaultDayIdx}">💾 Desar valors al Dia ${selDay.dayNumber}</button>
                      </div>
                    </div>
                  `
                    : "";

                return `
                  <div style="background:${isClosed ? "#f8fafc" : "#fff"}; border:1.5px solid ${isClosed ? "#cbd5e1" : ev.anyPending ? "#fca5a5" : "#86efac"}; border-radius:10px; padding:12px; margin-bottom:10px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
                      <div>
                        <div style="font-weight:800; font-size:14px; color:#0f172a;">
                          ${code ? `<span class="badge badge-info" style="margin-right:4px;">${code}</span>` : ""}
                          ${p.name || "Pacient sense nom"}
                          <span style="font-size:11.5px; color:var(--text-muted); font-weight:600; margin-left:6px;">(${ev.totalDays} dies registrats)</span>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
                          ${statusBadgesHtml}
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <select class="form-control form-control-sm chk-followup-select" data-pat-id="${p.id}" style="width:auto; font-size:11.5px; font-weight:700; padding:3px 6px;" title="Estat del seguiment del pacient">
                          <option value="active" ${ev.followup.code === "active" ? "selected" : ""}>🟢 Actiu</option>
                          <option value="finished" ${ev.followup.code === "finished" ? "selected" : ""}>🏁 Finalitzat / Alta</option>
                          <option value="exitus" ${ev.followup.code === "exitus" ? "selected" : ""}>⚫ Èxitus</option>
                        </select>
                        ${
                          !isClosed
                            ? `<label style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; color:#475569; cursor:pointer; background:#f8fafc; padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1;">
                                 <input type="checkbox" class="chk-requested-toggle" data-pat-id="${p.id}" ${p.labChecklistRequested ? "checked" : ""}>
                                 📌 Sol·licitada
                               </label>`
                            : ""
                        }
                      </div>
                    </div>

                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:10px; padding-top:8px; border-top:1px dashed #e2e8f0;">
                      <label style="font-size:11.5px; font-weight:700; color:#475569;">Dia retrospectiu:</label>
                      <select class="form-control form-control-sm chk-day-select" data-pat-id="${p.id}" style="width:auto; min-width:190px; font-weight:700;">
                        ${days
                          .map(
                            (dObj, idx) =>
                              `<option value="${idx}" ${idx === defaultDayIdx ? "selected" : ""}>Dia ${dObj.dayNumber} · ${dObj.location === "PRE_UCI" ? "Pre-UCI" : dObj.location} (${fmtDateShort(dObj.date)})</option>`
                          )
                          .join("")}
                      </select>
                      <button type="button" class="btn btn-sm btn-primary btn-chk-toggle-inline" data-pat-id="${p.id}">
                        ${isExpanded ? "▲ Amagar formulari" : "✏️ Introduir valors aquí"}
                      </button>
                      <button type="button" class="btn btn-sm btn-outline btn-chk-open-s9" data-pat-id="${p.id}">
                        🧪 Obrir Pas 9B
                      </button>
                    </div>
                    ${inlineFormHtml}
                  </div>
                `;
              })
              .join("")
      }
    `;

    body.querySelectorAll(".chk-filter-btn").forEach((b) => {
      b.addEventListener("click", () => {
        checklistFilter = b.getAttribute("data-chk-filter") || "pending";
        renderLabChecklistModal();
      });
    });

    body.querySelectorAll(".chk-followup-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        const pid = sel.getAttribute("data-pat-id");
        const pat = state.patients.find((x) => x.id === pid);
        if (pat) {
          const val = sel.value || "active";
          pat.followupStatus = val;
          pat._manualFollowupActive = val === "active";
          pat.updatedAt = new Date().toISOString();
          saveState();
          renderAll();
          renderLabChecklistModal();
        }
      });
    });

    body.querySelectorAll(".chk-requested-toggle").forEach((cb) => {
      cb.addEventListener("change", () => {
        const pid = cb.getAttribute("data-pat-id");
        const pat = state.patients.find((x) => x.id === pid);
        if (pat) {
          pat.labChecklistRequested = cb.checked;
          pat.updatedAt = new Date().toISOString();
          saveState();
        }
      });
    });

    body.querySelectorAll(".chk-day-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        const pid = sel.getAttribute("data-pat-id");
        checklistSelectedDayIdxByPat[pid] = Number(sel.value) || 0;
        if (checklistExpandedPatId === pid) renderLabChecklistModal();
      });
    });

    body.querySelectorAll(".btn-chk-toggle-inline").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-pat-id");
        checklistExpandedPatId = checklistExpandedPatId === pid ? null : pid;
        renderLabChecklistModal();
      });
    });

    body.querySelectorAll(".btn-chk-cancel").forEach((btn) => {
      btn.addEventListener("click", () => {
        checklistExpandedPatId = null;
        renderLabChecklistModal();
      });
    });

    body.querySelectorAll(".btn-chk-save-inline").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-pat-id");
        const dIdx = Number(btn.getAttribute("data-day-idx"));
        const pat = state.patients.find((x) => x.id === pid);
        const targetDay = pat && pat.days && pat.days[dIdx];
        if (!targetDay) return;
        const container = btn.closest("div").parentElement;
        container.querySelectorAll(".chk-in").forEach((inp) => {
          const f = inp.getAttribute("data-field");
          if (f) targetDay[f] = numOrNull(inp.value);
        });
        targetDay.monitoringVisited = true;
        targetDay.updatedAt = new Date().toISOString();
        pat.updatedAt = targetDay.updatedAt;
        checklistExpandedPatId = null;
        saveState();
        renderAll();
        renderLabChecklistModal();
      });
    });

    body.querySelectorAll(".btn-chk-open-s9").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-pat-id");
        const pat = state.patients.find((x) => x.id === pid);
        if (!pat) return;
        const dIdx = checklistSelectedDayIdxByPat[pid] !== undefined ? checklistSelectedDayIdxByPat[pid] : Math.max(0, (pat.days || []).length - 1);
        state.currentPatientId = pat.id;
        pat.activeDayIndex = Math.min(Math.max(0, dIdx), Math.max(0, (pat.days || []).length - 1));
        const d = getActiveDay(pat);
        d.monitoringSubtab = "metabolic";
        d.objectivesCompleted = true;
        d.currentScreen = 9;
        document.getElementById("modal-lab-checklist")?.classList.remove("open");
        saveState();
        renderAll();
      });
    });
  }

  // =========================================================================
  // CALCULADORES AUTOMÀTIQUES: ÍNDEX DE CHARLSON (CCI) I FRAGILITAT (CFS 1-9)
  // =========================================================================
  const CHARLSON_ITEMS = [
    { key: "mi", pts: 1, label: "Infart de miocardi" },
    { key: "chf", pts: 1, label: "Insuficiència cardíaca congestiva" },
    { key: "pvd", pts: 1, label: "Malaltia vascular perifèrica" },
    { key: "cvd", pts: 1, label: "Malaltia cerebrovascular (ICTUS / AIT)" },
    { key: "dem", pts: 1, label: "Demència" },
    { key: "copd", pts: 1, label: "MPOC / Malaltia pulmonar crònica" },
    { key: "ctd", pts: 1, label: "Malaltia del teixit connectiu" },
    { key: "pud", pts: 1, label: "Úlcera pèptica" },
    { key: "liver_mild", pts: 1, label: "Hepatopatia lleu (sense HT portal)", excludes: "liver_mod" },
    { key: "dm_uncomp", pts: 1, label: "Diabetis sense lesió d'òrgan diana", excludes: "dm_comp" },
    { key: "hemi", pts: 2, label: "Hemiplegia" },
    { key: "ckd", pts: 2, label: "MRC moderada-greu (estadis 3-5 / diàlisi)" },
    { key: "dm_comp", pts: 2, label: "Diabetis amb lesió d'òrgan diana", overrides: "dm_uncomp" },
    { key: "tumor", pts: 2, label: "Tumor sòlid localitzat (sense metàstasi)", excludes: "meta" },
    { key: "leuk", pts: 2, label: "Leucèmia" },
    { key: "lymph", pts: 2, label: "Limfoma" },
    { key: "liver_mod", pts: 3, label: "Hepatopatia moderada-greu / Cirrosi amb HT portal", overrides: "liver_mild" },
    { key: "meta", pts: 6, label: "Tumor sòlid metastàtic", overrides: "tumor" },
    { key: "aids", pts: 6, label: "SIDA" }
  ];

  const CFS_META = {
    1: { label: "Molt en forma", risk: "No fràgil", badge: "badge-success", desc: "Robusta, activa, amb energia i exercici físic regular." },
    2: { label: "En forma", risk: "No fràgil", badge: "badge-success", desc: "Sense malaltia activa; activa ocasionalment o estacionalment." },
    3: { label: "Bé", risk: "No fràgil", badge: "badge-success", desc: "Malalties ben controlades; no fa exercici regular més enllà de caminar." },
    4: { label: "Vulnerable", risk: "Vulnerable", badge: "badge-warning", desc: "Independent, però símptomes que limiten l'activitat ('alentit' o fatigat)." },
    5: { label: "Lleument fràgil", risk: "Fràgil", badge: "badge-danger", desc: "Necessita ajuda en AIVD (finances, transport, medicació, feines pesades)." },
    6: { label: "Moderadament fràgil", risk: "Fràgil", badge: "badge-danger", desc: "Necessita ajuda en activitats exteriors, llar i parcialment bany/vestit." },
    7: { label: "Greument fràgil", risk: "Fragilitat greu", badge: "badge-danger", desc: "Completament dependent per cures personals (ABVD), però estable." },
    8: { label: "Molt greument fràgil", risk: "Fragilitat molt greu", badge: "badge-danger", desc: "Totalment dependent / encamat; no es recupera ni d'una malaltia lleu." },
    9: { label: "Malalt terminal", risk: "Terminal", badge: "badge-danger", desc: "Esperança de vida estimada < 6 mesos." }
  };

  function seedCharlsonFromAntecedents(patient) {
    const ants = Array.isArray(patient.antecedents) ? patient.antecedents : [];
    const studyComorbs = Array.isArray(patient.study?.comorbiditats_detall) ? patient.study.comorbiditats_detall.map(String) : [];
    const cur = patient.charlsonItems && typeof patient.charlsonItems === "object" ? { ...patient.charlsonItems } : {};

    const hasAnt = (k, studyCode) => ants.includes(k) || (studyCode && studyComorbs.includes(studyCode));
    if (hasAnt("hf", "5")) cur.chf = true;
    if (hasAnt("copd", "4")) cur.copd = true;
    if (hasAnt("ckd", "6")) cur.ckd = true;
    if (hasAnt("liver", "7") && !cur.liver_mod) cur.liver_mild = true;
    if ((hasAnt("diabetes", "1") || patient.diabetes) && !cur.dm_comp) cur.dm_uncomp = true;
    if (hasAnt("cancer", "8") && !cur.meta) cur.tumor = true;
    return cur;
  }

  function computeCharlsonAndCfs(patient) {
    if (!patient) {
      return { cciAgePts: 0, cciComorbPts: 0, cciTotal: 0, surv10yPct: 98, cfsScore: 3, cfsLabel: "Bé", cfsRisk: "No fràgil", cfsBadge: "badge-success", cfsDesc: "", cciItems: {}, cfsTree: {} };
    }
    if (!patient.study || typeof patient.study !== "object") patient.study = {};

    // 1. CHARLSON (CCI ajustat per edat)
    const age = Number(patient.age) || 0;
    let cciAgePts = 0;
    if (age >= 80) cciAgePts = 4;
    else if (age >= 70) cciAgePts = 3;
    else if (age >= 60) cciAgePts = 2;
    else if (age >= 50) cciAgePts = 1;

    if (!patient.charlsonItems || typeof patient.charlsonItems !== "object") {
      patient.charlsonItems = seedCharlsonFromAntecedents(patient);
    } else if (!patient._manualCharlson) {
      // Sincronitzar nous antecedents afegits al Pas 1 sense esborrar els que l'usuari ja hagi marcat
      const seeded = seedCharlsonFromAntecedents(patient);
      Object.keys(seeded).forEach((k) => {
        if (seeded[k] && patient.charlsonItems[k] === undefined) {
          patient.charlsonItems[k] = true;
        }
      });
    }

    const items = patient.charlsonItems;
    // Evitar doble recompte en parelles mútuament excloents
    if (items.dm_comp) items.dm_uncomp = false;
    if (items.liver_mod) items.liver_mild = false;
    if (items.meta) items.tumor = false;

    let cciComorbPts = 0;
    CHARLSON_ITEMS.forEach((it) => {
      if (items[it.key]) cciComorbPts += it.pts;
    });
    const cciTotal = cciAgePts + cciComorbPts;
    const surv10yPct = Math.max(0, Math.min(99, Math.round(Math.pow(0.983, Math.exp(cciTotal * 0.9)) * 100)));

    if (!patient._manualCharlsonValue) {
      patient.study.charlson_index = String(cciTotal);
    }

    // 2. FRAGILITAT CLÍNICA (CFS 1-9 · Rockwood Classification Tree 2020)
    if (!patient.cfsTree || typeof patient.cfsTree !== "object") {
      // Auto-estimació inicial conservadora basada en l'edat i SARC-F si encara no s'ha omplert l'arbre
      const sarcf =
        (Number(patient.sarcfStrength) || 0) +
        (Number(patient.sarcfWalking) || 0) +
        (Number(patient.sarcfChair) || 0) +
        (Number(patient.sarcfStairs) || 0) +
        (Number(patient.sarcfFalls) || 0);
      patient.cfsTree = {
        terminal: "no",
        adl: "none",
        iadl: sarcf >= 6 ? "yes" : "no",
        slowed: sarcf >= 4 && sarcf < 6 ? "yes" : "no",
        activity: age >= 70 ? "managing" : "well"
      };
    }

    const t = patient.cfsTree;
    let cfsScore = 3;
    if (t.terminal === "yes") cfsScore = 9;
    else if (t.adl === "bedbound") cfsScore = 8;
    else if (t.adl === "complete") cfsScore = 7;
    else if (t.adl === "partial") cfsScore = 6;
    else if (t.iadl === "yes") cfsScore = 5;
    else if (t.slowed === "yes") cfsScore = 4;
    else if (t.activity === "very_fit") cfsScore = 1;
    else if (t.activity === "well") cfsScore = 2;
    else cfsScore = 3;

    if (!patient._manualCfsValue) {
      patient.study.cfs_fragilitat = String(cfsScore);
    } else if (patient.study.cfs_fragilitat) {
      const mCfs = Number(patient.study.cfs_fragilitat);
      if (mCfs >= 1 && mCfs <= 9) cfsScore = mCfs;
    }

    const meta = CFS_META[cfsScore] || CFS_META[3];
    const cciBadge = cciTotal >= 5 ? "badge-danger" : cciTotal >= 3 ? "badge-warning" : "badge-success";
    const cciRisk = cciTotal >= 5 ? "Comorbiditat Alta" : cciTotal >= 3 ? "Comorbiditat Moderada" : "Comorbiditat Baixa";

    return {
      cciAgePts,
      cciComorbPts,
      cciTotal,
      cciBadge,
      cciRisk,
      surv10yPct,
      cciItems: items,
      cfsScore,
      cfsLabel: meta.label,
      cfsRisk: meta.risk,
      cfsBadge: meta.badge,
      cfsDesc: meta.desc,
      cfsTree: t
    };
  }

  function renderCharlsonCfsWidget(containerEl, patient, onAfterChange) {
    if (!containerEl || !patient) return;
    const res = computeCharlsonAndCfs(patient);
    const t = res.cfsTree;
    const showIadl = t.terminal !== "yes" && t.adl === "none";
    const showSlowed = showIadl && t.iadl !== "yes";
    const showActivity = showSlowed && t.slowed !== "yes";

    containerEl.innerHTML = `
      <div class="screening-grid" style="grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:14px;">
        <!-- CALCULADORA AUTOMÀTICA: ÍNDEX DE CHARLSON (CCI) -->
        <div class="score-card" style="border:1.5px solid #99f6e4;">
          <div class="score-card-header" style="background:#f0fdfa;">
            <div>
              <h4 style="font-size:14px; font-weight:800; margin:0; color:#115e59;">🧮 Índex de Charlson (CCI · Auto)</h4>
              <div style="font-size:11px; color:#475569; margin-top:2px;">Ajustat per edat (${patient.age || 0}a → <strong>+${res.cciAgePts} pts</strong>) + comorbiditats (<strong>+${res.cciComorbPts} pts</strong>)</div>
            </div>
            <span class="badge ${res.cciBadge}" style="font-size:12.5px; padding:4px 9px;">CCI: ${res.cciTotal}</span>
          </div>
          <div class="score-card-body">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
              <span style="font-size:11.5px; color:#0f766e; font-weight:700;">⚡ Auto-sincronitzat amb Edat, Antecedents i Estudi</span>
              <button type="button" class="btn btn-sm btn-outline btn-cci-reseed" style="padding:2px 8px; font-size:11px;">🔄 Recalcular des d'antecedents</button>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:5px; max-height:230px; overflow-y:auto; padding:6px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px;">
              ${CHARLSON_ITEMS.map(
                (it) => `
                <label style="display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:${res.cciItems[it.key] ? "700" : "500"}; color:${res.cciItems[it.key] ? "#0f766e" : "#334155"}; margin:0; cursor:pointer; padding:2px 4px; border-radius:4px; background:${res.cciItems[it.key] ? "#ccfbf1" : "transparent"};">
                  <input type="checkbox" class="cci-item-chk" data-cci-key="${it.key}" ${res.cciItems[it.key] ? "checked" : ""}>
                  <span>${it.label} <strong style="color:#0d9488;">(+${it.pts})</strong></span>
                </label>`
              ).join("")}
            </div>
            <div class="score-result-banner ${res.cciTotal >= 5 ? "high-risk" : res.cciTotal >= 3 ? "moderate-risk" : "low-risk"}" style="margin-top:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <strong>Charlson Total: ${res.cciTotal} punts (${res.cciRisk})</strong>
                <span style="font-size:11.5px; font-weight:700;">Supervivència estimada 10a: ~${res.surv10yPct}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- CALCULADORA AUTOMÀTICA: FRAGILITAT CLÍNICA (CFS 1-9 · ROCKWOOD) -->
        <div class="score-card" style="border:1.5px solid #bae6fd;">
          <div class="score-card-header" style="background:#f0f9ff;">
            <div>
              <h4 style="font-size:14px; font-weight:800; margin:0; color:#075985;">🦯 Fragilitat Clínica (CFS 1–9 · Auto)</h4>
              <div style="font-size:11px; color:#475569; margin-top:2px;">Arbre oficial Rockwood 2020 (estat basal 2 setmanes prèvies a l'ingrés)</div>
            </div>
            <span class="badge ${res.cfsBadge}" style="font-size:12.5px; padding:4px 9px;">CFS ${res.cfsScore}/9</span>
          </div>
          <div class="score-card-body">
            <div class="form-group" style="margin-bottom:8px;">
              <label style="font-size:11.5px; font-weight:700;">1. Malaltia terminal (esperança de vida &lt; 6 mesos)?</label>
              <select class="form-control form-control-sm cfs-tree-sel" data-cfs-field="terminal">
                <option value="no" ${t.terminal !== "yes" ? "selected" : ""}>No</option>
                <option value="yes" ${t.terminal === "yes" ? "selected" : ""}>Sí → CFS 9 (Malalt terminal)</option>
              </select>
            </div>
            ${
              t.terminal !== "yes"
                ? `
              <div class="form-group" style="margin-bottom:8px;">
                <label style="font-size:11.5px; font-weight:700;">2. Ajuda en Activitats Bàsiques (ABVD: bany, vestir, mobilitat)?</label>
                <select class="form-control form-control-sm cfs-tree-sel" data-cfs-field="adl">
                  <option value="none" ${t.adl === "none" ? "selected" : ""}>No · Independent per ABVD</option>
                  <option value="partial" ${t.adl === "partial" ? "selected" : ""}>Ajuda parcial (exteriors, llar i part de bany/vestit) → CFS 6</option>
                  <option value="complete" ${t.adl === "complete" ? "selected" : ""}>Dependent complet per cures personals (estable) → CFS 7</option>
                  <option value="bedbound" ${t.adl === "bedbound" ? "selected" : ""}>Totalment dependent / encamat (no es recupera de procés lleu) → CFS 8</option>
                </select>
              </div>`
                : ""
            }
            ${
              showIadl
                ? `
              <div class="form-group" style="margin-bottom:8px;">
                <label style="font-size:11.5px; font-weight:700;">3. Ajuda en Activitats Instrumentals (AIVD: compres, cuinar, medicació, finances)?</label>
                <select class="form-control form-control-sm cfs-tree-sel" data-cfs-field="iadl">
                  <option value="no" ${t.iadl !== "yes" ? "selected" : ""}>No · Independent per AIVD</option>
                  <option value="yes" ${t.iadl === "yes" ? "selected" : ""}>Sí · Necessita ajuda en AIVD → CFS 5</option>
                </select>
              </div>`
                : ""
            }
            ${
              showSlowed
                ? `
              <div class="form-group" style="margin-bottom:8px;">
                <label style="font-size:11.5px; font-weight:700;">4. Símptomes que limiten activitat (sensació d'estar 'alentit' o fatigat)?</label>
                <select class="form-control form-control-sm cfs-tree-sel" data-cfs-field="slowed">
                  <option value="no" ${t.slowed !== "yes" ? "selected" : ""}>No · Sense limitacions</option>
                  <option value="yes" ${t.slowed === "yes" ? "selected" : ""}>Sí · Alentit / fatigat → CFS 4 (Vulnerable)</option>
                </select>
              </div>`
                : ""
            }
            ${
              showActivity
                ? `
              <div class="form-group" style="margin-bottom:8px;">
                <label style="font-size:11.5px; font-weight:700;">5. Nivell d'activitat física habitual:</label>
                <select class="form-control form-control-sm cfs-tree-sel" data-cfs-field="activity">
                  <option value="very_fit" ${t.activity === "very_fit" ? "selected" : ""}>Exercici regular intens / molt actiu → CFS 1</option>
                  <option value="well" ${t.activity === "well" ? "selected" : ""}>Actiu ocasionalment o estacionalment → CFS 2</option>
                  <option value="managing" ${t.activity === "managing" || !t.activity ? "selected" : ""}>Sense exercici regular més enllà de caminar → CFS 3</option>
                </select>
              </div>`
                : ""
            }
            <div class="score-result-banner ${res.cfsScore >= 5 ? "high-risk" : res.cfsScore === 4 ? "moderate-risk" : "low-risk"}" style="margin-top:10px;">
              <div><strong>CFS ${res.cfsScore} — ${res.cfsLabel}</strong> <span class="badge ${res.cfsBadge}" style="margin-left:4px;">${res.cfsRisk}</span></div>
              <div style="font-size:11.5px; margin-top:3px;">${res.cfsDesc}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const notify = () => {
      computeCharlsonAndCfs(patient);
      saveState();
      if (typeof onAfterChange === "function") onAfterChange();
      else renderAll();
    };

    containerEl.querySelectorAll(".cci-item-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const key = chk.getAttribute("data-cci-key");
        const meta = CHARLSON_ITEMS.find((x) => x.key === key);
        patient._manualCharlson = true;
        patient._manualCharlsonValue = false;
        patient.charlsonItems[key] = chk.checked;
        if (chk.checked && meta?.overrides) patient.charlsonItems[meta.overrides] = false;
        if (chk.checked && meta?.excludes) patient.charlsonItems[meta.excludes] = false;
        notify();
      });
    });

    containerEl.querySelector(".btn-cci-reseed")?.addEventListener("click", () => {
      patient._manualCharlson = false;
      patient._manualCharlsonValue = false;
      patient.charlsonItems = {};
      patient.charlsonItems = seedCharlsonFromAntecedents(patient);
      notify();
    });

    containerEl.querySelectorAll(".cfs-tree-sel").forEach((sel) => {
      sel.addEventListener("change", () => {
        const f = sel.getAttribute("data-cfs-field");
        patient._manualCfsValue = false;
        patient.cfsTree[f] = sel.value;
        notify();
      });
    });
  }

  window.PHOENIX_APP = {
    getState: () => state,
    getActivePatient,
    getActiveDay,
    computeMetrics,
    computeCharlsonAndCfs,
    renderCharlsonCfsWidget,
    saveState,
    renderAll,
    goToScreen,
    createPreviousDay,
    exportPatientToRedcapCsv,
    openLabChecklistModal,
    getPatientFollowupStatus
  };

  document.addEventListener("DOMContentLoaded", () => {
    loadState();
    bindEvents();
    renderAll();
  });
})();
