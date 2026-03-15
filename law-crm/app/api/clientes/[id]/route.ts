import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const cliente = await prisma.cliente.findUnique({
      where: { id },
      include: {
        processos: {
          orderBy: { dataAbertura: "desc" },
          include: {
            _count: {
              select: { prazos: true, tarefas: true, honorarios: true },
            },
          },
        },
      },
    });

    if (!cliente) {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(cliente);
  } catch (error) {
    console.error("GET /api/clientes/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar cliente" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { nome, cpf, email, telefone, endereco, cidade, estado, cep, obs } =
      body;

    const cliente = await prisma.cliente.update({
      where: { id },
      data: {
        ...(nome !== undefined && { nome }),
        ...(cpf !== undefined && { cpf }),
        ...(email !== undefined && { email }),
        ...(telefone !== undefined && { telefone }),
        ...(endereco !== undefined && { endereco }),
        ...(cidade !== undefined && { cidade }),
        ...(estado !== undefined && { estado }),
        ...(cep !== undefined && { cep }),
        ...(obs !== undefined && { obs }),
      },
    });

    return NextResponse.json(cliente);
  } catch (error: any) {
    console.error("PATCH /api/clientes/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "CPF já cadastrado" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar cliente" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.cliente.delete({ where: { id } });
    return NextResponse.json({ message: "Cliente excluído com sucesso" });
  } catch (error: any) {
    console.error("DELETE /api/clientes/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao excluir cliente" },
      { status: 500 }
    );
  }
}
