import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { caminhoDoEscurecimento } from '../utils/moldura';

const ESCURECIMENTO = 0.55;

// Película escura sobre a câmera, com um buraco claro na moldura: o miolo mostra a imagem
// como ela é (mais fácil de enquadrar) e só o que está fora fica escurecido. Enquanto a
// moldura não foi medida, escurece tudo por igual.
export function EscurecimentoDaCamera({ retangulo }) {
  const [area, setArea] = useState({ largura: 0, altura: 0 });
  const pronto = retangulo && area.largura > 0 && area.altura > 0;

  return (
    <View
      testID="escurecimento-da-camera"
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      onLayout={(evento) => setArea({ largura: evento.nativeEvent.layout.width, altura: evento.nativeEvent.layout.height })}
      style={[StyleSheet.absoluteFill, pronto ? null : { backgroundColor: `rgba(0, 0, 0, ${ESCURECIMENTO})` }]}
    >
      {pronto ? (
        <Svg width={area.largura} height={area.altura}>
          <Path
            testID="recorte-da-moldura"
            d={caminhoDoEscurecimento(area.largura, area.altura, retangulo)}
            fill="#000000"
            fillOpacity={ESCURECIMENTO}
            fillRule="evenodd"
          />
        </Svg>
      ) : null}
    </View>
  );
}
