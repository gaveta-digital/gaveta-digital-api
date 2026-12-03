import { Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { Botao } from './Botao';

export function ErroConexao({ tentarNovamente, mensagem = 'Não foi possível carregar os dados.' }) {
  return (
    <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
      <Text
        accessibilityRole="alert"
        style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoCorpo, textAlign: 'center' }}
      >
        {mensagem}
      </Text>
      <Botao
        titulo="Tentar de novo"
        onPress={tentarNovamente}
      />
    </View>
  );
}
