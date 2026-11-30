import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarIniciais } from '../../src/components/AvatarIniciais';
import { CampoTexto } from '../../src/components/CampoTexto';
import { Carregando } from '../../src/components/Carregando';
import { Cartao } from '../../src/components/Cartao';
import { ErroConexao } from '../../src/components/ErroConexao';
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
  RespostaFormatoInvalidoError,
} from '../../src/utils/perfilApi';
import {
  mascararNomeCompleto,
  mesmoNome,
  normalizarNome,
  validarNomeCompleto,
} from '../../src/utils/validacoes';

export default function Perfil() {
  const { atualizarUsuario, sair } = useAuth();
  const insets = useSafeAreaInsets();

  const [perfil, setPerfil] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroTela, setErroTela] = useState(null);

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

    setCarregando(true);
    setErroTela(null);

    try {
      const resposta = await usuarioService.obterPerfil();
      if (idRequisicao !== idRequisicaoRef.current) return;

      const dados = extrairPerfil(resposta);
      setPerfil(dados);
      await atualizarUsuario(dados);
    } catch (erroCapturado) {
      if (idRequisicao !== idRequisicaoRef.current) return;
      setErroTela(
        erroCapturado instanceof RespostaFormatoInvalidoError
          ? MENSAGEM_FORMATO_INVALIDO
          : mensagemDeErro(erroCapturado),
      );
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
        <View
          style={{
            backgroundColor: cores.primaria,
            paddingTop: Math.max(espacamentos.cabecalhoTopo, insets.top + espacamentos.sm),
            paddingBottom: 64,
            paddingHorizontal: espacamentos.xxl,
            alignItems: 'center',
          }}
        >
          <Text
            accessibilityRole="header"
            style={{
              fontFamily: fontes.titulo,
              fontSize: 22,
              lineHeight: 33,
              color: '#FFFFFF',
              textAlign: 'center',
            }}
          >
            Meu Perfil
          </Text>
        </View>

        {carregando ? (
          <View style={{ marginTop: 24 }}>
            <Carregando />
          </View>
        ) : erroTela ? (
          <View style={{ marginTop: 16 }}>
            <ErroConexao mensagem={erroTela} tentarNovamente={carregarPerfil} />
          </View>
        ) : (
          <View style={{ marginTop: -44, paddingHorizontal: espacamentos.xl }}>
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
                <View style={{ marginTop: 16 }}>
                  {erroEdicaoGeral ? (
                    <Mensagem
                      texto={erroEdicaoGeral}
                      tipo="erro"
                      estilo={{ marginTop: 0, marginBottom: 12 }}
                    />
                  ) : null}

                  <CampoTexto
                    label="Nome"
                    placeholder="Seu nome completo"
                    value={nomeDigitado}
                    onChangeText={alterarNome}
                    erro={erroNome}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={100}
                    autoComplete="name"
                    textContentType="name"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={salvarNome}
                    editable={!salvando}
                    estiloContainer={{ marginBottom: 14 }}
                  />

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Pressable
                      onPress={cancelarEdicao}
                      disabled={salvando}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flex: 1,
                        minHeight: 50,
                        backgroundColor: cores.cartao,
                        borderWidth: 1,
                        borderColor: cores.borda,
                        borderRadius: raios.botaoVoltar,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: salvando ? 0.6 : pressed ? 0.85 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: fontes.textoNegrito,
                          fontSize: 16,
                          lineHeight: 24,
                          color: '#616161',
                        }}
                      >
                        Cancelar
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={salvarNome}
                      disabled={salvando}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: salvando, busy: salvando }}
                      style={({ pressed }) => ({
                        flex: 1,
                        minHeight: 50,
                        backgroundColor: cores.sucesso,
                        borderRadius: raios.botaoVoltar,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: salvando ? 0.6 : pressed ? 0.9 : 1,
                      })}
                    >
                      {salvando ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text
                          style={{
                            fontFamily: fontes.textoForte,
                            fontSize: 16,
                            lineHeight: 24,
                            color: '#FFFFFF',
                          }}
                        >
                          Salvar nome
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </View>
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
                    style={{
                      fontFamily: fontes.texto,
                      fontSize: 14,
                      lineHeight: 21,
                      color: cores.textoFiltro,
                      textAlign: 'center',
                      marginTop: 4,
                      marginBottom: 24,
                    }}
                  >
                    {perfil?.email}
                  </Text>

                  {mensagemSucesso ? (
                    <Mensagem
                      texto={mensagemSucesso}
                      tipo="sucesso"
                      estilo={{ marginTop: 0, marginBottom: 16 }}
                    />
                  ) : null}

                  <Pressable
                    onPress={iniciarEdicao}
                    disabled={saindo}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      backgroundColor: cores.primaria,
                      minHeight: 52,
                      borderRadius: raios.campo,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: saindo ? 0.6 : pressed ? 0.9 : 1,
                    })}
                  >
                    <Text
                      style={{
                        fontFamily: fontes.titulo,
                        fontSize: 15,
                        lineHeight: 22.5,
                        color: '#FFFFFF',
                      }}
                    >
                      Editar nome
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={pedirConfirmacaoDeSaida}
                    disabled={saindo}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      backgroundColor: cores.perigoFundo,
                      borderWidth: 1,
                      borderColor: cores.perigoBorda,
                      minHeight: 54,
                      borderRadius: raios.campo,
                      marginTop: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: saindo ? 0.6 : pressed ? 0.85 : 1,
                    })}
                  >
                    <Text
                      style={{
                        fontFamily: fontes.titulo,
                        fontSize: 15,
                        lineHeight: 22.5,
                        color: cores.perigo,
                      }}
                    >
                      Sair
                    </Text>
                  </Pressable>
                </>
              )}
            </Cartao>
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
