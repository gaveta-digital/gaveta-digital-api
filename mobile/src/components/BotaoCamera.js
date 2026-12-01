import { Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, sombras } from '../theme';

// Botão flutuante para fotografar um comprovante (frame da Lista do Figma): círculo verde
// com a câmera branca em contorno e a sombra verde dos botões de ação principais. Só o
// ícone basta porque a Lista vazia, que é o que a pessoa vê na primeira vez, já tem o botão
// "Adicionar comprovante" com texto; o círculo só lembra a ação depois. O nome e a dica de
// acessibilidade dizem o que ele faz. Fica no canto inferior direito.
// Espaço a deixar no fim de uma lista que rola por baixo do botão: a altura dele (60), a
// distância da base (24) e uma folga (16). Com isso o último item rola para cima do botão
// e o preço, que fica à direita, nunca fica coberto.
export const ESPACO_PARA_O_BOTAO = 100;

export function BotaoCamera({ onPress, estilo }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Adicionar comprovante"
      accessibilityHint="Abre a câmera para fotografar um comprovante"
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
      <Ionicons name="camera-outline" size={28} color="#FFFFFF" />
    </Pressable>
  );
}
