import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Botao } from '../../src/components/Botao';
import { CabecalhoTela } from '../../src/components/CabecalhoTela';
import { Carregando } from '../../src/components/Carregando';
import { ErroConexao } from '../../src/components/ErroConexao';
import { FormComprovante } from '../../src/components/FormComprovante';
import { FotoComprovante, VisualizadorImagem } from '../../src/components/FotoComprovante';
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
import { camposNaoIdentificados, campoDaMensagemDeComprovante } from '../../src/utils/comprovante';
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

// Foto do recibo com o selo da IA por cima. Tocar na foto abre em tela cheia (o recibo
// costuma ser comprido e a faixa de 190 px o corta). O selo diz a verdade sobre a leitura:
// verde quando a IA leu tudo; ciano ("A IA não leu tudo") quando algum campo ficou vazio.
function FotoDoComprovante({ id, token, leuTudo }) {
  const [ampliada, setAmpliada] = useState(false);
  const uri = comprovanteService.imagem(id);
  const cabecalhos = { Authorization: `Bearer ${token}` };
  const texto = leuTudo ? 'Dados extraídos via IA' : 'A IA não leu tudo';

  return (
    <View>
      <FotoComprovante uri={uri} cabecalhos={cabecalhos} altura={190} raio={20} aoAmpliar={() => setAmpliada(true)} />
      <View
        pointerEvents="none"
        style={[estilos.selo, leuTudo ? estilos.seloLeuTudo : estilos.seloIncompleto]}
        accessible
        accessibilityLabel={texto}
      >
        <Ionicons name={leuTudo ? 'checkmark' : 'alert-circle-outline'} size={14} color={leuTudo ? '#FFFFFF' : cores.primaria} />
        <Text style={[estilos.textoSelo, { color: leuTudo ? '#FFFFFF' : cores.primaria }]}>{texto}</Text>
      </View>
      <VisualizadorImagem uri={uri} cabecalhos={cabecalhos} visivel={ampliada} aoFechar={() => setAmpliada(false)} />
    </View>
  );
}

function ConteudoDaRevisao({ comprovante, categorias, token }) {
  const { mostrarAviso } = useAviso();
  const form = useFormComprovante(comprovante);
  const { propsDaRolagem, espacoDoTeclado, aoFocarBloco, rolarParaBloco } = useRolagemComTeclado();
  const ocupadoRef = useRef(false);
  const [salvando, setSalvando] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const temErroDeCampo = form.tentou && Object.keys(form.erros).length > 0;
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

  const ocupado = salvando || descartando;
  const leuTudo = !Object.values(camposNaoIdentificados(comprovante)).some(Boolean);
  // A cada tentativa de salvar com erro, a tela rola até o campo errado mais acima.
  const campoParaRevelar = form.primeiroErro && form.falhas > 0
    ? { campo: form.primeiroErro.campo, vez: form.falhas }
    : undefined;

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
        <FotoDoComprovante id={comprovante.id} token={token} leuTudo={leuTudo} />

        <FormComprovante
          valores={form.valores}
          aoMudar={form.alterar}
          erros={form.erros}
          destacar={form.destacar}
          categorias={categorias}
          desabilitado={ocupado}
          aoFocarBloco={aoFocarBloco}
          campoParaRevelar={campoParaRevelar}
          aoRevelarBloco={rolarParaBloco}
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
  },
  seloLeuTudo: {
    backgroundColor: 'rgba(46, 125, 50, 0.94)',
  },
  // Ciano, a cor de "complete este campo" dos campos que a IA não leu.
  seloIncompleto: {
    backgroundColor: 'rgba(92, 214, 235, 0.96)',
  },
  textoSelo: {
    fontFamily: fontes.titulo,
    fontSize: 13,
    lineHeight: 19.5,
  },
  botaoPrincipal: {
    marginTop: 0,
    borderRadius: 18,
  },
});
