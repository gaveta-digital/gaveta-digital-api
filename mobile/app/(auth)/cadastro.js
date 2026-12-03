import { useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Botao } from '../../src/components/Botao';
import { CampoTexto } from '../../src/components/CampoTexto';
import { LayoutAuth } from '../../src/components/LayoutAuth';
import { Mensagem } from '../../src/components/Mensagem';
import { RequisitosDaSenha } from '../../src/components/RequisitosDaSenha';
import { useAuth } from '../../src/context/AuthContext';
import { cores } from '../../src/theme';
import { fontes } from '../../src/theme/fontes';
import { tratarErroCadastro } from '../../src/utils/erros';
import { mascararNomeCompleto, validarCamposCadastro } from '../../src/utils/validacoes';

export default function Cadastro() {
  const { cadastrarEEntrar } = useAuth();
  const nomeRef = useRef(null);
  const emailRef = useRef(null);
  const senhaRef = useRef(null);
  const confirmarSenhaRef = useRef(null);

  const [dados, setDados] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });
  const [errosCampos, setErrosCampos] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  const alterar = (campo) => (valor) => {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    setErrosCampos((atual) => {
      if (!atual[campo] && !(campo === 'senha' && atual.confirmarSenha)) {
        return atual;
      }
      const proximo = { ...atual };
      delete proximo[campo];
      if (campo === 'senha') {
        delete proximo.confirmarSenha;
      }
      return proximo;
    });
    setErroGeral('');
  };

  // Leva o foco ao primeiro campo com erro e fala a mensagem (o iOS não anuncia sozinho).
  function focarPrimeiroErro(validacao) {
    const campos = { nome: nomeRef, email: emailRef, senha: senhaRef, confirmarSenha: confirmarSenhaRef };
    const campo = ['nome', 'email', 'senha', 'confirmarSenha'].find((nome) => validacao[nome]);
    if (!campo) return;
    campos[campo].current?.focus();
    AccessibilityInfo.announceForAccessibility(validacao[campo]);
  }

  async function enviar() {
    if (carregando) return;

    const validacao = validarCamposCadastro(dados);
    if (Object.keys(validacao).length > 0) {
      setErrosCampos(validacao);
      setErroGeral('');
      focarPrimeiroErro(validacao);
      return;
    }

    setCarregando(true);
    setErroGeral('');
    setErrosCampos({});

    try {
      await cadastrarEEntrar({
        nome: dados.nome,
        email: dados.email,
        senha: dados.senha,
      });
    } catch (erroCadastro) {
      if (erroCadastro?.contaCriada) {
        router.replace({ pathname: '/login', params: { contaCriada: '1' } });
        return;
      }

      const { geral, campos } = tratarErroCadastro(erroCadastro);
      setErroGeral(geral || '');
      setErrosCampos(campos);
    } finally {
      setCarregando(false);
    }
  }

  const cabecalho = (
    <>
      <Text
        accessibilityRole="header"
        style={{
          fontFamily: fontes.tituloForte,
          fontSize: 28,
          lineHeight: 42,
          color: '#FFFFFF',
          textAlign: 'center',
          marginTop: 14,
        }}
      >
        Criar Conta
      </Text>
      <Text
        style={{
          fontFamily: fontes.texto,
          fontSize: 14,
          lineHeight: 21,
          color: cores.textoSobrePrimaria,
          textAlign: 'center',
          marginTop: 6,
        }}
      >
        Comece a organizar seus comprovantes hoje
      </Text>
    </>
  );

  return (
    <LayoutAuth
      cabecalho={cabecalho}
      topoMinimo={44}
      folgaDoTopo={20}
      baixoDoCabecalho={56}
      ladosDoCabecalho={24}
      topoDoCartao={32}
    >
      <Text
        accessibilityRole="header"
        style={{ fontFamily: fontes.titulo, fontSize: 18, lineHeight: 27, color: cores.primaria, marginBottom: 20 }}
      >
        Seus dados
      </Text>

      {erroGeral ? (
        <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginTop: 0, marginBottom: 16 }} />
      ) : null}

      <CampoTexto
        ref={nomeRef}
        label="Nome completo"
        placeholder="Seu nome completo"
        value={dados.nome}
        onChangeText={(valor) => alterar('nome')(mascararNomeCompleto(valor))}
        erro={errosCampos.nome}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={100}
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        editable={!carregando}
      />

      <CampoTexto
        ref={emailRef}
        label="E-mail"
        placeholder="seu@email.com"
        value={dados.email}
        onChangeText={alterar('email')}
        erro={errosCampos.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => senhaRef.current?.focus()}
        editable={!carregando}
      />

      {/* textContentType="none" nos dois campos de senha: no iOS, "newPassword"
          ativa a senha forte sugerida e o campo deixa de atualizar os pontinhos
          ao tocar no olho (o segundo campo funcionava, o primeiro não). */}
      <CampoTexto
        ref={senhaRef}
        label="Senha"
        placeholder="••••••••"
        value={dados.senha}
        onChangeText={alterar('senha')}
        erro={errosCampos.senha}
        iconeDireita={mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
        onPressIconeDireita={() => setMostrarSenha((atual) => !atual)}
        labelIconeDireita={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
        secureTextEntry={!mostrarSenha}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="none"
        returnKeyType="next"
        onSubmitEditing={() => confirmarSenhaRef.current?.focus()}
        editable={!carregando}
        estiloContainer={{ marginBottom: 14 }}
      />
      <RequisitosDaSenha senha={dados.senha} />

      <CampoTexto
        ref={confirmarSenhaRef}
        label="Confirmar senha"
        placeholder="••••••••"
        value={dados.confirmarSenha}
        onChangeText={alterar('confirmarSenha')}
        erro={errosCampos.confirmarSenha}
        iconeDireita={mostrarConfirmarSenha ? 'eye-off-outline' : 'eye-outline'}
        onPressIconeDireita={() => setMostrarConfirmarSenha((atual) => !atual)}
        labelIconeDireita={mostrarConfirmarSenha ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}
        secureTextEntry={!mostrarConfirmarSenha}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="none"
        returnKeyType="done"
        onSubmitEditing={enviar}
        editable={!carregando}
        estiloContainer={{ marginBottom: 24 }}
      />

      <Botao titulo="Criar conta" variante="sucesso" onPress={enviar} carregando={carregando} estilo={{ marginTop: 0 }} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 }}>
        <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoFiltro }}>
          Já possui cadastro?{' '}
        </Text>
        <Link href="/login" replace asChild>
          <Pressable hitSlop={8} accessibilityRole="link" accessibilityHint="Volta para a tela de entrar">
            <Text style={{ fontFamily: fontes.titulo, fontSize: 14, lineHeight: 21, color: cores.primaria }}>
              Já tenho conta
            </Text>
          </Pressable>
        </Link>
      </View>
    </LayoutAuth>
  );
}
