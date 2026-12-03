import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AvatarIniciais } from '../../src/components/AvatarIniciais';
import { Botao } from '../../src/components/Botao';
import { CabecalhoTela } from '../../src/components/CabecalhoTela';
import { Carregando } from '../../src/components/Carregando';
import { Cartao } from '../../src/components/Cartao';
import { EdicaoDoNome } from '../../src/components/EdicaoDoNome';
import { ErroConexao } from '../../src/components/ErroConexao';
import { LinhaDeNavegacao } from '../../src/components/LinhaDeNavegacao';
import { Mensagem } from '../../src/components/Mensagem';
import { ModalConfirmacao } from '../../src/components/ModalConfirmacao';
import { useAuth } from '../../src/context/AuthContext';
import { usuarioService } from '../../src/services/usuarioService';
import { cores, espacamentos, raios } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import { mensagemDeErro } from '../../src/utils/erros';
import {
  extrairPerfil,
  MENSAGEM_FORMATO_INVALIDO,
  perfilValido,
  RespostaFormatoInvalidoError,
} from '../../src/utils/perfilApi';
import {
  mascararNomeCompleto,
  mesmoNome,
  normalizarNome,
  validarNomeCompleto,
} from '../../src/utils/validacoes';

// Os dados que o app já tem do login: o cartão aparece na hora, sem esperar a rede.
function perfilSalvo(usuario) {
  return perfilValido(usuario) ? { id: usuario.id, nome: usuario.nome, email: usuario.email } : null;
}

