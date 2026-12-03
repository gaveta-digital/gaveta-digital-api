import { View } from 'react-native';
import { raios } from '../theme';

const BLOCO = '#E6E6E6';

// Espaço reservado enquanto o resumo carrega: dois blocos de métrica e o cartão de
// categorias, cinza e do mesmo tamanho do conteúdo, para a tela não "pular" quando os
// números chegam. Para o leitor de tela é um aviso só de "Carregando".
export function EsqueletoDoResumo() {
  return (
    <View accessible accessibilityLabel="Carregando o resumo do mês" accessibilityRole="progressbar" accessibilityState={{ busy: true }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1, height: 134, borderRadius: raios.cartao, backgroundColor: BLOCO }} />
        <View style={{ flex: 1, height: 134, borderRadius: raios.cartao, backgroundColor: BLOCO }} />
      </View>
      <View style={{ marginTop: 20, height: 280, borderRadius: raios.cartaoGrande, backgroundColor: BLOCO }} />
    </View>
  );
}
