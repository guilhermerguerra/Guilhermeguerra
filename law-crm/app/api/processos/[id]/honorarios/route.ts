import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type TipoHonorario = "INICIAL" | "EXITO" | "MENSALIDADE";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id: processoId } = await params;

    const processoExists = await prisma.processo.findUnique({
      where: { id: processoId },
      select: { id: true },
    });
    if (!processoExists) {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }

    const honorarios = await prisma.honorario.findMany({
      where: { processoId },
      include: {
        pagamentos: {
          orderBy: { dataPrevista: "asc" },
        },
      },
    });

    return NextResponse.json(honorarios);
  } catch (error) {
    console.error("GET /api/processos/[id]/honorarios error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar honorários" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: processoId } = await params;
    const body = await request.json();
    const {
      tipo,
      descricao,
      valorTotal,
      parcelas,
      percentualExito,
      valorExito,
    } = body;

    if (!tipo) {
      return NextResponse.json(
        { error: "Campo 'tipo' é obrigatório" },
        { status: 400 }
      );
    }

    const honorario = await prisma.honorario.create({
      data: {
        tipo: tipo as TipoHonorario,
        descricao: descricao ?? null,
        valorTotal: valorTotal ?? null,
        parcelas: parcelas ?? null,
        percentualExito: percentualExito ?? null,
        valorExito: valorExito ?? null,
        processoId,
      },
      include: {
        pagamentos: true,
      },
    });

    return NextResponse.json(honorario, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/processos/[id]/honorarios error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar honorário" },
      { status: 500 }
    );
  }
}
