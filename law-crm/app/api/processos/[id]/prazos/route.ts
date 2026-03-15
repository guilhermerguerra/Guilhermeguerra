import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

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

    const prazos = await prisma.prazo.findMany({
      where: { processoId },
      orderBy: { dataVencimento: "asc" },
    });

    return NextResponse.json(prazos);
  } catch (error) {
    console.error("GET /api/processos/[id]/prazos error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar prazos" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: processoId } = await params;
    const body = await request.json();
    const { titulo, descricao, dataVencimento, concluido } = body;

    if (!titulo) {
      return NextResponse.json(
        { error: "Campo 'titulo' é obrigatório" },
        { status: 400 }
      );
    }
    if (!dataVencimento) {
      return NextResponse.json(
        { error: "Campo 'dataVencimento' é obrigatório" },
        { status: 400 }
      );
    }

    const prazo = await prisma.prazo.create({
      data: {
        titulo,
        descricao: descricao ?? null,
        dataVencimento: new Date(dataVencimento),
        concluido: concluido ?? false,
        processoId,
      },
    });

    return NextResponse.json(prazo, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/processos/[id]/prazos error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar prazo" },
      { status: 500 }
    );
  }
}
