/**
 * Servicio de Auto-Emisión de Facturas DIAN Pendientes por Reconexión de Internet
 * MiTienda POS
 * 
 * Regla de negocio:
 * - Emite automáticamente facturas electrónicas que no se pudieron enviar por falta de internet.
 * - Solo procesa ventas nuevas creadas a partir de la fecha de corte (2026-05-27 en adelante).
 * - Las ventas anteriores al 27 de mayo ya fueron emitidas en el software anterior y NO se emiten.
 * - Mantiene el orden consecutivo estricto (ORDER BY id ASC) requerido por Factus y la DIAN.
 */

class AutoSyncDianService {
  constructor({ db, getFactus, getMainWindow }) {
    this.db = db;
    this.getFactus = getFactus;
    this.getMainWindow = getMainWindow;
    this.isBusy = false;
    this.timer = null;
  }

  start() {
    if (this.timer) clearInterval(this.timer);
    // Intervalo de verificación en segundo plano cada 45 segundos
    this.timer = setInterval(() => {
      this.syncPendientes('background-timer').catch((err) => {
        console.warn('[AutoSyncDian] Error no capturado en timer:', err.message);
      });
    }, 45000);
    console.log('[AutoSyncDian] Servicio iniciado (intervalo de sondeo: 45s).');
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async syncPendientes(origen = 'manual') {
    if (this.isBusy) {
      return { ok: true, busy: true, message: 'Proceso de sincronización o emisión en curso' };
    }

    const f = this.getFactus();
    if (!f) {
      return { ok: false, error: 'Factus no configurado' };
    }

    const cfg = this.db.getConfig();
    if (cfg.auto_emit_dian_activo === 'false' || cfg.auto_emit_dian_activo === false) {
      return { ok: true, disabled: true, message: 'Auto-emisión DIAN desactivada en configuración' };
    }

    const hoy = new Date().toISOString().split('T')[0];
    // Fecha de corte obligatoria: no procesar ventas anteriores al 27 de mayo (emitidas en software anterior)
    const fechaCorte = cfg.auto_emit_fecha_inicio && cfg.auto_emit_fecha_inicio >= '2026-05-27'
      ? cfg.auto_emit_fecha_inicio
      : '2026-05-27';

    const pendientes = this.db.getPendientesDian(fechaCorte);
    if (!pendientes || pendientes.length === 0) {
      return { ok: true, total: 0, emitted: 0 };
    }

    console.log(`[AutoSyncDian] (${origen}) Se encontraron ${pendientes.length} venta(s) pendiente(s) desde ${fechaCorte}. Intentando emisión...`);

    this.isBusy = true;
    let emitted = 0;
    const errores = [];

    try {
      const rangoId = cfg.factus_rango_id || null;

      for (const vBrief of pendientes) {
        try {
          const venta = this.db.getVenta(vBrief.id);
          if (!venta) continue;
          if (venta.cufe) continue; // Ya fue emitida previamente
          if (venta.fecha && venta.fecha.split(' ')[0] < '2026-05-27') continue; // Emitida en software anterior

          const numInfo = await f.getSiguienteNumero(rangoId);
          if (!numInfo.ok) {
            console.warn(`[AutoSyncDian] No se pudo obtener consecutivo: ${numInfo.error}`);
            errores.push(`Venta #${venta.id}: ${numInfo.error}`);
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
          const fechaVenta = (venta.fecha ? venta.fecha.split(' ')[0] : null) || hoy;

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
            break; // Si una falla (o la DIAN la rechaza), paramos el lote para no saltar consecutivos
          }
        } catch (err) {
          console.warn(`[AutoSyncDian] Error de red o respuesta al emitir venta #${vBrief.id}: ${err.message}`);
          errores.push(`Venta #${vBrief.id}: ${err.message}`);
          break; // Error de conexión: detener lote hasta el próximo sondeo o evento online
        }
      }
    } finally {
      this.isBusy = false;
    }

    const payloadRes = {
      ok: true,
      total: pendientes.length,
      emitted,
      errores
    };

    if (emitted > 0) {
      const win = this.getMainWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('factus:autoEmitidos', payloadRes);
      }
    }

    return payloadRes;
  }
}

module.exports = AutoSyncDianService;
