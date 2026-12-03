import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';

// Variantes `destaque` e `translucido`: para telas de fundo azul-marinho.
// `icone` (nome do Ionicons) aparece antes do título: ajuda a reconhecer a ação sem
// depender só da cor. `perigoContorno` é o "Descartar" do Figma: fundo branco, borda rosa e texto vermelho,
// sem sombra.
const VARIANTES = {
  primario: { fundo: cores.primaria, texto: '#FFFFFF', sombra: sombras.botaoPrimario },
  // Desabilitado fica cinza, claramente inativo (em vez de um verde apagado).
  sucesso: {
    fundo: cores.sucesso,
    texto: '#FFFFFF',
    sombra: sombras.botaoSucesso,
    fundoDesabilitado: cores.borda,
    textoDesabilitado: cores.textoSecundario,
  },
  // Editar, no Detalhe do comprovante: azul, sem sombra.
  primarioPlano: {
    fundo: cores.primaria,
    texto: '#FFFFFF',
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  // Excluir: o vermelho padrão do app, sólido (o rosa claro do protótipo ficava apagado).
  perigo: {
    fundo: cores.perigo,
    texto: '#FFFFFF',
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  // Cancelar e ações que não são destrutivas: fundo branco, borda cinza e texto escuro.
  neutro: {
    fundo: cores.cartao,
    texto: cores.textoCorpo,
    borda: cores.borda,
    fonte: fontes.subtitulo,
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  // Para fundo azul-marinho (câmera e Processando): ação principal em ciano e ação
  // secundária translúcida.
  destaque: {
    fundo: cores.destaque,
    texto: cores.primaria,
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  translucido: {
    fundo: cores.superficieSobrePrimaria,
    texto: '#FFFFFF',
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
  // "Sair" do Figma: fundo rosa claro, borda rosa e texto vermelho. Chama menos atenção que o
  // vermelho cheio, que fica para o que apaga dados (Excluir).
  perigoSuave: {
    fundo: cores.perigoFundo,
    texto: cores.perigo,
    borda: cores.perigoBorda,
    tamanho: 15,
    linha: 22.5,
    sombra: {},
  },
  perigoContorno: {
    fundo: cores.cartao,
    texto: cores.perigo,
    borda: cores.perigoBorda,
    fonte: fontes.subtitulo,
    tamanho: 16,
    linha: 24,
    sombra: {},
  },
};

export function Botao({
  titulo,
  onPress,
  carregando = false,
  disabled = false,
  variante = 'primario',
  icone,
  dicaDeAcessibilidade,
  estilo,
}) {
  const estaDesabilitado = disabled || carregando;
  const visual = VARIANTES[variante] || VARIANTES.primario;
  const inativo = disabled && !carregando && Boolean(visual.fundoDesabilitado);
  const fundo = inativo ? visual.fundoDesabilitado : visual.fundo;
  const corTexto = inativo ? visual.textoDesabilitado : visual.texto;

  return (
    <Pressable
      onPress={onPress}
      disabled={estaDesabilitado}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dicaDeAcessibilidade}
      accessibilityState={{ disabled: estaDesabilitado, busy: carregando }}
      style={({ pressed }) => [
        {
          backgroundColor: fundo,
          minHeight: 58,
          paddingVertical: 16,
          paddingHorizontal: 20,
          borderRadius: raios.pilula,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 12,
          opacity: inativo ? 1 : estaDesabilitado ? 0.6 : pressed ? 0.9 : 1,
          ...(visual.borda ? { borderWidth: 1, borderColor: visual.borda } : null),
          ...(inativo ? null : visual.sombra),
        },
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={visual.texto} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icone ? <Ionicons name={icone} size={(visual.tamanho || 17) + 3} color={corTexto} /> : null}
          <Text
            style={{
              color: corTexto,
              fontFamily: visual.fonte || fontes.titulo,
              fontSize: visual.tamanho || 17,
              lineHeight: visual.linha || 25.5,
            }}
          >
            {titulo}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
