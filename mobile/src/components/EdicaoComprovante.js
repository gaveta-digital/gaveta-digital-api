import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAviso } from '../context/AvisoContext';
import { useFormComprovante } from '../hooks/useFormComprovante';
import { comprovanteService } from '../services/comprovanteService';
import { cores, espacamentos } from '../theme';
import { campoDaMensagemDeComprovante, hojeEmFortaleza } from '../utils/comprovante';
import { mensagemDeErro } from '../utils/erros';
import { Botao } from './Botao';
import { CabecalhoTela } from './CabecalhoTela';
import { FormComprovante } from './FormComprovante';
import { FotoComprovante } from './FotoComprovante';
import { Mensagem } from './Mensagem';
import { ModalConfirmacao } from './ModalConfirmacao';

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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cores.fundoTela }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CabecalhoTela
        titulo="Editar Comprovante"
        variante="linha"
        onVoltar={pedirSaida}
      />

      <ScrollView
        contentContainerStyle={{
          gap: 16,
          paddingHorizontal: espacamentos.xl,
          paddingTop: espacamentos.md,
          paddingBottom: insets.bottom + 32,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <FotoComprovante
          uri={urlImagem}
          cabecalhos={cabecalhosImagem}
          altura={alturaImagem}
          aoAmpliar={aoAmpliarImagem}
        />

        <FormComprovante
          valores={form.valores}
          aoMudar={form.alterar}
          erros={form.erros}
          destacar={form.destacar}
          categorias={categorias}
          desabilitado={salvando}
          dataMaxima={hojeEmFortaleza()}
        />

        {temErroDeCampo ? (
          <Mensagem
            texto="Corrija os campos destacados em vermelho."
            tipo="erro"
            estilo={{ marginVertical: 0 }}
          />
        ) : null}
        {erroGeral ? (
          <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginVertical: 0 }} />
        ) : null}

        <View style={{ gap: 12 }}>
          <Botao
            titulo="Salvar alterações"
            variante="sucesso"
            onPress={salvar}
            carregando={salvando}
            estilo={{ marginTop: 0, borderRadius: 18 }}
          />
          <Botao
            titulo="Cancelar"
            variante="perigoContorno"
            onPress={pedirSaida}
            disabled={salvando}
            estilo={{ marginTop: 0, borderRadius: 18 }}
          />
        </View>
      </ScrollView>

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
    </KeyboardAvoidingView>
  );
}
