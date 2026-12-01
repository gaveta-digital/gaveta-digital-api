import {
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { estiloDaCaixaDoCampo, MensagemDoCampo, RotuloCampo } from './CampoBase';

// Campo de texto do app.
// - `erro`: mensagem vermelha embaixo e borda vermelha.
// - `destaque` + `dica`: pede para a pessoa completar o campo (borda e fundo em
//   ciano, dica embaixo), por exemplo o que a IA não leu.
// - `prefixo`: texto fixo antes do que se digita (o "R$" do valor).
// - `multilinha`: caixa alta para textos longos (observações).
export function CampoTexto({
  label,
  erro,
  dica,
  destacarErro = false,
  destaque = false,
  multilinha = false,
  prefixo,
  iconeEsquerda,
  iconeDireita,
  onPressIconeDireita,
  labelIconeDireita,
  estiloContainer,
  style,
  ...props
}) {
  return (
    <View style={[{ marginBottom: 16 }, estiloContainer]}>
      <RotuloCampo texto={label} />
      <View style={estiloDaCaixaDoCampo({ erro, destacarErro, destaque, multilinha })}>
        {iconeEsquerda ? (
          <Ionicons name={iconeEsquerda} size={18} color={cores.textoSecundario} />
        ) : null}
        {prefixo ? (
          <Text
            style={{
              fontFamily: fontes.subtitulo,
              fontSize: 16,
              lineHeight: 24,
              color: cores.textoFiltro,
              alignSelf: 'center',
              marginRight: -2,
            }}
          >
            {prefixo}
          </Text>
        ) : null}
        <TextInput
          placeholderTextColor={cores.textoPlaceholder}
          accessibilityLabel={label}
          multiline={multilinha || undefined}
          textAlignVertical={multilinha ? 'top' : undefined}
          {...props}
          style={[
            {
              flex: 1,
              paddingVertical: multilinha ? 13 : 14,
              fontFamily: fontes.texto,
              fontSize: 15,
              color: cores.textoPrincipal,
            },
            multilinha ? { minHeight: 100 } : null,
            style,
          ]}
        />
        {iconeDireita ? (
          <Pressable
            onPress={onPressIconeDireita}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={labelIconeDireita}
          >
            <Ionicons name={iconeDireita} size={18} color={cores.textoSecundario} />
          </Pressable>
        ) : null}
      </View>
      <MensagemDoCampo erro={erro} dica={dica} />
    </View>
  );
}
