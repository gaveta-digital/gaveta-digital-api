import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Botao } from '../../src/components/Botao';
import { CabecalhoTela } from '../../src/components/CabecalhoTela';
import { Carregando } from '../../src/components/Carregando';
import { ErroConexao } from '../../src/components/ErroConexao';
import { FormComprovante } from '../../src/components/FormComprovante';
import { Mensagem } from '../../src/components/Mensagem';
import { ModalConfirmacao } from '../../src/components/ModalConfirmacao';
import { useAuth } from '../../src/context/AuthContext';
import { useAviso } from '../../src/context/AvisoContext';
import { useFormComprovante } from '../../src/hooks/useFormComprovante';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';
import { cores, espacamentos, raios, sombras } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import { campoDaMensagemDeComprovante, hojeEmFortaleza } from '../../src/utils/comprovante';
import {
  extrairCategorias,
  extrairComprovante,
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
} from '../../src/utils/comprovanteApi';
import { mensagemDeErro } from '../../src/utils/erros';
import { formatarData, formatarMoeda } from '../../src/utils/formatacao';

// ─── Visualizador de imagem em tela cheia ────────────────────────────────────

function VisualizadorImagem({ uri, cabecalhos, visivel, aoFechar }) {
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={aoFechar}
      statusBarTranslucent
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' }}>
        <Pressable
          onPress={aoFechar}
          accessibilityRole="button"
          accessibilityLabel="Fechar imagem"
          hitSlop={12}
          style={{
            position: 'absolute',
            top: 52,
            right: 20,
            zIndex: 10,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.15)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </Pressable>
        <Image
          source={{ uri, headers: cabecalhos }}
          style={{ flex: 1 }}
          contentFit="contain"
          transition={200}
          accessibilityLabel="Imagem do comprovante em tela cheia"
        />
      </View>
    </Modal>
  );
}

function FotoComprovante({ uri, cabecalhos, altura, aoAmpliar }) {
  const [falhou, setFalhou] = useState(false);

  return (
    <Pressable
      onPress={falhou ? undefined : aoAmpliar}
      disabled={falhou}
      accessibilityRole="button"
      accessibilityLabel="Ampliar foto do comprovante"
      style={({ pressed }) => ({
        width: '100%',
        height: altura,
        borderRadius: raios.cartao,
        overflow: 'hidden',
        opacity: pressed && !falhou ? 0.9 : 1,
        backgroundColor: cores.borda,
        ...sombras.destaque,
      })}
    >
      {falhou ? (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
          accessibilityLabel="Foto do comprovante indisponível"
        >
          <Ionicons name="image-outline" size={32} color={cores.textoSecundario} />
          <Text
            style={{
              fontFamily: fontes.textoMedio,
              fontSize: 13,
              color: cores.textoFiltro,
            }}
          >
            Foto indisponível
          </Text>
        </View>
      ) : (
        <Image
          source={{ uri, headers: cabecalhos }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={300}
          onError={() => setFalhou(true)}
          accessibilityLabel="Foto do comprovante"
        />
      )}
    </Pressable>
  );
}

function formatarDataDetalhe(valor) {
  const dataNumerica = formatarData(valor);
  if (!dataNumerica) return 'Não identificada';

  const [dia, mes, ano] = dataNumerica.split('/');
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia), 12);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(data);
}

// ─── Modo de edição ───────────────────────────────────────────────────────────

