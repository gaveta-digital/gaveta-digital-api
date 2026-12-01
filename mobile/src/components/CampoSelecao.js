import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { estiloDaCaixaDoCampo, MensagemDoCampo, RotuloCampo } from './CampoBase';

// Campo que não se digita: ao tocar abre uma escolha (o seletor de data, a lista
// de categorias). Tem a mesma aparência dos campos de texto, com o ícone do lado
// direito (calendário ou seta). `valor` é o texto mostrado; sem valor aparece o
// `placeholder` em cinza.
export function CampoSelecao({
  label,
  valor,
  placeholder,
  icone = 'chevron-down',
  esquerda,
  erro,
  dica,
  destaque = false,
  desabilitado = false,
  onPress,
  dicaDeAcessibilidade,
  estiloContainer,
}) {
  const temValor = typeof valor === 'string' && valor !== '';

  return (
    <View style={[{ marginBottom: 16 }, estiloContainer]}>
      <RotuloCampo texto={label} />
      <Pressable
        onPress={onPress}
        disabled={desabilitado}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${temValor ? valor : 'não informado'}`}
        accessibilityHint={dicaDeAcessibilidade}
        accessibilityState={{ disabled: desabilitado }}
        style={({ pressed }) => [
          estiloDaCaixaDoCampo({ erro, destaque }),
          { justifyContent: 'space-between', opacity: desabilitado ? 0.6 : pressed ? 0.85 : 1 },
        ]}
      >
        {esquerda}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            paddingVertical: 14,
            fontFamily: fontes.texto,
            fontSize: 15,
            color: temValor ? cores.textoPrincipal : cores.textoPlaceholder,
          }}
        >
          {temValor ? valor : placeholder}
        </Text>
        <Ionicons name={icone} size={icone === 'chevron-down' ? 16 : 18} color={cores.textoSecundario} />
      </Pressable>
      <MensagemDoCampo erro={erro} dica={dica} />
    </View>
  );
}
