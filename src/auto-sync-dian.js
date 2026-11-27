const dns = require('dns').promises;

/**
 * Servicio de Comprobación de Internet y Auto-Emisión de Facturas DIAN
 * MiTienda POS
 * 
 * Reglas de negocio:
 * 1. Comprobador de Internet Periódico: Detecta si hay conexión activa real a internet.
 * 2. Detección de Reconexión: Cuando vuelve el internet, dispara inmediatamente la emisión.
 * 3. Filtro Estricto: Solo emite facturas pendientes DEL MISMO DÍA (hoy). Nunca procesa facturas viejas.
 * 4. Respeto estricto del orden consecutivo (ORDER BY v.id ASC).
 * 5. Notificación al frontend para feedback visual en tiempo real.
 */
class AutoSyncDianService {
  constructor({ db, getFactus, getMainWindow }) {
    this.db = db;
    this.getFactus = getFactus;
    this.getMainWindow = getMainWindow;
    this.isBusy = false;
    this.isOnline = null; // null: desconocido, true: conectado, false: sin internet
    this.timer = null;
    this.checkIntervalMs = 20000; // Sondeo cada 20 segundos
  }

  start() {
    this.stop();

    // 1. Ejecutar comprobación inicial a los 2 segundos del arranque
    setTimeout(() => {
      this.checkAndSync('inicio').catch((err) => {
        console.warn('[AutoSyncDian] Error en verificación inicial:', err.message);
      });
    }, 2000);

    // 2. Intervalo periódico de comprobación de internet y auto-emisión
    this.timer = setInterval(() => {
      this.checkAndSync('intervalo').catch((err) => {
        console.warn('[AutoSyncDian] Error en sondeo periódico:', err.message);
      });
    }, this.checkIntervalMs);

    console.log(`[AutoSyncDian] Comprobador de internet y auto-emisión iniciado (cada ${this.checkIntervalMs / 1000}s).`);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Comprueba activamente si hay internet real (resolviendo DNS de Factus o de respaldo)
   */
  async checkInternet() {
    try {
      const cfg = this.db.getConfig();
      let testHost = 'api.factus.com.co';
      if (cfg.factus_base_url) {
        try {
          const u = new URL(cfg.factus_base_url);
          testHost = u.hostname;
        } catch (_) {}
      }

      // Intentar resolver host de Factus con timeout de 3 segundos
      await Promise.race([
        dns.lookup(testHost),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout DNS Factus')), 3000))
      ]);
      return true;
    } catch (_) {
      // Fallback: verificar con un host global hiper-disponible (google.com)
      try {
        await Promise.race([
          dns.lookup('google.com'),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout DNS Google')), 3000))
        ]);
        return true;
      } catch (__) {
        return false;
      }
    }
  }

  /**
   * Ciclo principal del comprobador:
   * Revisa internet, detecta transiciones y emite las facturas del día
   */
  async checkAndSync(origen = 'timer') {
    const online = await this.checkInternet();
    const wasOffline = this.isOnline === false;
    const isFirstCheck = this.isOnline === null;
    const stateChanged = this.isOnline !== online;

    this.isOnline = online;

    if (stateChanged || isFirstCheck) {
      this._notifyNetworkStatus(online);
      if (online) {
        console.log(`[AutoSyncDian] (${origen}) 🌐 Conexión a internet DETECTADA/RESTABLECIDA. Verificando facturas pendientes de hoy...`);
      } else {
        console.log(`[AutoSyncDian] (${origen}) ⚠️ Sin conexión a internet. Modo offline activo.`);
      }
    }

    // Si hay internet y volvió la conexión (o en cada ciclo si hay internet):
    if (online) {
      if (wasOffline || isFirstCheck) {
        return this.syncPendientesDelDia('reconeccion-internet');
      } else {
        return this.syncPendientesDelDia(origen);
      }
    }

    return { ok: true, online: false, message: 'Sin conexión a internet' };
  }

  /**
   * Emite SOLO las facturas pendientes creadas EL DÍA DE HOY (no facturas viejas)
   */
  async syncPendientesDelDia(origen = 'manual') {
    if (this.isBusy) {
      return { ok: true, busy: true, message: 'Proceso de emisión ya en curso' };
    }

    const f = this.getFactus();
    if (!f) {
      return { ok: false, error: 'Factus no configurado' };
    }

    const cfg = this.db.getConfig();
    if (cfg.auto_emit_dian_activo === 'false' || cfg.auto_emit_dian_activo === false) {
      return { ok: true, disabled: true, message: 'Auto-emisión desactivada en configuración' };
    }

    // Fecha actual en hora local de la máquina (YYYY-MM-DD)
    const hoy = this.getFechaHoyLocal();

    // FILTRO ESTRICTO: Solo pendientes del mismo día de hoy (nunca facturas viejas)
    const pendientes = this.db.getPendientesDianHoy(hoy);
    if (!pendientes || pendientes.length === 0) {
      return { ok: true, total: 0, emitted: 0, hoy };
    }

    console.log(`[AutoSyncDian] (${origen}) Se encontraron ${pendientes.length} factura(s) pendiente(s) de HOY (${hoy}). Iniciando emisión automática...`);

    this.isBusy = true;
    let emitted = 0;
    const errores = [];

    try {
      const rangoId = cfg.factus_rango_id || null;

      for (const vBrief of pendientes) {
        try {
          const venta = this.db.getVenta(vBrief.id);
          if (!venta) continue;
          if (venta.cufe) continue; // Ya fue emitida

          // Validar nuevamente que la venta sea estrictamente de hoy (no facturas viejas)
          const fechaVenta = (venta.fecha ? venta.fecha.split(' ')[0] : null) || hoy;
          if (fechaVenta !== hoy) {
            console.warn(`[AutoSyncDian] Venta #${venta.id} descartada por no ser del día de hoy (${fechaVenta} vs ${hoy}).`);
            continue;
          }

          // Obtener consecutivo
          const numInfo = await f.getSiguienteNumero(rangoId);
          if (!numInfo.ok) {
            console.warn(`[AutoSyncDian] No se pudo obtener consecutivo: ${numInfo.error}`);
            errores.push(`Venta #${venta.id}: ${numInfo.error}`);
            if (this._isNetworkError(numInfo.error)) {
              this.isOnline = false;
              this._notifyNetworkStatus(false);
            }
            break; // Detener lote para respetar orden consecutivo estricto
          }

          const clientePayload = venta.cliente || {
            tipo: "CC",
            identificacion: "222222222222",
            nombre: "Consumidor Final",
            email: "consumidor@final.com",
            telefono: "3000000000",
            direccion: "Colombia"
          };

          const itemsConImpuestos = venta.items || [];

          const result = await f.emitirFactura({
            ventaId: venta.id,
            numeroFactura: numInfo.prefix + numInfo.siguiente,
            rangoId: numInfo.rangoId,
            cliente: {
              tipo: clientePayload.tipo || "CC",
              identificacion: clientePayload.identificacion || "222222222222",
              nombre: clientePayload.nombre || "Consumidor Final",
              email: clientePayload.email || "consumidor@final.com",
              telefono: clientePayload.telefono || "3000000000",
              direccion: clientePayload.direccion || "Colombia"
            },
            items: itemsConImpuestos,
            total: venta.total,
            metodoPago: venta.metodo_pago,
            fecha: fechaVenta
          });

          if (result.ok) {
            await this.db.saveFactura({ ventaId: venta.id, ...result });
            emitted++;
            console.log(`[AutoSyncDian] Venta #${venta.id} emitida con éxito a la DIAN. Factura: ${result.numero}`);
          } else {
            console.warn(`[AutoSyncDian] Error al emitir venta #${venta.id}: ${result.error}`);
            errores.push(`Venta #${venta.id}: ${result.error}`);
            if (this._isNetworkError(result.error)) {
              this.isOnline = false;
              this._notifyNetworkStatus(false);
            }
            break; // Si falla, detenemos el lote para no saltar consecutivos
          }
        } catch (err) {
          console.warn(`[AutoSyncDian] Error de red o conexión al emitir venta #${vBrief.id}: ${err.message}`);
          errores.push(`Venta #${vBrief.id}: ${err.message}`);
          this.isOnline = false;
          this._notifyNetworkStatus(false);
          break;
        }
      }
    } finally {
      this.isBusy = false;
    }

    const payloadRes = {
      ok: true,
      total: pendientes.length,
      emitted,
      errores,
      hoy
    };

    if (emitted > 0) {
      const win = this.getMainWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('factus:autoEmitidos', payloadRes);
      }
    }

    return payloadRes;
  }

  // Alias para compatibilidad con llamadas existentes
  async syncPendientes(origen = 'manual') {
    return this.syncPendientesDelDia(origen);
  }

  getFechaHoyLocal() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  _isNetworkError(msg) {
    if (!msg) return false;
    const s = String(msg).toLowerCase();
    return s.includes('enotfound') ||
           s.includes('econnrefused') ||
           s.includes('etimedout') ||
           s.includes('econnreset') ||
           s.includes('timeout') ||
           s.includes('socket hang up') ||
           s.includes('tiempo de espera') ||
           s.includes('network');
  }

  _notifyNetworkStatus(online) {
    const win = this.getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('network:status', { online });
    }
  }
}

module.exports = AutoSyncDianService;
