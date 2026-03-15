import { prisma } from "@/lib/prisma";
import { format, addDays, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import {
  Briefcase,
  Users,
  DollarSign,
  AlertTriangle,
  CheckSquare,
  TrendingUp,
  Clock,
  ChevronRight,
} from "lucide-react";
import Badge, { areaLabel, areaVariant, statusLabel, statusVariant } from "@/components/Badge";

async function getDashboardData() {
  const now = new Date();
  const sete = addDays(now, 7);
  const mesInicio = startOfMonth(now);
  const mesFim = endOfMonth(now);

  const [
    totalAtivos,
    totalClientes,
    prazosUrgentes,
    tarefasPendentes,
    receitaMes,
    aReceber,
    processoPorArea,
    ultimosProcessos,
    proximosPrazos,
  ] = await Promise.all([
    prisma.processo.count({ where: { status: "ATIVO" } }),
    prisma.cliente.count(),
    prisma.prazo.findMany({
      where: { concluido: false, dataVencimento: { gte: now, lte: sete } },
      include: { processo: { include: { cliente: true } } },
      orderBy: { dataVencimento: "asc" },
      take: 5,
    }),
    prisma.tarefa.count({ where: { concluida: false } }),
    prisma.pagamento.aggregate({
      where: { status: "PAGO", dataPago: { gte: mesInicio, lte: mesFim } },
      _sum: { valor: true },
    }),
    prisma.pagamento.aggregate({
      where: { status: { in: ["PENDENTE", "ATRASADO"] } },
      _sum: { valor: true },
    }),
    prisma.processo.groupBy({
      by: ["area"],
      where: { status: "ATIVO" },
      _count: true,
    }),
    prisma.processo.findMany({
      where: { status: "ATIVO" },
      include: { cliente: true },
      orderBy: { criadoEm: "desc" },
      take: 5,
    }),
    prisma.prazo.findMany({
      where: { concluido: false, dataVencimento: { gte: now } },
      include: { processo: { include: { cliente: true } } },
      orderBy: { dataVencimento: "asc" },
      take: 5,
    }),
  ]);

  return {
    totalAtivos,
    totalClientes,
    prazosUrgentes,
    tarefasPendentes,
    receitaMes: receitaMes._sum.valor ?? 0,
    aReceber: aReceber._sum.valor ?? 0,
    processoPorArea,
    ultimosProcessos,
    proximosPrazos,
  };
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function daysDiff(date: Date) {
  const diff = Math.ceil((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  const statsCards = [
    {
      label: "Processos Ativos",
      value: data.totalAtivos,
      icon: Briefcase,
      color: "blue",
      href: "/processos",
    },
    {
      label: "Clientes",
      value: data.totalClientes,
      icon: Users,
      color: "indigo",
      href: "/clientes",
    },
    {
      label: "Receita do Mês",
      value: formatMoney(data.receitaMes),
      icon: TrendingUp,
      color: "green",
      href: "/financeiro",
    },
    {
      label: "A Receber",
      value: formatMoney(data.aReceber),
      icon: DollarSign,
      color: "yellow",
      href: "/financeiro",
    },
    {
      label: "Prazos Urgentes",
      value: data.prazosUrgentes.length,
      icon: AlertTriangle,
      color: data.prazosUrgentes.length > 0 ? "red" : "gray",
      href: "/prazos",
    },
    {
      label: "Tarefas Pendentes",
      value: data.tarefasPendentes,
      icon: CheckSquare,
      color: "purple",
      href: "/prazos",
    },
  ];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    green: "bg-green-50 text-green-600 border-green-100",
    yellow: "bg-yellow-50 text-yellow-600 border-yellow-100",
    red: "bg-red-50 text-red-600 border-red-100",
    gray: "bg-slate-50 text-slate-500 border-slate-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          {format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statsCards.map(({ label, value, icon: Icon, color, href }) => (
          <Link
            key={label}
            href={href}
            className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-sm transition-all group"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide">{label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${colorMap[color]}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Processos por área */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Processos por Área</h2>
          <div className="space-y-3">
            {data.processoPorArea.length === 0 && (
              <p className="text-slate-400 text-sm">Nenhum processo ativo.</p>
            )}
            {data.processoPorArea.map((item) => {
              const pct = data.totalAtivos > 0 ? Math.round((item._count / data.totalAtivos) * 100) : 0;
              const barColor = item.area === "TRABALHISTA" ? "bg-blue-500" : item.area === "CIVEL" ? "bg-purple-500" : "bg-orange-500";
              return (
                <div key={item.area}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-700 font-medium">{areaLabel(item.area)}</span>
                    <span className="text-slate-500">{item._count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${barColor} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Próximos prazos */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Próximos Prazos</h2>
            <Link href="/prazos" className="text-blue-600 text-xs hover:underline flex items-center gap-1">
              Ver todos <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {data.proximosPrazos.length === 0 && (
              <p className="text-slate-400 text-sm">Nenhum prazo cadastrado.</p>
            )}
            {data.proximosPrazos.map((prazo) => {
              const dias = daysDiff(prazo.dataVencimento);
              const urgent = dias <= 3;
              return (
                <div key={prazo.id} className={`flex items-center gap-3 p-3 rounded-lg ${urgent ? "bg-red-50" : "bg-slate-50"}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${urgent ? "bg-red-100 text-red-600" : "bg-slate-200 text-slate-600"}`}>
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{prazo.titulo}</p>
                    <p className="text-xs text-slate-500 truncate">{prazo.processo.cliente.nome}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-xs font-semibold ${urgent ? "text-red-600" : "text-slate-500"}`}>
                      {dias === 0 ? "Hoje" : dias === 1 ? "Amanhã" : `${dias}d`}
                    </p>
                    <p className="text-xs text-slate-400">
                      {format(new Date(prazo.dataVencimento), "dd/MM")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Últimos processos */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Processos Recentes</h2>
            <Link href="/processos" className="text-blue-600 text-xs hover:underline flex items-center gap-1">
              Ver todos <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide border-b border-slate-100">
                  <th className="pb-2 pr-4">Processo</th>
                  <th className="pb-2 pr-4">Cliente</th>
                  <th className="pb-2 pr-4">Área</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.ultimosProcessos.length === 0 && (
                  <tr><td colSpan={4} className="py-4 text-slate-400">Nenhum processo cadastrado.</td></tr>
                )}
                {data.ultimosProcessos.map((proc) => (
                  <tr key={proc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-4">
                      <Link href={`/processos/${proc.id}`} className="font-medium text-blue-600 hover:underline truncate block max-w-xs">
                        {proc.titulo}
                      </Link>
                      {proc.numero && <span className="text-xs text-slate-400">{proc.numero}</span>}
                    </td>
                    <td className="py-3 pr-4 text-slate-700">{proc.cliente.nome}</td>
                    <td className="py-3 pr-4">
                      <Badge label={areaLabel(proc.area)} variant={areaVariant(proc.area)} />
                    </td>
                    <td className="py-3">
                      <Badge label={statusLabel(proc.status)} variant={statusVariant(proc.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
