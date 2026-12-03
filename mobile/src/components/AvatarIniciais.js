import { Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { iniciaisNome } from '../utils/formatacao';

// Círculo com as iniciais do usuário conforme os frames "Tela 6 - Perfil" e "Editar nome" do Figma.
export function AvatarIniciais({ nome, tamanho = 84, estilo }) {
  const tamanhoTexto = Math.round(tamanho * 0.38);

  return (
    <View
      accessible={false}
      style={[
        {
          width: tamanho,
          height: tamanho,
          borderRadius: tamanho / 2,
          backgroundColor: cores.destaque,
          borderWidth: 2,
          borderColor: 'rgba(255, 255, 255, 0.35)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        estilo,
      ]}
    >
      <Text
        style={{
          fontFamily: fontes.tituloForte,
          fontSize: tamanhoTexto,
          color: cores.primaria,
          textAlign: 'center',
        }}
      >
        {iniciaisNome(nome)}
      </Text>
    </View>
  );
}