function EdicaoComprovante({
  comprovante,
  categorias,
  urlImagem,
  cabecalhosImagem,
  alturaImagem,
  aoAmpliarImagem,
  aoCancelar,
  aoSalvar,
  aoNaoEncontrado,
}) {
  const { mostrarAviso } = useAviso();
  const insets = useSafeAreaInsets();
  const form = useFormComprovante(comprovante);
  const ocupadoRef = useRef(false);
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

  const temErroDeCampo = form.tentou && Object.keys(form.erros).length > 0;

  const pedirSaida = useCallback(() => {
    if (ocupadoRef.current) return;
    if (form.alterado) {
      setConfirmandoSaida(true);
    } else {
      aoCancelar();
    }
  }, [form.alterado, aoCancelar]);

  useEffect(() => {
    const inscricao = BackHandler.addEventListener('hardwareBackPress', () => {
      pedirSaida();
      return true;
    });
    return () => inscricao.remove();
  }, [pedirSaida]);

  async function salvar() {
    if (ocupadoRef.current) return;
    setErroGeral('');

    if (!form.validar(categorias)) {
      return;
    }

    if (!form.alterado) {
      aoCancelar();
      return;
    }

    ocupadoRef.current = true;
    setSalvando(true);

    try {
      const resposta = await comprovanteService.atualizar(comprovante.id, form.alteracoes);
      const atualizado = resposta?.data?.data ?? null;
      mostrarAviso('Comprovante atualizado');
      aoSalvar(atualizado);
    } catch (erro) {
      if (erro?.response?.status === 404) {
        aoNaoEncontrado();
        return;
      }
      const mensagem = mensagemDeErro(erro);
      const campo = erro?.response?.status === 400 ? campoDaMensagemDeComprovante(mensagem) : null;

      if (campo) {
        form.definirErros({ [campo]: mensagem });
      } else {
        setErroGeral(mensagem);
      }
    } finally {
      ocupadoRef.current = false;
      setSalvando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cores.fundoTela }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CabecalhoTela
        titulo="Editar Comprovante"
        variante="linha"
        onVoltar={pedirSaida}
      />

      <ScrollView
        contentContainerStyle={{
          gap: 16,
          paddingHorizontal: espacamentos.xl,
          paddingTop: espacamentos.md,
          paddingBottom: insets.bottom + 32,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <FotoComprovante
          uri={urlImagem}
          cabecalhos={cabecalhosImagem}
          altura={alturaImagem}
          aoAmpliar={aoAmpliarImagem}
        />

        <FormComprovante
          valores={form.valores}
          aoMudar={form.alterar}
          erros={form.erros}
          destacar={form.destacar}
          categorias={categorias}
          desabilitado={salvando}
          dataMaxima={hojeEmFortaleza()}
        />

        {temErroDeCampo ? (
          <Mensagem
            texto="Corrija os campos destacados em vermelho."
            tipo="erro"
            estilo={{ marginVertical: 0 }}
          />
        ) : null}
        {erroGeral ? (
          <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginVertical: 0 }} />
        ) : null}

        <View style={{ gap: 12 }}>
          <Botao
            titulo="Salvar alterações"
            variante="sucesso"
            onPress={salvar}
            carregando={salvando}
            estilo={{ marginTop: 0, borderRadius: 18 }}
          />
          <Botao
            titulo="Cancelar"
            variante="perigoContorno"
            onPress={pedirSaida}
            disabled={salvando}
            estilo={{ marginTop: 0, borderRadius: 18 }}
          />
        </View>
      </ScrollView>

      <ModalConfirmacao
        visivel={confirmandoSaida}
        titulo="Sair sem salvar?"
        descricao="As alterações feitas não serão salvas."
        textoConfirmar="Sair"
        aoConfirmar={() => {
          setConfirmandoSaida(false);
          aoCancelar();
        }}
        aoCancelar={() => setConfirmandoSaida(false)}
      />
    </KeyboardAvoidingView>
  );
}

// ─── Tela principal ───────────────────────────────────────────────────────────

