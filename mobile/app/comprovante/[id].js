import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Botao } from '../../src/components/Botao';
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
import { cores, espacamentos } from '../../src/theme';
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

  const excluindoRef = useRef(false);
  const montadoRef = useRef(true);
  useEffect(() => () => { montadoRef.current = false; }, []);

  const cabecalhosImagem = token ? { Authorization: `Bearer ${token}` } : {};
  const urlImagem = comprovanteService.imagem(id);

  // 404: o comprovante não existe (ou foi removido). Avisa com o aviso do app e volta
  // para a lista.
  const avisarNaoEncontrado = useCallback(() => {
    mostrarAviso('Comprovante não encontrado', 'erro');
    router.replace('/');
  }, [mostrarAviso]);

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
    if (excluindoRef.current) return;
    excluindoRef.current = true;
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
      excluindoRef.current = false;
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
              paddingHorizontal: 24,
              paddingTop: 20,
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
              paddingHorizontal: 24,
              paddingTop: espacamentos.sm,
              paddingBottom: insets.bottom + espacamentos.md,
              flexDirection: 'row',
              gap: 12,
            }}
          >
            <Botao
              titulo="Editar"
              icone="create-outline"
              variante="primarioPlano"
              onPress={() => setEditando(true)}
              disabled={excluindo}
              estilo={{ flex: 1, marginTop: 0 }}
            />
            <Botao
              titulo="Excluir"
              icone="trash-outline"
              variante="perigo"
              onPress={() => setConfirmandoExclusao(true)}
              disabled={excluindo}
              estilo={{ flex: 1, marginTop: 0 }}
            />
          </View>

          <ModalConfirmacao
            visivel={confirmandoExclusao}
            titulo="Excluir este comprovante?"
            descricao="Esta ação não poderá ser desfeita."
            textoConfirmar="Excluir"
            carregando={excluindo}
            aoConfirmar={() => { executarExclusao(); }}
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
