import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CabecalhoTela } from '../src/components/CabecalhoTela';
import { CartaoMetrica } from '../src/components/CartaoMetrica';
import { ErroConexao } from '../src/components/ErroConexao';
import { EsqueletoDoResumo } from '../src/components/EsqueletoDoResumo';
import { GastosPorCategoria } from '../src/components/GastosPorCategoria';
import { ResumoSemGastos } from '../src/components/ResumoSemGastos';
import { SeletorDeMes } from '../src/components/SeletorDeMes';
import { comprovanteService } from '../src/services/comprovanteService';
import { cores, espacamentos } from '../src/theme';
import { mensagemDeErro } from '../src/utils/erros';
import { formatarMoeda } from '../src/utils/formatacao';
import { mesAnterior, mesPosterior } from '../src/utils/mes';
import {
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
  resumoValido,
} from '../src/utils/resumoApi';

export default function Resumo() {
  const insets = useSafeAreaInsets();

  // Mês mostrado no seletor, já atualizado ao navegar (antes da resposta
  // chegar) para o título nunca ficar "atrasado" em relação ao clique.
  const [mesExibido, setMesExibido] = useState(null);
  const [mesAtual, setMesAtual] = useState(null);
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  // Descarta respostas de requisições antigas ao trocar de mês rapidamente.
  const idRequisicaoRef = useRef(0);
  const mesAtualRef = useRef(null);
  // Mês (ou undefined, na primeira carga) pedido na última tentativa, para o
  // "tentar de novo" repetir exatamente o mês que falhou.
  const mesAlvoRef = useRef(undefined);

  // `silencioso` (puxar para atualizar): mantém os números na tela em vez de trocá-los
  // pelo esqueleto de carregamento.
  const carregar = useCallback(async (mes, { silencioso = false } = {}) => {
    idRequisicaoRef.current += 1;
    const idRequisicao = idRequisicaoRef.current;
    mesAlvoRef.current = mes;
    if (silencioso) setAtualizando(true);
    else setCarregando(true);
    setErro(null);
    if (mes) setMesExibido(mes);

    try {
      // Primeira carga: sem parâmetro "mes", para a API definir o mês atual
      // (evita calcular o mês pelo relógio do aparelho).
      const resposta = await comprovanteService.resumo(mes ? { mes } : undefined);
      if (idRequisicao !== idRequisicaoRef.current) return;

      const dados = resposta.data?.data;
      if (!resumoValido(dados)) {
        throw new RespostaFormatoInvalidoError();
      }

      if (!mesAtualRef.current) {
        mesAtualRef.current = dados.mes;
        setMesAtual(dados.mes);
      }

      setMesExibido(dados.mes);
      setResumo(dados);
    } catch (erroCapturado) {
      if (idRequisicao !== idRequisicaoRef.current) return;
      setErro(
        erroCapturado instanceof RespostaFormatoInvalidoError
          ? MENSAGEM_FORMATO_INVALIDO
          : mensagemDeErro(erroCapturado)
      );
    } finally {
      if (idRequisicao === idRequisicaoRef.current) {
        setCarregando(false);
        setAtualizando(false);
      }
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const irParaMesAnterior = useCallback(() => {
    carregar(mesAnterior(mesExibido));
  }, [carregar, mesExibido]);

  const irParaMesPosterior = useCallback(() => {
    carregar(mesPosterior(mesExibido));
  }, [carregar, mesExibido]);

  const irParaMesAtual = useCallback(() => {
    carregar(mesAtualRef.current);
  }, [carregar]);

  const tentarDeNovo = useCallback(() => {
    carregar(mesAlvoRef.current);
  }, [carregar]);

  const puxarParaAtualizar = useCallback(() => {
    carregar(mesAlvoRef.current, { silencioso: true });
  }, [carregar]);

  const temMes = Boolean(mesExibido);
  const noMesAtual = temMes && mesExibido === mesAtual;
  const temGastos = Boolean(resumo && resumo.quantidade > 0);
  const ocupado = carregando || atualizando;

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      <CabecalhoTela titulo="Resumo do Mês">
        <SeletorDeMes
          mes={mesExibido}
          anteriorDesabilitado={!temMes || ocupado}
          posteriorDesabilitado={!temMes || ocupado || noMesAtual}
          foraDoMesAtual={temMes && Boolean(mesAtual) && !noMesAtual}
          onAnterior={irParaMesAnterior}
          onPosterior={irParaMesPosterior}
          onMesAtual={irParaMesAtual}
        />
      </CabecalhoTela>

      <ScrollView
        testID="rolagem-do-resumo"
        contentContainerStyle={{ padding: espacamentos.xl, paddingBottom: espacamentos.xl + insets.bottom }}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={puxarParaAtualizar} tintColor={cores.primaria} />}
      >
        {erro ? (
          <ErroConexao tentarNovamente={tentarDeNovo} mensagem={erro} />
        ) : carregando ? (
          <EsqueletoDoResumo />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: espacamentos.md }}>
              <CartaoMetrica
                rotulo="Total gasto"
                icone="wallet-outline"
                valor={formatarMoeda(resumo?.total ?? 0)}
                estilo={{ flex: 1 }}
              />
              <CartaoMetrica
                rotulo="Comprovantes"
                icone="receipt-outline"
                valor={String(resumo?.quantidade ?? 0)}
                estilo={{ flex: 1 }}
              />
            </View>

            {temGastos ? (
              <GastosPorCategoria categorias={resumo.porCategoria} total={resumo.total} />
            ) : (
              <ResumoSemGastos
                mes={mesExibido}
                noMesAtual={noMesAtual}
                aoAdicionar={() => router.push('/captura')}
              />
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
