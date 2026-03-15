import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type Area = "TRABALHISTA" | "CIVEL" | "PREVIDENCIARIO";
type Status = "ATIVO" | "ARQUIVADO" | "GANHO" | "PERDIDO" | "SUSPENSO";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const clienteId = searchParams.get("clienteId");
    const area = searchParams.get("area") as Area | null;
    const status = searchParams.get("status") as Status | null;

    const processos = await prisma.processo.findMany({
      where: {
        ...(clienteId && { clienteId }),
        ...(area && { area }),
        ...(status && { status }),
      },
      orderBy: { dataAbertura: "desc" },
      include: {
        cliente: {
          select: { id: true, nome: true, cpf: true, email: true },
        },
        honorarios: {
          include: {
            pagamentos: true,
          },
        },
        prazos: {
          where: { concluido: false },
          orderBy: { dataVencimento: "asc" },
        },
        _count: {
          select: {
            tarefas: true,
            anotacoes: true,
          },
        },
      },
    });

    return NextResponse.json(processos);
  } catch (error) {
    console.error("GET /api/processos error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar processos" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      numero,
      titulo,
      area,
      status,
      descricao,
      vara,
      comarca,
      dataAbertura,
      dataEncerramento,
      clienteId,
    } = body;

    if (!titulo) {
      return NextResponse.json(
        { error: "Campo 'titulo' é obrigatório" },
        { status: 400 }
      );
    }
    if (!area) {
      return NextResponse.json(
        { error: "Campo 'area' é obrigatório" },
        { status: 400 }
      );
    }
    if (!clienteId) {
      return NextResponse.json(
        { error: "Campo 'clienteId' é obrigatório" },
        { status: 400 }
      );
    }

    const processo = await prisma.processo.create({
      data: {
        numero: numero ?? null,
        titulo,
        area: area as Area,
        status: (status as Status) ?? "ATIVO",
        descricao: descricao ?? null,
        vara: vara ?? null,
        comarca: comarca ?? null,
        dataAbertura: dataAbertura ? new Date(dataAbertura) : new Date(),
        dataEncerramento: dataEncerramento
          ? new Date(dataEncerramento)
          : null,
        clienteId,
      },
      include: {
        cliente: {
          select: { id: true, nome: true, cpf: true, email: true },
        },
      },
    });

    return NextResponse.json(processo, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/processos error:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Número de processo já cadastrado" },
        { status: 409 }
      );
    }
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar processo" },
      { status: 500 }
    );
  }
}
