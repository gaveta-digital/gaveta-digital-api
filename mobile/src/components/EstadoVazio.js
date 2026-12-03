import { Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';

export function EstadoVazio({ texto = 'Nenhum item encontrado.' }) {
  return (
    <View style={{ padding: 24, alignItems: 'center' }}>
      <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoFiltro, textAlign: 'center' }}>
        {texto}
      </Text>
    </View>
  );
}
