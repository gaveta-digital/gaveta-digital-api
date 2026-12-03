import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios } from '../theme';
import { fontes } from '../theme/fontes';
import { formatarMesAno } from '../utils/mes';

// Seta desabilitada do seletor (frame "Resumo do mês - sem gastos" do Figma).
const COR_SETA_DESABILITADA = 'rgba(255, 255, 255, 0.25)';

function Seta({ icone, rotulo, desabilitada, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitada}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desabilitada }}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icone} size={22} color={desabilitada ? COR_SETA_DESABILITADA : cores.destaque} />
    </Pressable>
  );
}

// Seletor de mês do cabeçalho do Resumo: ‹ Novembro 2026 ›. As setas têm 44 de área de
// toque; o mês é anunciado ao leitor de tela quando muda. Fora do mês atual aparece o
// atalho "Voltar para o mês atual".
export function SeletorDeMes({
  mes,
  anteriorDesabilitado,
  posteriorDesabilitado,
  foraDoMesAtual,
  onAnterior,
  onPosterior,
  onMesAtual,
}) {
  return (
    <View>
      <View
        style={{
          backgroundColor: cores.superficieSobrePrimaria,
          borderRadius: raios.pilula,
          paddingHorizontal: 8,
          paddingVertical: 6,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Seta icone="chevron-back" rotulo="Mês anterior" desabilitada={anteriorDesabilitado} onPress={onAnterior} />
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontFamily: fontes.titulo, fontSize: 16, lineHeight: 24, color: '#FFFFFF' }}
        >
          {mes ? formatarMesAno(mes) : ' '}
        </Text>
        <Seta icone="chevron-forward" rotulo="Próximo mês" desabilitada={posteriorDesabilitado} onPress={onPosterior} />
      </View>

      {foraDoMesAtual ? (
        <Pressable
          onPress={onMesAtual}
          accessibilityRole="button"
          accessibilityLabel="Voltar para o mês atual"
          style={({ pressed }) => ({
            alignSelf: 'center',
            marginTop: 10,
            minHeight: 40,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 12,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="calendar-outline" size={16} color={cores.destaque} />
          <Text style={{ fontFamily: fontes.titulo, fontSize: 14, color: cores.destaque }}>Voltar para o mês atual</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
