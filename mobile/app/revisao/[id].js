import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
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
import { useRolagemComTeclado } from '../../src/hooks/useRolagemComTeclado';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';
import { cores, espacamentos } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import { campoDaMensagemDeComprovante } from '../../src/utils/comprovante';
import {
  extrairCategorias,
  extrairComprovante,
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
} from '../../src/utils/comprovanteApi';
import { mensagemDeErro } from '../../src/utils/erros';

// Tela de Revisão do Recibo (issue #65, frame "Tela 4 - Revisão IA" do Figma). A
// API já criou o comprovante com o que a IA leu; aqui a pessoa confere, corrige o
// que for preciso e confirma (REGRAS-DE-NEGOCIO, seção 8, "Fluxo do comprovante").
//
// - Salvar no Histórico: PATCH só com os campos que mudaram (sem mudança, não envia
//   nada), aviso de sucesso e volta para a lista.
// - Descartar: pede confirmação, DELETE, aviso e volta para a lista.
// - Voltar com correções não salvas pede confirmação; o comprovante lido pela IA
//   continua no histórico (nunca se perde o registro).
function irParaALista() {
  router.replace('/');
}

function FotoDoComprovante({ id, token }) {
  const [falhou, setFalhou] = useState(false);

  return (
    <View style={estilos.foto}>
      {falhou ? (
        <View style={estilos.fotoIndisponivel} accessibilityLabel="Foto do comprovante indisponível">
          <Ionicons name="image-outline" size={36} color={cores.textoSecundario} />
          <Text style={estilos.textoFotoIndisponivel}>Foto indisponível</Text>
        </View>
      ) : (
        <Image
          source={{
            uri: comprovanteService.imagem(id),
            headers: { Authorization: `Bearer ${token}` },
          }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessibilityLabel="Foto do comprovante"
          onError={() => setFalhou(true)}
        />
      )}
      <View style={estilos.selo} accessible accessibilityLabel="Dados extraídos via IA">
        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
        <Text style={estilos.textoSelo}>Dados extraídos via IA</Text>
      </View>
    </View>
  );
}

function ConteudoDaRevisao({ comprovante, categorias, token }) {
  const { mostrarAviso } = useAviso();
  const form = useFormComprovante(comprovante);
  const { propsDaRolagem, espacoDoTeclado, aoFocarBloco } = useRolagemComTeclado();
  const ocupadoRef = useRef(false);
  const [salvando, setSalvando] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const temErroDeCampo = form.tentou && Object.keys(form.erros).length > 0;
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

  const ocupado = salvando || descartando;

  // Voltar (seta ou botão do Android): com correções não salvas, confirma antes.
  const pedirSaida = useCallback(() => {
    if (ocupadoRef.current) return;
    if (form.alterado) {
      setConfirmandoSaida(true);
    } else {
      irParaALista();
    }
  }, [form.alterado]);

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

    ocupadoRef.current = true;
    setSalvando(true);

    try {
      // Só o que mudou. Se a pessoa só confirmou, não há nada a enviar.
      if (form.alterado) {
        await comprovanteService.atualizar(comprovante.id, form.alteracoes);
      }
      mostrarAviso('Comprovante salvo');
      irParaALista();
    } catch (erro) {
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

  async function descartar() {
    if (ocupadoRef.current) return;

    ocupadoRef.current = true;
    setDescartando(true);

    try {
      await comprovanteService.remover(comprovante.id);
      setConfirmandoDescarte(false);
      mostrarAviso('Comprovante descartado');
      irParaALista();
    } catch (erro) {
      setConfirmandoDescarte(false);

      // 404: o comprovante já não existe, então descartar já está feito.
      if (erro?.response?.status === 404) {
        mostrarAviso('Comprovante descartado');
        irParaALista();
      } else {
        setErroGeral(mensagemDeErro(erro));
      }
    } finally {
      ocupadoRef.current = false;
      setDescartando(false);
    }
  }

  return (
    <>
      <CabecalhoTela
        titulo="Revisão do Recibo"
        subtitulo="Confirme os dados extraídos"
        variante="linha"
        onVoltar={pedirSaida}
      />

      <ScrollView
        {...propsDaRolagem}
        testID="rolagem-da-revisao"
        contentContainerStyle={[estilos.conteudo, { paddingBottom: 40 + espacoDoTeclado }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
      >
        <FotoDoComprovante id={comprovante.id} token={token} />

        <FormComprovante
          valores={form.valores}
          aoMudar={form.alterar}
          erros={form.erros}
          destacar={form.destacar}
          categorias={categorias}
          desabilitado={ocupado}
          aoFocarBloco={aoFocarBloco}
        />

        {temErroDeCampo ? (
          <Mensagem texto="Corrija os campos destacados em vermelho." tipo="erro" estilo={{ marginVertical: 0 }} />
        ) : null}
        {erroGeral ? <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginVertical: 0 }} /> : null}

        <View style={{ gap: 12 }}>
          <Botao
            titulo="Salvar no Histórico"
            variante="sucesso"
            onPress={() => { salvar(); }}
            carregando={salvando}
            disabled={descartando}
            estilo={estilos.botaoPrincipal}
          />
          <Botao
            titulo="Descartar"
            variante="perigoContorno"
            onPress={() => setConfirmandoDescarte(true)}
            disabled={ocupado}
            estilo={estilos.botaoPrincipal}
          />
        </View>
      </ScrollView>

      <ModalConfirmacao
        visivel={confirmandoDescarte}
        titulo="Descartar este comprovante?"
        descricao="A foto e os dados lidos serão apagados. Esta ação não poderá ser desfeita."
        textoConfirmar="Descartar"
        carregando={descartando}
        aoConfirmar={() => { descartar(); }}
        aoCancelar={() => setConfirmandoDescarte(false)}
      />

      <ModalConfirmacao
        visivel={confirmandoSaida}
        titulo="Sair sem salvar?"
        descricao="As correções feitas não serão salvas. O comprovante lido pela IA continua no histórico."
        textoConfirmar="Sair"
        aoConfirmar={() => {
          setConfirmandoSaida(false);
          irParaALista();
        }}
        aoCancelar={() => setConfirmandoSaida(false)}
      />
    </>
  );
}

export default function Revisao() {
  const parametros = useLocalSearchParams();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const { token } = useAuth();
  const [carregando, setCarregando] = useState(true);
  const [erroTela, setErroTela] = useState(null);
  const [dados, setDados] = useState(null);
  const requisicaoRef = useRef(0);

  const carregar = useCallback(async () => {
    requisicaoRef.current += 1;
    const numero = requisicaoRef.current;

    setCarregando(true);
    setErroTela(null);

    try {
      const [respostaComprovante, respostaCategorias] = await Promise.all([
        comprovanteService.detalhar(id),
        categoriaService.listar(),
      ]);
      if (numero !== requisicaoRef.current) return;

      setDados({
        comprovante: extrairComprovante(respostaComprovante),
        categorias: extrairCategorias(respostaCategorias),
      });
    } catch (erro) {
      if (numero !== requisicaoRef.current) return;
      setErroTela(
        erro instanceof RespostaFormatoInvalidoError ? MENSAGEM_FORMATO_INVALIDO : mensagemDeErro(erro)
      );
    } finally {
      if (numero === requisicaoRef.current) setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregar();
    return () => {
      requisicaoRef.current += 1;
    };
  }, [carregar]);

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      {/* O gesto de voltar do iOS fica desligado: voltar passa pela confirmação. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <StatusBar style="light" />

      {dados ? (
        <ConteudoDaRevisao comprovante={dados.comprovante} categorias={dados.categorias} token={token} />
      ) : (
        <>
          <CabecalhoTela
            titulo="Revisão do Recibo"
            subtitulo="Confirme os dados extraídos"
            variante="linha"
            onVoltar={irParaALista}
          />
          {carregando ? (
            <View style={{ marginTop: 24 }}>
              <Carregando />
            </View>
          ) : (
            <ErroConexao mensagem={erroTela} tentarNovamente={carregar} />
          )}
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    gap: 16,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: espacamentos.xxl,
  },
  foto: {
    height: 190,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E0E0E0',
  },
  fotoIndisponivel: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  textoFotoIndisponivel: {
    fontFamily: fontes.textoMedio,
    fontSize: 13,
    color: cores.textoFiltro,
  },
  selo: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(46, 125, 50, 0.94)',
  },
  textoSelo: {
    fontFamily: fontes.titulo,
    fontSize: 13,
    lineHeight: 19.5,
    color: '#FFFFFF',
  },
  botaoPrincipal: {
    marginTop: 0,
    borderRadius: 18,
  },
});
