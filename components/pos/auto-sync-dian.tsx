"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

export function AutoSyncDian() {
  const isSyncingRef = useRef(false)

  useEffect(() => {
    // 1. Escuchar eventos del backend (cuando el temporizador en background de Electron emite facturas)
    let cleanupIpc: (() => void) | undefined
    if (typeof window !== "undefined" && (window as any).api?.factus?.onAutoEmitidos) {
      cleanupIpc = (window as any).api.factus.onAutoEmitidos((data: any) => {
        if (data?.emitted > 0) {
          toast.success(
            `🌐 DIAN: Se emitieron automáticamente ${data.emitted} factura(s) pendiente(s) tras restablecer el internet.`,
            { id: "dian-auto-sync", duration: 6000 }
          )
          window.dispatchEvent(new CustomEvent("dian-ventas-actualizadas"))
        }
      })
    }

    // 2. Función de sincronización para disparar desde el frontend (evento 'online' o sondeo)
    const ejecutarSync = async (motivo = "timer") => {
      if (isSyncingRef.current) return
      if (typeof window === "undefined" || !(window as any).api?.factus?.autoEmitirPendientes) return
      if (typeof navigator !== "undefined" && !navigator.onLine) return

      isSyncingRef.current = true
      try {
        const res = await (window as any).api.factus.autoEmitirPendientes()
        if (res?.ok && res.emitted > 0) {
          toast.success(
            `🌐 Conexión restablecida: Se emitieron ${res.emitted} factura(s) pendiente(s) a la DIAN automáticamente.`,
            { id: "dian-auto-sync", duration: 6000 }
          )
          window.dispatchEvent(new CustomEvent("dian-ventas-actualizadas"))
        }
      } catch (err) {
        console.warn(`[AutoSyncDian] (${motivo}) Verificación pausada:`, err)
      } finally {
        isSyncingRef.current = false
      }
    }

    // 3. Escuchar evento nativo de reconexión de red del navegador/SO
    const handleOnline = () => {
      console.log("[AutoSyncDian] Conexión a internet detectada ('online'). Sincronizando pendientes...")
      // Esperar 2.5s para asegurar que la conexión DNS/HTTP esté totalmente restablecida
      setTimeout(() => {
        ejecutarSync("evento-online")
      }, 2500)
    }

    window.addEventListener("online", handleOnline)

    // 4. Verificación periódica cada 30 segundos si estamos en línea
    const interval = setInterval(() => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        ejecutarSync("intervalo-30s")
      }
    }, 30000)

    // 5. Verificación inicial 3 segundos después de montar la vista
    const initialTimer = setTimeout(() => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        ejecutarSync("inicio")
      }
    }, 3000)

    return () => {
      window.removeEventListener("online", handleOnline)
      clearInterval(interval)
      clearTimeout(initialTimer)
      if (cleanupIpc) cleanupIpc()
    }
  }, [])

  return null
}
