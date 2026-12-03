import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { calcularMoldura } from '../utils/moldura';

const COR_DOS_CANTOS = cores.destaque;
const TAMANHO_DO_CANTO = 32;
const ESPESSURA_DO_CANTO = 4;
const RAIO_DO_CANTO = 18;

// Os quatro cantos de scanner: dão a ideia de "guia" e não de gabarito, porque a foto inteira
// é enviada e não precisa caber exatamente na moldura.
const CANTOS = [
  { estilo: { top: 0, left: 0, borderTopWidth: ESPESSURA_DO_CANTO, borderLeftWidth: ESPESSURA_DO_CANTO, borderTopLeftRadius: RAIO_DO_CANTO } },
  { estilo: { top: 0, right: 0, borderTopWidth: ESPESSURA_DO_CANTO, borderRightWidth: ESPESSURA_DO_CANTO, borderTopRightRadius: RAIO_DO_CANTO } },
  { estilo: { bottom: 0, left: 0, borderBottomWidth: ESPESSURA_DO_CANTO, borderLeftWidth: ESPESSURA_DO_CANTO, borderBottomLeftRadius: RAIO_DO_CANTO } },
  { estilo: { bottom: 0, right: 0, borderBottomWidth: ESPESSURA_DO_CANTO, borderRightWidth: ESPESSURA_DO_CANTO, borderBottomRightRadius: RAIO_DO_CANTO } },
];

// Moldura da Captura (frame "Tela 3 – Câmera"): proporção 3:4, com o aviso da IA acima, a
// instrução abaixo e, quando a leitura falha, o aviso vermelho com a dica de como melhorar a foto.
// Tudo fica numa posição fixa: a moldura não "pula" quando o erro aparece.
//
// `aoMedirMoldura` recebe o retângulo da moldura em relação à tela, para a câmera
// escurecer só o que está fora dele.
export function MolduraCaptura({ mensagemErro, comDicaDeFoto, aoMedirMoldura }) {
  // Mede a própria área (e não a janela), assim a moldura acompanha o espaço real da tela.
  // Antes da primeira medida, nada é desenhado.
  const [area, setArea] = useState(null);
  const moldura = useMemo(() => (area ? calcularMoldura(area.largura, area.altura) : null), [area]);

  // No iOS o leitor de tela não anuncia sozinho um aviso que aparece: o erro é falado aqui.
  useEffect(() => {
    if (mensagemErro) AccessibilityInfo.announceForAccessibility(mensagemErro);
  }, [mensagemErro]);

  useEffect(() => {
    if (moldura && area && aoMedirMoldura) {
      aoMedirMoldura({ x: moldura.esquerda, y: area.y + moldura.topo, width: moldura.largura, height: moldura.altura });
    }
  }, [moldura, area, aoMedirMoldura]);

  return (
    <View
      testID="area-da-moldura"
      pointerEvents="none"
      onLayout={(evento) => {
        const { width, height, y } = evento.nativeEvent.layout;
        setArea((anterior) => (anterior && anterior.largura === width && anterior.altura === height && anterior.y === y
          ? anterior
          : { largura: width, altura: height, y }));
      }}
      style={{ flex: 1 }}
    >
      {moldura ? (
        <>
          <View
            testID="moldura-da-camera"
            style={{ position: 'absolute', left: moldura.esquerda, top: moldura.topo, width: moldura.largura, height: moldura.altura }}
          >
            {CANTOS.map(({ estilo }, indice) => (
              <View
                key={indice}
                testID="canto-da-moldura"
                style={[{ position: 'absolute', width: TAMANHO_DO_CANTO, height: TAMANHO_DO_CANTO, borderColor: COR_DOS_CANTOS }, estilo]}
              />
            ))}
          </View>

          <View
            style={{ position: 'absolute', top: moldura.topo - 40, left: 0, right: 0, alignItems: 'center' }}
            accessible
            accessibilityLabel="Extração automática por inteligência artificial ativa"
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(26, 35, 126, 0.88)',
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 20,
              }}
            >
              <Ionicons name="sparkles" size={14} color={cores.destaque} />
              <Text style={{ color: cores.destaque, fontFamily: fontes.textoNegrito, fontSize: 12.5, lineHeight: 18.75 }}>
                IA extração automática ativa
              </Text>
            </View>
          </View>

          <Text
            style={{
              position: 'absolute',
              top: moldura.topo + moldura.altura + 14,
              left: 0,
              right: 0,
              textAlign: 'center',
              color: 'rgba(255, 255, 255, 0.9)',
              fontFamily: fontes.texto,
              fontSize: 14,
              lineHeight: 21,
            }}
          >
            Enquadre o comprovante inteiro
          </Text>

          {mensagemErro ? (
            <View style={{ position: 'absolute', top: moldura.topo + moldura.altura + 46, left: 24, right: 24, alignItems: 'center' }}>
              <View
                accessible
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                style={{
                  maxWidth: 360,
                  backgroundColor: cores.perigo,
                  borderRadius: 14,
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.4,
                  shadowRadius: 5,
                  elevation: 8,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontFamily: fontes.textoNegrito, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>
                  {mensagemErro}
                </Text>
                {comDicaDeFoto ? (
                  <Text style={{ color: 'rgba(255, 255, 255, 0.92)', fontFamily: fontes.texto, fontSize: 13, lineHeight: 19.5, textAlign: 'center', marginTop: 4 }}>
                    Dica: boa luz, o comprovante reto e inteiro, sem reflexo.
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
