import { useCallback, useMemo, useState } from 'react';
import {
  camposParaDestacar,
  montarAlteracoes,
  validarComprovante,
  valoresDoFormulario,
} from '../utils/comprovante';

// Estado do formulário do comprovante, igual na Revisão e na edição do Detalhe:
// os valores digitados, os erros por campo, o destaque dos campos que a IA não
// leu e só o que mudou em relação ao comprovante recebido (para a PATCH).
export function useFormComprovante(comprovante) {
  const [valores, setValores] = useState(() => valoresDoFormulario(comprovante));
  const [erros, setErros] = useState({});

  // Mexer em um campo limpa o erro dele.
  const alterar = useCallback((campo, valor) => {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErros((atuais) => {
      if (!atuais[campo]) return atuais;
      const restantes = { ...atuais };
      delete restantes[campo];
      return restantes;
    });
  }, []);

  const destacar = useMemo(() => camposParaDestacar(comprovante, valores), [comprovante, valores]);
  const alteracoes = useMemo(() => montarAlteracoes(comprovante, valores), [comprovante, valores]);

  // Valida e mostra os erros; devolve true quando está tudo certo.
  const validar = useCallback((categorias) => {
    const encontrados = validarComprovante(valores, { categorias });
    setErros(encontrados);
    return Object.keys(encontrados).length === 0;
  }, [valores]);

  return {
    valores,
    erros,
    destacar,
    alteracoes,
    alterado: Object.keys(alteracoes).length > 0,
    alterar,
    validar,
    definirErros: setErros,
  };
}
