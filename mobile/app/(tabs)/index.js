import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarIniciais } from '../../src/components/AvatarIniciais';
import { BotaoCamera, ESPACO_PARA_O_BOTAO } from '../../src/components/BotaoCamera';
import { CampoBusca } from '../../src/components/CampoBusca';
import { CartaoComprovante } from '../../src/components/CartaoComprovante';
import { CartaoResumoMes } from '../../src/components/CartaoResumoMes';
import { Carregando } from '../../src/components/Carregando';
import { ChipFiltro } from '../../src/components/ChipFiltro';
import { ErroConexao } from '../../src/components/ErroConexao';
import { ListaVazia } from '../../src/components/ListaVazia';
import { useAuth } from '../../src/context/AuthContext';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';
import { useDebounce } from '../../src/hooks/useDebounce';
import { cores } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import { mensagemDeErro } from '../../src/utils/erros';
import {
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
  resumoValido,
} from '../../src/utils/resumoApi';

const LIMITE_POR_PAGINA = 20;
const ESPERA_BUSCA_MS = 400;
const TAMANHO_MAXIMO_BUSCA = 100;

export function listaDeComprovantesValida(dados) {
  return Array.isArray(dados);
}

// Extraído para ficar testável isoladamente: omite categoriaId quando "Todas"
// está selecionado e busca quando vazia, pois a API retorna 400 nesses casos.
export function montarParametrosListagem({ pagina, categoriaId, busca }) {
  const parametros = { pagina, limite: LIMITE_POR_PAGINA };

  if (categoriaId) {
    parametros.categoriaId = categoriaId;
  }

  const buscaTratada = (busca || '').trim();
  if (buscaTratada) {
    parametros.busca = buscaTratada;
  }

  return parametros;
}

