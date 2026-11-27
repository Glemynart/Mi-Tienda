"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import {
  ShoppingCart,
  Package,
  Truck,
  Users,
  History,
  BarChart3,
  Settings,
  Wallet,
} from "lucide-react"

interface SidebarNavProps {
  activeSection: string
  onSectionChange: (section: string) => void
}

const navItems = [
  { id: "vender", label: "Vender", icon: ShoppingCart },
  { id: "caja", label: "Cierre de Caja", icon: Wallet },
  { id: "inventario", label: "Inventario", icon: Package },
  { id: "proveedores", label: "Proveedores", icon: Truck },
  { id: "clientes", label: "Clientes", icon: Users },
  { id: "historial", label: "Historial", icon: History },
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "configuracion", label: "Configuración", icon: Settings },
]

export function SidebarNav({ activeSection, onSectionChange }: SidebarNavProps) {
  const [storeName, setStoreName] = useState("MiTienda POS")
  const [ownerName, setOwnerName] = useState("Administrador")
  const [isOnline, setIsOnline] = useState<boolean>(true)

  useEffect(() => {
    loadConfig()
    window.addEventListener('config-updated', loadConfig)

    if (typeof window !== "undefined" && (window as any).api?.network) {
      (window as any).api.network.getStatus().then((res: any) => {
        if (res && typeof res.online === 'boolean') setIsOnline(res.online)
      }).catch(() => {})

      const cleanup = (window as any).api.network.onStatusChange((data: any) => {
        if (data && typeof data.online === 'boolean') setIsOnline(data.online)
      })
      return () => {
        window.removeEventListener('config-updated', loadConfig)
        if (cleanup) cleanup()
      }
    }

    return () => window.removeEventListener('config-updated', loadConfig)
  }, [])

  const loadConfig = async () => {
    try {
      if (typeof window !== "undefined" && (window as any).api) {
        const cfg = await (window as any).api.config.get()
        if (cfg) {
          if (cfg.nombre_tienda) setStoreName(cfg.nombre_tienda)
          if (cfg.nombre_propietario) setOwnerName(cfg.nombre_propietario)
        }
      }
    } catch (e) {
      console.error(e)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2)
  }

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-sidebar backdrop-blur-xl shadow-2xl transition-all duration-300">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-border px-6 mt-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-black text-foreground tracking-tight text-gradient truncate">{storeName}</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={cn(
                "h-2 w-2 rounded-full shrink-0",
                isOnline ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              )} />
              <p className="text-[11px] text-muted-foreground font-medium truncate">
                {isOnline ? "En línea (DIAN)" : "Modo Offline"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 p-4 mt-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSectionChange(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[var(--radius)] px-4 py-3 text-sm font-semibold transition-all duration-300 group",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-[0_0_20px_var(--color-primary)]"
                    : "text-muted-foreground hover:bg-white/5 dark:hover:bg-white/5 hover:text-foreground hover-lift"
                )}
              >
                <Icon className={cn(
                  "h-5 w-5 transition-transform duration-300",
                  isActive ? "scale-110" : "group-hover:scale-110 group-hover:rotate-3"
                )} />
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-4 mb-2 flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-[var(--radius)] bg-black/5 dark:bg-white/5 backdrop-blur-md px-4 py-3 border border-black/5 dark:border-white/5 transition-colors hover:bg-black/10 dark:hover:bg-white/10">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center shadow-md">
              <span className="text-sm font-bold text-white">
                {getInitials(ownerName)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground truncate">{ownerName}</p>
              <p className="text-xs text-primary font-medium tracking-wide">Administrador</p>
            </div>
          </div>
          
          <button 
            onClick={() => document.documentElement.classList.toggle('dark')} 
            className="flex items-center justify-center gap-2 rounded-[var(--radius)] bg-muted/50 hover:bg-muted py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all border border-border/50"
          >
            Modo Claro / Oscuro
          </button>
        </div>
      </div>
    </aside>
  )
}
