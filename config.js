// =====================================================================
//  CONFIGURACIÓN DEL AULA — lo único que se cambia a mano
// =====================================================================
window.AULA_CONFIG = {
  // Los dos datos de Supabase (Project Settings → API). Son públicos, pueden ir aquí.
  SUPABASE_URL: "https://kqiwlgysicyxfkherasc.supabase.co",
  SUPABASE_KEY: "sb_publishable_xWYTB6PuOYr4RhOwkc6woQ__tM0u36m",

  // Qué apps ve cada nivel.
  //   id     = nombre con el que se guardan los resultados
  //   enlace = por ahora, la app de siempre (link de Claude)
  //   url    = cuando la app ya vive dentro del Aula (apps/xxx.html); ahí guarda estrellas y tiempos
  //   escuelas: ["SOLO MAESTRO (por ahora)"] = ningún alumno la ve; solo aparece en "Todas (prueba)".
  //            Para abrirla a los alumnos, borra ese pedacito.
  APPS: {
    "HSK1 3.0": [
      { id: "hsk1-3.0", titulo: "HSK1 (3.0)", icono: "1", enlace: "https://claude.ai/artifact/Eo4FP3UHkdTTzVfWV1UYgP", url: "apps/hsk1-3.0.html", sinEscuelas: ["CUI"] },
      { id: "hsk1-alonso-laoshi", titulo: "HSK1 Alonso Laoshi", icono: "1", enlace: "https://claude.ai/artifact/DuTGvKfE1LM755GX9xSMVB", url: "apps/hsk1-alonso-laoshi.html", escuelas: ["CUI"] },
      { id: "hsk1-2.0", titulo: "HSK1 (2.0) · práctica extra", icono: "1", enlace: "https://claude.ai/artifact/XZSiCYm4KAm34aBTGpE87p", url: "apps/hsk1-2.0.html", escuelas: ["Instituto Alonso Laoshi"] }
    ],
    "HSK2 3.0": [
      { id: "hsk2-3.0", titulo: "HSK2 (3.0)", icono: "2", enlace: "https://claude.ai/artifact/5EsafDTxAvSriiTZzCgQBe", url: "apps/hsk2-3.0.html" },
      { id: "hsk2-2.0", titulo: "HSK2 (2.0) · práctica extra", icono: "2", enlace: "https://claude.ai/artifact/DfeCRGQ3iC9aDD2kv4voa9", url: "apps/hsk2-2.0.html", escuelas: ["Instituto Alonso Laoshi"] }
    ],
    "HSK1 2.0": [
      { id: "hsk1-2.0", titulo: "HSK1 (2.0)", icono: "1", enlace: "https://claude.ai/artifact/XZSiCYm4KAm34aBTGpE87p", url: "apps/hsk1-2.0.html" }
    ],
    "HSK2 2.0": [
      { id: "hsk2-2.0", titulo: "HSK2 (2.0)", icono: "2", enlace: "https://claude.ai/artifact/DfeCRGQ3iC9aDD2kv4voa9", url: "apps/hsk2-2.0.html" }
    ],
    "HSK3 2.0": [
      { id: "hsk3-2.0", titulo: "HSK3 (2.0)", icono: "3", enlace: "https://claude.ai/artifact/HpCEfoRR1YzqesCvccqYaN", url: "apps/hsk3-2.0.html", escuelas: ["SOLO MAESTRO (por ahora)"] }
    ],
    "HSK3 3.0": [
      { id: "hsk3-3.0", titulo: "HSK3 (3.0)", icono: "3", enlace: "https://claude.ai/artifact/Sqsz7Qc3jEFNfFakEm7iqH", url: "apps/hsk3-3.0.html", escuelas: ["SOLO MAESTRO (por ahora)"] }
    ],
    "HSK5 2.0": [
      { id: "hsk5-2.0", titulo: "HSK5 (2.0) · libro 5上", icono: "5", url: "apps/hsk5-2.0.html", escuelas: ["SOLO MAESTRO (por ahora)"] }
    ],
    "El Chino de Hoy 1": [
      { id: "chino-hoy-1", titulo: "El Chino de Hoy 1", icono: "今", enlace: "https://claude.ai/artifact/22kGvojZR7gDLRGYjL3LRC", url: "apps/chino-hoy-1.html" },
      { id: "chino-hoy-1-l13", titulo: "El Chino de Hoy 1 · práctica extra", icono: "今", enlace: "https://claude.ai/artifact/KpgEfV63s5f8niDT183wwp", url: "apps/chino-hoy-1-l13.html" }
    ],
    "El Chino de Hoy 2": [
      { id: "chino-hoy-2", titulo: "El Chino de Hoy 2", icono: "今", enlace: "https://claude.ai/artifact/65d3K7GeijRASvLUqFiHca", url: "apps/chino-hoy-2.html" }
    ],
    "El Chino de Hoy 3": [
      // todavía sin app: el alumno ve "Todavía no hay aplicaciones para tu nivel"
    ]
  }
};

// =====================================================================
//  NIVEL DE PRUEBA: "Todas (prueba)" ve todas las apps de todos los niveles,
//  sin importar la escuela. Es para que el maestro pruebe todo como alumno.
//  Se arma solo: cuando agregues una app arriba, aparece aquí también.
// =====================================================================
(function () {
  var A = window.AULA_CONFIG.APPS, vistas = {}, todas = [];
  Object.keys(A).forEach(function (nivel) {
    (A[nivel] || []).forEach(function (app) {
      if (vistas[app.id]) return;
      vistas[app.id] = true;
      var copia = Object.assign({}, app);
      delete copia.escuelas; delete copia.sinEscuelas;
      var corto = String(copia.titulo).replace(" · práctica extra", "");
      if (!todas.some(function (x) { return x.titulo === corto; })) copia.titulo = corto;
      todas.push(copia);
    });
  });
  A["Todas (prueba)"] = todas;
})();

/* En el Panel del maestro: cargar la lista de todas las actividades (para la pestaña Resultados) */
(function () {
  if (!/panel\.html$/.test(location.pathname)) return;
  var s = document.createElement("script"); s.src = "catalogo-actividades.js?v=1"; document.head.appendChild(s);
})();
