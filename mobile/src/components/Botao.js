import {
  ActivityIndicator,
  Pressable,
  Text,
} from 'react-native';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';

// `perigoContorno` é o "Descartar" do Figma: fundo branco, borda rosa e texto vermelho,
// sem sombra.
const VARIANTES = {
  primario: { fundo: cores.primaria, texto: '#FFFFFF', sombra: sombras.botaoPrimario },
  sucesso: { fundo: cores.sucesso, texto: '#FFFFFF', sombra: sombras.botaoSucesso },
  // Os dois botões do Detalhe do comprovante (Figma): Editar (azul) e Excluir (rosa).
  primarioPlano: {
    fundo: cores.primaria,
    texto: '#FFFFFF',
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  perigoSuave: {
    fundo: cores.perigoFundo,
    texto: cores.perigo,
    borda: cores.perigoBorda,
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  perigoContorno: {
    fundo: cores.cartao,
    texto: cores.perigo,
    borda: cores.perigoBorda,
    fonte: fontes.subtitulo,
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
};

export function Botao({
  titulo,
  onPress,
  carregando = false,
  disabled = false,
  variante = 'primario',
  estilo,
}) {
  const estaDesabilitado = disabled || carregando;
  const visual = VARIANTES[variante] || VARIANTES.primario;

  return (
    <Pressable
      onPress={onPress}
      disabled={estaDesabilitado}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: estaDesabilitado, busy: carregando }}
      style={({ pressed }) => [
        {
          backgroundColor: visual.fundo,
          minHeight: 58,
          paddingVertical: 16,
          paddingHorizontal: 20,
          borderRadius: raios.pilula,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 12,
          opacity: estaDesabilitado ? 0.6 : pressed ? 0.9 : 1,
          ...(visual.borda ? { borderWidth: 1, borderColor: visual.borda } : null),
          ...visual.sombra,
        },
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={visual.texto} />
      ) : (
        <Text
          style={{
            color: visual.texto,
            fontFamily: visual.fonte || fontes.titulo,
            fontSize: visual.tamanho || 17,
            lineHeight: visual.linha || 25.5,
          }}
        >
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}
