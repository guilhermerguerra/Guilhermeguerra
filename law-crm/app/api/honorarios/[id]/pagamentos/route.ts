import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type StatusPagamento = "PENDENTE" | "PAGO" | "ATRASADO" | "CANCELADO";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id: honorarioId } = await params;

    const honorarioExists = await prisma.honorario.findUnique({
      where: { id: honorarioId },
      select: { id: true },
    });
    if (!honorarioExists) {
      return NextResponse.json(
        { error: "Honorário não encontrado" },
        { status: 404 }
      );
    }

    const pagamentos = await prisma.pagamento.findMany({
      where: { honorarioId },
      orderBy: { dataPrevista: "asc" },
    });

    return NextResponse.json(pagamentos);
  } catch (error) {
    console.error("GET /api/honorarios/[id]/pagamentos error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pagamentos" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: honorarioId } = await params;
    const body = await request.json();
    const { valor, dataPrevista, dataPago, status, obs } = body;

    if (valor === undefined || valor === null) {
      return NextResponse.json(
        { error: "Campo 'valor' é obrigatório" },
        { status: 400 }
      );
    }

    const pagamento = await prisma.pagamento.create({
      data: {
        valor: Number(valor),
        dataPrevista: dataPrevista ? new Date(dataPrevista) : new Date(),
        dataPago: dataPago ? new Date(dataPago) : undefined,
        status: (status as StatusPagamento) ?? "PENDENTE",
        obs: obs ?? null,
        honorarioId,
      },
    });

    return NextResponse.json(pagamento, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/honorarios/[id]/pagamentos error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Honorário não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar pagamento" },
      { status: 500 }
    );
  }
}
