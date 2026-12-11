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
  APPS: {
    "HSK1 3.0": [
      { id: "hsk1-3.0", titulo: "HSK1 (3.0)", icono: "1", enlace: "https://claude.ai/artifact/Eo4FP3UHkdTTzVfWV1UYgP" }
    ],
    "HSK2 3.0": [
      { id: "hsk2-3.0", titulo: "HSK2 (3.0)", icono: "2", enlace: "https://claude.ai/artifact/5EsafDTxAvSriiTZzCgQBe" }
    ],
    "HSK1 2.0": [
      { id: "hsk1-2.0", titulo: "HSK1 (2.0)", icono: "1", enlace: "https://claude.ai/artifact/XZSiCYm4KAm34aBTGpE87p" }
    ],
    "HSK2 2.0": [
      { id: "hsk2-2.0", titulo: "HSK2 (2.0)", icono: "2", enlace: "https://claude.ai/artifact/DfeCRGQ3iC9aDD2kv4voa9" }
    ],
    "HSK3 2.0": [
      { id: "hsk3-2.0", titulo: "HSK3 (2.0)", icono: "3", enlace: "https://claude.ai/artifact/HpCEfoRR1YzqesCvccqYaN" }
    ],
    "HSK3 3.0": [
      { id: "hsk3-3.0", titulo: "HSK3 (3.0)", icono: "3", enlace: "https://claude.ai/artifact/Sqsz7Qc3jEFNfFakEm7iqH" }
    ],
    "El Chino de Hoy 1": [
      { id: "chino-hoy-1", titulo: "El Chino de Hoy 1", icono: "今", enlace: "https://claude.ai/artifact/22kGvojZR7gDLRGYjL3LRC" },
      { id: "chino-hoy-1-l13", titulo: "El Chino de Hoy 1 · práctica extra", icono: "今", enlace: "https://claude.ai/artifact/KpgEfV63s5f8niDT183wwp" }
    ],
    "El Chino de Hoy 2": [
      { id: "chino-hoy-2", titulo: "El Chino de Hoy 2", icono: "今", enlace: "https://claude.ai/artifact/65d3K7GeijRASvLUqFiHca" }
    ],
    "El Chino de Hoy 3": [
      // todavía sin app: el alumno ve "Todavía no hay aplicaciones para tu nivel"
    ]
  }
};
