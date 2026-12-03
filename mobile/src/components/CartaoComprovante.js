import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { estiloDaCategoria } from '../theme/categorias';
import { fontes } from '../theme/fontes';
import { descreverComprovante } from '../utils/listaComprovantes';
import { IconeCategoria } from './IconeCategoria';

// Um comprovante na Lista: cartão branco arredondado com o ícone colorido da categoria,
// nome (até 2 linhas, para nomes longos aparecerem melhor), data, etiqueta da categoria na
// cor dela e o valor à direita (frame da Lista do Figma). Dado que falta aparece em cinza ("Sem nome", "Sem data", "Sem valor"). O leitor
// de tela lê tudo numa frase só.
export function CartaoComprovante({ item, nomeCategoria, aoAbrir }) {
  const dados = descreverComprovante(item, nomeCategoria);
  const categoria = estiloDaCategoria(nomeCategoria);

  return (
    <Pressable
      onPress={aoAbrir}
      accessibilityRole="button"
      accessibilityLabel={dados.rotuloAcessivel}
      accessibilityHint="Abre os detalhes do comprovante"
      style={({ pressed }) => ({
        marginHorizontal: 16,
        marginBottom: 12,
        minHeight: 72,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: raios.cartao,
        backgroundColor: cores.cartao,
        opacity: pressed ? 0.9 : 1,
        ...sombras.item,
      })}
    >
      <IconeCategoria nome={nomeCategoria} tamanho={48} />

      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: dados.semNome ? fontes.texto : fontes.titulo,
            fontSize: 16,
            lineHeight: 22,
            color: dados.semNome ? cores.textoFiltro : cores.textoPrincipal,
          }}
        >
          {dados.titulo}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
          <Text style={{ fontFamily: fontes.texto, fontSize: 13, lineHeight: 19.5, color: cores.textoFiltro }}>
            {dados.data}
          </Text>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 2,
              borderRadius: raios.chip,
              backgroundColor: dados.semCategoria ? '#F0F0F0' : categoria.corClara,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontFamily: fontes.textoForte,
                fontSize: 12,
                lineHeight: 18,
                color: dados.semCategoria ? cores.textoFiltro : categoria.cor,
              }}
            >
              {dados.categoria}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text
          style={{
            fontFamily: dados.semValor ? fontes.texto : fontes.titulo,
            fontSize: dados.semValor ? 13 : 16,
            lineHeight: 24,
            color: dados.semValor ? cores.textoFiltro : cores.textoPrincipal,
            fontVariant: ['tabular-nums'],
          }}
        >
          {dados.valor}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={cores.textoSecundario} />
      </View>
    </Pressable>
  );
}
