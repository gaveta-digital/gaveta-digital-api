import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AnelProcessando } from '../src/components/AnelProcessando';
import { Botao } from '../src/components/Botao';
import { EtapasProcessando } from '../src/components/EtapasProcessando';
import { comprovanteService } from '../src/services/comprovanteService';
import { cores, espacamentos } from '../src/theme';
import { fontes } from '../src/theme/fontes';
import { classificarErroDeEnvio, gerarChaveDeEnvio, idDoComprovanteCriado } from '../src/utils/envioComprovante';
import { MENSAGEM_FORMATO_INVALIDO } from '../src/utils/resumoApi';

// A leitura pela IA pode levar até ~70 s; passados estes segundos sem resposta, a tela avisa
// que está demorando, para não parecer travada.
export const ESPERA_ATE_AVISAR_MS = 15000;
const AVISO_DE_DEMORA = 'Está demorando mais que o normal. Mantenha o app aberto.';

export default function Processando() {
  const { uri } = useLocalSearchParams();
  const navigation = useNavigation();
  const [fase, setFase] = useState('enviando');
  const [mensagem, setMensagem] = useState('');
  const [demorando, setDemorando] = useState(false);
  const iniciouRef = useRef(false);
  // Uma chave por foto, a mesma em todas as tentativas desta tela: se a conexão cair depois de a
  // API receber a foto, "Tentar de novo" não cria um comprovante duplicado. Outra foto (nova
  // abertura desta tela) gera outra chave.
  const chaveDeEnvioRef = useRef(null);
  // Impede dois envios ao mesmo tempo (ex.: toque duplo em "Tentar de novo" antes
  // de a tela redesenhar), o que criaria dois comprovantes e gastaria duas leituras.
  const enviandoRef = useRef(false);

  const enviar = useCallback(async () => {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setFase('enviando');
    setMensagem('');

    try {
      if (!chaveDeEnvioRef.current) chaveDeEnvioRef.current = gerarChaveDeEnvio();
      const resposta = await comprovanteService.criar(
        {
          uri,
          fileName: 'comprovante.jpg',
          mimeType: 'image/jpeg',
        },
        chaveDeEnvioRef.current
      );
      const id = idDoComprovanteCriado(resposta);

      if (!id) {
        setMensagem(MENSAGEM_FORMATO_INVALIDO);
        setFase('erro');
        return;
      }

      // 201: o comprovante já existe; a Revisão confirma ou corrige os dados.
      router.replace(`/revisao/${id}`);
    } catch (erro) {
      const { tipo, mensagem: texto } = classificarErroDeEnvio(erro);

      // 422: imagem ilegível volta para a Captura, que mostra o aviso vermelho.
      if (tipo === 'ilegivel') {
        router.replace({ pathname: '/captura', params: { erro: texto, ilegivel: '1' } });
        return;
      }

      setMensagem(texto);
      setFase('erro');
    } finally {
      enviandoRef.current = false;
    }
  }, [uri]);

  // Envia uma única vez ao abrir. Sem imagem não há o que enviar.
  useEffect(() => {
    if (!uri) {
      router.replace('/captura');
      return;
    }
    if (iniciouRef.current) return;
    iniciouRef.current = true;
    enviar();
  }, [uri, enviar]);

  // Enquanto envia, o voltar fica bloqueado: o servidor pode já estar criando o
  // comprovante, então sair agora deixaria um registro que o usuário não viu.
  // Com erro, o voltar funciona e leva à Captura.
  const enviando = fase === 'enviando';

  // Avisa quando a resposta demora (e volta ao normal a cada novo envio).
  useEffect(() => {
    if (!enviando) {
      setDemorando(false);
      return undefined;
    }
    const temporizador = setTimeout(() => {
      setDemorando(true);
      AccessibilityInfo.announceForAccessibility(AVISO_DE_DEMORA);
    }, ESPERA_ATE_AVISAR_MS);
    return () => clearTimeout(temporizador);
  }, [enviando]);

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !enviando });
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      if (enviando) return true;
      router.replace('/captura');
      return true;
    });
    return () => assinatura.remove();
  }, [enviando, navigation]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: cores.primaria,
        alignItems: 'center',
        justifyContent: 'center',
        padding: espacamentos.xxl,
      }}
    >
      <StatusBar style="light" />

      {enviando ? (
        <>
          <View style={{ paddingBottom: espacamentos.xxl }}>
            <AnelProcessando />
          </View>
          <Text
            accessibilityRole="header"
            style={{
              color: '#FFFFFF',
              fontFamily: fontes.tituloForte,
              fontSize: 24,
              lineHeight: 36,
              textAlign: 'center',
              paddingBottom: espacamentos.sm,
            }}
          >
            IA Processando…
          </Text>
          <Text
            style={{
              color: cores.textoSobrePrimaria,
              fontFamily: fontes.texto,
              fontSize: 15,
              lineHeight: 22.5,
              textAlign: 'center',
              paddingBottom: 28,
            }}
          >
            Extraindo dados do comprovante
          </Text>
          <EtapasProcessando />
          {demorando ? (
            <Text
              accessibilityLiveRegion="polite"
              style={{
                color: cores.textoSobrePrimaria,
                fontFamily: fontes.texto,
                fontSize: 14,
                lineHeight: 21,
                textAlign: 'center',
                marginTop: 28,
                maxWidth: 300,
              }}
            >
              {AVISO_DE_DEMORA}
            </Text>
          ) : null}
        </>
      ) : (
        // alignSelf 'center' (e não 'stretch'): com largura máxima, o stretch cola o bloco na
        // esquerda em telas mais largas que 354.
        <View testID="conteudo-do-erro" style={{ alignSelf: 'center', maxWidth: 354, width: '100%', alignItems: 'center' }}>
          <View
            accessible={false}
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: cores.superficieSobrePrimaria,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}
          >
            <Ionicons name="alert-circle-outline" size={40} color={cores.destaque} />
          </View>
          <Text
            accessibilityRole="header"
            style={{
              color: '#FFFFFF',
              fontFamily: fontes.tituloForte,
              fontSize: 24,
              lineHeight: 36,
              textAlign: 'center',
              paddingBottom: espacamentos.sm,
            }}
          >
            Não foi possível enviar
          </Text>
          <Text
            accessibilityRole="alert"
            style={{
              color: cores.textoSobrePrimaria,
              fontFamily: fontes.texto,
              fontSize: 15,
              lineHeight: 22.5,
              textAlign: 'center',
              paddingBottom: 28,
            }}
          >
            {mensagem}
          </Text>
          <View style={{ alignSelf: 'stretch', gap: espacamentos.md }}>
            <Botao
              titulo="Tentar de novo"
              variante="destaque"
              icone="refresh"
              dicaDeAcessibilidade="Envia a mesma foto de novo"
              onPress={() => { enviar(); }}
              estilo={{ marginTop: 0 }}
            />
            <Botao
              titulo="Voltar para a câmera"
              variante="translucido"
              icone="camera-outline"
              dicaDeAcessibilidade="Volta para a câmera para tirar outra foto"
              onPress={() => router.replace('/captura')}
              estilo={{ marginTop: 0 }}
            />
          </View>
        </View>
      )}
    </View>
  );
}