export default function Perfil() {
  const { usuario, atualizarUsuario, sair } = useAuth();

  const [perfil, setPerfil] = useState(() => perfilSalvo(usuario));
  const [carregando, setCarregando] = useState(() => !perfilSalvo(usuario));
  const [erroTela, setErroTela] = useState(null);
  // Falha ao atualizar quando já há dados na tela: o cartão fica e um aviso explica.
  const [erroAtualizacao, setErroAtualizacao] = useState('');
  const temDadosRef = useRef(Boolean(perfilSalvo(usuario)));
  const [editando, setEditando] = useState(false);
  const [nomeDigitado, setNomeDigitado] = useState('');
  const [erroNome, setErroNome] = useState('');
  const [erroEdicaoGeral, setErroEdicaoGeral] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const idRequisicaoRef = useRef(0);

  const carregarPerfil = useCallback(async () => {
    idRequisicaoRef.current += 1;
    const idRequisicao = idRequisicaoRef.current;

    // Com dados já na tela, atualiza por trás, sem trocar o cartão por uma rodinha.
    if (!temDadosRef.current) setCarregando(true);
    setErroTela(null);
    setErroAtualizacao('');

    try {
      const resposta = await usuarioService.obterPerfil();
      if (idRequisicao !== idRequisicaoRef.current) return;

      const dados = extrairPerfil(resposta);
      temDadosRef.current = true;
      setPerfil(dados);
      await atualizarUsuario(dados);
    } catch (erroCapturado) {
      if (idRequisicao !== idRequisicaoRef.current) return;
      const mensagem = erroCapturado instanceof RespostaFormatoInvalidoError
        ? MENSAGEM_FORMATO_INVALIDO
        : mensagemDeErro(erroCapturado);

      if (temDadosRef.current) {
        setErroAtualizacao(`Não foi possível atualizar seus dados agora. ${mensagem}`);
      } else {
        setErroTela(mensagem);
      }
    } finally {
      if (idRequisicao === idRequisicaoRef.current) {
        setCarregando(false);
      }
    }
  }, [atualizarUsuario]);

  useEffect(() => {
    carregarPerfil();
    return () => {
      idRequisicaoRef.current += 1;
    };
  }, [carregarPerfil]);

  // O aviso de sucesso some sozinho.
  useEffect(() => {
    if (!mensagemSucesso) return;
    const timer = setTimeout(() => setMensagemSucesso(''), 4000);
    return () => clearTimeout(timer);
  }, [mensagemSucesso]);

  function iniciarEdicao() {
    setNomeDigitado(perfil?.nome || '');
    setErroNome('');
    setErroEdicaoGeral('');
    setMensagemSucesso('');
    setEditando(true);
  }

  function cancelarEdicao() {
    if (salvando) return;
    setEditando(false);
    setErroNome('');
    setErroEdicaoGeral('');
  }

  // Mesma máscara do campo "Nome completo" do cadastro.
  function alterarNome(valor) {
    setNomeDigitado(mascararNomeCompleto(valor));
    if (erroNome) setErroNome('');
    if (erroEdicaoGeral) setErroEdicaoGeral('');
  }

  async function salvarNome() {
    if (salvando) return;

    // Nada mudou: só fecha a edição, sem chamar a API nem avisar de "sucesso".
    if (mesmoNome(perfil?.nome, nomeDigitado)) {
      cancelarEdicao();
      return;
    }

    // Mesma regra do cadastro: nome e sobrenome.
    const erroValidacao = validarNomeCompleto(nomeDigitado);
    if (erroValidacao) {
      setErroNome(erroValidacao);
      setErroEdicaoGeral('');
      return;
    }

    setSalvando(true);
    setErroNome('');
    setErroEdicaoGeral('');

    try {
      const resposta = await usuarioService.atualizarPerfil(normalizarNome(nomeDigitado));
      const perfilAtualizado = extrairPerfil(resposta);
      setPerfil(perfilAtualizado);
      await atualizarUsuario(perfilAtualizado);
      setEditando(false);
      setMensagemSucesso('Nome atualizado com sucesso.');
    } catch (erroCapturado) {
      if (erroCapturado instanceof RespostaFormatoInvalidoError) {
        setErroEdicaoGeral(MENSAGEM_FORMATO_INVALIDO);
      } else if (erroCapturado?.response?.status === 400) {
        setErroNome(mensagemDeErro(erroCapturado));
      } else {
        setErroEdicaoGeral(mensagemDeErro(erroCapturado));
      }
    } finally {
      setSalvando(false);
    }
  }

  function pedirConfirmacaoDeSaida() {
    if (saindo) return;
    setConfirmandoSaida(true);
  }

  function cancelarSaida() {
    if (saindo) return;
    setConfirmandoSaida(false);
  }

  async function confirmarSaida() {
    if (saindo) return;

    setSaindo(true);
    try {
      await sair();
    } finally {
      setSaindo(false);
      setConfirmandoSaida(false);
    }
  }

  const botaoSair = (
    <Botao
      titulo="Sair"
      variante="perigoSuave"
      icone="log-out-outline"
      onPress={pedirConfirmacaoDeSaida}
      disabled={saindo}
      dicaDeAcessibilidade="Pede confirmação antes de sair da conta"
      estilo={{ minHeight: 54, marginTop: 0, borderRadius: raios.campo }}
    />
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cores.fundoTela }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <CabecalhoTela titulo="Meu Perfil" variante="centralizado" />

        {carregando ? (
          <View style={{ marginTop: 24 }}>
            <Carregando />
          </View>
        ) : erroTela ? (
          // Sem os dados e sem conexão: ainda dá para sair da conta.
          <View style={{ marginTop: 16, paddingHorizontal: espacamentos.xl, gap: 12 }}>
            <ErroConexao mensagem={erroTela} tentarNovamente={carregarPerfil} />
            {botaoSair}
          </View>
        ) : (
          <View style={{ marginTop: -44, paddingHorizontal: espacamentos.xl }}>
            {/* Quem é você: avatar, nome e e-mail. As ações ficam nos cartões de baixo. */}
            <Cartao
              raio={24}
              preenchimento={0}
              sombra="destaque"
              estilo={{ paddingHorizontal: 24, paddingVertical: 28 }}
            >
              <View style={{ alignItems: 'center' }}>
                <AvatarIniciais nome={perfil?.nome} tamanho={84} />
              </View>

              {editando ? (
                <EdicaoDoNome
                  valor={nomeDigitado}
                  aoMudar={alterarNome}
                  erroNome={erroNome}
                  erroGeral={erroEdicaoGeral}
                  salvando={salvando}
                  aoSalvar={salvarNome}
                  aoCancelar={cancelarEdicao}
                />
              ) : (
                <>
                  <Text
                    style={{
                      fontFamily: fontes.titulo,
                      fontSize: 22,
                      lineHeight: 33,
                      color: cores.textoPrincipal,
                      textAlign: 'center',
                      marginTop: 16,
                    }}
                  >
                    {perfil?.nome}
                  </Text>
                  <Text
                    selectable
                    style={{
                      fontFamily: fontes.texto,
                      fontSize: 14,
                      lineHeight: 21,
                      color: cores.textoFiltro,
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    {perfil?.email}
                  </Text>

                  {erroAtualizacao ? (
                    <Mensagem texto={erroAtualizacao} tipo="erro" estilo={{ marginTop: 16, marginBottom: 0 }} />
                  ) : null}
                  {mensagemSucesso ? (
                    <Mensagem texto={mensagemSucesso} tipo="sucesso" estilo={{ marginTop: 16, marginBottom: 0 }} />
                  ) : null}
                </>
              )}
            </Cartao>

            {editando ? null : (
              <>
                {/* Ações da conta, num cartão só, neutro: o azul e o vermelho fortes ficam para o resto. */}
                <Cartao raio={20} preenchimento={0} estilo={{ marginTop: 16, overflow: 'hidden' }}>
                  <LinhaDeNavegacao
                    plana
                    icone="create-outline"
                    titulo="Editar nome"
                    descricao="Mudar como você aparece no app"
                    dica="Abre o campo para mudar o seu nome"
                    onPress={iniciarEdicao}
                  />
                  <View style={{ height: 1, backgroundColor: cores.bordaSuave, marginHorizontal: 18 }} />
                  <LinhaDeNavegacao
                    plana
                    icone="information-circle-outline"
                    titulo="Sobre o app"
                    descricao="Versão, equipe e código-fonte"
                    dica="Abre a tela com as informações do aplicativo"
                    onPress={() => router.push('/sobre')}
                  />
                </Cartao>

                {/* Sair fica separado e embaixo: é outro tipo de ação, e longe das demais não é tocado sem querer. */}
                <View style={{ marginTop: 28 }}>{botaoSair}</View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      <ModalConfirmacao
        visivel={confirmandoSaida}
        titulo="Sair da conta?"
        descricao="Você vai precisar entrar de novo para ver seus comprovantes."
        textoConfirmar="Sair"
        carregando={saindo}
        aoConfirmar={confirmarSaida}
        aoCancelar={cancelarSaida}
      />
    </KeyboardAvoidingView>
  );
}
