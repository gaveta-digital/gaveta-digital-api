import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { BotaoModal } from './BotaoModal';
import { CampoTexto } from './CampoTexto';
import { ModalBase } from './ModalBase';

// Modal com o campo de nome, usado em "Nova categoria" e "Editar categoria".
export function ModalCategoria({
  visivel,
  titulo,
  valor,
  aoMudar,
  placeholder,
  erro,
  carregando = false,
  aoSalvar,
  aoCancelar,
}) {
  return (
    <ModalBase visivel={visivel} aoFechar={aoCancelar}>
      <Text style={estilos.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      <CampoTexto
        label="NOME DA CATEGORIA"
        placeholder={placeholder}
        value={valor}
        onChangeText={aoMudar}
        erro={erro}
        autoCapitalize="words"
        maxLength={50}
        returnKeyType="done"
        onSubmitEditing={aoSalvar}
        editable={!carregando}
        autoFocus
      />
      <View style={estilos.botoes}>
        <BotaoModal titulo="Cancelar" onPress={aoCancelar} desabilitado={carregando} />
        <BotaoModal titulo="Salvar" variante="sucesso" onPress={aoSalvar} carregando={carregando} />
      </View>
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 20,
    lineHeight: 30,
    color: cores.primaria,
    marginBottom: 18,
  },
  botoes: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
