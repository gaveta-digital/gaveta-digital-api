import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';

// Altura da barra de abas (72) mais o respiro de 19 px do frame "Toast -
// Comprovante salvo" do Figma: o aviso fica logo acima da barra.
const DISTANCIA_DA_BASE = 91;

const TIPOS = {
  sucesso: { fundo: cores.sucesso, sombra: 'rgba(46, 125, 50, 0.35)', icone: 'checkmark' },
  erro: { fundo: cores.perigo, sombra: 'rgba(211, 47, 47, 0.35)', icone: 'alert-circle-outline' },
};

// Aviso curto e temporário (seção 8: "Sucesso ao criar, editar ou excluir mostra uma
// mensagem curta"). Pílula verde com ícone, centralizada acima da barra de abas.
// Não recebe toques, e o leitor de tela anuncia o texto sozinho.
export function Toast({ texto, tipo = 'sucesso' }) {
  const insets = useSafeAreaInsets();
  const opacidade = useRef(new Animated.Value(0)).current;
  const visual = TIPOS[tipo] || TIPOS.sucesso;

  useEffect(() => {
    opacidade.setValue(0);
    Animated.timing(opacidade, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [opacidade, texto]);

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        estilos.pilula,
        {
          bottom: insets.bottom + DISTANCIA_DA_BASE,
          backgroundColor: visual.fundo,
          shadowColor: visual.fundo,
          opacity: opacidade,
        },
      ]}
    >
      <Ionicons name={visual.icone} size={18} color="#FFFFFF" />
      <Text style={estilos.texto}>{texto}</Text>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  pilula: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '88%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 18,
    paddingRight: 14,
    paddingVertical: 12,
    borderRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 8,
  },
  texto: {
    flexShrink: 1,
    fontFamily: fontes.subtitulo,
    fontSize: 14,
    lineHeight: 21,
    color: '#FFFFFF',
  },
});
