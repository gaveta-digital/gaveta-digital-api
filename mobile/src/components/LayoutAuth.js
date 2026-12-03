import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, raios, sombras } from '../theme';

// Base das telas de Login e Cadastro: faixa azul-marinho no alto (com o `cabecalho` dentro) e
// um cartão branco de cantos arredondados que sobe 24 px por cima dela, com o formulário
// (`children`). Cuida do teclado, da rolagem e da área segura.
//
// `topoMinimo` e `folgaDoTopo` dão o espaço acima do cabeçalho: o maior entre o mínimo e a
// área segura mais a folga (relógio e notch). `baixoDoCabecalho` e `topoDoCartao` são os
// espaços de cada frame do Figma (`ladosDoCabecalho` é o recuo nas laterais).
export function LayoutAuth({
  cabecalho,
  topoMinimo = 48,
  folgaDoTopo = 24,
  baixoDoCabecalho = 64,
  ladosDoCabecalho = 32,
  topoDoCartao = 36,
  children,
}) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cores.cartao }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View
          testID="cabecalho-auth"
          style={{
            backgroundColor: cores.primaria,
            paddingTop: Math.max(topoMinimo, insets.top + folgaDoTopo),
            paddingBottom: baixoDoCabecalho,
            paddingHorizontal: ladosDoCabecalho,
            alignItems: 'center',
          }}
        >
          {cabecalho}
        </View>

        <View
          testID="cartao-auth"
          style={{
            flex: 1,
            backgroundColor: cores.cartao,
            marginTop: -24,
            borderTopLeftRadius: raios.cartaoTopo,
            borderTopRightRadius: raios.cartaoTopo,
            paddingHorizontal: 28,
            paddingTop: topoDoCartao,
            paddingBottom: Math.max(40, insets.bottom + 24),
            ...sombras.cartaoTopo,
          }}
        >
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