export default function DetalheComprovante() {
  const parametros = useLocalSearchParams();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const { token } = useAuth();
  const { mostrarAviso } = useAviso();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [comprovante, setComprovante] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [editando, setEditando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState(null);
  const [imagemAmpliada, setImagemAmpliada] = useState(false);

  // Altura proporcional da foto conforme a tela do dispositivo.
  const alturaImagem = Math.round(Math.min(Math.max(height * 0.25, 150), 260));

  // Evita atualizar estado após desmontagem
  const montadoRef = useRef(true);
  useEffect(() => () => { montadoRef.current = false; }, []);

  const cabecalhosImagem = token ? { Authorization: `Bearer ${token}` } : {};
  const urlImagem = comprovanteService.imagem(id);

  const avisarNaoEncontrado = useCallback(() => {
    Alert.alert('Comprovante não encontrado', 'O comprovante não existe ou foi removido.', [
      { text: 'OK', onPress: () => router.replace('/') },
    ]);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [respostaComprovante, respostaCategorias] = await Promise.all([
        comprovanteService.detalhar(id),
        categoriaService.listar(),
      ]);
      const dados = extrairComprovante(respostaComprovante);
      const listaCategorias = extrairCategorias(respostaCategorias);
      if (!montadoRef.current) return;
      setComprovante(dados);
      setCategorias(listaCategorias);
    } catch (e) {
      if (!montadoRef.current) return;
      if (e?.response?.status === 404) {
        avisarNaoEncontrado();
        return;
      }
      setErro(
        e instanceof RespostaFormatoInvalidoError ? MENSAGEM_FORMATO_INVALIDO : mensagemDeErro(e),
      );
    } finally {
      if (montadoRef.current) setCarregando(false);
    }
  }, [id, avisarNaoEncontrado]);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Excluir ──────────────────────────────────────────────────────────────

  async function executarExclusao() {
    setExcluindo(true);
    setErroExcluir(null);
    try {
      await comprovanteService.remover(id);
      if (!montadoRef.current) return;
      setConfirmandoExclusao(false);
      mostrarAviso('Comprovante excluído');
      router.replace('/');
    } catch (e) {
      if (!montadoRef.current) return;
      setConfirmandoExclusao(false);
      if (e?.response?.status === 404) {
        avisarNaoEncontrado();
        return;
      }
      setErroExcluir(mensagemDeErro(e));
    } finally {
      if (montadoRef.current) setExcluindo(false);
    }
  }

  // ── Atualização pós-edição ───────────────────────────────────────────────

  function aoSalvarEdicao(atualizado) {
    if (atualizado && typeof atualizado === 'object') {
      setComprovante(atualizado);
    } else {
      carregar();
    }
    setEditando(false);
  }

  // ── Renderização ─────────────────────────────────────────────────────────

  const categoriaEncontrada = categorias.find((c) => c.id === comprovante?.categoriaId);
  const nomeCategoria = categoriaEncontrada?.nome ?? comprovante?.categoria?.nome ?? null;

  const valorFormatado = comprovante?.valor !== null && comprovante?.valor !== undefined
    ? formatarMoeda(comprovante.valor)
    : 'Não identificado';

  const dataFormatada = formatarDataDetalhe(comprovante?.data);

  if (editando && comprovante) {
    return (
      <>
        <EdicaoComprovante
          comprovante={comprovante}
          categorias={categorias}
          urlImagem={urlImagem}
          cabecalhosImagem={cabecalhosImagem}
          alturaImagem={alturaImagem}
          aoAmpliarImagem={() => setImagemAmpliada(true)}
          aoCancelar={() => setEditando(false)}
          aoSalvar={aoSalvarEdicao}
          aoNaoEncontrado={avisarNaoEncontrado}
        />
        <VisualizadorImagem
          uri={urlImagem}
          cabecalhos={cabecalhosImagem}
          visivel={imagemAmpliada}
          aoFechar={() => setImagemAmpliada(false)}
        />
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      <CabecalhoTela titulo="Detalhe do Comprovante" variante="linha" />

      {carregando ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Carregando />
        </View>
      ) : erro ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <ErroConexao tentarNovamente={carregar} mensagem={erro} />
        </View>
      ) : comprovante ? (
        <>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: espacamentos.xl,
              paddingTop: espacamentos.md,
              paddingBottom: espacamentos.md,
            }}
            showsVerticalScrollIndicator={false}
          >
            <FotoComprovante
              uri={urlImagem}
              cabecalhos={cabecalhosImagem}
              altura={alturaImagem}
              aoAmpliar={() => setImagemAmpliada(true)}
            />

            <View
              style={{
                flex: 1,
                marginTop: espacamentos.md,
                backgroundColor: cores.cartao,
                borderRadius: raios.cartao,
                paddingHorizontal: espacamentos.xl,
                paddingVertical: espacamentos.xl,
                ...sombras.leve,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: espacamentos.sm,
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    fontFamily: fontes.textoMedio,
                    fontSize: 10,
                    color: cores.textoSecundario,
                    textTransform: 'uppercase',
                  }}
                >
                  Estabelecimento
                </Text>
                <Text
                  style={{
                    fontFamily: fontes.numero,
                    fontSize: 18,
                    color: cores.primaria,
                  }}
                  numberOfLines={1}
                >
                  {valorFormatado}
                </Text>
              </View>

              <Text
                style={{
                  marginTop: espacamentos.xs,
                  fontFamily: fontes.titulo,
                  fontSize: 17,
                  lineHeight: 23,
                  color: cores.textoPrincipal,
                }}
                numberOfLines={2}
              >
                {comprovante.estabelecimento || 'Não identificado'}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  marginTop: espacamentos.lg,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: fontes.textoMedio,
                      fontSize: 10,
                      color: cores.textoSecundario,
                      textTransform: 'uppercase',
                    }}
                  >
                    Data
                  </Text>
                  <Text
                    style={{
                      marginTop: 4,
                      fontFamily: fontes.texto,
                      fontSize: 13,
                      color: cores.textoPrincipal,
                    }}
                  >
                    {dataFormatada}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: fontes.textoMedio,
                      fontSize: 10,
                      color: cores.textoSecundario,
                      textTransform: 'uppercase',
                    }}
                  >
                    Categoria
                  </Text>
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      marginTop: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: raios.chip,
                      backgroundColor: cores.primariaClara,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: fontes.textoNegrito,
                        fontSize: 11,
                        color: cores.primaria,
                      }}
                      numberOfLines={1}
                    >
                      {nomeCategoria || 'Sem categoria'}
                    </Text>
                  </View>
                </View>
              </View>

              {comprovante.observacoes ? (
                <View
                  style={{
                    marginTop: espacamentos.lg,
                    paddingTop: espacamentos.lg,
                    borderTopWidth: 1,
                    borderTopColor: cores.bordaSuave,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fontes.textoMedio,
                      fontSize: 10,
                      color: cores.textoSecundario,
                      textTransform: 'uppercase',
                    }}
                  >
                    Observações
                  </Text>
                  <Text
                    style={{
                      marginTop: espacamentos.xs,
                      fontFamily: fontes.texto,
                      fontSize: 13,
                      lineHeight: 19,
                      color: cores.textoCorpo,
                    }}
                  >
                    {comprovante.observacoes}
                  </Text>
                </View>
              ) : null}
            </View>

            {erroExcluir ? (
              <View style={{ marginTop: espacamentos.md }}>
                <Mensagem texto={erroExcluir} tipo="erro" />
              </View>
            ) : null}
          </ScrollView>

          <View
            style={{
              paddingHorizontal: espacamentos.xl,
              paddingTop: espacamentos.sm,
              paddingBottom: insets.bottom + espacamentos.md,
              flexDirection: 'row',
              gap: espacamentos.sm,
            }}
          >
            <Pressable
              onPress={() => setEditando(true)}
              accessibilityRole="button"
              accessibilityLabel="Editar"
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 44,
                borderRadius: raios.botaoVoltar,
                backgroundColor: cores.primaria,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: fontes.titulo,
                  fontSize: 13,
                  color: '#FFFFFF',
                }}
              >
                Editar
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setConfirmandoExclusao(true)}
              disabled={excluindo}
              accessibilityRole="button"
              accessibilityLabel="Excluir"
              accessibilityState={{ busy: excluindo, disabled: excluindo }}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 44,
                borderRadius: raios.botaoVoltar,
                borderWidth: 1,
                borderColor: cores.perigoBorda,
                backgroundColor: cores.perigoFundo,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: excluindo ? 0.6 : pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: fontes.titulo,
                  fontSize: 13,
                  color: cores.perigo,
                }}
              >
                {excluindo ? 'Excluindo…' : 'Excluir'}
              </Text>
            </Pressable>
          </View>

          <ModalConfirmacao
            visivel={confirmandoExclusao}
            titulo="Excluir comprovante?"
            descricao="Esta ação é permanente. A foto e os dados deste comprovante serão apagados."
            textoConfirmar="Excluir"
            carregando={excluindo}
            aoConfirmar={executarExclusao}
            aoCancelar={() => setConfirmandoExclusao(false)}
          />

          <VisualizadorImagem
            uri={urlImagem}
            cabecalhos={cabecalhosImagem}
            visivel={imagemAmpliada}
            aoFechar={() => setImagemAmpliada(false)}
          />
        </>
      ) : null}
    </View>
  );
}
