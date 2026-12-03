import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Diz se o usuário pediu "reduzir movimento" nos ajustes do celular (e acompanha se ele
// mudar com o app aberto). Animações que repetem sem parar devem ficar paradas quando
// for true.
export function useReduzirMovimento() {
  const [reduzir, setReduzir] = useState(false);

  useEffect(() => {
    let ativo = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => {
        if (ativo) setReduzir(Boolean(valor));
      })
      .catch(() => {});
    const assinatura = AccessibilityInfo.addEventListener('reduceMotionChanged', (valor) => {
      if (ativo) setReduzir(Boolean(valor));
    });

    return () => {
      ativo = false;
      assinatura?.remove?.();
    };
  }, []);

  return reduzir;
}
