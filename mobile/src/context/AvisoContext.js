import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Toast } from '../components/Toast';

const AvisoContext = createContext(null);

export const DURACAO_DO_AVISO = 3000;

// Guarda o aviso curto que aparece por cima das telas. Fica na raiz do app, então
// o aviso continua na tela depois de uma navegação: a Revisão chama
// mostrarAviso('Comprovante salvo') e volta para a lista, que já aparece com ele.
export function AvisoProvider({ children, duracao = DURACAO_DO_AVISO }) {
  const [aviso, setAviso] = useState(null);
  const temporizadorRef = useRef(null);
  const contadorRef = useRef(0);

  const esconderAviso = useCallback(() => {
    clearTimeout(temporizadorRef.current);
    temporizadorRef.current = null;
    setAviso(null);
  }, []);

  // Um aviso novo substitui o que estiver na tela e reinicia a contagem.
  const mostrarAviso = useCallback((texto, tipo = 'sucesso') => {
    if (typeof texto !== 'string' || texto.trim() === '') return;

    clearTimeout(temporizadorRef.current);
    contadorRef.current += 1;
    setAviso({ id: contadorRef.current, texto, tipo });
    temporizadorRef.current = setTimeout(() => {
      temporizadorRef.current = null;
      setAviso(null);
    }, duracao);
  }, [duracao]);

  useEffect(() => () => clearTimeout(temporizadorRef.current), []);

  const valor = useMemo(() => ({ mostrarAviso, esconderAviso }), [mostrarAviso, esconderAviso]);

  return (
    <AvisoContext.Provider value={valor}>
      {children}
      {aviso ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
          <Toast key={aviso.id} texto={aviso.texto} tipo={aviso.tipo} />
        </View>
      ) : null}
    </AvisoContext.Provider>
  );
}

export function useAviso() {
  const contexto = useContext(AvisoContext);

  if (!contexto) {
    throw new Error('useAviso precisa estar dentro de um AvisoProvider.');
  }

  return contexto;
}
