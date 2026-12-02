import { Text, View } from 'react-native';
import { cores, raios } from '../theme';
import { fontes } from '../theme/fontes';

// Fundo do campo que a IA não leu: um ciano bem claro, a cor de destaque do app.
const FUNDO_DESTAQUE = 'rgba(92, 214, 235, 0.12)';

// Peças comuns dos campos de formulário (texto, data, categoria), para todos terem
// o mesmo rótulo, a mesma caixa e as mesmas mensagens.

export function RotuloCampo({ texto }) {
  if (!texto) return null;

  return (
    <Text
      style={{
        fontFamily: fontes.textoForte,
        fontSize: 12,
        lineHeight: 18,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: cores.textoFiltro,
        marginBottom: 7,
      }}
    >
      {texto}
    </Text>
  );
}

// Estilo da caixa do campo. Prioridade da borda: erro (vermelha), erro de
// credencial, campo em uso (azul-marinho, como no Figma), destaque (ciano, "complete
// este campo") e a borda normal.
export function estiloDaCaixaDoCampo({ erro, destacarErro = false, destaque = false, multilinha = false, focado = false }) {
  const corBorda = erro
    ? cores.perigo
    : destacarErro
      ? cores.erroBordaCampo
      : focado
        ? cores.primaria
        : destaque
          ? cores.destaque
          : cores.borda;

  return {
    flexDirection: 'row',
    alignItems: multilinha ? 'flex-start' : 'center',
    gap: 10,
    minHeight: multilinha ? 100 : 52,
    backgroundColor: destaque && !erro ? FUNDO_DESTAQUE : focado ? cores.cartao : cores.campoFundo,
    borderWidth: 1,
    borderColor: corBorda,
    borderRadius: raios.campo,
    paddingHorizontal: 16,
  };
}

// Embaixo do campo: o erro (vermelho, com o ponto) ou, sem erro, a dica de
// preenchimento (azul-marinho). O erro é anunciado ao leitor de tela.
export function MensagemDoCampo({ erro, dica }) {
  if (erro) {
    return (
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 6 }}
      >
        <Text
          style={{
            fontFamily: fontes.textoNegrito,
            fontSize: 12.5,
            lineHeight: 18.75,
            color: cores.perigo,
          }}
        >
          •
        </Text>
        <Text
          style={{
            flex: 1,
            fontFamily: fontes.textoNegrito,
            fontSize: 12.5,
            lineHeight: 18.75,
            color: cores.perigo,
          }}
        >
          {erro}
        </Text>
      </View>
    );
  }

  if (dica) {
    return (
      <Text
        style={{
          fontFamily: fontes.textoMedio,
          fontSize: 12.5,
          lineHeight: 18.75,
          color: cores.primaria,
          marginTop: 6,
        }}
      >
        {dica}
      </Text>
    );
  }

  return null;
}
