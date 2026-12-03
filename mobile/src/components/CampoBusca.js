import { Pressable, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios } from '../theme';
import { fontes } from '../theme/fontes';

// Barra de busca da Lista: caixa branca arredondada com lupa, como no Figma, e um botão
// para limpar o texto quando há algo digitado.
export function CampoBusca({ valor, aoMudar, placeholder = 'Buscar comprovantes...', maxLength }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 52,
        backgroundColor: '#FFFFFF',
        borderRadius: raios.campo,
        paddingHorizontal: 16,
      }}
    >
      <Ionicons name="search-outline" size={20} color={cores.textoFiltro} />
      <TextInput
        value={valor}
        onChangeText={aoMudar}
        placeholder={placeholder}
        placeholderTextColor={cores.textoFiltro}
        accessibilityLabel="Buscar comprovantes"
        returnKeyType="search"
        autoCorrect={false}
        maxLength={maxLength}
        style={{
          flex: 1,
          paddingVertical: 14,
          fontFamily: fontes.texto,
          fontSize: 15,
          color: cores.textoPrincipal,
        }}
      />
      {valor ? (
        <Pressable
          onPress={() => aoMudar('')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
        >
          <Ionicons name="close-circle" size={20} color={cores.textoSecundario} />
        </Pressable>
      ) : null}
    </View>
  );
}
