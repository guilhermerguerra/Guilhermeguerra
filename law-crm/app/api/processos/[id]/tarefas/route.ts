import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type Prioridade = "ALTA" | "MEDIA" | "BAIXA";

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

    const tarefas = await prisma.tarefa.findMany({
      where: { processoId },
      orderBy: [{ concluida: "asc" }, { dataVencimento: "asc" }],
    });

    return NextResponse.json(tarefas);
  } catch (error) {
    console.error("GET /api/processos/[id]/tarefas error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar tarefas" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: processoId } = await params;
    const body = await request.json();
    const { titulo, descricao, dataVencimento, concluida, prioridade } = body;

    if (!titulo) {
      return NextResponse.json(
        { error: "Campo 'titulo' é obrigatório" },
        { status: 400 }
      );
    }

    const tarefa = await prisma.tarefa.create({
      data: {
        titulo,
        descricao: descricao ?? null,
        dataVencimento: dataVencimento ? new Date(dataVencimento) : null,
        concluida: concluida ?? false,
        prioridade: (prioridade as Prioridade) ?? "MEDIA",
        processoId,
      },
    });

    return NextResponse.json(tarefa, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/processos/[id]/tarefas error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar tarefa" },
      { status: 500 }
    );
  }
}
