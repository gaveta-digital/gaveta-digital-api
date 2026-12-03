import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { AvatarIniciais } from '../src/components/AvatarIniciais';
import { CabecalhoTela } from '../src/components/CabecalhoTela';
import { Cartao } from '../src/components/Cartao';
import { LogoMarca } from '../src/components/LogoMarca';
import {
  DESCRICAO_DO_APP,
  DISCIPLINA,
  EQUIPE,
  URL_DO_REPOSITORIO,
  urlDoGithub,
} from '../src/constants/sobreApp';
import { cores, espacamentos } from '../src/theme';
import { fontes } from '../src/theme/fontes';

function abrirNoNavegador(url) {
  // Sem navegador disponível, não há o que fazer: o toque simplesmente não abre nada.
  Linking.openURL(url).catch(() => {});
}

function Titulo({ children }) {
  return (
    <Text
      accessibilityRole="header"
      style={{ fontFamily: fontes.titulo, fontSize: 17, lineHeight: 25.5, color: cores.textoPrincipal, marginBottom: 12 }}
    >
      {children}
    </Text>
  );
}

// Linha que abre um endereço no navegador.
function LinkExterno({ icone, titulo, detalhe, url, dica, ultimo }) {
  return (
    <Pressable
      onPress={() => abrirNoNavegador(url)}
      accessibilityRole="link"
      accessibilityLabel={detalhe ? `${titulo}, ${detalhe}` : titulo}
      accessibilityHint={dica}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 48,
        paddingVertical: 6,
        marginBottom: ultimo ? 0 : 4,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icone}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fontes.subtitulo, fontSize: 15, lineHeight: 22.5, color: cores.textoPrincipal }}>
          {titulo}
        </Text>
        {detalhe ? (
          <Text style={{ fontFamily: fontes.texto, fontSize: 13, lineHeight: 19.5, color: cores.textoFiltro }}>
            {detalhe}
          </Text>
        ) : null}
      </View>
      <Ionicons name="open-outline" size={18} color={cores.textoSecundario} />
    </Pressable>
  );
}

// "Sobre o app": versão, o que o app faz, quem fez e o código-fonte. Abre a partir do Perfil.
export default function SobreApp() {
  const versao = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundoTela }}>
      <StatusBar style="light" />
      <CabecalhoTela titulo="Sobre o app" variante="linha">
        <View style={{ alignItems: 'center', paddingTop: 20 }}>
          <LogoMarca tamanho={64} />
          <Text style={{ fontFamily: fontes.titulo, fontSize: 22, lineHeight: 33, color: '#FFFFFF', marginTop: 8 }}>
            Gaveta Digital
          </Text>
          <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoSobrePrimaria }}>
            Versão {versao}
          </Text>
        </View>
      </CabecalhoTela>

      <ScrollView contentContainerStyle={{ padding: espacamentos.xl, gap: 16, paddingBottom: 40 }}>
        <Cartao raio={20} preenchimento={20}>
          <Titulo>O que é</Titulo>
          <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 22, color: cores.textoCorpo }}>
            {DESCRICAO_DO_APP}
          </Text>
        </Cartao>

        <Cartao raio={20} preenchimento={20}>
          <Titulo>Quem fez</Titulo>
          {EQUIPE.map((pessoa, indice) => (
            <LinkExterno
              key={pessoa.github}
              icone={<AvatarIniciais nome={pessoa.nome} tamanho={40} />}
              titulo={pessoa.nome}
              detalhe={`@${pessoa.github}`}
              url={urlDoGithub(pessoa.github)}
              dica="Abre o perfil no GitHub, no navegador"
              ultimo={indice === EQUIPE.length - 1}
            />
          ))}
        </Cartao>

        <Cartao raio={20} preenchimento={20}>
          <Titulo>Projeto</Titulo>
          <Text style={{ fontFamily: fontes.texto, fontSize: 14, lineHeight: 22, color: cores.textoCorpo, marginBottom: 8 }}>
            {DISCIPLINA}
          </Text>
          <LinkExterno
            icone={<Ionicons name="logo-github" size={24} color={cores.primaria} />}
            titulo="Código-fonte"
            detalhe="Licença MIT, código aberto"
            url={URL_DO_REPOSITORIO}
            dica="Abre o repositório no GitHub, no navegador"
            ultimo
          />
        </Cartao>
      </ScrollView>
    </View>
  );
}
