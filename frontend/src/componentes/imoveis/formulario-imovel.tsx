"use client";

import { useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { buscarCep, localizarEndereco, type Imovel, type ImovelEntrada, type Localizacao, type TipoImovel } from "@/api";
import { SeletorDeLocalizacao } from "@/componentes/mapa";
import { Botao, BotaoLink } from "@/componentes/ui/botao";
import { AreaDeTexto, Campo, Entrada, Selecao } from "@/componentes/ui/campo";
import { Alerta } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { ROTULO_TIPO_IMOVEL, mascaraCep } from "@/lib/formatar";
import { aplicarErrosDoBackend, comMascara, vazioParaNulo } from "@/lib/formularios";

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

const esquema = z.object({
  apelido: z.string().trim().min(1, "Dê um nome para reconhecer o imóvel").max(100),
  tipo: z.enum(Object.keys(ROTULO_TIPO_IMOVEL) as [TipoImovel, ...TipoImovel[]], { message: "Escolha o tipo" }),
  valorAluguel: z
    .string()
    .trim()
    .refine((valor) => valor === "" || (!Number.isNaN(Number(valor.replace(",", "."))) && Number(valor.replace(",", ".")) >= 0), "Informe um valor válido"),
  endereco: z.object({
    cep: z.string().regex(/^\d{5}-\d{3}$/, "CEP no formato 00000-000"),
    logradouro: z.string().trim().min(1, "Informe a rua").max(200),
    numero: z.string().trim().min(1, "Informe o número").max(20),
    complemento: z.string().max(100),
    bairro: z.string().trim().min(1, "Informe o bairro").max(100),
    cidade: z.string().trim().min(1, "Informe a cidade").max(100),
    uf: z.string().length(2, "Escolha o estado"),
  }),
  observacoes: z.string().max(1000),
});

type Dados = z.infer<typeof esquema>;

function valoresIniciais(imovel?: Imovel): Dados {
  return {
    apelido: imovel?.apelido ?? "",
    tipo: imovel?.tipo ?? ("" as TipoImovel),
    valorAluguel: imovel?.valorAluguel != null ? String(imovel.valorAluguel).replace(".", ",") : "",
    endereco: {
      cep: imovel?.endereco.cep ?? "",
      logradouro: imovel?.endereco.logradouro ?? "",
      numero: imovel?.endereco.numero ?? "",
      complemento: imovel?.endereco.complemento ?? "",
      bairro: imovel?.endereco.bairro ?? "",
      cidade: imovel?.endereco.cidade ?? "",
      uf: imovel?.endereco.uf ?? "",
    },
    observacoes: imovel?.observacoes ?? "",
  };
}

type Props = {
  imovel?: Imovel;
  rotuloSalvar: string;
  urlCancelar: string;
  onSalvar: (dados: ImovelEntrada) => Promise<unknown>;
};

type SituacaoCep = "buscando" | "nao-encontrado" | null;
type SituacaoMapa = "buscando" | "nao-encontrado" | null;

/** Espera no máximo alguns segundos por um serviço externo. */
function comLimiteDeTempo(milissegundos: number) {
  const controle = new AbortController();
  setTimeout(() => controle.abort(), milissegundos);
  return controle.signal;
}

export function FormularioImovel({ imovel, rotuloSalvar, urlCancelar, onSalvar }: Props) {
  const [erroGeral, setErroGeral] = useState<string>();
  const [localizacao, setLocalizacao] = useState<Localizacao | null>(imovel?.localizacao ?? null);
  const [situacaoCep, setSituacaoCep] = useState<SituacaoCep>(null);
  const [situacaoMapa, setSituacaoMapa] = useState<SituacaoMapa>(null);
  const ultimoCepBuscado = useRef(imovel?.endereco.cep ?? "");

  const formulario = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: valoresIniciais(imovel) });
  const { register, formState, setValue, getValues } = formulario;
  const erros = formState.errors;

  /** Com o CEP completo, preenche rua, bairro, cidade e UF (o número fica com a pessoa). */
  async function preencherPeloCep(cep: string) {
    if (cep.length !== 9 || cep === ultimoCepBuscado.current) return;
    ultimoCepBuscado.current = cep;
    setSituacaoCep("buscando");
    const endereco = await buscarCep(cep, comLimiteDeTempo(5000));
    if (!endereco) {
      setSituacaoCep("nao-encontrado");
      return;
    }
    setSituacaoCep(null);
    const opcoes = { shouldValidate: true, shouldDirty: true };
    if (endereco.logradouro) setValue("endereco.logradouro", endereco.logradouro, opcoes);
    if (endereco.bairro) setValue("endereco.bairro", endereco.bairro, opcoes);
    setValue("endereco.cidade", endereco.cidade, opcoes);
    setValue("endereco.uf", endereco.uf, opcoes);
  }

  async function localizarPeloEndereco() {
    const endereco = getValues("endereco");
    if (!endereco.cidade || !endereco.uf) {
      setSituacaoMapa("nao-encontrado");
      return;
    }
    setSituacaoMapa("buscando");
    const encontrada = await localizarEndereco(endereco, comLimiteDeTempo(8000));
    setSituacaoMapa(encontrada ? null : "nao-encontrado");
    if (encontrada) setLocalizacao(encontrada);
  }

  const registroCep = comMascara(register("endereco.cep"), mascaraCep);

  const salvar = formulario.handleSubmit(async (dados) => {
    setErroGeral(undefined);
    // Sem pino marcado, tenta achar pelo endereço antes de salvar. Se não achar, salva sem.
    const posicao = localizacao ?? (await localizarEndereco(dados.endereco, comLimiteDeTempo(5000)));
    try {
      await onSalvar({
        apelido: dados.apelido.trim(),
        tipo: dados.tipo,
        valorAluguel: dados.valorAluguel ? Number(dados.valorAluguel.replace(",", ".")) : null,
        endereco: { ...dados.endereco, complemento: vazioParaNulo(dados.endereco.complemento) },
        observacoes: vazioParaNulo(dados.observacoes),
        localizacao: posicao,
      });
    } catch (erro) {
      setErroGeral(aplicarErrosDoBackend(erro, formulario.setError));
    }
  });

  return (
    <form onSubmit={salvar} noValidate className="space-y-6">
      {erroGeral && <Alerta>{erroGeral}</Alerta>}

      <Secao titulo="Identificação">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo rotulo="Nome do imóvel" erro={erros.apelido?.message} dica="Ex.: Apto 302 Centro" className="sm:col-span-2">
            {(a11y) => <Entrada {...a11y} {...register("apelido")} />}
          </Campo>
          <Campo rotulo="Tipo" erro={erros.tipo?.message}>
            {(a11y) => (
              <Selecao {...a11y} {...register("tipo")}>
                <option value="">Selecione</option>
                {Object.entries(ROTULO_TIPO_IMOVEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Aluguel (R$)" erro={erros.valorAluguel?.message} opcional>
            {(a11y) => <Entrada {...a11y} inputMode="decimal" placeholder="0,00" className="numeros" {...register("valorAluguel")} />}
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Endereço">
        <div className="grid gap-5 sm:grid-cols-6">
          <Campo
            rotulo="CEP"
            erro={erros.endereco?.cep?.message ?? (situacaoCep === "nao-encontrado" ? "CEP não encontrado. Preencha o endereço." : undefined)}
            dica={situacaoCep === "buscando" ? "Buscando endereço…" : "Preenche o endereço sozinho."}
            className="sm:col-span-2"
          >
            {(a11y) => (
              <Entrada
                {...a11y}
                inputMode="numeric"
                placeholder="00000-000"
                {...registroCep}
                onChange={(evento) => {
                  registroCep.onChange(evento);
                  void preencherPeloCep(evento.target.value);
                }}
              />
            )}
          </Campo>
          <Campo rotulo="Rua" erro={erros.endereco?.logradouro?.message} className="sm:col-span-4">
            {(a11y) => <Entrada {...a11y} autoComplete="address-line1" {...register("endereco.logradouro")} />}
          </Campo>
          <Campo rotulo="Número" erro={erros.endereco?.numero?.message} className="sm:col-span-2">
            {(a11y) => <Entrada {...a11y} {...register("endereco.numero")} />}
          </Campo>
          <Campo rotulo="Complemento" erro={erros.endereco?.complemento?.message} opcional className="sm:col-span-4">
            {(a11y) => <Entrada {...a11y} placeholder="Apto, bloco, sala" {...register("endereco.complemento")} />}
          </Campo>
          <Campo rotulo="Bairro" erro={erros.endereco?.bairro?.message} className="sm:col-span-2">
            {(a11y) => <Entrada {...a11y} {...register("endereco.bairro")} />}
          </Campo>
          <Campo rotulo="Cidade" erro={erros.endereco?.cidade?.message} className="sm:col-span-3">
            {(a11y) => <Entrada {...a11y} {...register("endereco.cidade")} />}
          </Campo>
          <Campo rotulo="UF" erro={erros.endereco?.uf?.message} className="sm:col-span-1">
            {(a11y) => (
              <Selecao {...a11y} {...register("endereco.uf")}>
                <option value="">—</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
        </div>
      </Secao>

      <Secao
        titulo="Localização no mapa"
        acoes={
          <Botao variante="fantasma" tamanho="pequeno" onClick={localizarPeloEndereco} carregando={situacaoMapa === "buscando"}>
            <Search aria-hidden className="size-4" />
            Localizar pelo endereço
          </Botao>
        }
        semEspaco
      >
        <div className="h-72 overflow-hidden border-b border-linha">
          <SeletorDeLocalizacao valor={localizacao} aoMudar={setLocalizacao} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13px]">
          {situacaoMapa === "nao-encontrado" ? (
            <p className="text-amber-800">Endereço não encontrado no mapa. Clique no mapa para marcar o local.</p>
          ) : localizacao ? (
            <p className="flex items-center gap-1.5 text-tinta-suave">
              <MapPin aria-hidden className="size-4 text-potenza-600" />
              Arraste o marcador ou clique no mapa para ajustar.
            </p>
          ) : (
            <p className="text-tinta-suave">
              Sem marcação. Ao salvar, o local é procurado pelo endereço; você também pode clicar no mapa.
            </p>
          )}
          {localizacao && (
            <button type="button" onClick={() => setLocalizacao(null)} className="font-semibold text-tinta-suave hover:text-red-700">
              Remover marcação
            </button>
          )}
        </div>
      </Secao>

      <Secao titulo="Observações">
        <Campo rotulo="Anotações sobre o imóvel" erro={erros.observacoes?.message} opcional>
          {(a11y) => <AreaDeTexto {...a11y} {...register("observacoes")} />}
        </Campo>
      </Secao>

      <div className="flex justify-end gap-2">
        <BotaoLink href={urlCancelar} variante="secundario">
          Cancelar
        </BotaoLink>
        <Botao type="submit" carregando={formState.isSubmitting}>
          {rotuloSalvar}
        </Botao>
      </div>
    </form>
  );
}
