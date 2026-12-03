import { Pressable, Text } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';

// Pílula de filtro da Lista (Todos, Alimentação...). A escolhida fica em azul-marinho com
// texto branco; as outras ficam em cinza claro. Altura mínima de 40 para o toque.
export function ChipFiltro({ titulo, selecionado, onPress, dica }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dica}
      accessibilityState={{ selected: selecionado }}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: 18,
        borderRadius: 20,
        justifyContent: 'center',
        backgroundColor: selecionado ? cores.primaria : '#F0F0F0',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text
        style={{
          fontFamily: selecionado ? fontes.titulo : fontes.subtitulo,
          fontSize: 14,
          lineHeight: 21,
          color: selecionado ? '#FFFFFF' : '#616161',
        }}
      >
        {titulo}
      </Text>
    </Pressable>
  );
}
