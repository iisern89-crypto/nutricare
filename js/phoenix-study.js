// Phoenix-ICU · Mòdul d'Estudi Pilot (128 Variables) i Exportador Natiu a Excel (.xlsx)
// Sincronitzat 1:1 amb Base_Dades_Estudi_UCI_Planta_7d.xlsx i REDCap_DataDictionary_Estudi_UCI_Planta_7d.csv
(function () {
  const COMPACT_DICT = {"headers":["Variable / Field Name","Form Name","Section Header","Field Type","Field Label","Choices, Calculations, OR Slider Labels","Field Note","Text Validation Type OR Show Slider Number","Text Validation Min","Text Validation Max","Identifier?","Branching Logic (Show field only if...)","Required Field?","Custom Alignment","Question Number (surveys only)","Matrix Group Name","Matrix Ranking?","Field Annotation"],"rows":[["record_id","f1_inclusio_i_basals_uci","1. Identificació Pseudoanonimitzada i Criteris d'Inclusió (RGPD / CEIC)","text","Codi pseudoanonimitzat del pacient","","Format: PHX-001 (sense nom ni NHC)"],["ci_estat","f1_inclusio_i_basals_uci","","radio","Consentiment informat / Aprovació CEIC","1, Signat pel pacient | 2, Signat pel representant legal / familiar | 3, Exempció de consentiment aprovada pel CEIC","","","","","","","y"],["criteri_uci_72h","f1_inclusio_i_basals_uci","","yesno","Compleix criteri d'inclusió: estada a UCI > 72 hores i edat >= 18 anys?","","","","","","","","y"],["data_ingres_hosp","f1_inclusio_i_basals_uci","","text","Data d'ingrés hospitalari","","DD-MM-AAAA","date_dmy","","","","","y"],["data_ingres_uci","f1_inclusio_i_basals_uci","","text","Data d'ingrés a la UCI","","DD-MM-AAAA","date_dmy","","","","","y"],["dies_pre_uci","f1_inclusio_i_basals_uci","","text","Dies d'ingrés a planta previs a l'ingrés a UCI","","dies","integer","0","180","","","y"],["edat_anys","f1_inclusio_i_basals_uci","2. Dades Demogràfiques i Comorbiditats Basals","text","Edat del pacient (anys)","","anys","integer","18","110","","","y"],["sexe","f1_inclusio_i_basals_uci","","radio","Sexe biològic","1, Home | 2, Dona","","","","","","","y"],["charlson_index","f1_inclusio_i_basals_uci","","text","Índex de Comorbiditat de Charlson basal","","punts","integer","0","25","","","y"],["cfs_fragilitat","f1_inclusio_i_basals_uci","","dropdown","Escala de Fragilitat Clínica basal (Clinical Frailty Scale - CFS)","1, 1 - Molt en forma | 2, 2 - En forma | 3, 3 - Bé | 4, 4 - Vulnerable | 5, 5 - Lleument fràgil | 6, 6 - Moderadament fràgil | 7, 7 - Greument fràgil | 8, 8 - Molt greument fràgil | 9, 9 - Malalt terminal","","","","","","","y"],["num_comorbiditats","f1_inclusio_i_basals_uci","","radio","Nombre de comorbiditats majors (per mNUTRIC)","0, 0 a 1 comorbiditat (0 punts mNUTRIC) | 1, 2 o més comorbiditats (+1 punt mNUTRIC)","","","","","","","y"],["comorbiditats_detall","f1_inclusio_i_basals_uci","","checkbox","Comorbiditats rellevants prèvies a l'ingrés","1, Diabetis Mellitus | 2, Obesitat (IMC >= 30) | 3, Hipertensió arterial | 4, MPOC / Patologia respiratòria crònica | 5, Insuficiència cardíaca crònica | 6, Malaltia renal crònica (estadis 3-5) | 7, Hepatopatia crònica / Cirrosi | 8, Neoplàsia activa | 9, Disfàgia prèvia | 10, Immunosupressió | 11, Cap de les anteriors","","","","","","","y"],["tipus_pacient_uci","f1_inclusio_i_basals_uci","3. Motiu d'Ingrés, Gravetat i Suport Orgànic a UCI","radio","Tipologia de pacient crític","1, Mèdic | 2, Quirúrgic urgent | 3, Quirúrgic programat | 4, Politraumàtic","","","","","","","y"],["motiu_ingres_uci","f1_inclusio_i_basals_uci","","dropdown","Motiu principal d'ingrés a UCI","1, Sèpsia / Xoc sèptic | 2, Insuficiència respiratòria aguda / SDRA / Pneumònia | 3, Postoperatori cirurgia abdominal / digestiva major | 4, Postoperatori cirurgia cardiovascular / toràcica | 5, Politraumatisme / TCE | 6, Patologia neurocrítica (ictus, hemorràgia cerebral, estatus) | 7, Xoc cardiogènic / Aturada cardiorespiratòria | 8, Pancreatitis aguda greu | 9, Altre motiu mèdic o quirúrgic","","","","","","","y"],["apache_ii","f1_inclusio_i_basals_uci","","text","Puntuació APACHE II (primeres 24 h)","","punts","integer","0","71","","","y"],["saps_3","f1_inclusio_i_basals_uci","","text","Puntuació SAPS 3 a l'ingrés (opcional)","","punts","integer","0","217"],["sofa_ingres","f1_inclusio_i_basals_uci","","text","Puntuació SOFA a l'ingrés a UCI (primeres 24 h)","","punts","integer","0","24","","","y"],["suport_vmi","f1_inclusio_i_basals_uci","","yesno","Precisa Ventilació Mecànica Invasiva (VMI) a UCI?","","","","","","","","y"],["suport_vasopressors","f1_inclusio_i_basals_uci","","yesno","Precisa suport vasoactiu (noradrenalina / altres vasopressors)?","","","","","","","","y"],["suport_trrc","f1_inclusio_i_basals_uci","","yesno","Precisa Teràpia de Reemplaçament Renal Contínua (TRRC)?","","","","","","","","y"],["suport_prono","f1_inclusio_i_basals_uci","","yesno","Precisa maniobres de decúbit pron o bloqueig neuromuscular > 24h?","","","","","","","","y"],["talla_cm","f1_inclusio_i_basals_uci","4. Antropometria i Scores de Risc de Malnutrició (NRS-2002, mNUTRIC, GLIM)","text","Talla del pacient (cm)","","cm","number","120","220","","","y"],["pes_habitual_kg","f1_inclusio_i_basals_uci","","text","Pes habitual previ (3-6 mesos previs, kg)","","kg","number","25","250","","","y"],["pes_ingres_uci_kg","f1_inclusio_i_basals_uci","","text","Pes a l'ingrés a UCI (kg)","","kg","number","25","250","","","y"],["metode_pes_uci","f1_inclusio_i_basals_uci","","radio","Mètode d'obtenció del pes a l'ingrés a UCI","1, Mesurat amb llit-bàscula / grua | 2, Pes recent en història clínica / referit | 3, Estimat visualment / fórmula antropomètrica","","","","","","","y"],["imc_ingres_uci","f1_inclusio_i_basals_uci","","calc","IMC a l'ingrés a UCI (kg/m2) [Càlcul automàtic]","round([pes_ingres_uci_kg] / (([talla_cm]/100)^2), 1)","kg/m2"],["perdua_pes_previa_pct","f1_inclusio_i_basals_uci","","calc","% Pèrdua de pes prèvia respecte al pes habitual [Càlcul automàtic]","round((([pes_habitual_kg] - [pes_ingres_uci_kg]) / [pes_habitual_kg]) * 100, 1)","%"],["pes_treball_uci_kg","f1_inclusio_i_basals_uci","","text","Pes de treball per al càlcul de requeriments a UCI (kg)","","kg (Pes actual si IMC<=30; Pes ajustat si IMC>30)","number","25","200","","","y"],["fosfat_ingres_mgdl","f1_inclusio_i_basals_uci","","text","Fosfat sèric a l'ingrés a UCI (mg/dL)","","mg/dL","number","0.3","15"],["risc_refeeding","f1_inclusio_i_basals_uci","","yesno","Presenta risc de síndrome de realimentació a l'ingrés?","","","","","","","","y"],["nrs_nutricional","f1_inclusio_i_basals_uci","","radio","NRS-2002 (Component 1): Deteriorament de l'estat nutricional","0, 0 pts - Estat nutricional normal | 1, 1 pt - Pèrdua > 5% en 3m o ingesta 50-75% | 2, 2 pts - Pèrdua > 5% en 2m o IMC 18.5-20.5 o ingesta 25-50% | 3, 3 pts - Pèrdua > 5% en 1m (>15% en 3m) o IMC < 18.5 o ingesta < 25%","","","","","","","y"],["nrs_malaltia","f1_inclusio_i_basals_uci","","radio","NRS-2002 (Component 2): Gravetat de la malaltia","0, 0 pts - Requeriments normals | 1, 1 pt - Lleu (malalt crònic amb complicacions) | 2, 2 pts - Moderada (cirurgia major abdominal, ictus, pneumònia greu) | 3, 3 pts - Greu (pacient crític a UCI / APACHE > 10)","","","","","","","y"],["nrs_edat","f1_inclusio_i_basals_uci","","radio","NRS-2002 (Component 3): Ajust per edat >= 70 anys","0, 0 pts (< 70 anys) | 1, +1 pt (>= 70 anys)","","","","","","","y"],["nrs2002_total","f1_inclusio_i_basals_uci","","calc","Score Total NRS-2002 (0-7 punts) [Càlcul automàtic]","[nrs_nutricional] + [nrs_malaltia] + [nrs_edat]",">= 3 risc nutricional alt; >= 5 risc molt alt"],["mnutric_total","f1_inclusio_i_basals_uci","","text","Score Total mNUTRIC a l'ingrés (0-9 punts, sense IL-6)","",">= 5 indica alt risc nutricional en pacient crític","integer","0","9","","","y"],["glim_ingres_uci","f1_inclusio_i_basals_uci","","radio","Diagnòstic de desnutrició segons criteris GLIM a l'ingrés a UCI","0, Sense desnutrició | 1, Desnutrició Moderada (Estadi 1) | 2, Desnutrició Greu (Estadi 2) | 3, No avaluable","","","","","","","y"],["bia_ingres_si","f1_inclusio_i_basals_uci","5. Bioimpedància Elèctrica (BIA) i Massa Muscular a l'Ingrés a UCI","yesno","S'ha realitzat Bioimpedància Elèctrica (BIA) a l'ingrés a UCI?","","","","","","","","y"],["bia_ing_data","f1_inclusio_i_basals_uci","","text","Data de la BIA a l'ingrés","","DD-MM-AAAA","date_dmy","","","","[bia_ingres_si] = '1'"],["bia_ing_pha","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Angle de Fase a 50 kHz (PhA, graus °)","","graus (°)","number","1.0","12.0","","[bia_ingres_si] = '1'"],["bia_ing_rz","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Resistència R a 50 kHz (Ohms)","","Ω","number","150","1200","","[bia_ingres_si] = '1'"],["bia_ing_xc","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Reactància Xc a 50 kHz (Ohms)","","Ω","number","5","200","","[bia_ingres_si] = '1'"],["bia_ing_asmi","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Índex de Massa Muscular Apendicular (ASMI, kg/m2)","","kg/m2 (EWGSOP2: <7.0 H / <5.5 D)","number","2.0","15.0","","[bia_ingres_si] = '1'"],["bia_ing_ffmi","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Índex de Massa Lliure de Greix (FFMI, kg/m2)","","kg/m2 (GLIM: <17 H / <15 D)","number","8.0","30.0","","[bia_ingres_si] = '1'"],["bia_ing_bcm","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Massa Cel·lular Corporal (BCM, kg)","","kg","number","5.0","80.0","","[bia_ingres_si] = '1'"],["bia_ing_ecw_tbw","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Ràtio Aigua Extracel·lular / Aigua Total (ECW/TBW)","","ràtio (>0.40 indica sobrehidratació/edema)","number","0.25","0.60","","[bia_ingres_si] = '1'"],["bia_ing_greix_pct","f1_inclusio_i_basals_uci","","text","BIA Ingrés: Massa Grassa (%)","","%","number","3.0","65.0","","[bia_ingres_si] = '1'"],["panxell_ingres_cm","f1_inclusio_i_basals_uci","","text","Perímetre de panxell a l'ingrés (cm, opcional)","","cm (< 31 cm baixa massa muscular)","number","15","55"],["data_inici_nutricio","f1_inclusio_i_basals_uci","6. Inici del Tractament Nutricional a UCI","text","Data d'inici del tractament nutricional a UCI","","DD-MM-AAAA","date_dmy","","","","","y"],["hores_inici_nutricio","f1_inclusio_i_basals_uci","","text","Hores des de l'ingrés a UCI fins a l'inici de la nutrició","","hores","integer","0","500","","","y"],["via_inicial_uci","f1_inclusio_i_basals_uci","","radio","Via inicial de nutrició instaurada a UCI","1, Via Oral | 2, Nutrició Enteral (SNG / sonda postpilòrica) | 3, Nutrició Parenteral | 4, Mixta (Oral + SNO o NE + NP)","","","","","","","y"],["uci_resum_via_predominant","f1_inclusio_i_basals_uci","7. Resum Nutricional durant l'Ingrés a UCI (Previ al Trasllat a Planta)","radio","Via nutricional predominant durant l'ingrés a UCI","1, Via Oral / SNO | 2, Nutrició Enteral | 3, Nutrició Parenteral | 4, Mixta (NE+NP / Oral+NE) | 5, Dieta absoluta / Sueroteràpia"],["uci_resum_dies_ne","f1_inclusio_i_basals_uci","","text","Dies totals amb Nutrició Enteral durant l'estada a UCI","","dies","integer","0","180"],["uci_resum_dies_np","f1_inclusio_i_basals_uci","","text","Dies totals amb Nutrició Parenteral durant l'estada a UCI","","dies","integer","0","180"],["uci_resum_adequacio_kcal","f1_inclusio_i_basals_uci","","text","Adequació calòrica mitjana estimada a UCI (%)","","%","number","0","150"],["uci_resum_incidencies","f1_inclusio_i_basals_uci","","notes","Resum d'incidències nutricionals a UCI (previ al trasllat a planta)"],["uci_dia_num","f2_seguiment_diari_uci","1. Registre Nutricional Diari a UCI (Instrument Repetitiu: 1 instància per dia d'UCI)","text","Dia d'estada a UCI (Dia 1, 2, 3...)","","núm. de dia","integer","1","180","","","y"],["uci_data_dia","f2_seguiment_diari_uci","","text","Data del dia registrat","","DD-MM-AAAA","date_dmy","","","","","y"],["uci_via_dia","f2_seguiment_diari_uci","","checkbox","Via/es de nutrició rebudes avui a UCI","1, Via Oral (dieta hospitalària) | 2, Suplements Nutricionals Orals (SNO) | 3, Nutrició Enteral (SNG / postpilòrica / ostomia) | 4, Nutrició Parenteral Total (NPT) | 5, Nutrició Parenteral Complementària (NPC) | 6, Dieta absoluta / Només sueroteràpia","","","","","","","y"],["uci_metode_obj","f2_seguiment_diari_uci","2. Objectius Nutricionals Diaris a UCI","radio","Mètode de càlcul de l'objectiu energètic avui","1, Fórmula per pes de treball (kcal/kg/dia) | 2, Calorimetria Indirecta (CI)","","","","","","","y"],["uci_obj_kcal","f2_seguiment_diari_uci","","text","Objectiu Calòric del dia (kcal/24h)","","kcal/dia","number","300","4500","","","y"],["uci_obj_prot","f2_seguiment_diari_uci","","text","Objectiu Proteic del dia (g proteïna/24h)","","g/dia","number","15","250","","","y"],["uci_nonutr_sg_kcal","f2_seguiment_diari_uci","3. Calories No Nutricionals Diàries (24 h)","text","Calories no nutricionals: Sèrum Glucosat (kcal/24h)","","kcal (4 kcal/g glucosa)","number","0","2000","","","y"],["uci_nonutr_propofol_kcal","f2_seguiment_diari_uci","","text","Calories no nutricionals: Propofol (kcal/24h)","","kcal (1,1 kcal/mL)","number","0","2000","","","y"],["uci_nonutr_citrat_kcal","f2_seguiment_diari_uci","","text","Calories no nutricionals: Citrat TRRC (kcal/24h)","","kcal (0,12 kcal/mL)","number","0","1500","","","y"],["uci_nonutr_altres_kcal","f2_seguiment_diari_uci","","text","Calories no nutricionals: Clevidipino / Lactulosa / Altres (kcal/24h)","","kcal","number","0","1500","","","y"],["uci_nonutr_total_kcal","f2_seguiment_diari_uci","","calc","TOTAL Calories No Nutricionals del dia (kcal/24h) [Càlcul automàtic]","round([uci_nonutr_sg_kcal] + [uci_nonutr_propofol_kcal] + [uci_nonutr_citrat_kcal] + [uci_nonutr_altres_kcal], 0)","kcal/dia"],["uci_pautat_kcal","f2_seguiment_diari_uci","4. Aports Pautats vs. Entrades Reals Nutricionals Diàries (24 h)","text","Aport nutricional PAUTAT / prescrit avui (kcal/24h)","","kcal prescrites (sense no nutr.)","number","0","4500"],["uci_pautat_prot","f2_seguiment_diari_uci","","text","Aport proteic PAUTAT / prescrit avui (g/24h)","","g proteïnes prescrites","number","0","250"],["uci_real_oral_kcal","f2_seguiment_diari_uci","","text","Entrada REAL per Via Oral + SNO (kcal/24h)","","kcal reals ingerides","number","0","4000","","","y"],["uci_real_ne_kcal","f2_seguiment_diari_uci","","text","Entrada REAL per Nutrició Enteral administrada (kcal/24h)","","kcal reals infoses per bomba","number","0","4000","","","y"],["uci_real_np_kcal","f2_seguiment_diari_uci","","text","Entrada REAL per Nutrició Parenteral administrada (kcal/24h)","","kcal reals infoses","number","0","4000","","","y"],["uci_real_total_kcal","f2_seguiment_diari_uci","","calc","TOTAL Entrada REAL Calòrica (Nutricional + No Nutricional, kcal/24h) [Càlcul automàtic]","round([uci_real_oral_kcal] + [uci_real_ne_kcal] + [uci_real_np_kcal] + [uci_nonutr_total_kcal], 0)","kcal/dia totals reals"],["uci_real_total_prot","f2_seguiment_diari_uci","","text","TOTAL Entrada REAL Proteica del dia (Oral + SNO + NE + NP, g/24h)","","g/dia reals","number","0","250","","","y"],["uci_real_total_lip","f2_seguiment_diari_uci","","text","TOTAL Entrada REAL Lipídica del dia (incl. propofol/clevidipino, g/24h)","","g/dia reals","number","0","200"],["uci_adecuacio_kcal_pct","f2_seguiment_diari_uci","","calc","% Adequació Calòrica REAL respecte a l'Objectiu [Càlcul automàtic]","round(([uci_real_total_kcal] / [uci_obj_kcal]) * 100, 1)","%"],["uci_adecuacio_prot_pct","f2_seguiment_diari_uci","","calc","% Adequació Proteica REAL respecte a l'Objectiu [Càlcul automàtic]","round(([uci_real_total_prot] / [uci_obj_prot]) * 100, 1)","%"],["uci_deficit_kcal","f2_seguiment_diari_uci","","calc","Balanç / Dèficit Calòric del dia (Real - Objectiu, kcal) [Càlcul automàtic]","round([uci_real_total_kcal] - [uci_obj_kcal], 0)","kcal (negatiu = dèficit calòric)"],["uci_incidencies_gi","f2_seguiment_diari_uci","5. Tolerància Gastrointestinal, Interrupcions i Control Metabòlic","checkbox","Incidències GI o causes d'interrupció nutricional avui","1, Cap incidència (bona tolerància) | 2, Volum residu gàstric elevat (> 500 mL) | 3, Vòmits / Regurgitació | 4, Diarrea (>= 3 deposicions líquides) | 5, Restrenyiment > 3 dies / Ili | 6, Dejuni per proves, cirurgia o extubació | 7, Inestabilitat hemodinàmica | 8, Hipofosfatèmia / Síndrome de realimentació","","","","","","","y"],["uci_glucemia_mitjana","f2_seguiment_diari_uci","","text","Glucèmia mitjana del dia (mg/dL, opcional)","","mg/dL","number","30","600"],["uci_insulina_24h","f2_seguiment_diari_uci","","text","Insulina total administrada en 24h (UI, opcional)","","UI/24h","number","0","400"],["data_alta_uci","f3_alta_uci_i_valoracio_planta","1. Alta d'UCI i Transició a Planta d'Hospitalització","text","Data d'alta d'UCI a planta d'hospitalització","","DD-MM-AAAA","date_dmy","","","","","y"],["dies_estada_uci","f3_alta_uci_i_valoracio_planta","","text","Dies totals d'estada a UCI","","dies (> 72 h)","integer","3","365","","","y"],["dies_vmi_total","f3_alta_uci_i_valoracio_planta","","text","Dies totals de Ventilació Mecànica Invasiva (VMI)","","dies (0 si no VMI)","integer","0","365","","","y"],["servei_planta","f3_alta_uci_i_valoracio_planta","","dropdown","Servei de planta receptor","1, Medicina Interna | 2, Cirurgia General i Digestiva | 3, Pneumologia | 4, Neurologia / Neurocirurgia | 5, Traumatologia | 6, Cardiologia / Cirurgia Cardíaca | 7, Oncologia / Hematologia | 8, Malalties Infeccioses | 9, Altre servei","","","","","","","y"],["via_alta_uci","f3_alta_uci_i_valoracio_planta","","radio","Via de nutrició en el moment exacte de l'alta d'UCI","1, Via Oral exclusiva | 2, Via Oral + Suplements Orals (SNO) | 3, Nutrició Enteral exclusiva (SNG / ostomia) | 4, Mixta: Via Oral + NE complementària | 5, Nutrició Parenteral (total o complementària) | 6, Dieta absoluta / Sueroteràpia","","","","","","","y"],["sng_alta_uci","f3_alta_uci_i_valoracio_planta","","radio","Maneig de la Sonda Nasogàstrica (SNG) a l'alta d'UCI","1, Puja a planta amb SNG funcionant per nutrició | 2, Es retira la SNG a UCI en les últimes 24-48 h prèvies al trasllat | 3, No portava SNG o es va retirar > 48 h abans","","","","","","","y"],["cribratge_disfagia_uci","f3_alta_uci_i_valoracio_planta","","radio","Cribratge de disfàgia (MECV-V) realitzat previ a l'alta d'UCI o a l'arribada a planta?","1, Sí - Negatiu (deglució segura) | 2, Sí - Positiu (disfàgia orofaríngia diagnosticada) | 3, No s'ha realitzat cribratge formal","","","","","","","y"],["informe_uci_pla_nutr","f3_alta_uci_i_valoracio_planta","","checkbox","Informació nutricional inclosa a l'informe mèdic d'alta d'UCI","1, Cap menció o només 'Dieta segons tolerància' | 2, Tipus concret de dieta o pauta de NE/NP | 3, Pes i evolució ponderal a UCI | 4, Objectius calòrics i proteics recomanats a planta | 5, Diagnòstic de desnutrició (GLIM) o sarcopènia | 6, Pauta de SNO o adaptació per disfàgia","","","","","","","y"],["val_nutr_planta_si","f3_alta_uci_i_valoracio_planta","2. Valoració Nutricional, Pes, BIA i Sarcopènia a l'Arribada a Planta","yesno","S'ha realitzat una valoració nutricional específica en arribar a planta?","","","","","","","","y"],["val_nutr_planta_qui","f3_alta_uci_i_valoracio_planta","","radio","Qui ha realitzat la valoració nutricional a planta?","1, Unitat de Nutrició Clínica i Dietètica (Endocrinologia / Dietista-Nutricionista) | 2, Metge responsable de la planta | 3, Equip de seguiment post-UCI (Medicina Intensiva) | 4, Infermeria de planta","","","","","","[val_nutr_planta_si] = '1'"],["ic_uncd_planta","f3_alta_uci_i_valoracio_planta","","radio","S'ha realitzat interconsulta a la Unitat de Nutrició Clínica (UNCD)?","1, Sí, sol·licitada des de la pròpia UCI a l'alta | 2, Sí, sol·licitada posteriorment des de la planta | 3, No s'ha realitzat interconsulta a la UNCD","","","","","","","y"],["pes_planta_si","f3_alta_uci_i_valoracio_planta","","yesno","S'ha pesat el pacient a la planta d'hospitalització?","","","","","","","","y"],["pes_planta_kg","f3_alta_uci_i_valoracio_planta","","text","Pes registrat a planta (kg)","","kg","number","25","250","","[pes_planta_si] = '1'"],["dif_pes_uci_planta_kg","f3_alta_uci_i_valoracio_planta","","calc","Variació de pes (Pes a Planta - Pes Ingrés UCI, kg) [Càlcul automàtic]","round([pes_planta_kg] - [pes_ingres_uci_kg], 1)","kg (negatiu = pèrdua de pes)","","","","","[pes_planta_si] = '1'"],["bia_planta_si","f3_alta_uci_i_valoracio_planta","","yesno","S'ha realitzat BIA de control a l'alta d'UCI / planta?"],["bia_planta_pha","f3_alta_uci_i_valoracio_planta","","text","BIA Planta: Angle de Fase a 50 kHz (PhA, graus °)","","graus (°)","number","1.0","12.0","","[bia_planta_si] = '1'"],["bia_planta_asmi","f3_alta_uci_i_valoracio_planta","","text","BIA Planta: ASMI (kg/m2)","","kg/m2","number","2.0","15.0","","[bia_planta_si] = '1'"],["bia_planta_ecw_tbw","f3_alta_uci_i_valoracio_planta","","text","BIA Planta: Ràtio ECW/TBW","","ràtio","number","0.25","0.60","","[bia_planta_si] = '1'"],["glim_planta","f3_alta_uci_i_valoracio_planta","","radio","Diagnòstic de desnutrició GLIM a l'arribada a planta","0, Sense desnutrició | 1, Desnutrició Moderada (Estadi 1) | 2, Desnutrició Greu (Estadi 2) | 3, No avaluat","","","","","","","y"],["handgrip_planta_kg","f3_alta_uci_i_valoracio_planta","","text","Dinamometria de mà (Handgrip, kg) a planta","","kg (<27 H / <16 D)","number","0","80"],["sarcopenia_planta","f3_alta_uci_i_valoracio_planta","","radio","Classificació de Sarcopènia (EWGSOP2) a planta","0, Sense sarcopènia | 1, Sarcopènia Probable (baixa força) | 2, Sarcopènia Confirmada (baixa força + baixa massa) | 3, Sarcopènia Greu (criteris 1+2+3) | 4, No avaluada","","","","","","","y"],["planta_dia_num","f4_seguiment_diari_planta_7d","1. Seguiment Nutricional Diari a Planta (Instrument Repetitiu: Primers 7 Dies Post-UCI)","radio","Dia de seguiment a planta post-UCI","1, Dia 1 Planta | 2, Dia 2 Planta | 3, Dia 3 Planta | 4, Dia 4 Planta | 5, Dia 5 Planta | 6, Dia 6 Planta | 7, Dia 7 Planta","","","","","","","y"],["planta_data_dia","f4_seguiment_diari_planta_7d","","text","Data del registre a planta","","DD-MM-AAAA","date_dmy","","","","","y"],["planta_via_dia","f4_seguiment_diari_planta_7d","","checkbox","Via/es de nutrició actives avui a planta","1, Via Oral (dieta hospitalària) | 2, Suplements Nutricionals Orals (SNO) | 3, Nutrició Enteral (SNG / PEG / ostomia) | 4, Nutrició Parenteral (Total o Complementària) | 5, Dieta absoluta / Només sueroteràpia","","","","","","","y"],["planta_dieta_oral","f4_seguiment_diari_planta_7d","2. Detall de Via Oral, Safata Comstock i Suplements Orals (SNO)","dropdown","Tipus/textura de dieta oral pautada avui","1, Basal / Normal | 2, Fàcil masticació / Tova | 3, Textura modificada disfàgia (Pastosa / Túrmix) | 4, Terapèutica (Diabètica / Astringent / Renal / Hepàtica) | 5, Líquida / Semilíquida","","","","","","[planta_via_dia(1)] = '1'"],["planta_comstock_pct","f4_seguiment_diari_planta_7d","","radio","% d'Ingesta REAL de la safata hospitalària en 24h (Escala Comstock / Foto-IA)","100, 100% (Tot el plat) | 75, 75% (3/4 de la safata) | 50, 50% (La meitat) | 25, 25% (1/4 de la safata) | 0, 0% (Pràcticament res)","","","","","","[planta_via_dia(1)] = '1'"],["planta_metode_ingesta","f4_seguiment_diari_planta_7d","","radio","Mètode utilitzat per quantificar la ingesta de safata","1, Escala visual de Comstock / entrevista estructurada | 2, Anàlisi fotogràfica Abans/Després amb App (NutriCare / NutriVision IA) | 3, Registre d'infermeria a la gràfica","","","","","","[planta_via_dia(1)] = '1'"],["planta_sno_pautats","f4_seguiment_diari_planta_7d","","text","Envassos de SNO pautats avui (unitats/dia)","","unitats","integer","0","6","","[planta_via_dia(2)] = '1'"],["planta_sno_reals","f4_seguiment_diari_planta_7d","","text","Envassos de SNO ingerits REALMENT avui (unitats/dia)","","unitats reals (permet 0.5)","number","0","6","","[planta_via_dia(2)] = '1'"],["planta_obj_kcal","f4_seguiment_diari_planta_7d","3. Objectius Nutricionals i Aports Reals Diaris a Planta (24 h)","text","Objectiu Calòric del dia a planta (kcal/24h)","","kcal/dia (habitualment 25-30 kcal/kg)","number","500","4500","","","y"],["planta_obj_prot","f4_seguiment_diari_planta_7d","","text","Objectiu Proteic del dia a planta (g/24h)","","g/dia (habitualment 1,5-2,0 g/kg)","number","20","250","","","y"],["planta_nonutr_sg_kcal","f4_seguiment_diari_planta_7d","","text","Calories no nutricionals a planta: Sèrum Glucosat (kcal/24h)","","kcal (0 si no porta SG)","number","0","2000","","","y"],["planta_real_oral_kcal","f4_seguiment_diari_planta_7d","","text","Aport REAL per Dieta Oral de safata (kcal/24h)","","kcal reals","number","0","3500","","","y"],["planta_real_sno_kcal","f4_seguiment_diari_planta_7d","","text","Aport REAL per Suplements Orals SNO (kcal/24h)","","kcal reals","number","0","2000","","","y"],["planta_real_ne_kcal","f4_seguiment_diari_planta_7d","","text","Aport REAL per Nutrició Enteral a planta (kcal/24h)","","kcal reals","number","0","3500","","","y"],["planta_real_np_kcal","f4_seguiment_diari_planta_7d","","text","Aport REAL per Nutrició Parenteral a planta (kcal/24h)","","kcal reals","number","0","3500","","","y"],["planta_real_total_kcal","f4_seguiment_diari_planta_7d","","calc","TOTAL Aport REAL Calòric del dia a planta (kcal/24h) [Càlcul automàtic]","round([planta_real_oral_kcal] + [planta_real_sno_kcal] + [planta_real_ne_kcal] + [planta_real_np_kcal] + [planta_nonutr_sg_kcal], 0)","kcal/dia totals reals"],["planta_real_total_prot","f4_seguiment_diari_planta_7d","","text","TOTAL Aport REAL Proteic del dia a planta (Oral + SNO + NE + NP, g/24h)","","g/dia reals","number","0","250","","","y"],["planta_real_total_lip","f4_seguiment_diari_planta_7d","","text","TOTAL Aport REAL Lipídic del dia a planta (g/24h)","","g/dia reals","number","0","200"],["planta_adecuacio_kcal_pct","f4_seguiment_diari_planta_7d","","calc","% Adequació Calòrica REAL a planta [Càlcul automàtic]","round(([planta_real_total_kcal] / [planta_obj_kcal]) * 100, 1)","%"],["planta_adecuacio_prot_pct","f4_seguiment_diari_planta_7d","","calc","% Adequació Proteica REAL a planta [Càlcul automàtic]","round(([planta_real_total_prot] / [planta_obj_prot]) * 100, 1)","%"],["planta_causes_baixa_ingesta","f4_seguiment_diari_planta_7d","4. Barreres d'Ingesta i Rehabilitació Motora a Planta","checkbox","Causes de baixa ingesta (< 75% de l'objectiu) avui a planta","1, Cap (cobertura adequada >= 75%) | 2, Inapetència / Anorèxia post-crítica | 3, Sacietat precoç | 4, Fatiga / Debilitat muscular per autoalimentar-se | 5, Disfàgia / Por d'ennuegar-se | 6, Nàusees, vòmits o diarrea | 7, Disgèusia / Menjar poc apetitós | 8, Dejuni per proves o procediments | 9, Delirium / Somnolència | 10, Retirada precoç de SNG","","","","","","","y"],["planta_fisioterapia","f4_seguiment_diari_planta_7d","","radio","Activitat de rehabilitació motora / fisioteràpia avui a planta","1, Fisioteràpia motora activa + sedestació/deambulació | 2, Sedestació al silló sense fisioteràpia formal | 3, Enllitat tot el dia","","","","","","","y"],["data_alta_hosp","f5_desenllacos_i_alta_hosp","1. Desenllaços Clínics, Estada Hospitalària i Pla a l'Alta","text","Data d'alta hospitalària (o èxitus)","","DD-MM-AAAA","date_dmy","","","","","y"],["estada_planta_dies","f5_desenllacos_i_alta_hosp","","text","Dies totals d'estada a planta post-UCI","","dies","integer","0","365","","","y"],["estada_hosp_total_dies","f5_desenllacos_i_alta_hosp","","text","Dies totals d'estada hospitalària (pre-UCI + UCI + planta)","","dies","integer","3","500","","","y"],["reingres_uci","f5_desenllacos_i_alta_hosp","","yesno","Reingrés no previst a UCI durant el mateix ingrés?","","","","","","","","y"],["infeccio_nosocomial_planta","f5_desenllacos_i_alta_hosp","","yesno","Infecció nosocomial o complicació major durant l'estada a planta?","","","","","","","","y"],["pes_alta_hosp_kg","f5_desenllacos_i_alta_hosp","","text","Pes a l'alta hospitalària (si registrat, kg)","","kg","number","25","250"],["desti_alta_hosp","f5_desenllacos_i_alta_hosp","","radio","Destí i estat vital a l'alta hospitalària","1, Alta a domicili | 2, Centre sociosanitari / Hospital de rehabilitació | 3, Trasllat a un altre hospital | 4, Èxitus a UCI | 5, Èxitus a planta","","","","","","","y"],["pla_nutr_alta_hosp","f5_desenllacos_i_alta_hosp","","checkbox","Pla nutricional prescrit a l'informe d'alta hospitalària","1, Cap recomanació ni prescripció nutricional | 2, Recomanacions escrites de dieta hipercalòrica / hiperproteica | 3, Prescripció finançada de SNO a domicili | 4, Espesants per disfàgia | 5, Nutrició Enteral Domiciliària (NED) per SNG/PEG | 6, Citació a Consulta Post-UCI o Consulta Externa de Nutrició","","","","","","[desti_alta_hosp] = '1' or [desti_alta_hosp] = '2'"],["mortalitat_30d","f5_desenllacos_i_alta_hosp","","yesno","Mortalitat als 30 dies des de l'ingrés a UCI?","","","","","","","","y"],["observacions_investigador","f5_desenllacos_i_alta_hosp","","notes","Observacions clíniques de l'investigador"]]};

  const STUDY_DICT_RAW = {
    headers: COMPACT_DICT.headers,
    records: COMPACT_DICT.rows.map((r) => {
      const o = {};
      COMPACT_DICT.headers.forEach((h, i) => (o[h] = r[i] || ""));
      return o;
    })
  };

  let activeTab = "f1";

  function ensureStudyData(patient, day) {
    if (!patient.study || typeof patient.study !== "object") {
      patient.study = {};
    }
    const s = patient.study;
    if (!s.comorbiditats_detall) s.comorbiditats_detall = [];
    if (!s.informe_uci_pla_nutr) s.informe_uci_pla_nutr = [];
    if (!s.pla_nutr_alta_hosp) s.pla_nutr_alta_hosp = [];
    if (patient.diabetes && !s.comorbiditats_detall.includes("1")) s.comorbiditats_detall.push("1");
    if (patient.dysphagia && !s.comorbiditats_detall.includes("9")) s.comorbiditats_detall.push("9");
    if (Array.isArray(patient.antecedents)) {
      const antMap = { diabetes: "1", obesity: "2", copd: "4", hf: "5", ckd: "6", liver: "7", cancer: "8", dysphagia: "9", immuno: "10" };
      patient.antecedents.forEach((k) => {
        if (antMap[k] && !s.comorbiditats_detall.includes(antMap[k])) {
          s.comorbiditats_detall.push(antMap[k]);
        }
      });
    }
    if (window.PHOENIX_APP?.computeCharlsonAndCfs) {
      window.PHOENIX_APP.computeCharlsonAndCfs(patient);
    }

    if (day) {
      if (!day.study || typeof day.study !== "object") {
        day.study = {};
      }
      if (!day.study.uci_incidencies_gi) day.study.uci_incidencies_gi = [];
      if (!day.study.planta_causes_baixa_ingesta) day.study.planta_causes_baixa_ingesta = [];
    }
    return s;
  }

  function toDmy(iso) {
    if (!iso || typeof iso !== "string") return "";
    const p = iso.split("-");
    return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : iso;
  }

  function numVal(v) {
    if (v === "" || v === null || v === undefined) return "";
    const n = Number(v);
    return isNaN(n) ? "" : n;
  }

  function r0(v) {
    const n = numVal(v);
    return n === "" ? "" : Math.round(n);
  }

  function r1(v) {
    const n = numVal(v);
    return n === "" ? "" : Math.round(n * 10) / 10;
  }

  function escHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getRecordId(patient, pIdx) {
    if (patient.studyCode && String(patient.studyCode).trim()) {
      return String(patient.studyCode).trim();
    }
    return `PHX-${String(pIdx + 1).padStart(3, "0")}`;
  }

  // =========================================================================
  // RENDERITZAT DEL MODAL DE VARIABLES DE L'ESTUDI (4 PESTANYES NETES)
  // =========================================================================
  function renderSelect(id, label, val, options) {
    const opts = [
      `<option value="">— Seleccionar —</option>`,
      ...options.map(([v, t]) => `<option value="${v}" ${String(val ?? "") === String(v) ? "selected" : ""}>${escHtml(t)}</option>`)
    ].join("");
    return `
      <div class="form-group" style="margin-bottom:0;">
        <label style="font-size:11.5px; font-weight:700;">${escHtml(label)}</label>
        <select class="form-control form-control-sm study-field" data-sfield="${id}">${opts}</select>
      </div>`;
  }

  function renderInput(id, label, val, type = "text", placeholder = "", step = "") {
    return `
      <div class="form-group" style="margin-bottom:0;">
        <label style="font-size:11.5px; font-weight:700;">${escHtml(label)}</label>
        <input type="${type}" ${step ? `step="${step}"` : ""} class="form-control form-control-sm study-field" data-sfield="${id}" value="${escHtml(val ?? "")}" placeholder="${escHtml(placeholder)}">
      </div>`;
  }

  function renderCheckGroup(id, label, selectedArr, options, isDayScope = false) {
    const arr = Array.isArray(selectedArr) ? selectedArr.map(String) : [];
    return `
      <div style="margin-top:10px; padding:10px; background:#fff; border:1px solid var(--border); border-radius:8px;">
        <div style="font-size:11.5px; font-weight:800; color:var(--primary-dark); margin-bottom:6px;">${escHtml(label)}</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:6px;">
          ${options
            .map(
              ([code, text]) => `
            <label style="display:flex; align-items:center; gap:6px; font-size:12px; font-weight:500; margin:0; cursor:pointer;">
              <input type="checkbox" class="${isDayScope ? "study-day-chk" : "study-pat-chk"}" data-sgroup="${id}" value="${code}" ${arr.includes(String(code)) ? "checked" : ""}>
              <span>${escHtml(text)}</span>
            </label>`
            )
            .join("")}
        </div>
      </div>`;
  }

  function renderStudyModal() {
    if (!window.PHOENIX_APP) return;
    const st = window.PHOENIX_APP.getState();
    const p = window.PHOENIX_APP.getActivePatient();
    const d = window.PHOENIX_APP.getActiveDay(p);
    const m = window.PHOENIX_APP.computeMetrics(p, d);
    const s = ensureStudyData(p, d);
    const pIdx = Math.max(0, st.patients.indexOf(p));
    const recId = getRecordId(p, pIdx);
    const uciDays = (p.days || []).filter((x) => x.location !== "PLANTA");
    const plantaDays = (p.days || []).filter((x) => x.location === "PLANTA");

    const sub = document.getElementById("study-modal-patient-sub");
    if (sub) {
      sub.textContent = `Codi: ${recId} (${p.name || "Sense nom"}) · ${uciDays.length}d UCI · ${plantaDays.length}d Planta · ${st.patients.length} pacient(s) al dispositiu`;
    }

    document.querySelectorAll(".study-tab-btn").forEach((b) => {
      const isAct = b.getAttribute("data-study-tab") === activeTab;
      b.className = `btn btn-sm study-tab-btn ${isAct ? "btn-primary" : "btn-outline"}`;
    });

    const body = document.getElementById("study-modal-body");
    if (!body) return;

    const yesNo = [
      ["1", "Sí"],
      ["0", "No"]
    ];

    if (activeTab === "f1") {
      body.innerHTML = `
        <div style="padding:10px; background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px; font-size:12px; margin-bottom:12px;">
          ⚡ <strong>Ja sincronitzat automàticament dels Passos 1–3:</strong>
          Edat <strong>${p.age || "-"}a</strong> · Sexe <strong>${p.sex || "-"}</strong> · Talla <strong>${p.heightCm || "-"} cm</strong> ·
          Pes <strong>${p.admissionWeightKg || "-"} kg</strong> (IMC <strong>${m.anthropometry.bmi.toFixed(1)}</strong>) ·
          NRS-2002 <strong>${m.nrs2002.total}/7</strong> · mNUTRIC <strong>${m.nutricScore.total}/9</strong> · GLIM <strong>${m.glim.diagnosisLabel}</strong>.
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">1. Inclusió Pseudoanonimitzada (CEIC / RGPD)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderInput("studyCode", "Codi Pacient (record_id)", p.studyCode || recId, "text", "PHX-001")}
            ${renderSelect("ci_estat", "Consentiment / CEIC", s.ci_estat, [
              ["1", "1 · Signat pel pacient"],
              ["2", "2 · Representant legal"],
              ["3", "3 · Exempció CEIC"]
            ])}
            ${renderSelect("criteri_uci_72h", "Estada UCI > 72h i ≥18a?", s.criteri_uci_72h ?? "1", yesNo)}
            ${renderInput("data_ingres_hosp", "Data Ingrés Hospital", s.data_ingres_hosp || d.date || "", "date")}
            ${renderInput("data_ingres_uci", "Data Ingrés UCI", s.data_ingres_uci || (uciDays[0]?.date || d.date || ""), "date")}
            ${renderInput("dies_pre_uci", "Dies pre-ingrés a UCI (des d'ingrés hosp.)", s.dies_pre_uci ?? (p.days || []).filter((x) => x.location === "PRE_UCI").length, "number", "0", "1")}
          </div>
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">2. Demogràfiques, Gravetat i Suport Orgànic a UCI</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderInput("charlson_index", "Índex Charlson basal", s.charlson_index ?? "", "number", "0-20", "1")}
            ${renderSelect("cfs_fragilitat", "Fragilitat Clínica (CFS 1-9)", s.cfs_fragilitat, [
              ["1", "1 - Molt en forma"],
              ["2", "2 - En forma"],
              ["3", "3 - Bé"],
              ["4", "4 - Vulnerable"],
              ["5", "5 - Lleument fràgil"],
              ["6", "6 - Moderadament fràgil"],
              ["7", "7 - Greument fràgil"],
              ["8", "8 - Molt greument fràgil"],
              ["9", "9 - Malalt terminal"]
            ])}
            ${renderSelect("tipus_pacient_uci", "Tipologia pacient", s.tipus_pacient_uci, [
              ["1", "1 · Mèdic"],
              ["2", "2 · Quirúrgic urgent"],
              ["3", "3 · Quirúrgic programat"],
              ["4", "4 · Politraumàtic"]
            ])}
            ${renderSelect("motiu_ingres_uci", "Motiu principal ingrés UCI", s.motiu_ingres_uci, [
              ["1", "1 · Sèpsia / Xoc sèptic"],
              ["2", "2 · Insuf. respiratòria / SDRA / Pneumònia"],
              ["3", "3 · Postop. cirurgia abdominal"],
              ["4", "4 · Postop. cardiovascular / toràcica"],
              ["5", "5 · Politraumatisme / TCE"],
              ["6", "6 · Neurocrític (ictus / hemorràgia)"],
              ["7", "7 · Xoc cardiogènic / ACR"],
              ["8", "8 · Pancreatitis aguda greu"],
              ["9", "9 · Altre motiu"]
            ])}
            ${renderInput("apache_ii", "APACHE II (24h)", s.apache_ii ?? "", "number", "0-71", "1")}
            ${renderInput("saps_3", "SAPS 3 (opcional)", s.saps_3 ?? "", "number", "0-217", "1")}
            ${renderInput("sofa_ingres", "SOFA ingrés (24h)", s.sofa_ingres ?? "", "number", "0-24", "1")}
            ${renderSelect("metode_pes_uci", "Mètode pes ingrés UCI", s.metode_pes_uci ?? "1", [
              ["1", "1 · Llit-bàscula / grua"],
              ["2", "2 · Història clínica / referit"],
              ["3", "3 · Estimat"]
            ])}
            ${renderSelect("suport_vmi", "VMI a UCI?", s.suport_vmi, yesNo)}
            ${renderSelect("suport_vasopressors", "Vasopressors?", s.suport_vasopressors, yesNo)}
            ${renderSelect("suport_trrc", "TRRC?", s.suport_trrc, yesNo)}
            ${renderSelect("suport_prono", "Prono / BNM >24h?", s.suport_prono, yesNo)}
          </div>
          ${renderCheckGroup("comorbiditats_detall", "Comorbiditats prèvies", s.comorbiditats_detall, [
            ["1", "Diabetis Mellitus"],
            ["2", "Obesitat (IMC ≥30)"],
            ["3", "HTA"],
            ["4", "MPOC / Respiratòria"],
            ["5", "Insuficiència cardíaca"],
            ["6", "MRC (estadis 3-5)"],
            ["7", "Hepatopatia / Cirrosi"],
            ["8", "Neoplàsia activa"],
            ["9", "Disfàgia prèvia"],
            ["10", "Immunosupressió"],
            ["11", "Cap"]
          ])}
          <div id="study-charlson-cfs-calc" style="margin-top:12px;"></div>
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">3. Inici del Tractament Nutricional a UCI</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderInput("data_inici_nutricio", "Data inici nutrició", s.data_inici_nutricio || "", "date")}
            ${renderInput("hores_inici_nutricio", "Hores fins inici nutrició", s.hores_inici_nutricio ?? "", "number", "ex: 24", "1")}
            ${renderSelect("via_inicial_uci", "Via inicial nutrició", s.via_inicial_uci, [
              ["1", "1 · Via Oral"],
              ["2", "2 · Nutrició Enteral"],
              ["3", "3 · Nutrició Parenteral"],
              ["4", "4 · Mixta"]
            ])}
          </div>
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">4. Resum Nutricional durant l'Ingrés a UCI (previ al trasllat a planta)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderSelect("uci_resum_via_predominant", "Via predominant a UCI", s.uci_resum_via_predominant, [
              ["1", "1 · Via Oral / SNO"],
              ["2", "2 · Nutrició Enteral"],
              ["3", "3 · Nutrició Parenteral"],
              ["4", "4 · Mixta (NE+NP / Oral+NE)"],
              ["5", "5 · Dieta absoluta / Sueroteràpia"]
            ])}
            ${renderInput("uci_resum_dies_ne", "Dies amb NE a UCI", s.uci_resum_dies_ne ?? uciDays.filter((x) => x.neActive).length, "number", "0", "1")}
            ${renderInput("uci_resum_dies_np", "Dies amb NP a UCI", s.uci_resum_dies_np ?? uciDays.filter((x) => x.npActive).length, "number", "0", "1")}
            ${renderInput("uci_resum_adequacio_kcal", "Adequació calòrica mitjana UCI (%)", s.uci_resum_adequacio_kcal ?? "", "number", "ex: 78", "1")}
          </div>
          <div class="form-group" style="margin:10px 0 0 0;">
            <label style="font-size:11px; font-weight:700;">Incidències / resum nutricional a UCI (per informar a planta)</label>
            <textarea class="form-control form-control-sm" data-study-field="uci_resum_incidencies" rows="2" placeholder="Ex: Tolerància irregular a NE per pronació, retirada SNG fa 24h, dèficit calòric acumulat...">${s.uci_resum_incidencies || ""}</textarea>
          </div>
        </div>
      `;
    } else if (activeTab === "bia") {
      body.innerHTML = `
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">⚡ BIA a l'Ingrés a UCI (Primeres 48–72 h)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:10px;">
            ${renderSelect("bia_ingres_si", "BIA feta a l'ingrés?", s.bia_ingres_si, yesNo)}
            ${renderInput("bia_ing_data", "Data BIA ingrés", s.bia_ing_data || "", "date")}
            ${renderInput("bia_ing_pha", "Angle de Fase PhA (°)", s.bia_ing_pha ?? "", "number", "ex: 5.2", "0.1")}
            ${renderInput("bia_ing_rz", "Resistència R (Ω)", s.bia_ing_rz ?? "", "number", "ex: 480", "1")}
            ${renderInput("bia_ing_xc", "Reactància Xc (Ω)", s.bia_ing_xc ?? "", "number", "ex: 45", "0.5")}
            ${renderInput("bia_ing_asmi", "ASMI (kg/m²)", s.bia_ing_asmi ?? p.ewgsopAsmi ?? "", "number", "<7 H / <5.5 D", "0.1")}
            ${renderInput("bia_ing_ffmi", "FFMI (kg/m²)", s.bia_ing_ffmi ?? "", "number", "<17 H / <15 D", "0.1")}
            ${renderInput("bia_ing_bcm", "BCM (kg)", s.bia_ing_bcm ?? "", "number", "kg", "0.1")}
            ${renderInput("bia_ing_ecw_tbw", "Ràtio ECW/TBW", s.bia_ing_ecw_tbw ?? "", "number", "ex: 0.39", "0.01")}
            ${renderInput("bia_ing_greix_pct", "Massa Grassa (%)", s.bia_ing_greix_pct ?? "", "number", "%", "0.1")}
            ${renderInput("panxell_ingres_cm", "Panxell ingrés (cm)", s.panxell_ingres_cm ?? p.ewgsopCalfCm ?? "", "number", "<31 cm", "0.5")}
          </div>
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">⚡ BIA de Control a l'Alta d'UCI / Planta</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:10px;">
            ${renderSelect("bia_planta_si", "BIA control feta?", s.bia_planta_si, yesNo)}
            ${renderInput("bia_planta_pha", "PhA Planta (°)", s.bia_planta_pha ?? "", "number", "graus", "0.1")}
            ${renderInput("bia_planta_asmi", "ASMI Planta (kg/m²)", s.bia_planta_asmi ?? "", "number", "kg/m²", "0.1")}
            ${renderInput("bia_planta_ecw_tbw", "ECW/TBW Planta", s.bia_planta_ecw_tbw ?? "", "number", "ex: 0.39", "0.01")}
          </div>
        </div>
      `;
    } else if (activeTab === "f34") {
      const dayLoc = d.location || "UCI";
      body.innerHTML = `
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">🏥 Alta d'UCI i Valoració Inicial a Planta (F3)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderInput("data_alta_uci", "Data alta UCI a planta", s.data_alta_uci || (plantaDays[0]?.date || ""), "date")}
            ${renderInput("dies_estada_uci", "Dies totals UCI", s.dies_estada_uci ?? (uciDays.length || ""), "number", "dies", "1")}
            ${renderInput("dies_vmi_total", "Dies totals VMI", s.dies_vmi_total ?? "", "number", "0 si no VMI", "1")}
            ${renderSelect("servei_planta", "Servei receptor a planta", s.servei_planta, [
              ["1", "1 · Medicina Interna"],
              ["2", "2 · Cirurgia General"],
              ["3", "3 · Pneumologia"],
              ["4", "4 · Neurologia / Neurocirurgia"],
              ["5", "5 · Traumatologia"],
              ["6", "6 · Cardiologia / Cir. Cardíaca"],
              ["7", "7 · Oncologia / Hematologia"],
              ["8", "8 · Infeccioses"],
              ["9", "9 · Altre servei"]
            ])}
            ${renderSelect("via_alta_uci", "Via nutrició a l'alta UCI", s.via_alta_uci, [
              ["1", "1 · Oral exclusiva"],
              ["2", "2 · Oral + SNO"],
              ["3", "3 · Enteral exclusiva"],
              ["4", "4 · Mixta Oral + NE"],
              ["5", "5 · Parenteral"],
              ["6", "6 · Dieta absoluta"]
            ])}
            ${renderSelect("sng_alta_uci", "Estat SNG a l'alta UCI", s.sng_alta_uci, [
              ["1", "1 · Puja amb SNG"],
              ["2", "2 · Retirada <48h abans"],
              ["3", "3 · Sense SNG"]
            ])}
            ${renderSelect("cribratge_disfagia_uci", "Cribratge disfàgia (MECV-V)", s.cribratge_disfagia_uci, [
              ["1", "1 · Negatiu (segura)"],
              ["2", "2 · Positiu (disfàgia)"],
              ["3", "3 · No realitzat"]
            ])}
            ${renderSelect("val_nutr_planta_si", "Valoració nutricional a planta?", s.val_nutr_planta_si, yesNo)}
            ${renderSelect("val_nutr_planta_qui", "Qui valora a planta?", s.val_nutr_planta_qui, [
              ["1", "1 · UNCD (Endocrí / Dietista)"],
              ["2", "2 · Metge de planta"],
              ["3", "3 · Equip post-UCI"],
              ["4", "4 · Infermeria"]
            ])}
            ${renderSelect("ic_uncd_planta", "Interconsulta a UNCD?", s.ic_uncd_planta, [
              ["1", "1 · Sí, des d'UCI"],
              ["2", "2 · Sí, des de planta"],
              ["3", "3 · No"]
            ])}
            ${renderSelect("pes_planta_si", "Pesat a planta?", s.pes_planta_si ?? (plantaDays[0]?.actualWeightKg ? "1" : ""), yesNo)}
            ${renderInput("pes_planta_kg", "Pes a planta (kg)", s.pes_planta_kg ?? (plantaDays[0]?.actualWeightKg || ""), "number", "kg", "0.1")}
            ${renderSelect("glim_planta", "Diagnòstic GLIM a planta", s.glim_planta, [
              ["0", "0 · Sense desnutrició"],
              ["1", "1 · Moderada (Estadi 1)"],
              ["2", "2 · Greu (Estadi 2)"],
              ["3", "3 · No avaluat"]
            ])}
          </div>
          ${renderCheckGroup("informe_uci_pla_nutr", "Informació nutricional a l'informe d'alta d'UCI", s.informe_uci_pla_nutr, [
            ["1", "Cap menció / només dieta"],
            ["2", "Tipus dieta o pauta NE/NP"],
            ["3", "Pes i evolució ponderal"],
            ["4", "Objectius kcal/proteïnes"],
            ["5", "Diagnòstic GLIM/sarcopènia"],
            ["6", "Pauta SNO / disfàgia"]
          ])}
        </div>

        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">
            📅 Registre Estudi del Dia Actiu (Dia ${d.dayNumber} · ${dayLoc})
          </div>
          ${
            dayLoc === "PLANTA"
              ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px;">
                  ${renderSelect("day_planta_metode_ingesta", "Mètode càlcul safata", d.study.planta_metode_ingesta ?? "1", [
                    ["1", "1 · Comstock visual / entrevista"],
                    ["2", "2 · Foto Abans/Després App IA"],
                    ["3", "3 · Registre infermeria"]
                  ])}
                  ${renderSelect("day_planta_fisioterapia", "Fisioteràpia / Mobilització avui", d.study.planta_fisioterapia, [
                    ["1", "1 · Fisioteràpia activa + sedestació"],
                    ["2", "2 · Només sedestació"],
                    ["3", "3 · Enllitat"]
                  ])}
                </div>
                ${renderCheckGroup(
                  "planta_causes_baixa_ingesta",
                  "Causes de baixa ingesta (<75% objectiu) avui a planta",
                  d.study.planta_causes_baixa_ingesta,
                  [
                    ["1", "Cap (cobertura ≥75%)"],
                    ["2", "Inapetència / Anorèxia"],
                    ["3", "Sacietat precoç"],
                    ["4", "Fatiga / Debilitat muscular"],
                    ["5", "Disfàgia"],
                    ["6", "Nàusees / Vòmits / Diarrea"],
                    ["7", "Disgèusia / Menjar poc apetitós"],
                    ["8", "Dejuni per proves"],
                    ["9", "Delirium / Somnolència"],
                    ["10", "Retirada precoç SNG"]
                  ],
                  true
                )}
              `
              : `
                ${renderCheckGroup(
                  "uci_incidencies_gi",
                  "Incidències GI o causes d'interrupció nutricional avui a UCI",
                  d.study.uci_incidencies_gi,
                  [
                    ["1", "Cap incidència"],
                    ["2", "VRG elevat (>500 mL)"],
                    ["3", "Vòmits / Regurgitació"],
                    ["4", "Diarrea (≥3 dep.)"],
                    ["5", "Restrenyiment >3d / Ili"],
                    ["6", "Dejuni proves / cirurgia / extubació"],
                    ["7", "Inestabilitat hemodinàmica"],
                    ["8", "Hipofosfatèmia / Refeeding"]
                  ],
                  true
                )}
              `
          }
        </div>
      `;
    } else {
      body.innerHTML = `
        <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px;">
          <div style="font-size:12.5px; font-weight:800; color:var(--primary-dark); margin-bottom:8px;">🏁 Desenllaços Clínics i Alta Hospitalària (F5)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
            ${renderInput("data_alta_hosp", "Data alta hospitalària", s.data_alta_hosp || "", "date")}
            ${renderInput("estada_planta_dies", "Estada planta post-UCI (dies)", s.estada_planta_dies ?? "", "number", "dies", "1")}
            ${renderInput("estada_hosp_total_dies", "Estada hospitalària total (dies)", s.estada_hosp_total_dies ?? "", "number", "dies", "1")}
            ${renderSelect("reingres_uci", "Reingrés a UCI?", s.reingres_uci, yesNo)}
            ${renderSelect("infeccio_nosocomial_planta", "Infecció nosocomial a planta?", s.infeccio_nosocomial_planta, yesNo)}
            ${renderInput("pes_alta_hosp_kg", "Pes a l'alta hospitalària (kg)", s.pes_alta_hosp_kg ?? "", "number", "kg", "0.1")}
            ${renderSelect("desti_alta_hosp", "Destí a l'alta hospitalària", s.desti_alta_hosp, [
              ["1", "1 · Alta a domicili"],
              ["2", "2 · Centre sociosanitari / Rehab"],
              ["3", "3 · Trasllat altre hospital"],
              ["4", "4 · Èxitus a UCI"],
              ["5", "5 · Èxitus a planta"]
            ])}
            ${renderSelect("mortalitat_30d", "Mortalitat als 30 dies?", s.mortalitat_30d, yesNo)}
          </div>
          ${renderCheckGroup("pla_nutr_alta_hosp", "Pla nutricional prescrit a l'alta hospitalària", s.pla_nutr_alta_hosp, [
            ["1", "Cap prescripció nutricional"],
            ["2", "Recomanacions dieta hiperproteica"],
            ["3", "SNO finançats a domicili"],
            ["4", "Espesants per disfàgia"],
            ["5", "NED per SNG/PEG"],
            ["6", "Citació Consulta Post-UCI / Nutrició"]
          ])}
          <div class="form-group" style="margin-top:10px; margin-bottom:0;">
            <label style="font-size:11.5px; font-weight:700;">Observacions de l'investigador (sense dades identificatives)</label>
            <textarea class="form-control form-control-sm study-field" data-sfield="observacions_investigador" rows="2">${escHtml(s.observacions_investigador || "")}</textarea>
          </div>
        </div>
      `;
    }

    body.querySelectorAll(".study-field").forEach((el) => {
      const evName = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evName, () => {
        const key = el.getAttribute("data-sfield");
        const val = el.value;
        if (key === "studyCode") {
          p.studyCode = val.trim();
        } else if (key.startsWith("day_")) {
          d.study[key.slice(4)] = val;
        } else {
          s[key] = val;
          if (key === "charlson_index") p._manualCharlsonValue = val !== "";
          if (key === "cfs_fragilitat") p._manualCfsValue = val !== "";
          if (key === "bia_ing_asmi" && val !== "") p.ewgsopAsmi = Number(val);
          if (key === "panxell_ingres_cm" && val !== "") p.ewgsopCalfCm = Number(val);
          if (key === "desti_alta_hosp") {
            delete p._manualFollowupActive;
            if (val === "4" || val === "5") p.followupStatus = "exitus";
            else if (val === "1" || val === "2" || val === "3") p.followupStatus = "finished";
            else if (!s.data_alta_hosp) p.followupStatus = "active";
            p.updatedAt = new Date().toISOString();
          }
          if (key === "data_alta_hosp") {
            delete p._manualFollowupActive;
            if (val && p.followupStatus !== "exitus") p.followupStatus = "finished";
            else if (!val && !s.desti_alta_hosp) p.followupStatus = "active";
            p.updatedAt = new Date().toISOString();
          }
        }
        window.PHOENIX_APP.saveState();
        if (key === "desti_alta_hosp" || key === "data_alta_hosp") {
          window.PHOENIX_APP.renderAll();
        }
      });
    });

    const studyCalcBox = document.getElementById("study-charlson-cfs-calc");
    if (studyCalcBox && window.PHOENIX_APP?.renderCharlsonCfsWidget) {
      window.PHOENIX_APP.renderCharlsonCfsWidget(studyCalcBox, p, () => {
        window.PHOENIX_APP.renderAll();
        renderStudyModal();
      });
    }

    const bindCheckList = (cls, targetObj) => {
      body.querySelectorAll("." + cls).forEach((chk) => {
        chk.addEventListener("change", () => {
          const grp = chk.getAttribute("data-sgroup");
          const code = chk.value;
          if (!Array.isArray(targetObj[grp])) targetObj[grp] = [];
          if (chk.checked) {
            if (!targetObj[grp].includes(code)) targetObj[grp].push(code);
          } else {
            targetObj[grp] = targetObj[grp].filter((x) => x !== code);
          }
          window.PHOENIX_APP.saveState();
        });
      });
    };
    bindCheckList("study-pat-chk", s);
    bindCheckList("study-day-chk", d.study);
  }

  // =========================================================================
  // GENERADOR NATIU DE FITXER EXCEL (.XLSX) 100% OFFLINE (PURE JS + PKZIP)
  // =========================================================================
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function strToUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i);
      if (code < 0x80) out.push(code);
      else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        const next = str.charCodeAt(++i);
        code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
        out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      } else {
        out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function buildZipBytes(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach((f) => {
      const nameBytes = strToUtf8Bytes(f.name);
      const dataBytes = typeof f.data === "string" ? strToUtf8Bytes(f.data) : f.data;
      const crc = crc32(dataBytes);
      const len = dataBytes.length;

      const lh = new Uint8Array(30 + nameBytes.length);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, 0, true);
      ldv.setUint16(10, 0, true);
      ldv.setUint16(12, 0x5821, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, len, true);
      ldv.setUint32(22, len, true);
      ldv.setUint16(26, nameBytes.length, true);
      ldv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0x5821, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, len, true);
      cdv.setUint32(24, len, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centralParts.push(ch);
      offset += lh.length + dataBytes.length;
    });

    const cdSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, files.length, true);
    edv.setUint16(10, files.length, true);
    edv.setUint32(12, cdSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    const totalLen = offset + cdSize + 22;
    const result = new Uint8Array(totalLen);
    let pos = 0;
    localParts.forEach((p) => {
      result.set(p, pos);
      pos += p.length;
    });
    centralParts.forEach((p) => {
      result.set(p, pos);
      pos += p.length;
    });
    result.set(eocd, pos);
    return result;
  }

  function xmlEsc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function colLetter(n1) {
    let n = n1;
    let s = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function buildStudyWorkbookBytes(patientsList) {
    const sharedStrings = [];
    const sharedMap = Object.create(null);
    const sstIdx = (str) => {
      const s = String(str ?? "");
      if (sharedMap[s] !== undefined) return sharedMap[s];
      const idx = sharedStrings.length;
      sharedStrings.push(s);
      sharedMap[s] = idx;
      return idx;
    };

    const strCell = (ref, val, styleId) => `<c r="${ref}" t="s" s="${styleId}"><v>${sstIdx(val)}</v></c>`;
    const numCell = (ref, val, styleId) => `<c r="${ref}" s="${styleId}"><v>${val}</v></c>`;
    const formulaCell = (ref, f, styleId) => `<c r="${ref}" s="${styleId}"><f>${xmlEsc(f)}</f></c>`;
    const emptyCell = (ref, styleId) => `<c r="${ref}" s="${styleId}"/>`;

    const valCell = (ref, val, styleId) => {
      if (val === "" || val === null || val === undefined) return emptyCell(ref, styleId);
      if (typeof val === "number" && !isNaN(val)) return numCell(ref, val, styleId);
      if (typeof val === "string" && /^-?\d+(\.\d+)?$/.test(val.trim())) return numCell(ref, Number(val.trim()), styleId);
      return strCell(ref, val, styleId);
    };

    const headersDict = STUDY_DICT_RAW.headers;
    const allFields = STUDY_DICT_RAW.records;

    const f1Rows = [];
    const f2Rows = [];
    const f3Rows = [];
    const f4Rows = [];
    const f5Rows = [];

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

    patientsList.forEach((p, pIdx) => {
      const allDays = p.days || [];
      const firstDay = allDays[0] || window.PHOENIX_APP.getActiveDay(p);
      const s = ensureStudyData(p, firstDay);
      const mFirst = window.PHOENIX_APP.computeMetrics(p, firstDay);
      const recId = getRecordId(p, pIdx);
      const preUciDays = allDays.filter((d) => d.location === "PRE_UCI");
      const uciDays = allDays.filter((d) => d.location === "UCI");
      const plantaDays = allDays.filter((d) => d.location === "PLANTA").slice(0, 7);

      const comorbStr = (s.comorbiditats_detall || []).join(", ");
      const numCom = (s.comorbiditats_detall || []).filter((x) => x !== "11").length >= 2 ? 1 : p.nutricComorbidities ? 1 : 0;
      f1Rows.push({
        record_id: recId,
        ci_estat: numVal(s.ci_estat),
        criteri_uci_72h: s.criteri_uci_72h !== undefined && s.criteri_uci_72h !== "" ? numVal(s.criteri_uci_72h) : 1,
        data_ingres_hosp: toDmy(s.data_ingres_hosp || preUciDays[0]?.date || firstDay.date),
        data_ingres_uci: toDmy(s.data_ingres_uci || uciDays[0]?.date || firstDay.date),
        dies_pre_uci: numVal(s.dies_pre_uci ?? preUciDays.length),
        edat_anys: numVal(p.age),
        sexe: p.sex === "M" ? 1 : p.sex === "F" ? 2 : "",
        charlson_index: numVal(s.charlson_index),
        cfs_fragilitat: numVal(s.cfs_fragilitat),
        num_comorbiditats: numCom,
        comorbiditats_detall: comorbStr,
        tipus_pacient_uci: numVal(s.tipus_pacient_uci),
        motiu_ingres_uci: numVal(s.motiu_ingres_uci),
        apache_ii: numVal(s.apache_ii),
        saps_3: numVal(s.saps_3),
        sofa_ingres: numVal(s.sofa_ingres),
        suport_vmi: numVal(s.suport_vmi),
        suport_vasopressors: numVal(s.suport_vasopressors),
        suport_trrc: numVal(s.suport_trrc),
        suport_prono: numVal(s.suport_prono),
        talla_cm: r1(p.heightCm),
        pes_habitual_kg: r1(p.habitualWeightKg),
        pes_ingres_uci_kg: r1(p.admissionWeightKg),
        metode_pes_uci: numVal(s.metode_pes_uci ?? 1),
        pes_treball_uci_kg: r1(mFirst.anthropometry.workWeight),
        fosfat_ingres_mgdl: r1(p.admissionPhosphateMgDl),
        risc_refeeding: mFirst.refeedingRisk ? 1 : 0,
        nrs_nutricional: mFirst.nrs2002.nutritionalScore,
        nrs_malaltia: mFirst.nrs2002.diseaseScore,
        nrs_edat: mFirst.nrs2002.ageScore,
        mnutric_total: mFirst.nutricScore.total,
        glim_ingres_uci: glimMap[mFirst.glim.diagnosis] ?? 3,
        bia_ingres_si: numVal(s.bia_ingres_si),
        bia_ing_data: toDmy(s.bia_ing_data),
        bia_ing_pha: r1(s.bia_ing_pha),
        bia_ing_rz: r0(s.bia_ing_rz),
        bia_ing_xc: r1(s.bia_ing_xc),
        bia_ing_asmi: r1(s.bia_ing_asmi ?? p.ewgsopAsmi),
        bia_ing_ffmi: r1(s.bia_ing_ffmi),
        bia_ing_bcm: r1(s.bia_ing_bcm),
        bia_ing_ecw_tbw: numVal(s.bia_ing_ecw_tbw),
        bia_ing_greix_pct: r1(s.bia_ing_greix_pct),
        panxell_ingres_cm: r1(s.panxell_ingres_cm ?? p.ewgsopCalfCm),
        data_inici_nutricio: toDmy(s.data_inici_nutricio),
        hores_inici_nutricio: numVal(s.hores_inici_nutricio),
        via_inicial_uci: numVal(s.via_inicial_uci),
        uci_resum_via_predominant: numVal(s.uci_resum_via_predominant),
        uci_resum_dies_ne: numVal(s.uci_resum_dies_ne ?? uciDays.filter((x) => x.neActive).length),
        uci_resum_dies_np: numVal(s.uci_resum_dies_np ?? uciDays.filter((x) => x.npActive).length),
        uci_resum_adequacio_kcal: r1(s.uci_resum_adequacio_kcal),
        uci_resum_incidencies: s.uci_resum_incidencies || ""
      });

      uciDays.forEach((d, idx) => {
        ensureStudyData(p, d);
        const m = window.PHOENIX_APP.computeMetrics(p, d);
        const vies = [];
        if (d.oralActive) vies.push("1");
        if (m.supplements.items.length > 0) vies.push("2");
        if (d.neActive) vies.push("3");
        if (d.npActive) vies.push(d.neActive || d.oralActive ? "5" : "4");
        if (!vies.length) vies.push("6");

        const sgKcal = (Number(d.sgConcentration) || 0.05) * (Number(d.sgVolumeMl) || 0) * 4;
        const propKcal = (Number(d.propofolVolumeMl) || 0) * 1.1;
        const citKcal = ((Number(d.citrateVolumeMl) || 0) * 12) / 100;
        const altKcal = (Number(d.clevidipineVolumeMl) || 0) * 2 + (Number(d.lactuloseUnits) || 0) * 40;

        let giArr = [...(d.study.uci_incidencies_gi || [])];
        if (!giArr.length) {
          if (Number(d.giVrgMl) > 500) giArr.push("2");
          if (d.giVomiting && d.giVomiting !== "no") giArr.push("3");
          if (Number(d.giDiarrheaCount) >= 3) giArr.push("4");
          if (Number(d.giConstipationDays) > 3 || d.giDistension === "ileus") giArr.push("5");
          if (!giArr.length) giArr.push("1");
        }

        f2Rows.push({
          record_id: recId,
          uci_dia_num: idx + 1,
          uci_data_dia: toDmy(d.date),
          uci_via_dia: vies.join(", "),
          uci_metode_obj: d.energyMethod === "ic" ? 2 : 1,
          uci_obj_kcal: r0(m.targets.energyKcal),
          uci_obj_prot: r1(m.targets.proteinG),
          uci_nonutr_sg_kcal: r0(sgKcal),
          uci_nonutr_propofol_kcal: r0(propKcal),
          uci_nonutr_citrat_kcal: r0(citKcal),
          uci_nonutr_altres_kcal: r0(altKcal),
          uci_pautat_kcal: r0(m.prescribed.nutrKcal),
          uci_pautat_prot: r1(m.prescribed.proteinG),
          uci_real_oral_kcal: r0(m.oralTray.kcal + m.supplements.kcal),
          uci_real_ne_kcal: r0(m.ne.kcal),
          uci_real_np_kcal: r0(m.np.kcal),
          uci_real_total_prot: r1(m.totals.proteinG),
          uci_real_total_lip: r1(m.totals.lipidsG),
          uci_incidencies_gi: giArr.join(", "),
          uci_glucemia_mitjana: numVal(d.glyMean),
          uci_insulina_24h: m.iri ? r0(m.iri.totalInsulin) : ""
        });
      });

      const p1 = plantaDays[0] || null;
      f3Rows.push({
        record_id: recId,
        data_alta_uci: toDmy(s.data_alta_uci || p1?.date || ""),
        dies_estada_uci: numVal(s.dies_estada_uci ?? (uciDays.length || "")),
        dies_vmi_total: numVal(s.dies_vmi_total),
        servei_planta: numVal(s.servei_planta),
        via_alta_uci: numVal(s.via_alta_uci),
        sng_alta_uci: numVal(s.sng_alta_uci),
        cribratge_disfagia_uci: numVal(s.cribratge_disfagia_uci),
        informe_uci_pla_nutr: (s.informe_uci_pla_nutr || []).join(", "),
        val_nutr_planta_si: numVal(s.val_nutr_planta_si),
        val_nutr_planta_qui: numVal(s.val_nutr_planta_qui),
        ic_uncd_planta: numVal(s.ic_uncd_planta),
        pes_planta_si: s.pes_planta_si !== undefined && s.pes_planta_si !== "" ? numVal(s.pes_planta_si) : p1?.actualWeightKg ? 1 : "",
        pes_planta_kg: r1(s.pes_planta_kg ?? p1?.actualWeightKg),
        bia_planta_si: numVal(s.bia_planta_si),
        bia_planta_pha: r1(s.bia_planta_pha),
        bia_planta_asmi: r1(s.bia_planta_asmi),
        bia_planta_ecw_tbw: numVal(s.bia_planta_ecw_tbw),
        glim_planta: s.glim_planta !== undefined && s.glim_planta !== "" ? numVal(s.glim_planta) : glimMap[mFirst.glim.diagnosis] ?? 3,
        handgrip_planta_kg: r1(p.ewgsopHandgripKg),
        sarcopenia_planta: ewMap[mFirst.ewgsop2.diagnosis] ?? 4
      });

      plantaDays.forEach((d, idx) => {
        ensureStudyData(p, d);
        const m = window.PHOENIX_APP.computeMetrics(p, d);
        const vies = [];
        if (d.oralActive) vies.push("1");
        if (m.supplements.items.length > 0) vies.push("2");
        if (d.neActive) vies.push("3");
        if (d.npActive) vies.push("4");
        if (!vies.length) vies.push("5");

        const comstockPct = d.oralActive
          ? m.oralTray.globalEatenPct >= 88
            ? 100
            : m.oralTray.globalEatenPct >= 63
            ? 75
            : m.oralTray.globalEatenPct >= 38
            ? 50
            : m.oralTray.globalEatenPct >= 13
            ? 25
            : 0
          : "";

        const hasPhotoAI = d.oralActive && Object.values(d.meals || {}).some((ml) => ml && ml.photoBefore && ml.photoAfter);

        f4Rows.push({
          record_id: recId,
          planta_dia_num: idx + 1,
          planta_data_dia: toDmy(d.date),
          planta_via_dia: vies.join(", "),
          planta_dieta_oral: d.oralActive ? d.oralDietName || "" : "",
          planta_comstock_pct: comstockPct,
          planta_metode_ingesta: d.oralActive ? numVal(d.study.planta_metode_ingesta ?? (hasPhotoAI ? 2 : 1)) : "",
          planta_sno_pautats: r1(m.supplements.prescribedUnitsTotal),
          planta_sno_reals: r1(m.supplements.realUnitsTotal),
          planta_obj_kcal: r0(m.targets.energyKcal),
          planta_obj_prot: r1(m.targets.proteinG),
          planta_nonutr_sg_kcal: r0(m.nonNutr.kcal),
          planta_real_oral_kcal: r0(m.oralTray.kcal),
          planta_real_sno_kcal: r0(m.supplements.kcal),
          planta_real_ne_kcal: r0(m.ne.kcal),
          planta_real_np_kcal: r0(m.np.kcal),
          planta_real_total_prot: r1(m.totals.proteinG),
          planta_real_total_lip: r1(m.totals.lipidsG),
          planta_causes_baixa_ingesta: (d.study.planta_causes_baixa_ingesta || []).join(", "),
          planta_fisioterapia: numVal(d.study.planta_fisioterapia)
        });
      });

      f5Rows.push({
        record_id: recId,
        data_alta_hosp: toDmy(s.data_alta_hosp),
        estada_planta_dies: numVal(s.estada_planta_dies),
        estada_hosp_total_dies: numVal(s.estada_hosp_total_dies),
        reingres_uci: numVal(s.reingres_uci),
        infeccio_nosocomial_planta: numVal(s.infeccio_nosocomial_planta),
        pes_alta_hosp_kg: r1(s.pes_alta_hosp_kg),
        desti_alta_hosp: numVal(s.desti_alta_hosp),
        pla_nutr_alta_hosp: (s.pla_nutr_alta_hosp || []).join(", "),
        mortalitat_30d: numVal(s.mortalitat_30d),
        observacions_investigador: s.observacions_investigador || ""
      });
    });

    const dictColsW = [26, 28, 34, 13, 46, 48, 28, 16, 10, 10, 11, 28, 12, 12, 12, 14, 12, 14];
    const dictColsXml = dictColsW.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
    let dictRowsXml = `<row r="1" ht="28" customHeight="1">${headersDict.map((h, i) => strCell(`${colLetter(i + 1)}1`, h, 1)).join("")}</row>`;
    allFields.forEach((rec, idx) => {
      const rNum = idx + 2;
      const baseSt = idx % 2 === 1 ? 4 : 3;
      const cells = headersDict
        .map((h, cIdx) => {
          const st = cIdx === 0 ? 6 : rec["Field Type"] === "calc" && cIdx === 5 ? 5 : baseSt;
          return strCell(`${colLetter(cIdx + 1)}${rNum}`, rec[h] || "", st);
        })
        .join("");
      dictRowsXml += `<row r="${rNum}" ht="26" customHeight="1">${cells}</row>`;
    });
    const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${dictColsXml}</cols>
  <sheetData>${dictRowsXml}</sheetData>
  <autoFilter ref="A1:${colLetter(headersDict.length)}${allFields.length + 1}"/>
</worksheet>`;

    function buildDataSheet(formId, includeRecordId, dataRows, extraBlankRows, isSelected, formulaFactory) {
      let fields = allFields.filter((f) => f["Form Name"] === formId);
      if (includeRecordId && (!fields.length || fields[0]["Variable / Field Name"] !== "record_id")) {
        const rf = allFields.find((f) => f["Variable / Field Name"] === "record_id");
        fields = [rf, ...fields];
      }
      const colOf = {};
      fields.forEach((f, idx) => (colOf[f["Variable / Field Name"]] = colLetter(idx + 1)));

      const colsXml = fields
        .map((f, idx) => {
          const v = f["Variable / Field Name"];
          const w = v === "record_id" ? 16 : f["Field Type"] === "checkbox" || f["Field Type"] === "notes" ? 28 : 21;
          return `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`;
        })
        .join("");

      let rowsXml = `<row r="1" ht="26" customHeight="1">${fields
        .map((f, idx) => strCell(`${colLetter(idx + 1)}1`, f["Variable / Field Name"], f["Field Type"] === "calc" ? 7 : 1))
        .join("")}</row>`;

      rowsXml += `<row r="2" ht="40" customHeight="1">${fields
        .map((f, idx) => {
          const extra = f["Field Type"] === "yesno" ? " [1=Sí | 0=No]" : f["Field Note"] ? ` [${f["Field Note"]}]` : "";
          return strCell(`${colLetter(idx + 1)}2`, f["Field Label"] + extra, 2);
        })
        .join("")}</row>`;

      const totalRows = Math.max(dataRows.length + extraBlankRows, 40);
      for (let i = 0; i < totalRows; i++) {
        const rNum = i + 3;
        const baseSt = i % 2 === 1 ? 4 : 3;
        const rowObj = dataRows[i] || null;
        const cells = fields
          .map((f, idx) => {
            const v = f["Variable / Field Name"];
            const ref = `${colLetter(idx + 1)}${rNum}`;
            const formStr = formulaFactory ? formulaFactory(v, rNum, colOf) : null;
            if (formStr) return formulaCell(ref, formStr, 5);
            if (rowObj && rowObj[v] !== undefined && rowObj[v] !== "") return valCell(ref, rowObj[v], baseSt);
            return emptyCell(ref, baseSt);
          })
          .join("");
        rowsXml += `<row r="${rNum}" ht="20" customHeight="1">${cells}</row>`;
      }

      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView ${isSelected ? 'tabSelected="1" ' : ""}workbookViewId="0"><pane xSplit="1" ySplit="2" topLeftCell="B3" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  <autoFilter ref="A1:${colLetter(fields.length)}${totalRows + 2}"/>
</worksheet>`;
    }

    const f1Fields = allFields.filter((f) => f["Form Name"] === "f1_inclusio_i_basals_uci");
    const f1PesIdx = f1Fields.findIndex((f) => f["Variable / Field Name"] === "pes_ingres_uci_kg") + 1;
    const f1LastCol = colLetter(f1Fields.length);
    const f1MaxRow = Math.max(f1Rows.length + 40, 40) + 2;

    const sheet2Xml = buildDataSheet("f1_inclusio_i_basals_uci", false, f1Rows, 40, true, (v, r, c) => {
      if (v === "imc_ingres_uci") return `IF(AND(${c.talla_cm}${r}>0,${c.pes_ingres_uci_kg}${r}>0),ROUND(${c.pes_ingres_uci_kg}${r}/((${c.talla_cm}${r}/100)^2),1),"")`;
      if (v === "perdua_pes_previa_pct") return `IF(AND(${c.pes_habitual_kg}${r}>0,${c.pes_ingres_uci_kg}${r}>0),ROUND(((${c.pes_habitual_kg}${r}-${c.pes_ingres_uci_kg}${r})/${c.pes_habitual_kg}${r})*100,1),"")`;
      if (v === "nrs2002_total") return `IF(COUNT(${c.nrs_nutricional}${r},${c.nrs_malaltia}${r},${c.nrs_edat}${r})=3,${c.nrs_nutricional}${r}+${c.nrs_malaltia}${r}+${c.nrs_edat}${r},"")`;
      return null;
    });

    const sheet3Xml = buildDataSheet("f2_seguiment_diari_uci", true, f2Rows, 40, false, (v, r, c) => {
      if (v === "uci_nonutr_total_kcal") return `IF(COUNT(${c.uci_nonutr_sg_kcal}${r}:${c.uci_nonutr_altres_kcal}${r})>0,ROUND(SUM(${c.uci_nonutr_sg_kcal}${r}:${c.uci_nonutr_altres_kcal}${r}),0),"")`;
      if (v === "uci_real_total_kcal") return `IF(COUNT(${c.uci_real_oral_kcal}${r}:${c.uci_real_np_kcal}${r},${c.uci_nonutr_total_kcal}${r})>0,ROUND(SUM(${c.uci_real_oral_kcal}${r}:${c.uci_real_np_kcal}${r})+IF(ISNUMBER(${c.uci_nonutr_total_kcal}${r}),${c.uci_nonutr_total_kcal}${r},0),0),"")`;
      if (v === "uci_adecuacio_kcal_pct") return `IF(AND(ISNUMBER(${c.uci_real_total_kcal}${r}),${c.uci_obj_kcal}${r}>0),ROUND((${c.uci_real_total_kcal}${r}/${c.uci_obj_kcal}${r})*100,1),"")`;
      if (v === "uci_adecuacio_prot_pct") return `IF(AND(ISNUMBER(${c.uci_real_total_prot}${r}),${c.uci_obj_prot}${r}>0),ROUND((${c.uci_real_total_prot}${r}/${c.uci_obj_prot}${r})*100,1),"")`;
      if (v === "uci_deficit_kcal") return `IF(AND(ISNUMBER(${c.uci_real_total_kcal}${r}),${c.uci_obj_kcal}${r}>0),ROUND(${c.uci_real_total_kcal}${r}-${c.uci_obj_kcal}${r},0),"")`;
      return null;
    });

    const sheet4Xml = buildDataSheet("f3_alta_uci_i_valoracio_planta", true, f3Rows, 40, false, (v, r, c) => {
      if (v === "dif_pes_uci_planta_kg") return `IF(AND(${c.record_id}${r}<>"",ISNUMBER(${c.pes_planta_kg}${r})),IFERROR(ROUND(${c.pes_planta_kg}${r}-VLOOKUP(${c.record_id}${r},'1_Basals_UCI'!$A$3:$${f1LastCol}$${f1MaxRow},${f1PesIdx},FALSE),1),""),"")`;
      return null;
    });

    const sheet5Xml = buildDataSheet("f4_seguiment_diari_planta_7d", true, f4Rows, 40, false, (v, r, c) => {
      if (v === "planta_real_total_kcal") return `IF(COUNT(${c.planta_nonutr_sg_kcal}${r}:${c.planta_real_np_kcal}${r})>0,ROUND(SUM(${c.planta_nonutr_sg_kcal}${r}:${c.planta_real_np_kcal}${r}),0),"")`;
      if (v === "planta_adecuacio_kcal_pct") return `IF(AND(ISNUMBER(${c.planta_real_total_kcal}${r}),${c.planta_obj_kcal}${r}>0),ROUND((${c.planta_real_total_kcal}${r}/${c.planta_obj_kcal}${r})*100,1),"")`;
      if (v === "planta_adecuacio_prot_pct") return `IF(AND(ISNUMBER(${c.planta_real_total_prot}${r}),${c.planta_obj_prot}${r}>0),ROUND((${c.planta_real_total_prot}${r}/${c.planta_obj_prot}${r})*100,1),"")`;
      return null;
    });

    const sheet6Xml = buildDataSheet("f5_desenllacos_i_alta_hosp", true, f5Rows, 40, false, null);

    const sharedStringsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">${sharedStrings
      .map((s) => `<si><t xml:space="preserve">${xmlEsc(s)}</t></si>`)
      .join("")}</sst>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="6">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="9"/><color rgb="FF134E4A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0F766E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF134E4A"/><name val="Consolas"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF134E4A"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6F4F1"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF0FDFA"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0284C7"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>
    <border><left style="thin"><color rgb="FF5EEAD4"/></left><right style="thin"><color rgb="FF5EEAD4"/></right><top style="thin"><color rgb="FF5EEAD4"/></top><bottom style="thin"><color rgb="FF5EEAD4"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="8">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="0_Diccionari_REDCap" sheetId="1" r:id="rId1"/>
    <sheet name="1_Basals_UCI" sheetId="2" r:id="rId2"/>
    <sheet name="2_Diari_UCI" sheetId="3" r:id="rId3"/>
    <sheet name="3_Alta_UCI_Planta" sheetId="4" r:id="rId4"/>
    <sheet name="4_Diari_Planta_7d" sheetId="5" r:id="rId5"/>
    <sheet name="5_Desenllacos_Alta" sheetId="6" r:id="rId6"/>
  </sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/>
  <Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet5.xml"/>
  <Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet6.xml"/>
  <Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId8" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
</Relationships>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet4.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet5.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet6.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
</Types>`;

    return buildZipBytes([
      { name: "[Content_Types].xml", data: contentTypesXml },
      { name: "_rels/.rels", data: rootRelsXml },
      { name: "xl/workbook.xml", data: workbookXml },
      { name: "xl/_rels/workbook.xml.rels", data: workbookRelsXml },
      { name: "xl/styles.xml", data: stylesXml },
      { name: "xl/sharedStrings.xml", data: sharedStringsXml },
      { name: "xl/worksheets/sheet1.xml", data: sheet1Xml },
      { name: "xl/worksheets/sheet2.xml", data: sheet2Xml },
      { name: "xl/worksheets/sheet3.xml", data: sheet3Xml },
      { name: "xl/worksheets/sheet4.xml", data: sheet4Xml },
      { name: "xl/worksheets/sheet5.xml", data: sheet5Xml },
      { name: "xl/worksheets/sheet6.xml", data: sheet6Xml }
    ]);
  }

  function exportStudyToExcelXlsx(scope = "all") {
    if (!window.PHOENIX_APP) return;
    const st = window.PHOENIX_APP.getState();
    const list = scope === "active" ? [window.PHOENIX_APP.getActivePatient()] : st.patients || [];
    if (!list.length) return;

    const bytes = buildStudyWorkbookBytes(list);
    const blob = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const suffix = scope === "active" ? getRecordId(list[0], 0) : `Tots_${list.length}pac`;
    a.download = `Base_Dades_PHOENIX_ICU_${suffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
  }

  function openStudyModal() {
    renderStudyModal();
    document.getElementById("modal-phoenix-study")?.classList.add("open");
  }

  window.PHOENIX_STUDY = {
    openStudyModal,
    renderStudyModal,
    exportStudyToExcelXlsx,
    buildStudyWorkbookBytes
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btn-open-study-modal")?.addEventListener("click", openStudyModal);
    document.getElementById("btn-open-study-from-10")?.addEventListener("click", openStudyModal);

    document.getElementById("btn-export-excel-10")?.addEventListener("click", () => {
      exportStudyToExcelXlsx("all");
    });

    document.getElementById("btn-export-study-xlsx")?.addEventListener("click", () => {
      const scope = document.getElementById("sel-study-export-scope")?.value || "all";
      exportStudyToExcelXlsx(scope);
    });

    document.getElementById("btn-export-study-redcap")?.addEventListener("click", () => {
      if (window.PHOENIX_APP) {
        window.PHOENIX_APP.exportPatientToRedcapCsv(window.PHOENIX_APP.getActivePatient());
      }
    });

    document.querySelectorAll(".study-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-study-tab") || "f1";
        renderStudyModal();
      });
    });
  });
})();
