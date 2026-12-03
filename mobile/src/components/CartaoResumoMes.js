import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { formatarMoeda } from '../utils/formatacao';
import { formatarMesAno } from '../utils/mes';

const rotulo = { fontFamily: fontes.textoMedio, fontSize: 12, lineHeight: 18, color: 'rgba(255, 255, 255, 0.8)' };
const numero = {
  fontFamily: fontes.titulo,
  fontSize: 26,
  lineHeight: 34,
  color: '#FFFFFF',
  fontVariant: ['tabular-nums'],
};

// Cartão translúcido do resumo do mês, dentro do cabeçalho azul (frame da Lista do Figma):
// total gasto, quantidade de comprovantes e o atalho para o Resumo por categoria. Mostra
// carregamento e erro (com "Tentar de novo") no lugar dos números.
export function CartaoResumoMes({ resumo, carregando, erro, aoTentarDeNovo, aoAbrir }) {
  const moldura = {
    marginTop: 18,
    padding: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  };

  if (carregando) {
    return (
      <View style={[moldura, { minHeight: 120, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color="#FFFFFF" accessibilityLabel="Carregando o resumo do mês" />
      </View>
    );
  }

  if (erro) {
    return (
      <View style={moldura} accessibilityRole="alert">
        <Text style={{ fontFamily: fontes.textoMedio, fontSize: 14, lineHeight: 21, color: '#FFFFFF' }}>{erro}</Text>
        <Pressable
          onPress={aoTentarDeNovo}
          accessibilityRole="button"
          accessibilityLabel="Tentar de novo"
          hitSlop={8}
          style={{ marginTop: 10, minHeight: 40, justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: fontes.titulo, fontSize: 14, color: cores.destaque }}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }

  const total = formatarMoeda(resumo?.total ?? 0);
  const quantidade = resumo?.quantidade ?? 0;
  const mes = resumo?.mes ? formatarMesAno(resumo.mes) : '';

  return (
    <Pressable
      onPress={aoAbrir}
      accessibilityRole="button"
      accessibilityLabel={`Resumo${mes ? ` de ${mes}` : ' do mês'}: total ${total}, ${quantidade} ${quantidade === 1 ? 'comprovante' : 'comprovantes'}`}
      accessibilityHint="Abre o resumo por categoria"
      style={({ pressed }) => [moldura, { opacity: pressed ? 0.9 : 1 }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={rotulo}>Total do mês</Text>
          <Text style={numero} numberOfLines={1} adjustsFontSizeToFit>{total}</Text>
        </View>
        <View style={{ width: 1, alignSelf: 'stretch', marginHorizontal: 16, backgroundColor: 'rgba(255, 255, 255, 0.25)' }} />
        <View style={{ minWidth: 96 }}>
          <Text style={rotulo}>Comprovantes</Text>
          <Text style={numero}>{quantidade}</Text>
        </View>
      </View>

      <View style={{ height: 1, marginVertical: 12, backgroundColor: 'rgba(255, 255, 255, 0.25)' }} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontFamily: fontes.titulo, fontSize: 13, color: cores.destaque }} numberOfLines={1}>
          {mes ? `Resumo de ${mes}` : 'Resumo do mês'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ fontFamily: fontes.titulo, fontSize: 13, color: cores.destaque }}>Ver por categoria</Text>
          <Ionicons name="chevron-forward" size={14} color={cores.destaque} />
        </View>
      </View>
    </Pressable>
  );
}
