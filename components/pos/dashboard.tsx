import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Receipt,
  ArrowUp,
  ArrowDown,
  Package,
} from "lucide-react"

const COLORS = [
  "oklch(0.72 0.19 160)",
  "oklch(0.65 0.15 200)",
  "oklch(0.75 0.15 80)",
  "oklch(0.6 0.2 300)",
  "oklch(0.7 0.18 40)",
  "#34d399",
  "#3b82f6"
]

export function Dashboard() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      if (typeof window !== "undefined" && (window as any).api) {
        try {
          const res = await (window as any).api.ventas.getDashboard();
          setData(res);
        } catch (err) {
          console.error(err);
        }
      }
    };
    loadData();
  }, []);
  const formatCOP = (value: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const formatShort = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`
    }
    return `$${value}`
  }

  if (!data) {
    return <div className="p-8 text-center text-muted-foreground">Cargando dashboard...</div>;
  }

  // Preprocesar datos para gráficos
  const ventasMesChart = (data.ventasMes || []).map((v: any) => ({
    dia: v.dia.split("-")[2] + "/" + v.dia.split("-")[1],
    ventas: v.total_dia,
  }));

  const pieData = (data.porMetodo || []).map((m: any) => ({
    nombre: m.metodo_pago,
    valor: m.total,
  }));
  
  if (pieData.length === 0) {
    pieData.push({ nombre: "Sin ventas", valor: 1 });
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl transition-all hover:-translate-y-1 hover:shadow-primary/10 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Ventas Hoy</p>
                <p className="text-3xl font-black text-foreground mt-1 tracking-tight">
                  {formatCOP(data.ventas_total || 0)}
                </p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                <DollarSign className="h-8 w-8 text-primary drop-shadow-md" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl transition-all hover:-translate-y-1 hover:shadow-emerald-500/10 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Ventas Mes</p>
                <p className="text-3xl font-black text-foreground mt-1 tracking-tight">
                  {formatCOP(data.ventas_mes || 0)}
                </p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/20 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                <TrendingUp className="h-8 w-8 text-emerald-600 dark:text-emerald-400 drop-shadow-md" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl transition-all hover:-translate-y-1 hover:shadow-blue-500/10 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Transacciones Hoy</p>
                <p className="text-3xl font-black text-foreground mt-1 tracking-tight">{data.transacciones || 0}</p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-blue-500/5 border border-blue-500/20 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                <ShoppingCart className="h-8 w-8 text-blue-600 dark:text-blue-400 drop-shadow-md" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl transition-all hover:-translate-y-1 hover:shadow-amber-500/10 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Ticket Promedio</p>
                <p className="text-3xl font-black text-foreground mt-1 tracking-tight">
                  {formatCOP(data.ticket_promedio || 0)}
                </p>
              </div>
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 border border-amber-500/20 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                <Receipt className="h-8 w-8 text-amber-600 dark:text-amber-400 drop-shadow-md" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ventas Semanales */}
        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl overflow-hidden">
          <CardHeader className="bg-background/30 border-b border-border/50 pb-4">
            <CardTitle className="text-foreground text-lg font-bold flex items-center gap-2">
              <BarChart className="h-5 w-5 text-primary" /> Ventas de la Semana
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ventasMesChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="dia"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={formatShort}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                    formatter={(value: number) => [<span className="font-bold">{formatCOP(value)}</span>, "Ventas"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "16px",
                      color: "hsl(var(--foreground))",
                      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Bar
                    dataKey="ventas"
                    fill="url(#barGradient)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={50}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Tendencia Mensual */}
        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl overflow-hidden">
          <CardHeader className="bg-background/30 border-b border-border/50 pb-4">
            <CardTitle className="text-foreground text-lg font-bold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" /> Evolución de Ventas (Este Mes)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ventasMesChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="dia"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={formatShort}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(value: number) => [<span className="font-bold">{formatCOP(value)}</span>, "Ventas"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "16px",
                      color: "hsl(var(--foreground))",
                      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ventas"
                    stroke="hsl(var(--primary))"
                    strokeWidth={4}
                    dot={{ fill: "hsl(var(--background))", stroke: "hsl(var(--primary))", strokeWidth: 3, r: 5 }}
                    activeDot={{ r: 7, strokeWidth: 0, fill: "hsl(var(--primary))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ventas por Categoria */}
        <Card className="bg-card/60 backdrop-blur-xl shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl overflow-hidden">
          <CardHeader className="bg-background/30 border-b border-border/50 pb-4">
            <CardTitle className="text-foreground text-lg font-bold flex items-center gap-2">
              <PieChart className="h-5 w-5 text-primary" /> Método de Pago
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="valor"
                    stroke="none"
                  >
                    {pieData.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [<span className="font-bold">{formatCOP(value)}</span>, "Total"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "16px",
                      color: "hsl(var(--foreground))",
                      boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {pieData.map((cat: any, index: number) => (
                <div key={cat.nombre} className="flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full border border-border/50 shadow-inner">
                  <div
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-xs font-semibold text-foreground">{cat.nombre}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Productos */}
        <Card className="bg-card/60 backdrop-blur-xl lg:col-span-2 shadow-xl shadow-black/[0.03] border border-white/10 dark:border-white/5 rounded-3xl overflow-hidden">
          <CardHeader className="bg-background/30 border-b border-border/50 pb-4">
            <CardTitle className="text-foreground text-lg font-bold flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" /> Productos Más Vendidos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-6">
            <div className="space-y-3">
              {(data.topProductos || []).length === 0 ? (
                <div className="text-muted-foreground text-center py-12 flex flex-col items-center gap-4 bg-secondary/20 rounded-2xl border border-dashed border-border/50 mx-4">
                  <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center">
                    <Package className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                  <p className="font-medium">No hay ventas registradas hoy</p>
                </div>
              ) : (data.topProductos || []).map((producto: any, index: number) => (
                <div
                  key={producto.nombre}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-background/80 border border-border/30 hover:border-border hover:bg-card hover:shadow-md transition-all group"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-black text-sm shadow-inner border
                    ${index === 0 ? 'bg-gradient-to-br from-amber-200 to-amber-500 text-amber-900 border-amber-300' : 
                      index === 1 ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-800 border-slate-300' : 
                      index === 2 ? 'bg-gradient-to-br from-orange-200 to-orange-400 text-orange-900 border-orange-300' : 
                      'bg-secondary/80 text-muted-foreground border-border/50'}`}>
                    #{index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-base text-foreground truncate group-hover:text-primary transition-colors">{producto.nombre}</p>
                    <p className="text-xs font-semibold text-muted-foreground mt-0.5 inline-block bg-secondary px-2 py-0.5 rounded-full">
                      {producto.qty} uds. vendidas
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-xl text-foreground group-hover:text-primary transition-colors">{formatCOP(producto.total_vendido)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
