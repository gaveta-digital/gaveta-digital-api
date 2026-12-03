import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Botao } from '../src/components/Botao';
import { EscurecimentoDaCamera } from '../src/components/EscurecimentoDaCamera';
import { MolduraCaptura } from '../src/components/MolduraCaptura';
import { cores, espacamentos, raios } from '../src/theme';
import { fontes } from '../src/theme/fontes';
import { prepararImagemParaEnvio } from '../src/utils/imagem';

const FUNDO_CAMERA = '#0D0D0D';
const BRANCO_TRANSLUCIDO = 'rgba(255, 255, 255, 0.15)';

// Vibração leve ao disparar: confirma no corpo que a foto foi tirada. Se o aparelho não
// suportar, segue sem ela.
function vibrarAoDisparar() {
  try {
    Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});
  } catch {
    // sem vibração disponível
  }
}

function BotaoRedondo({ onPress, rotulo, ativo, children }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={ativo === undefined ? undefined : { selected: ativo }}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: raios.botaoVoltar,
        backgroundColor: ativo ? '#FFFFFF' : BRANCO_TRANSLUCIDO,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

// Permissão da câmera negada: explica o motivo e leva aos ajustes do celular.
// A galeria continua disponível na barra de baixo.
function SemPermissaoDaCamera({ podePedir, onPedir }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <View
        accessible={false}
        style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: BRANCO_TRANSLUCIDO, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="camera-outline" size={40} color="rgba(255, 255, 255, 0.9)" />
      </View>
      <Text
        accessibilityRole="header"
        style={{ color: '#FFFFFF', fontFamily: fontes.titulo, fontSize: 20, lineHeight: 30, textAlign: 'center', marginTop: 20 }}
      >
        Precisamos da câmera
      </Text>
      <Text
        style={{
          color: 'rgba(255, 255, 255, 0.78)',
          fontFamily: fontes.texto,
          fontSize: 14,
          lineHeight: 21,
          textAlign: 'center',
          marginTop: 8,
          maxWidth: 320,
        }}
      >
        Para fotografar o comprovante, permita o acesso à câmera nos ajustes do celular. Você também pode escolher uma foto da galeria.
      </Text>
      {/* alignSelf 'center' (e não 'stretch'): com largura máxima, o stretch cola os botões na
          esquerda em telas mais largas que 320. */}
      <View testID="acoes-sem-permissao" style={{ marginTop: 24, gap: 12, alignSelf: 'center', maxWidth: 320, width: '100%' }}>
        <Botao
          titulo="Abrir ajustes"
          variante="destaque"
          icone="settings-outline"
          dicaDeAcessibilidade="Abre os ajustes do celular para liberar a câmera"
          onPress={() => { Linking.openSettings(); }}
          estilo={{ marginTop: 0 }}
        />
        {podePedir ? (
          <Botao titulo="Permitir câmera" variante="translucido" onPress={() => { onPedir(); }} estilo={{ marginTop: 0 }} />
        ) : null}
      </View>
    </View>
  );
}

