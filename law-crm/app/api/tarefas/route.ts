import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type Prioridade = "ALTA" | "MEDIA" | "BAIXA";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const processoId = searchParams.get("processoId");
    const concluida = searchParams.get("concluida");
    const prioridade = searchParams.get("prioridade") as Prioridade | null;

    const tarefas = await prisma.tarefa.findMany({
      where: {
        ...(processoId && { processoId }),
        ...(concluida !== null && { concluida: concluida === "true" }),
        ...(prioridade && { prioridade }),
      },
      orderBy: [{ concluida: "asc" }, { dataVencimento: "asc" }],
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
    });

    return NextResponse.json(tarefas);
  } catch (error) {
    console.error("GET /api/tarefas error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar tarefas" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { titulo, descricao, dataVencimento, concluida, prioridade, processoId } =
      body;

    if (!titulo) {
      return NextResponse.json(
        { error: "Campo 'titulo' é obrigatório" },
        { status: 400 }
      );
    }
    if (!processoId) {
      return NextResponse.json(
        { error: "Campo 'processoId' é obrigatório" },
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
    });

    return NextResponse.json(tarefa, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/tarefas error:", error);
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
