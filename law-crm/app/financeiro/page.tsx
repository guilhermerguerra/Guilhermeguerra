import { prisma } from "@/lib/prisma";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DollarSign, TrendingUp, AlertTriangle, Clock } from "lucide-react";
import Badge, { pagamentoStatusLabel, pagamentoStatusVariant } from "@/components/Badge";
import FinanceiroActions from "./FinanceiroActions";

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export default async function FinanceiroPage() {
  const now = new Date();
  const mesInicio = startOfMonth(now);
  const mesFim = endOfMonth(now);

  const [pagoMes, pendenteTotal, atrasadoTotal, todosPagementos] = await Promise.all([
    prisma.pagamento.aggregate({
      where: { status: "PAGO", dataPago: { gte: mesInicio, lte: mesFim } },
      _sum: { valor: true },
    }),
    prisma.pagamento.aggregate({
      where: { status: "PENDENTE" },
      _sum: { valor: true },
    }),
    prisma.pagamento.aggregate({
      where: { status: "ATRASADO" },
      _sum: { valor: true },
    }),
    prisma.pagamento.findMany({
      include: {
        honorario: {
          include: {
            processo: { include: { cliente: true } },
          },
        },
      },
      orderBy: { dataPrevista: "asc" },
    }),
  ]);

  const pendentes = todosPagementos.filter(p => p.status === "PENDENTE" || p.status === "ATRASADO");
  const pagos = todosPagementos.filter(p => p.status === "PAGO");

  const stats = [
    {
      label: "Recebido este mês",
      value: formatMoney(pagoMes._sum.valor ?? 0),
      icon: TrendingUp,
      color: "green",
    },
    {
      label: "A Receber",
      value: formatMoney(pendenteTotal._sum.valor ?? 0),
      icon: Clock,
      color: "yellow",
    },
    {
      label: "Em Atraso",
      value: formatMoney(atrasadoTotal._sum.valor ?? 0),
      icon: AlertTriangle,
      color: "red",
    },
    {
      label: "Total Geral",
      value: formatMoney((pagoMes._sum.valor ?? 0) + (pendenteTotal._sum.valor ?? 0) + (atrasadoTotal._sum.valor ?? 0)),
      icon: DollarSign,
      color: "blue",
    },
  ];

  const colorMap: Record<string, string> = {
    green: "bg-green-50 text-green-600 border-green-100",
    yellow: "bg-yellow-50 text-yellow-600 border-yellow-100",
    red: "bg-red-50 text-red-600 border-red-100",
    blue: "bg-blue-50 text-blue-600 border-blue-100",
  };

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Financeiro</h1>
        <p className="text-slate-500 text-sm mt-1">
          {format(now, "MMMM 'de' yyyy", { locale: ptBR })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wide">{label}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${colorMap[color]}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pendentes */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-semibold text-slate-900">Pagamentos Pendentes</h2>
            <p className="text-xs text-slate-500 mt-0.5">{pendentes.length} pagamento{pendentes.length !== 1 ? "s" : ""}</p>
          </div>
          {pendentes.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">Nenhum pagamento pendente.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendentes.map(p => (
                <div key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{p.honorario.processo.cliente.nome}</p>
                    <p className="text-xs text-slate-500 truncate">{p.honorario.processo.titulo}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Venc.: {format(new Date(p.dataPrevista), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-slate-900">{formatMoney(p.valor)}</p>
                    <Badge label={pagamentoStatusLabel(p.status)} variant={pagamentoStatusVariant(p.status)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recebidos */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-semibold text-slate-900">Últimos Recebimentos</h2>
            <p className="text-xs text-slate-500 mt-0.5">{pagos.length} recebimento{pagos.length !== 1 ? "s" : ""}</p>
          </div>
          {pagos.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">Nenhum pagamento recebido ainda.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {pagos.slice().reverse().map(p => (
                <div key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{p.honorario.processo.cliente.nome}</p>
                    <p className="text-xs text-slate-500 truncate">{p.honorario.processo.titulo}</p>
                    {p.dataPago && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        Pago em: {format(new Date(p.dataPago), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-green-600">{formatMoney(p.valor)}</p>
                    <Badge label="Pago" variant="green" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mark as Atrasado button - client component */}
      <FinanceiroActions pagamentos={pendentes.map(p => ({
        id: p.id,
        status: p.status,
        dataPrevista: p.dataPrevista.toISOString(),
      }))} />
    </div>
  );
}
