import { BotaoFlutuante, ESPACO_PARA_O_BOTAO } from './BotaoFlutuante';

export { ESPACO_PARA_O_BOTAO };

// Botão flutuante para fotografar um comprovante (frame da Lista do Figma): círculo verde
// com a câmera branca em contorno. Só o ícone basta porque a Lista vazia, que é o que a
// pessoa vê na primeira vez, já tem o botão "Adicionar comprovante" com texto; o círculo só
// lembra a ação depois.
export function BotaoCamera({ onPress, estilo }) {
  return (
    <BotaoFlutuante
      icone="camera-outline"
      rotulo="Adicionar comprovante"
      dica="Abre a câmera para fotografar um comprovante"
      onPress={onPress}
      estilo={estilo}
    />
  );
}
