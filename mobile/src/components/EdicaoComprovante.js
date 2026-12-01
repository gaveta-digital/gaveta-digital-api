import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAviso } from '../context/AvisoContext';
import { useFormComprovante } from '../hooks/useFormComprovante';
import { useRolagemComTeclado } from '../hooks/useRolagemComTeclado';
import { comprovanteService } from '../services/comprovanteService';
import { cores } from '../theme';
import { campoDaMensagemDeComprovante, hojeEmFortaleza } from '../utils/comprovante';
import { mensagemDeErro } from '../utils/erros';
import { Botao } from './Botao';
import { CabecalhoTela } from './CabecalhoTela';
import { FormComprovante } from './FormComprovante';
import { FotoComprovante } from './FotoComprovante';
import { Mensagem } from './Mensagem';
import { ModalConfirmacao } from './ModalConfirmacao';

// Edição do comprovante dentro do Detalhe. Os botões ficam fixos no rodapé, sempre ao
// alcance (inclusive com o teclado aberto), e "Salvar alterações" só fica ativo quando
// há alguma mudança. A foto é menor que no Detalhe, para sobrar espaço ao formulário.
// Com o teclado aberto os botões somem e a tela rola até o campo em uso
// (useRolagemComTeclado), para o teclado nunca cobrir o que está sendo digitado. Não usa o destaque "a IA não leu": ele só faz
// sentido na Revisão, logo depois da leitura; aqui um campo vazio é escolha da pessoa.
export function EdicaoComprovante({
  comprovante,
  categorias,
  urlImagem,
  cabecalhosImagem,
  alturaImagem,
  aoAmpliarImagem,
  aoCancelar,
  aoSalvar,
  aoNaoEncontrado,
}) {
  const { mostrarAviso } = useAviso();
  const insets = useSafeAreaInsets();
  const form = useFormComprovante(comprovante);
  const { propsDaRolagem, tecladoVisivel, espacoDoTeclado, aoFocarBloco } = useRolagemComTeclado();
  const ocupadoRef = useRef(false);
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);

  const temErroDeCampo = form.tentou && Object.keys(form.erros).length > 0;

  const pedirSaida = useCallback(() => {
    if (ocupadoRef.current) return;
    if (form.alterado) {
      setConfirmandoSaida(true);
    } else {
      aoCancelar();
    }
  }, [form.alterado, aoCancelar]);

  useEffect(() => {
    const inscricao = BackHandler.addEventListener('hardwareBackPress', () => {
      pedirSaida();
      return true;
    });
    return () => inscricao.remove();
  }, [pedirSaida]);

  async function salvar() {
    if (ocupadoRef.current) return;
    setErroGeral('');

    if (!form.validar(categorias)) {
      return;
    }

    if (!form.alterado) {
      aoCancelar();
      return;
    }

    ocupadoRef.current = true;
    setSalvando(true);

    try {
      const resposta = await comprovanteService.atualizar(comprovante.id, form.alteracoes);
      const atualizado = resposta?.data?.data ?? null;
      mostrarAviso('Comprovante atualizado');
      aoSalvar(atualizado);
    } catch (erro) {
      if (erro?.response?.status === 404) {
        aoNaoEncontrado();
        return;
      }
      const mensagem = mensagemDeErro(erro);
      const campo = erro?.response?.status === 400 ? campoDaMensagemDeComprovante(mensagem) : null;

      if (campo) {
        form.definirErros({ [campo]: mensagem });
      } else {
        setErroGeral(mensagem);
      }
    } finally {
      ocupadoRef.current = false;
      setSalvando(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      <CabecalhoTela
        titulo="Editar Comprovante"
        subtitulo="Corrija os dados e salve"
        variante="linha"
        onVoltar={pedirSaida}
      />

      <ScrollView
        {...propsDaRolagem}
        testID="rolagem-da-edicao"
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24 + espacoDoTeclado }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
      >
        <FotoComprovante
          uri={urlImagem}
          cabecalhos={cabecalhosImagem}
          altura={Math.round(alturaImagem * 0.7)}
          aoAmpliar={aoAmpliarImagem}
        />

        <FormComprovante
          valores={form.valores}
          aoMudar={form.alterar}
          erros={form.erros}
          categorias={categorias}
          desabilitado={salvando}
          dataMaxima={hojeEmFortaleza()}
          aoFocarBloco={aoFocarBloco}
        />

        {temErroDeCampo ? (
          <Mensagem texto="Corrija os campos destacados em vermelho." tipo="erro" estilo={{ marginVertical: 0 }} />
        ) : null}
        {erroGeral ? <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginVertical: 0 }} /> : null}
      </ScrollView>

      {tecladoVisivel ? null : (
      <View
        style={{
          flexDirection: 'row',
          gap: 12,
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
          backgroundColor: cores.fundoTela,
          borderTopWidth: 1,
          borderTopColor: cores.bordaSuave,
        }}
      >
        <Botao
          titulo="Cancelar"
          variante="neutro"
          onPress={pedirSaida}
          disabled={salvando}
          estilo={{ flex: 1, marginTop: 0, paddingHorizontal: 8 }}
        />
        <Botao
          titulo="Salvar alterações"
          variante="sucesso"
          onPress={() => { salvar(); }}
          carregando={salvando}
          disabled={!form.alterado}
          dicaDeAcessibilidade={form.alterado ? undefined : 'Faça uma alteração para poder salvar'}
          estilo={{ flex: 1.8, marginTop: 0, paddingHorizontal: 8 }}
        />
      </View>
      )}

      <ModalConfirmacao
        visivel={confirmandoSaida}
        titulo="Sair sem salvar?"
        descricao="As alterações feitas não serão salvas."
        textoConfirmar="Sair"
        aoConfirmar={() => {
          setConfirmandoSaida(false);
          aoCancelar();
        }}
        aoCancelar={() => setConfirmandoSaida(false)}
      />
    </View>
  );
}