export default function Comprovantes() {
  const { usuario } = useAuth();
  const insets = useSafeAreaInsets();

  const [busca, setBusca] = useState('');
  const buscaComEspera = useDebounce(busca, ESPERA_BUSCA_MS);
  const buscaAplicada = buscaComEspera.trim();

  const [categorias, setCategorias] = useState([]);
  const [categoriaId, setCategoriaId] = useState(null);

  const [comprovantes, setComprovantes] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [temMais, setTemMais] = useState(true);
  const [carregandoInicial, setCarregandoInicial] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const [erroTela, setErroTela] = useState(null);
  const [erroRodape, setErroRodape] = useState(null);

  const [resumo, setResumo] = useState(null);
  const [resumoCarregando, setResumoCarregando] = useState(true);
  const [resumoErro, setResumoErro] = useState(null);

  // Guardam os filtros atuais fora do fechamento de carregarPagina, para que
  // essa função mantenha identidade estável (necessário para o useFocusEffect
  // não recarregar a cada troca de filtro, só ao focar a aba de novo).
  const filtrosAtuaisRef = useRef({ categoriaId: null, busca: '' });
  filtrosAtuaisRef.current = { categoriaId, busca: buscaAplicada };

  // Diz ao catch de carregarPagina se já há itens na tela, para decidir entre
  // erro de tela cheia (lista vazia ou filtro recém-trocado) e aviso discreto
  // no rodapé (lista já populada, ex.: falha ao carregar mais ou num refresh).
  const temItensRef = useRef(false);
  temItensRef.current = comprovantes.length > 0;

  // Mesma razão do filtrosAtuaisRef: permite reler "categorias ainda vazias"
  // dentro de callbacks estáveis (useFocusEffect, aoAtualizar) sem quebrar a
  // identidade dessas funções a cada carregamento de categorias.
  const categoriasVaziasRef = useRef(true);
  categoriasVaziasRef.current = categorias.length === 0;

  // Descarta respostas de requisições antigas (filtro/busca trocado enquanto
  // uma chamada anterior ainda estava no ar).
  const idRequisicaoRef = useRef(0);
  const resumoIdRef = useRef(0);
  const primeiroFocoRef = useRef(true);
  const ultimaTentativaRef = useRef({ paginaAlvo: 1, reiniciar: true, limparAntes: true });

  const categoriasPorId = useMemo(
    () => Object.fromEntries(categorias.map((categoria) => [categoria.id, categoria.nome])),
    [categorias]
  );

  const carregarCategorias = useCallback(async () => {
    try {
      const resposta = await categoriaService.listar();
      setCategorias(Array.isArray(resposta.data) ? resposta.data : []);
    } catch {
      // Filtro degrada para "Todas"; não bloqueia a lista de comprovantes.
    }
  }, []);

  const carregarResumo = useCallback(async () => {
    resumoIdRef.current += 1;
    const idRequisicao = resumoIdRef.current;
    setResumoCarregando(true);
    setResumoErro(null);

    try {
      const resposta = await comprovanteService.resumo();
      if (idRequisicao !== resumoIdRef.current) return;

      const dados = resposta.data?.data;
      if (!resumoValido(dados)) {
        throw new RespostaFormatoInvalidoError();
      }

      setResumo(dados);
    } catch (erro) {
      if (idRequisicao !== resumoIdRef.current) return;
      setResumoErro(
        erro instanceof RespostaFormatoInvalidoError
          ? MENSAGEM_FORMATO_INVALIDO
          : mensagemDeErro(erro)
      );
    } finally {
      if (idRequisicao === resumoIdRef.current) setResumoCarregando(false);
    }
  }, []);

  const carregarPagina = useCallback(async (paginaAlvo, { reiniciar = false, limparAntes = false } = {}) => {
    if (reiniciar) idRequisicaoRef.current += 1;
    const idRequisicao = idRequisicaoRef.current;
    ultimaTentativaRef.current = { paginaAlvo, reiniciar, limparAntes };

    if (reiniciar) {
      setCarregandoInicial(true);
      setErroTela(null);
      // Troca de filtro/busca (e a carga inicial): limpa a lista antes de
      // buscar, para nunca mostrar itens do filtro anterior com o novo
      // filtro já marcado (critério 5). Refresh e foco da aba não limpam.
      if (limparAntes) setComprovantes([]);
    } else {
      setCarregandoMais(true);
    }

    try {
      const parametros = montarParametrosListagem({
        pagina: paginaAlvo,
        ...filtrosAtuaisRef.current,
      });
      const resposta = await comprovanteService.listar(parametros);
      if (idRequisicao !== idRequisicaoRef.current) return;

      const itens = resposta.data?.data;
      if (!listaDeComprovantesValida(itens)) {
        throw new RespostaFormatoInvalidoError();
      }

      setComprovantes((atuais) => (reiniciar ? itens : [...atuais, ...itens]));
      setTemMais(itens.length === LIMITE_POR_PAGINA);
      setPagina(paginaAlvo);
      setErroTela(null);
      setErroRodape(null);
    } catch (erro) {
      if (idRequisicao !== idRequisicaoRef.current) return;

      const mensagem = erro instanceof RespostaFormatoInvalidoError
        ? MENSAGEM_FORMATO_INVALIDO
        : mensagemDeErro(erro);

      // Vai para o erro de tela cheia quando a lista foi limpa (troca de
      // filtro/busca ou carga inicial) ou quando não há nada já exibido.
      // Com itens na tela (carregar mais, refresh ou foco da aba), mantém a
      // lista e avisa só no rodapé.
      if (limparAntes || !temItensRef.current) {
        setErroTela(mensagem);
        setErroRodape(null);
      } else {
        setErroTela(null);
        setErroRodape(mensagem);
      }
    } finally {
      if (idRequisicao === idRequisicaoRef.current) {
        setCarregandoInicial(false);
        setCarregandoMais(false);
        setAtualizando(false);
      }
    }
  }, []);

  useEffect(() => { carregarCategorias(); }, [carregarCategorias]);
  useEffect(() => { carregarResumo(); }, [carregarResumo]);

  // Filtro ou busca mudou: reinicia a paginação, limpando a lista antes de
  // buscar (critério 5; trata como primeira carga).
  useEffect(() => {
    carregarPagina(1, { reiniciar: true, limparAntes: true });
  }, [categoriaId, buscaAplicada, carregarPagina]);

  // Recarrega ao voltar para a aba, após criar/editar/excluir um comprovante
  // (critério 6). Ignora o foco inicial, já tratado pelo efeito acima. Não
  // limpa a lista (critério 5: foco mantém a lista exibida até a resposta).
  useFocusEffect(
    useCallback(() => {
      if (primeiroFocoRef.current) {
        primeiroFocoRef.current = false;
        return;
      }
      // Tenta recarregar categorias só se o mapa ainda estiver vazio, para
      // não refazer a chamada a cada foco quando ela já teve sucesso.
      if (categoriasVaziasRef.current) carregarCategorias();
      carregarResumo();
      carregarPagina(1, { reiniciar: true });
    }, [carregarPagina, carregarResumo, carregarCategorias])
  );

  const carregarMais = useCallback(() => {
    if (carregandoInicial || carregandoMais || atualizando || erroTela || !temMais) return;
    carregarPagina(pagina + 1);
  }, [carregarPagina, pagina, temMais, carregandoInicial, carregandoMais, atualizando, erroTela]);

  const tentarDeNovoRodape = useCallback(() => {
    const { paginaAlvo, reiniciar, limparAntes } = ultimaTentativaRef.current;
    carregarPagina(paginaAlvo, { reiniciar, limparAntes });
  }, [carregarPagina]);

  const tentarDeNovoTela = useCallback(() => {
    carregarPagina(1, { reiniciar: true, limparAntes: true });
  }, [carregarPagina]);

  const aoAtualizar = useCallback(() => {
    setAtualizando(true);
    // Mesma regra do foco: só tenta categorias de novo se ainda não tiver
    // conseguido carregá-las (critério 6).
    if (categoriasVaziasRef.current) carregarCategorias();
    carregarResumo();
    carregarPagina(1, { reiniciar: true });
  }, [carregarCategorias, carregarResumo, carregarPagina]);

  const renderItem = useCallback(({ item }) => (
    <CartaoComprovante
      item={item}
      nomeCategoria={categoriasPorId[item.categoriaId]}
      aoAbrir={() => router.push(`/comprovante/${item.id}`)}
    />
  ), [categoriasPorId]);

  const cabecalho = (
    <View>
      <View
        style={{
          backgroundColor: cores.primaria,
          paddingTop: Math.max(36, insets.top + 8),
          paddingHorizontal: 24,
          paddingBottom: 20,
        }}
      >
        {/* Ao puxar a lista para baixo (iOS), o azul continua acima do topo, junto da hora do
            celular, em vez de aparecer o fundo cinza e o cabeçalho "descolar". */}
        <View
          testID="azul-acima-do-topo"
          pointerEvents="none"
          style={{ position: 'absolute', top: -1000, left: 0, right: 0, height: 1000, backgroundColor: cores.primaria }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoSobrePrimaria }}>
              Olá,
            </Text>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={{ fontFamily: fontes.titulo, fontSize: 24, lineHeight: 33, color: '#FFFFFF' }}
            >
              {usuario?.nome || 'Seus comprovantes'}
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate('/perfil')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Abrir meu perfil"
            accessibilityHint="Vai para a aba Perfil"
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            <AvatarIniciais nome={usuario?.nome} tamanho={44} />
          </Pressable>
        </View>

        <CartaoResumoMes
          resumo={resumo}
          carregando={resumoCarregando}
          erro={resumoErro}
          aoTentarDeNovo={carregarResumo}
          aoAbrir={() => router.push('/resumo')}
        />

        <View style={{ marginTop: 16 }}>
          <CampoBusca valor={busca} aoMudar={setBusca} maxLength={TAMANHO_MAXIMO_BUSCA} />
        </View>
      </View>

      <View style={{ backgroundColor: '#FFFFFF', paddingVertical: 12, marginBottom: 16 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        >
          <ChipFiltro
            titulo="Todos"
            selecionado={!categoriaId}
            onPress={() => setCategoriaId(null)}
            dica="Mostra todos os comprovantes"
          />
          {categorias.map((categoria) => (
            <ChipFiltro
              key={categoria.id}
              titulo={categoria.nome}
              selecionado={categoriaId === categoria.id}
              onPress={() => setCategoriaId(categoria.id)}
              dica="Mostra só os comprovantes desta categoria"
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );

  const filtrando = Boolean(buscaAplicada || categoriaId);
  const listaVazia = (
    <ListaVazia
      filtrando={filtrando}
      aoAdicionar={() => router.push('/captura')}
      aoLimparFiltros={() => {
        setBusca('');
        setCategoriaId(null);
      }}
    />
  );

  // Carregando e erro aparecem no lugar dos itens, sem desmontar a FlatList:
  // assim o campo de busca e os chips (no cabeçalho) continuam na tela, com o
  // foco e a rolagem preservados, e dá para trocar o filtro depois de um erro.
  // No pull to refresh o próprio RefreshControl já indica o carregamento.
  let conteudoSemItens = listaVazia;
  if (carregandoInicial) {
    conteudoSemItens = atualizando ? null : <Carregando />;
  } else if (erroTela) {
    conteudoSemItens = <ErroConexao tentarNovamente={tentarDeNovoTela} mensagem={erroTela} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      <StatusBar style="light" />
      <FlatList
        testID="lista-de-comprovantes"
        data={comprovantes}
        contentContainerStyle={{ paddingBottom: ESPACO_PARA_O_BOTAO }}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={cabecalho}
        ListEmptyComponent={conteudoSemItens}
        ListFooterComponent={
          carregandoMais ? (
            <Carregando />
          ) : erroRodape ? (
            <Pressable
              onPress={tentarDeNovoRodape}
              accessibilityRole="button"
              accessibilityLabel={`${erroRodape} Tocar para tentar de novo.`}
              style={{ padding: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontFamily: fontes.textoMedio, fontSize: 14, color: cores.erro, textAlign: 'center' }}>
                {erroRodape} Tocar para tentar de novo.
              </Text>
            </Pressable>
          ) : null
        }
        onEndReached={carregarMais}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        // A busca fica no topo da lista: arrastar a lista fecha o teclado, que senão cobriria
        // os últimos itens.
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={aoAtualizar} tintColor="#FFFFFF" colors={[cores.primaria]} progressViewOffset={0} />
        }
      />

      <BotaoCamera onPress={() => router.push('/captura')} />
    </View>
  );
}
