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
//
// Antes da primeira tentativa de salvar, nenhum erro de validação aparece. Depois
// dela, a validação roda a cada mudança: o erro some assim que o campo fica certo.
// Erros vindos da API (definirErros) somem quando o campo é alterado.
export function useFormComprovante(comprovante) {
  const [valores, setValores] = useState(() => valoresDoFormulario(comprovante));
  const [tentou, setTentou] = useState(false);
  const [categorias, setCategorias] = useState(undefined);
  const [errosDaApi, setErrosDaApi] = useState({});

  const errosDeValidacao = useMemo(
    () => (tentou ? validarComprovante(valores, { categorias }) : {}),
    [tentou, valores, categorias]
  );
  const erros = useMemo(() => ({ ...errosDaApi, ...errosDeValidacao }), [errosDaApi, errosDeValidacao]);

  const alterar = useCallback((campo, valor) => {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    setErrosDaApi((atuais) => {
      if (!atuais[campo]) return atuais;
      const restantes = { ...atuais };
      delete restantes[campo];
      return restantes;
    });
  }, []);

  const destacar = useMemo(() => camposParaDestacar(comprovante, valores), [comprovante, valores]);
  const alteracoes = useMemo(() => montarAlteracoes(comprovante, valores), [comprovante, valores]);

  // Primeira tentativa (ou nova): liga a validação ao vivo e devolve se está tudo certo.
  const validar = useCallback((categoriasDoUsuario) => {
    setCategorias(categoriasDoUsuario);
    setTentou(true);
    setErrosDaApi({});
    return Object.keys(validarComprovante(valores, { categorias: categoriasDoUsuario })).length === 0;
  }, [valores]);

  return {
    valores,
    erros,
    tentou,
    destacar,
    alteracoes,
    alterado: Object.keys(alteracoes).length > 0,
    alterar,
    validar,
    definirErros: setErrosDaApi,
  };
}
