import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// Diz se o teclado está aberto. Telas com botões fixos no rodapé usam para escondê-los
// enquanto a pessoa digita: sobra a tela toda para ver o campo, e os botões voltam
// quando o teclado fecha.
export function useTecladoVisivel() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const aoAbrir = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisivel(true));
    const aoFechar = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisivel(false));

    return () => {
      aoAbrir.remove();
      aoFechar.remove();
    };
  }, []);

  return visivel;
}