export default function Captura() {
  const { erro: erroRecebido, ilegivel } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [permissao, pedirPermissao] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [flashLigado, setFlashLigado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  // Só dispara depois que a câmera avisa que está pronta: antes disso a foto falharia.
  const [cameraPronta, setCameraPronta] = useState(false);
  const [retanguloDaMoldura, setRetanguloDaMoldura] = useState(null);
  // Erro vindo do Processando (422: imagem ilegível) ou da própria captura.
  const [mensagemErro, setMensagemErro] = useState(typeof erroRecebido === 'string' ? erroRecebido : '');
  // A dica de como melhorar a foto só faz sentido quando a leitura falhou (422).
  const [comDicaDeFoto, setComDicaDeFoto] = useState(ilegivel === '1');

  const cameraLiberada = Boolean(permissao?.granted);

  // Primeira vez: pede a permissão ao abrir a tela.
  useEffect(() => {
    if (permissao && permissao.status === 'undetermined' && permissao.canAskAgain) {
      pedirPermissao();
    }
  }, [permissao, pedirPermissao]);

  // Ao voltar dos ajustes do celular, confere de novo se a câmera foi liberada. Só quando
  // foi negada: com a pergunta do sistema aberta (status ainda indefinido) o app também
  // "volta" e pediria a permissão duas vezes.
  useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && permissao && permissao.status === 'denied') pedirPermissao();
    });
    return () => assinatura.remove();
  }, [permissao, pedirPermissao]);

  const limparErro = useCallback(() => {
    setMensagemErro('');
    setComDicaDeFoto(false);
  }, []);

  const seguirParaProcessamento = useCallback(async (imagem) => {
    try {
      const preparada = await prepararImagemParaEnvio(imagem);
      // replace: o Processando ocupa o lugar da Captura na pilha.
      router.replace({ pathname: '/processando', params: { uri: preparada.uri } });
    } catch {
      setMensagemErro('Não foi possível preparar a imagem. Tente outra foto.');
      setOcupado(false);
    }
  }, []);

  const capturar = useCallback(async () => {
    if (ocupado || !cameraPronta || !cameraRef.current) return;
    setOcupado(true);
    limparErro();
    vibrarAoDisparar();
    try {
      const foto = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      await seguirParaProcessamento(foto);
    } catch {
      setMensagemErro('Não foi possível tirar a foto. Tente de novo.');
      setOcupado(false);
    }
  }, [ocupado, cameraPronta, limparErro, seguirParaProcessamento]);

  const escolherDaGaleria = useCallback(async () => {
    if (ocupado) return;
    setOcupado(true);
    limparErro();
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (resultado.canceled || !resultado.assets?.length) {
        setOcupado(false);
        return;
      }
      await seguirParaProcessamento(resultado.assets[0]);
    } catch {
      setMensagemErro('Não foi possível abrir a galeria. Confira a permissão do app nos ajustes.');
      setOcupado(false);
    }
  }, [ocupado, limparErro, seguirParaProcessamento]);

  const fechar = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const disparadorInativo = ocupado || !cameraPronta;

  return (
    <View style={{ flex: 1, backgroundColor: FUNDO_CAMERA }}>
      <StatusBar style="light" />

      {cameraLiberada ? (
        <>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setCameraPronta(true)}
            // Lanterna acesa já no enquadramento (e na foto), e não só um flash no
            // clique: ajuda a ler o recibo em ambiente escuro.
            enableTorch={flashLigado}
          />
          <EscurecimentoDaCamera retangulo={retanguloDaMoldura} />
        </>
      ) : null}

      {/* topo: fechar e lanterna */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: Math.max(espacamentos.cabecalhoTopo, insets.top + espacamentos.sm),
          paddingHorizontal: espacamentos.xxl,
        }}
      >
        <BotaoRedondo onPress={fechar} rotulo="Fechar a câmera">
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </BotaoRedondo>
        {cameraLiberada ? (
          <BotaoRedondo
            onPress={() => setFlashLigado((ligado) => !ligado)}
            rotulo={flashLigado ? 'Desligar a lanterna' : 'Ligar a lanterna'}
            ativo={flashLigado}
          >
            <Ionicons name="flash" size={22} color={flashLigado ? cores.primaria : '#FFFFFF'} />
          </BotaoRedondo>
        ) : (
          <View style={{ width: 44, height: 44 }} />
        )}
      </View>

      {/* meio: moldura (ou o aviso de permissão) */}
      {cameraLiberada ? (
        <MolduraCaptura
          mensagemErro={mensagemErro}
          comDicaDeFoto={comDicaDeFoto}
          aoMedirMoldura={setRetanguloDaMoldura}
        />
      ) : permissao && permissao.status !== 'undetermined' ? (
        <SemPermissaoDaCamera podePedir={permissao.canAskAgain} onPedir={pedirPermissao} />
      ) : (
        <View style={{ flex: 1 }} />
      )}

      {/* base: galeria e disparador */}
      <View
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
          paddingTop: espacamentos.xxl,
          paddingBottom: Math.max(40, insets.bottom + espacamentos.lg),
          paddingHorizontal: 32,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 144,
        }}
      >
        <Pressable
          onPress={() => { escolherDaGaleria(); }}
          disabled={ocupado}
          accessibilityRole="button"
          accessibilityLabel="Escolher da galeria"
          accessibilityHint="Abre suas fotos para escolher um comprovante"
          accessibilityState={{ disabled: ocupado }}
          style={({ pressed }) => ({
            position: 'absolute',
            left: 30,
            top: 40,
            alignItems: 'center',
            gap: 6,
            width: 76,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: BRANCO_TRANSLUCIDO,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="image-outline" size={26} color="#FFFFFF" />
          </View>
          <Text style={{ color: 'rgba(255, 255, 255, 0.9)', fontFamily: fontes.textoNegrito, fontSize: 12, lineHeight: 18 }}>
            Galeria
          </Text>
        </Pressable>

        {cameraLiberada ? (
          <Pressable
            onPress={() => { capturar(); }}
            disabled={disparadorInativo}
            accessibilityRole="button"
            accessibilityLabel={ocupado ? 'Tirando a foto' : 'Tirar foto'}
            accessibilityState={{ disabled: disparadorInativo, busy: ocupado }}
            style={({ pressed }) => ({
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#FFFFFF',
              borderWidth: 5,
              borderColor: 'rgba(255, 255, 255, 0.4)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: disparadorInativo ? 0.6 : 1,
              transform: [{ scale: pressed ? 0.92 : 1 }],
            })}
          >
            {ocupado ? (
              <ActivityIndicator color={cores.primaria} />
            ) : (
              <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: cores.primaria }} />
            )}
          </Pressable>
        ) : (
          <View style={{ width: 80, height: 80 }} />
        )}
      </View>
    </View>
  );
}
