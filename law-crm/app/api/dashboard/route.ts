import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      totalProcessosAtivos,
      totalClientes,
      prazosUrgentes,
      tarefasPendentes,
      receitaMesResult,
      aReceberResult,
      processosAtrasadosResult,
      processoPorArea,
    ] = await Promise.all([
      // Total processos com status ATIVO
      prisma.processo.count({
        where: { status: "ATIVO" },
      }),

      // Total clientes
      prisma.cliente.count(),

      // Prazos nos próximos 7 dias que ainda não foram concluídos
      prisma.prazo.findMany({
        where: {
          concluido: false,
          dataVencimento: {
            gte: now,
            lte: in7Days,
          },
        },
        orderBy: { dataVencimento: "asc" },
        include: {
          processo: {
            select: {
              id: true,
              titulo: true,
              numero: true,
              cliente: {
                select: { id: true, nome: true },
              },
            },
          },
        },
      }),

      // Tarefas pendentes (não concluídas)
      prisma.tarefa.count({
        where: { concluida: false },
      }),

      // Soma dos pagamentos PAGO no mês atual
      prisma.pagamento.aggregate({
        where: {
          status: "PAGO",
          dataPago: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
        _sum: { valor: true },
      }),

      // Soma dos pagamentos PENDENTE (a receber)
      prisma.pagamento.aggregate({
        where: { status: "PENDENTE" },
        _sum: { valor: true },
      }),

      // Contagem de pagamentos ATRASADO
      prisma.pagamento.count({
        where: { status: "ATRASADO" },
      }),

      // Contagem de processos por área
      prisma.processo.groupBy({
        by: ["area"],
        _count: { id: true },
      }),
    ]);

    const processoPorAreaMap = processoPorArea.reduce<Record<string, number>>(
      (acc: Record<string, number>, item: { area: string; _count: { id: number } }) => {
        acc[item.area] = item._count.id;
        return acc;
      },
      {}
    );

    return NextResponse.json({
      totalProcessosAtivos,
      totalClientes,
      prazosUrgentes,
      tarefasPendentes,
      receitaMes: receitaMesResult._sum.valor ?? 0,
      aReceber: aReceberResult._sum.valor ?? 0,
      processosAtrasados: processosAtrasadosResult,
      processoPorArea: processoPorAreaMap,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar estatísticas do dashboard" },
      { status: 500 }
    );
  }
}
