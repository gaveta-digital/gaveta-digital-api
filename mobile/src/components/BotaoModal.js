import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { cores, raios } from '../theme';
import { fontes } from '../theme/fontes';

const VARIANTES = {
  secundario: { fundo: '#FFFFFF', borda: cores.borda, texto: cores.textoCorpo },
  sucesso: { fundo: cores.sucesso, borda: cores.sucesso, texto: '#FFFFFF' },
  primario: { fundo: cores.primaria, borda: cores.primaria, texto: '#FFFFFF' },
  perigo: { fundo: cores.perigo, borda: cores.perigo, texto: '#FFFFFF' },
};

// Botão dos modais (Cancelar, Salvar, Excluir, Entendi).
export function BotaoModal({ titulo, onPress, variante = 'secundario', carregando = false, desabilitado = false, estilo }) {
  const visual = VARIANTES[variante] || VARIANTES.secundario;
  const inativo = carregando || desabilitado;

  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      style={({ pressed }) => [
        estilos.botao,
        { backgroundColor: visual.fundo, borderColor: visual.borda },
        pressed && estilos.pressionado,
        inativo && estilos.inativo,
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={visual.texto} size="small" />
      ) : (
        <Text style={[estilos.texto, { color: visual.texto }]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    flex: 1,
    minHeight: 48,
    borderRadius: raios.pilula,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    fontFamily: fontes.titulo,
    fontSize: 15,
  },
  pressionado: {
    opacity: 0.8,
  },
  inativo: {
    opacity: 0.6,
  },
});
