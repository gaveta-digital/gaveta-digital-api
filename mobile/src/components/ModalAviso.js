import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { BotaoModal } from './BotaoModal';
import { ModalBase } from './ModalBase';

// Aviso de que uma ação não pôde ser feita: ícone, título curto, explicação com o
// próximo passo e um único botão.
export function ModalAviso({ visivel, titulo, descricao, textoBotao = 'Entendi', aoFechar }) {
  return (
    <ModalBase visivel={visivel} aoFechar={aoFechar}>
      <View style={estilos.conteudo}>
        <View style={estilos.circulo}>
          <Ionicons name="alert-circle-outline" size={30} color={cores.perigo} />
        </View>
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={estilos.descricao} accessibilityRole="alert">
          {descricao}
        </Text>
      </View>
      <View style={estilos.botoes}>
        <BotaoModal titulo={textoBotao} variante="primario" onPress={aoFechar} />
      </View>
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  conteudo: {
    alignItems: 'center',
  },
  circulo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: cores.perigoFundo,
    borderWidth: 1,
    borderColor: cores.perigoBorda,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 20,
    lineHeight: 30,
    color: cores.textoPrincipal,
    textAlign: 'center',
    marginBottom: 8,
  },
  descricao: {
    fontFamily: fontes.texto,
    fontSize: 14,
    lineHeight: 21,
    color: cores.textoFiltro,
    textAlign: 'center',
    marginBottom: 24,
  },
  botoes: {
    flexDirection: 'row',
  },
});
