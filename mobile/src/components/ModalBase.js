import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
} from 'react-native';
import { cores, sombras } from '../theme';

// Base dos modais do app: fundo escuro, cartão centralizado e teclado.
// - tocar no cartão fora de um campo fecha o teclado;
// - tocar no fundo escuro com o teclado aberto fecha só o teclado (não perde o que foi
//   digitado por um toque sem querer); com o teclado já fechado, fecha o modal;
// - o cartão sobe junto com o teclado, que não cobre os botões;
// - `accessibilityViewIsModal` faz o leitor de tela ignorar a tela de trás.
export function ModalBase({ visivel, aoFechar, children }) {
  const aoTocarNoFundo = () => {
    if (Keyboard.isVisible()) Keyboard.dismiss();
    else aoFechar?.();
  };

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={aoFechar}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={estilos.raiz}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        accessibilityViewIsModal
      >
        <Pressable testID="fundo-do-modal" style={estilos.fundo} onPress={aoTocarNoFundo} accessible={false}>
          <Pressable testID="cartao-do-modal" style={estilos.cartao} onPress={Keyboard.dismiss} accessible={false}>
            {children}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  raiz: {
    flex: 1,
  },
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cartao: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: cores.cartao,
    borderRadius: 20,
    padding: 24,
    ...sombras.destaque,
  },
});
