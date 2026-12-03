import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

const MARGEM = 12;

// Para onde rolar para o bloco ficar inteiro na área visível (a que sobra acima do
// teclado). Devolve null quando ele já está visível. Se o bloco não cabe, mostra o topo.
export function posicaoDeRolagem({ bloco, rolagemY, alturaVisivel, margem = MARGEM }) {
  const topo = bloco.y - margem;
  const base = bloco.y + bloco.altura + margem;

  if (bloco.altura + 2 * margem > alturaVisivel) {
    return Math.max(0, topo);
  }
  if (base > rolagemY + alturaVisivel) {
    return Math.max(0, base - alturaVisivel);
  }
  if (topo < rolagemY) {
    return Math.max(0, topo);
  }
  return null;
}

// Mantém o campo em uso sempre visível quando o teclado abre. O ajuste automático do
// iOS (automaticallyAdjustKeyboardInsets) não bastava: com texto longo o campo ficava
// atrás do teclado. Aqui:
// - mede a altura do teclado e, no iOS, abre esse espaço no fim do conteúdo
//   (`espacoDoTeclado`); no Android o sistema já redimensiona a tela;
// - ao focar um campo, rola só o suficiente para o bloco dele (card) ficar inteiro
//   acima do teclado (`aoFocarBloco({ y, altura })`), depois que o teclado abre;
// - `rolarParaBloco(bloco)` rola agora, sem esperar foco (para mostrar um campo com erro);
// - `propsDaRolagem` vai no ScrollView; `tecladoVisivel` serve para esconder botões fixos.
export function useRolagemComTeclado() {
  const ios = Platform.OS === 'ios';
  const rolagemRef = useRef(null);
  const rolagemYRef = useRef(0);
  const alturaDaRolagemRef = useRef(0);
  const alturaDoTecladoRef = useRef(0);
  const blocoPendenteRef = useRef(null);
  const [alturaDoTeclado, setAlturaDoTeclado] = useState(0);
  const [tecladoVisivel, setTecladoVisivel] = useState(false);

  useEffect(() => {
    const aoAbrir = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (evento) => {
      const altura = evento?.endCoordinates?.height ?? 0;
      alturaDoTecladoRef.current = altura;
      setAlturaDoTeclado(altura);
      setTecladoVisivel(true);
    });
    const aoFechar = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      alturaDoTecladoRef.current = 0;
      setAlturaDoTeclado(0);
      setTecladoVisivel(false);
    });

    return () => {
      aoAbrir.remove();
      aoFechar.remove();
    };
  }, [ios]);

  const rolarPara = useCallback((bloco) => {
    const alturaVisivel = alturaDaRolagemRef.current - (ios ? alturaDoTecladoRef.current : 0);
    const destino = posicaoDeRolagem({ bloco, rolagemY: rolagemYRef.current, alturaVisivel });

    if (destino !== null) {
      rolagemRef.current?.scrollTo({ y: destino, animated: true });
    }
  }, [ios]);

  // O foco acontece antes de o teclado abrir: guarda o bloco e rola quando a altura do
  // teclado chegar. Se o teclado já está aberto (ou no Android), rola logo.
  const aoFocarBloco = useCallback((bloco) => {
    blocoPendenteRef.current = bloco;

    if (!ios || alturaDoTecladoRef.current > 0) {
      setTimeout(() => rolarPara(bloco), 100);
    }
  }, [ios, rolarPara]);

  useEffect(() => {
    if (alturaDoTeclado > 0 && blocoPendenteRef.current) {
      const temporizador = setTimeout(() => rolarPara(blocoPendenteRef.current), 80);
      return () => clearTimeout(temporizador);
    }
    if (alturaDoTeclado === 0) {
      blocoPendenteRef.current = null;
    }
    return undefined;
  }, [alturaDoTeclado, rolarPara]);

  const propsDaRolagem = {
    ref: rolagemRef,
    scrollEventThrottle: 16,
    onScroll: (evento) => {
      rolagemYRef.current = evento.nativeEvent.contentOffset.y;
    },
    onLayout: (evento) => {
      alturaDaRolagemRef.current = evento.nativeEvent.layout.height;
    },
  };

  return {
    propsDaRolagem,
    tecladoVisivel,
    espacoDoTeclado: ios ? alturaDoTeclado : 0,
    aoFocarBloco,
    rolarParaBloco: rolarPara,
  };
}
