// =====================================================================
//  AULA ALONSO LAOSHI — piezas compartidas (entrada, resultados, lugares)
//  Lo usan index.html, panel.html y cada app dentro de /apps.
//  En una app basta con:
//     <script src="../config.js"></script>
//     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//     <script src="../aula.js"></script>
//     <script>Aula.protegerApp("hsk1-3.0")</script>
//  y cuando el alumno termina una actividad:
//     Aula.guardarResultado("hsk1-3.0", "L5 · memorama", {estrellas:3, max:3, segundos:95, errores:0, completo:true})
// =====================================================================
(function () {
  const C = window.AULA_CONFIG || {};
  const DOMINIO = "@alumnos.aula-alonsolaoshi.mx";
  let sb = null;
  let alumno = null;

  function cliente() {
    if (!sb) {
      if (!window.supabase || !C.SUPABASE_URL || C.SUPABASE_URL.startsWith("PEGA_AQUI")) {
        throw new Error("Falta configurar Supabase en config.js");
      }
      sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, {
        auth: { persistSession: true, storageKey: "aula-alonso-laoshi" }
      });
    }
    return sb;
  }

  function correo(id) { return id + DOMINIO; }

  function mensajeError(e) {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || "");
    const propio = m.match(/^(CODIGO|CUENTA|NOMBRE|YA): (.*)$/s);
    if (propio) return propio[2];
    if (/Invalid login credentials/i.test(m)) return "Contraseña incorrecta. Si la olvidaste, pídele a tu maestro que la borre para crear una nueva.";
    if (/Password should be at least/i.test(m)) return "La contraseña debe tener al menos 6 letras o números.";
    if (/already registered|already been registered/i.test(m)) return "Ese alumno ya tiene contraseña. Escríbela para entrar.";
    if (/rate limit|too many/i.test(m)) return "Muchos intentos seguidos. Espera un minuto y vuelve a intentar.";
    if (/Failed to fetch|NetworkError/i.test(m)) return "No hay conexión a internet. Revisa tu internet y vuelve a intentar.";
    return m || "Algo falló. Intenta otra vez.";
  }

  async function rpc(nombre, args) {
    const { data, error } = await cliente().rpc(nombre, args || {});
    if (error) throw error;
    return data;
  }

  const Aula = {
    cliente, correo, mensajeError, rpc,
    get alumno() { return alumno; },

    escuelas: () => rpc("escuelas"),
    listaNombres: (escuela) => rpc("lista_nombres", { p_escuela: escuela }),
    async buscarCuenta(cuenta) {
      const r = await rpc("buscar_cuenta", { p_cuenta: cuenta });
      return r && r[0] ? r[0] : null;
    },

    // Universitarios: se registran con el código de su clase (regresa su id)
    registrarme: (codigo, nombre, cuenta) => rpc("registrarme", { p_codigo: codigo, p_nombre: nombre, p_cuenta: cuenta }),

    // Entrar (ya tiene contraseña)
    async entrar(alumnoId, contrasena) {
      const { error } = await cliente().auth.signInWithPassword({ email: correo(alumnoId), password: contrasena });
      if (error) throw error;
      return await Aula.cargarYo();
    },

    // Primera vez: crea su contraseña
    async crearContrasena(alumnoId, contrasena) {
      const { data, error } = await cliente().auth.signUp({ email: correo(alumnoId), password: contrasena });
      if (error) throw error;
      if (!data.session) {
        const r = await cliente().auth.signInWithPassword({ email: correo(alumnoId), password: contrasena });
        if (r.error) throw new Error("Falta apagar 'Confirm email' en Supabase (Authentication → Email).");
      }
      const ok = await rpc("reclamar", { p_alumno: alumnoId });
      if (!ok) { await cliente().auth.signOut(); throw new Error("No se pudo crear la contraseña. Avísale a tu maestro."); }
      return await Aula.cargarYo();
    },

    async cargarYo() {
      const { data: s } = await cliente().auth.getSession();
      if (!s.session) { alumno = null; return null; }
      const r = await rpc("yo");
      alumno = r && r[0] ? r[0] : null;
      return alumno;
    },

    async salir() {
      try { await cliente().auth.signOut(); } catch (e) {}
      alumno = null;
    },

    // Una app puede ser solo para ciertas escuelas: escuelas: ["Instituto Alonso Laoshi"]
    // o esconderse para algunas: sinEscuelas: ["CUI"]. Basta con una parte del nombre (sin importar mayúsculas).
    paraMi(a, yo) {
      const mia = String((yo && yo.escuela) || "").toLowerCase();
      const esta = (lista) => lista.some(x => mia.includes(String(x).toLowerCase()));
      if (a.sinEscuelas && esta(a.sinEscuelas)) return false;
      return !a.escuelas || (!!yo && esta(a.escuelas));
    },

    appsDeMiNivel() {
      return ((alumno && (C.APPS || {})[alumno.nivel]) || []).filter(a => Aula.paraMi(a, alumno));
    },

    misTareas: () => rpc("mis_tareas"),

    // ---------- para las apps ----------
    async protegerApp(appId) {
      document.documentElement.style.visibility = "hidden";
      const volver = () => { location.href = (location.pathname.includes("/apps/") ? "../" : "./") + "index.html"; };
      try {
        const yo = await Aula.cargarYo();
        const permitida = yo && ((C.APPS || {})[yo.nivel] || []).some(a => a.id === appId && Aula.paraMi(a, yo));
        if (!permitida) return volver();
        document.documentElement.style.visibility = "";
        Aula._barra();
        return yo;
      } catch (e) { volver(); }
    },

    _barra() {
      if (document.getElementById("aula-barra")) return;
      const b = document.createElement("div");
      b.id = "aula-barra";
      b.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:99999;background:#8b1a1a;color:#fff;" +
        "font:600 13px system-ui,sans-serif;border-radius:20px;padding:6px 12px;box-shadow:0 2px 8px #0004;display:flex;gap:10px;align-items:center";
      const n = document.createElement("span");
      n.textContent = "👤 " + (alumno ? alumno.nombre_corto : "");
      const a = document.createElement("a");
      a.textContent = "🏠 Aula";
      a.href = "../index.html";
      a.style.cssText = "color:#ffd76a;text-decoration:none";
      b.append(n, a);
      document.body.appendChild(b);
    },

    // Guarda el resultado de una actividad terminada.
    // datos = {estrellas, max, segundos, errores, completo}
    async guardarResultado(appId, actividad, datos) {
      datos = datos || {};
      try {
        await rpc("guardar_resultado", {
          p_app: appId, p_actividad: actividad,
          p_estrellas: datos.estrellas ?? null, p_max: datos.max ?? null,
          p_segundos: datos.segundos != null ? Math.round(datos.segundos * 10) / 10 : null,
          p_errores: datos.errores ?? 0, p_completo: !!datos.completo
        });
        return true;
      } catch (e) {
        // si no hay internet, se guarda para mandarlo después
        const pend = JSON.parse(localStorage.getItem("aula-pendientes") || "[]");
        pend.push({ appId, actividad, datos });
        localStorage.setItem("aula-pendientes", JSON.stringify(pend.slice(-200)));
        return false;
      }
    },

    async mandarPendientes() {
      const pend = JSON.parse(localStorage.getItem("aula-pendientes") || "[]");
      if (!pend.length) return;
      localStorage.setItem("aula-pendientes", "[]");
      for (const p of pend) await Aula.guardarResultado(p.appId, p.actividad, p.datos);
    },

    top10: (appId, actividad) => rpc("top10", { p_app: appId, p_actividad: actividad }),

    // Muestra la tabla de los 10 primeros en una ventanita
    async mostrarTop10(appId, actividad) {
      let filas = [];
      try { filas = await Aula.top10(appId, actividad); } catch (e) { return; }
      const fondo = document.createElement("div");
      fondo.style.cssText = "position:fixed;inset:0;background:#0007;z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px";
      const caja = document.createElement("div");
      caja.style.cssText = "background:#fffaf0;border:3px solid #d4a017;border-radius:16px;max-width:380px;width:100%;padding:18px;font:15px system-ui,sans-serif;color:#3a1a1a";
      const t = document.createElement("div");
      t.style.cssText = "font-weight:800;font-size:18px;color:#8b1a1a;margin-bottom:4px;text-align:center";
      t.textContent = "🏆 Los 10 más rápidos de tu grupo";
      const st = document.createElement("div");
      st.style.cssText = "text-align:center;color:#8a6d3b;font-size:13px;margin-bottom:10px";
      st.textContent = actividad + " · sin errores";
      caja.append(t, st);
      if (!filas.length) {
        const v = document.createElement("div");
        v.style.cssText = "text-align:center;padding:12px";
        v.textContent = "Todavía nadie la termina sin errores. ¡Sé el primero!";
        caja.append(v);
      }
      const medallas = ["🥇", "🥈", "🥉"];
      for (const f of filas) {
        const r = document.createElement("div");
        r.style.cssText = "display:flex;justify-content:space-between;padding:6px 10px;border-radius:8px;margin:2px 0;" +
          (f.soy_yo ? "background:#ffe8a3;font-weight:700" : "background:#fff");
        const a = document.createElement("span");
        a.textContent = (medallas[f.lugar - 1] || f.lugar + ".") + "  " + f.nombre + (f.soy_yo ? " (tú)" : "");
        const b = document.createElement("span");
        b.textContent = Aula.formatoTiempo(f.segundos);
        r.append(a, b);
        caja.append(r);
      }
      const cerrar = document.createElement("button");
      cerrar.textContent = "Cerrar";
      cerrar.style.cssText = "margin-top:12px;width:100%;padding:10px;border:0;border-radius:10px;background:#8b1a1a;color:#fff;font-weight:700;font-size:15px";
      cerrar.onclick = () => fondo.remove();
      caja.append(cerrar);
      fondo.append(caja);
      fondo.onclick = (e) => { if (e.target === fondo) fondo.remove(); };
      document.body.appendChild(fondo);
    },

    formatoTiempo(seg) {
      if (seg == null) return "—";
      seg = Number(seg);
      const m = Math.floor(seg / 60), s = Math.round(seg % 60);
      return m ? `${m}:${String(s).padStart(2, "0")} min` : `${s} s`;
    },

    // Avance guardado en la cuenta (para seguir en cualquier aparato)
    guardarAvance: (appId, datos) => rpc("guardar_avance", { p_app: appId, p_datos: datos }),
    leerAvance: (appId) => rpc("leer_avance", { p_app: appId })
  };

  window.Aula = Aula;
  window.addEventListener("online", () => Aula.mandarPendientes && Aula.mandarPendientes());
})();
