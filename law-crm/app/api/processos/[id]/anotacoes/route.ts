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

    const anotacoes = await prisma.anotacao.findMany({
      where: { processoId },
      orderBy: { criadoEm: "desc" },
    });

    return NextResponse.json(anotacoes);
  } catch (error) {
    console.error("GET /api/processos/[id]/anotacoes error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar anotações" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: processoId } = await params;
    const body = await request.json();
    const { conteudo } = body;

    if (!conteudo) {
      return NextResponse.json(
        { error: "Campo 'conteudo' é obrigatório" },
        { status: 400 }
      );
    }

    const anotacao = await prisma.anotacao.create({
      data: {
        conteudo,
        processoId,
      },
    });

    return NextResponse.json(anotacao, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/processos/[id]/anotacoes error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar anotação" },
      { status: 500 }
    );
  }
}
