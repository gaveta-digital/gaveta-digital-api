import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';

// Linha tocável de um menu: ícone num círculo suave, título, descrição opcional e a seta
// que indica que abre outra tela. Sozinha vira um cartão; com `plana`, sem fundo nem sombra,
// para ficar dentro de um cartão que agrupa várias linhas.
export function LinhaDeNavegacao({ icone, titulo, descricao, dica, onPress, plana = false, estilo }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dica}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          minHeight: 64,
          paddingHorizontal: 18,
          paddingVertical: 14,
          opacity: pressed ? 0.85 : 1,
          ...(plana ? null : { backgroundColor: cores.cartao, borderRadius: raios.cartao, ...sombras.leve }),
        },
        estilo,
      ]}
    >
      <View
        accessible={false}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: cores.primariaClara,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icone} size={20} color={cores.primaria} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fontes.subtitulo, fontSize: 16, lineHeight: 24, color: cores.textoPrincipal }}>
          {titulo}
        </Text>
        {descricao ? (
          <Text style={{ fontFamily: fontes.texto, fontSize: 13, lineHeight: 19.5, color: cores.textoFiltro }}>
            {descricao}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={cores.textoSecundario} />
    </Pressable>
  );
}
