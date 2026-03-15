import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type StatusPagamento = "PENDENTE" | "PAGO" | "ATRASADO" | "CANCELADO";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { valor, dataPrevista, dataPago, status, obs } = body;

    // Convenience: if status is PAGO and no dataPago provided, set today
    const resolvedDataPago =
      dataPago !== undefined
        ? dataPago
          ? new Date(dataPago)
          : null
        : status === "PAGO"
        ? new Date()
        : undefined;

    const pagamento = await prisma.pagamento.update({
      where: { id },
      data: {
        ...(valor !== undefined && { valor: Number(valor) }),
        ...(dataPrevista !== undefined && dataPrevista && {
          dataPrevista: new Date(dataPrevista),
        }),
        ...(resolvedDataPago !== undefined && { dataPago: resolvedDataPago }),
        ...(status !== undefined && { status: status as StatusPagamento }),
        ...(obs !== undefined && { obs }),
      },
    });

    return NextResponse.json(pagamento);
  } catch (error: any) {
    console.error("PATCH /api/pagamentos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Pagamento não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar pagamento" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.pagamento.delete({ where: { id } });
    return NextResponse.json({ message: "Pagamento excluído com sucesso" });
  } catch (error: any) {
    console.error("DELETE /api/pagamentos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Pagamento não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao excluir pagamento" },
      { status: 500 }
    );
  }
}
