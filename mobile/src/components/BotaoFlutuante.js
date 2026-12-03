import { Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, sombras } from '../theme';

// Espaço a deixar no fim de uma lista que rola por baixo do botão: a altura dele (60), a
// distância da base (24) e uma folga (16). Com isso o último item rola para cima do botão
// e o que fica à direita (como o preço) nunca fica coberto.
export const ESPACO_PARA_O_BOTAO = 100;

// Botão redondo e verde, flutuando no canto inferior direito (a ação principal da tela,
// como a câmera na Lista). Só o ícone aparece; o nome e a dica de acessibilidade dizem o
// que ele faz.
export function BotaoFlutuante({ icone, tamanhoDoIcone = 28, rotulo, dica, onPress, estilo }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityHint={dica}
      style={({ pressed }) => [
        {
          position: 'absolute',
          right: 20,
          bottom: 24,
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: cores.sucesso,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          ...sombras.botaoSucesso,
        },
        estilo,
      ]}
    >
      <Ionicons name={icone} size={tamanhoDoIcone} color="#FFFFFF" />
    </Pressable>
  );
}
