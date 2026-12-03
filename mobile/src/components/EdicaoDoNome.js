import { View } from 'react-native';
import { Botao } from './Botao';
import { CampoTexto } from './CampoTexto';
import { Mensagem } from './Mensagem';

// Formulário de "Editar nome" do Perfil: o campo, o erro geral (rede, formato) e os botões
// Cancelar e Salvar nome. O erro do campo (nome inválido, 400 da API) aparece embaixo dele.
export function EdicaoDoNome({ valor, aoMudar, erroNome, erroGeral, salvando, aoSalvar, aoCancelar }) {
  return (
    <View style={{ marginTop: 16 }}>
      {erroGeral ? <Mensagem texto={erroGeral} tipo="erro" estilo={{ marginTop: 0, marginBottom: 12 }} /> : null}

      <CampoTexto
        label="Nome"
        placeholder="Seu nome completo"
        value={valor}
        onChangeText={aoMudar}
        erro={erroNome}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={100}
        autoComplete="name"
        textContentType="name"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={aoSalvar}
        editable={!salvando}
        estiloContainer={{ marginBottom: 14 }}
      />

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Botao
          titulo="Cancelar"
          variante="neutro"
          onPress={aoCancelar}
          disabled={salvando}
          estilo={{ flex: 1, minHeight: 50, marginTop: 0, borderRadius: 14 }}
        />
        <Botao
          titulo="Salvar nome"
          variante="sucesso"
          onPress={aoSalvar}
          carregando={salvando}
          estilo={{ flex: 1, minHeight: 50, marginTop: 0, borderRadius: 14 }}
        />
      </View>
    </View>
  );
}
