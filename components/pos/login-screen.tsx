"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Lock, User, ShieldCheck, Loader2, Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [usuario, setUsuario] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [forcePasswordChange, setForcePasswordChange] = useState(false)
  const [nuevaPassword, setNuevaPassword] = useState("")
  const [confirmarPassword, setConfirmarPassword] = useState("")
  const [currentUser, setCurrentUser] = useState<any>(null)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!usuario || !password) return

    setLoading(true)
    setError(null)

    try {
      if (typeof window !== "undefined" && (!(window as any).api || !(window as any).api.auth)) {
        setError("Atención: Estás en un navegador web. Por favor, abre la ventana de la aplicación de escritorio MiTienda POS para iniciar sesión.")
        return
      }

      const res = await (window as any).api.auth.login(usuario, password)

      if (res.ok) {
        if (res.user.debeCambiarPassword) {
          setCurrentUser(res.user)
          setForcePasswordChange(true)
          setPassword("")
        } else {
          await (window as any).api.auditoria.backup()
          onLoginSuccess(res.user)
        }
      } else {
        setError(res.error || "Credenciales invalidas")
        setPassword("")
      }
    } catch (err) {
      console.error("Login Error:", err)
      setError("Error de conexion con el sistema")
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevaPassword || !confirmarPassword) return

    if (nuevaPassword !== confirmarPassword) {
      setError("Las contrasenas no coinciden")
      return
    }

    if (nuevaPassword.length < 8) {
      setError("La contrasena debe tener al menos 8 caracteres")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await (window as any).api.auth.changePassword(nuevaPassword)
      if (res.ok) {
        await (window as any).api.auditoria.backup()
        onLoginSuccess({ ...currentUser, debeCambiarPassword: false })
      } else {
        setError(res.error || "Error al cambiar la contrasena")
      }
    } catch (err) {
      console.error("Password change error:", err)
      setError("Error de conexion con el sistema")
    } finally {
      setLoading(false)
    }
  }

  if (forcePasswordChange) {
    return (
      <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-50 dark:bg-slate-950 overflow-hidden font-sans">
        {/* Animated Background Blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-amber-500/20 blur-[100px] animate-pulse" style={{ animationDuration: '8s' }} />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-orange-500/10 blur-[120px] animate-pulse" style={{ animationDuration: '12s' }} />
        </div>

        <Card className="relative w-full max-w-[400px] border-white/60 dark:border-white/10 bg-white/70 dark:bg-black/50 backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] animate-in fade-in zoom-in-95 duration-500 rounded-[2rem] overflow-hidden m-4">
          <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-white/10 dark:from-white/5 dark:to-transparent pointer-events-none" />
          
          <CardHeader className="space-y-3 text-center pt-10 pb-6 relative z-10">
            <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-[1.25rem] bg-gradient-to-br from-amber-500 to-orange-500 shadow-xl shadow-orange-500/20 ring-8 ring-amber-500/10">
              <ShieldCheck className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Cambio Obligatorio</CardTitle>
            <CardDescription className="text-slate-500 dark:text-slate-400 font-medium px-4">
              Por políticas de seguridad, debes actualizar tu contraseña ahora.
            </CardDescription>
          </CardHeader>
          
          <form onSubmit={handlePasswordChange} className="relative z-10">
            <CardContent className="space-y-5 px-8 pb-6">
              {error && (
                <Alert variant="destructive" className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900 py-3 rounded-xl animate-in slide-in-from-top-2">
                  <AlertDescription className="text-xs font-semibold text-center">{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="new-password" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">Nueva Contraseña</Label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-amber-500 transition-colors" />
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Mínimo 8 caracteres"
                    className="pl-11 h-12 bg-white/50 dark:bg-black/50 border-slate-200 dark:border-slate-800 focus:border-amber-500 focus:ring-amber-500/20 rounded-xl transition-all"
                    value={nuevaPassword}
                    onChange={(e) => setNuevaPassword(e.target.value)}
                    disabled={loading}
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">Confirmar Contraseña</Label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-amber-500 transition-colors" />
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="Repita la contraseña"
                    className="pl-11 h-12 bg-white/50 dark:bg-black/50 border-slate-200 dark:border-slate-800 focus:border-amber-500 focus:ring-amber-500/20 rounded-xl transition-all"
                    value={confirmarPassword}
                    onChange={(e) => setConfirmarPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
            </CardContent>
            
            <CardFooter className="flex flex-col space-y-5 px-8 pb-10">
              <Button 
                className="w-full h-12 text-sm font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl shadow-lg shadow-orange-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]" 
                type="submit" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Actualizando...
                  </>
                ) : (
                  "Guardar Contraseña"
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-50 dark:bg-slate-950 overflow-hidden font-sans">
      {mounted && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-6 right-6 z-[10001] rounded-full bg-white/50 dark:bg-black/50 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-lg hover:scale-105 transition-all"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Cambiar tema"
          type="button"
        >
          {theme === "dark" ? <Sun className="h-5 w-5 text-amber-500" /> : <Moon className="h-5 w-5 text-slate-700" />}
        </Button>
      )}
      {/* Animated Background Blobs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-emerald-500/20 blur-[120px] animate-pulse" style={{ animationDuration: '10s' }} />
        <div className="absolute top-[20%] -right-[15%] w-[40%] h-[60%] rounded-full bg-indigo-500/10 blur-[100px] animate-pulse" style={{ animationDuration: '14s' }} />
        <div className="absolute -bottom-[20%] left-[20%] w-[60%] h-[50%] rounded-full bg-teal-500/15 blur-[120px] animate-pulse" style={{ animationDuration: '12s' }} />
      </div>

      <Card className="relative w-full max-w-[400px] border-white/60 dark:border-white/10 bg-white/70 dark:bg-black/50 backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] animate-in fade-in zoom-in-95 duration-500 rounded-[2rem] overflow-hidden m-4">
        <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-white/10 dark:from-white/5 dark:to-transparent pointer-events-none" />
        
        <CardHeader className="space-y-3 text-center pt-10 pb-6 relative z-10">
          <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center rounded-2xl shadow-xl overflow-hidden bg-slate-900/10 dark:bg-white/5 ring-4 ring-emerald-500/10">
            <img src="/icon.png" alt="MiTienda POS Logo" className="h-full w-full object-cover" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">MiTienda POS</CardTitle>
          <CardDescription className="text-slate-500 dark:text-slate-400 font-medium px-4">
            Ingresa tus credenciales para acceder al sistema
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleLogin} className="relative z-10">
          <CardContent className="space-y-5 px-8 pb-6">
            {error && (
              <Alert variant="destructive" className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900 py-3 rounded-xl animate-in slide-in-from-top-2">
                <AlertDescription className="text-xs font-semibold text-center">{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="usuario" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">Usuario</Label>
              <div className="relative group">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  id="usuario"
                  placeholder="admin"
                  className="pl-11 h-12 bg-white/50 dark:bg-black/50 border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20 rounded-xl transition-all"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  disabled={loading}
                  autoFocus
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">Contraseña</Label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-11 h-12 bg-white/50 dark:bg-black/50 border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20 rounded-xl transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col space-y-5 px-8 pb-10">
            <Button 
              className="w-full h-12 text-sm font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]" 
              type="submit" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Verificando...
                </>
              ) : (
                "Ingresar al Sistema"
              )}
            </Button>
            
            <div className="text-center pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium leading-relaxed">
                Al ingresar, aceptas nuestra{" "}
                <button 
                  type="button" 
                  className="text-emerald-600 dark:text-emerald-500 hover:underline hover:text-emerald-700 font-semibold transition-colors" 
                  onClick={() => alert("Aviso de Privacidad (Ley 1581 de 2012): Sus datos son tratados con fines contables y comerciales.")}
                >
                  Política de Tratamiento de Datos
                </button>
                <br />bajo la Ley 1581 de 2012.
              </p>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
