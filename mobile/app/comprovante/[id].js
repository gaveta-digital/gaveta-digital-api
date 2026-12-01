import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CabecalhoTela } from '../../src/components/CabecalhoTela';
import { Carregando } from '../../src/components/Carregando';
import { CartaoDetalheComprovante } from '../../src/components/CartaoDetalheComprovante';
import { EdicaoComprovante } from '../../src/components/EdicaoComprovante';
import { ErroConexao } from '../../src/components/ErroConexao';
import { FotoComprovante, VisualizadorImagem } from '../../src/components/FotoComprovante';
import { Mensagem } from '../../src/components/Mensagem';
import { ModalConfirmacao } from '../../src/components/ModalConfirmacao';
import { useAuth } from '../../src/context/AuthContext';
import { useAviso } from '../../src/context/AvisoContext';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';
import { cores, espacamentos, raios } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import {
  extrairCategorias,
  extrairComprovante,
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
} from '../../src/utils/comprovanteApi';
import { mensagemDeErro } from '../../src/utils/erros';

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

  const alturaImagem = Math.round(Math.min(Math.max(height * 0.25, 150), 260));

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

  function aoSalvarEdicao(atualizado) {
    if (atualizado && typeof atualizado === 'object') {
      setComprovante(atualizado);
    } else {
      carregar();
    }
    setEditando(false);
  }

  const categoriaEncontrada = categorias.find((c) => c.id === comprovante?.categoriaId);
  const nomeCategoria = categoriaEncontrada?.nome ?? comprovante?.categoria?.nome ?? null;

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

            <CartaoDetalheComprovante
              comprovante={comprovante}
              nomeCategoria={nomeCategoria}
            />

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
              <Text style={{ fontFamily: fontes.titulo, fontSize: 13, color: '#FFFFFF' }}>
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
              <Text style={{ fontFamily: fontes.titulo, fontSize: 13, color: cores.perigo }}>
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
