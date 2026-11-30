import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { BotaoModal } from './BotaoModal';
import { ModalBase } from './ModalBase';

// Confirmação de uma ação sem volta (por exemplo, excluir uma categoria).
export function ModalConfirmacao({
  visivel,
  titulo,
  descricao,
  textoConfirmar = 'Excluir',
  carregando = false,
  aoConfirmar,
  aoCancelar,
}) {
  return (
    <ModalBase visivel={visivel} aoFechar={aoCancelar}>
      <Text style={estilos.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      {descricao ? <Text style={estilos.descricao}>{descricao}</Text> : null}
      <View style={estilos.botoes}>
        <BotaoModal titulo="Cancelar" onPress={aoCancelar} desabilitado={carregando} />
        <BotaoModal titulo={textoConfirmar} variante="perigo" onPress={aoConfirmar} carregando={carregando} />
      </View>
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 19,
    lineHeight: 28,
    color: cores.textoPrincipal,
    marginBottom: 8,
  },
  descricao: {
    fontFamily: fontes.texto,
    fontSize: 14,
    lineHeight: 21,
    color: cores.textoFiltro,
    marginBottom: 20,
  },
  botoes: {
    flexDirection: 'row',
    gap: 12,
  },
});
