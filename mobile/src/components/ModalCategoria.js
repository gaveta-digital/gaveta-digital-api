import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { BotaoModal } from './BotaoModal';
import { CampoTexto } from './CampoTexto';
import { IconeCategoria } from './IconeCategoria';
import { ModalBase } from './ModalBase';

export const TAMANHO_MAXIMO_DO_NOME = 50;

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
      <View style={estilos.cabecalho}>
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {/* Prévia: a cor e o ícone que a categoria vai ter com o nome digitado (sem nome,
            o cinza de "Outros"). Só enfeite: leitor de tela não precisa dela. */}
        <IconeCategoria testID="previa-da-categoria" nome={valor} tamanho={44} />
      </View>
      <CampoTexto
        label="NOME DA CATEGORIA"
        placeholder={placeholder}
        value={valor}
        onChangeText={aoMudar}
        erro={erro}
        autoCapitalize="words"
        maxLength={TAMANHO_MAXIMO_DO_NOME}
        returnKeyType="done"
        onSubmitEditing={aoSalvar}
        editable={!carregando}
        autoFocus
        estiloContainer={{ marginBottom: 4 }}
      />
      <Text
        accessibilityLabel={`${valor.length} de ${TAMANHO_MAXIMO_DO_NOME} caracteres`}
        style={estilos.contador}
      >
        {valor.length}/{TAMANHO_MAXIMO_DO_NOME}
      </Text>
      <View style={estilos.botoes}>
        <BotaoModal titulo="Cancelar" onPress={aoCancelar} desabilitado={carregando} />
        <BotaoModal titulo="Salvar" variante="sucesso" onPress={aoSalvar} carregando={carregando} />
      </View>
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  titulo: {
    flex: 1,
    fontFamily: fontes.titulo,
    fontSize: 20,
    lineHeight: 30,
    color: cores.primaria,
  },
  contador: {
    fontFamily: fontes.texto,
    fontSize: 12,
    lineHeight: 18,
    color: cores.textoSecundario,
    textAlign: 'right',
    marginBottom: 12,
  },
  botoes: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
