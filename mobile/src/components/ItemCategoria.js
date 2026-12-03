import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';
import { isCategoriaPadrao } from '../utils/categorias';
import { IconeCategoria } from './IconeCategoria';

const TAMANHO_DO_BOTAO = 38;

// Botão quadrado de editar ou excluir (38 px, como no Figma). A folga de toque
// (hitSlop) leva a área tocável para 54 px, acima dos 44 px recomendados.
function BotaoDeAcao({ icone, corDoIcone, fundo, borda, rotulo, dica, aoPressionar }) {
  return (
    <Pressable
      onPress={aoPressionar}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityHint={dica}
      hitSlop={8}
      style={({ pressed }) => ({
        width: TAMANHO_DO_BOTAO,
        height: TAMANHO_DO_BOTAO,
        borderRadius: raios.botaoIcone,
        backgroundColor: fundo,
        borderWidth: 1,
        borderColor: borda,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icone} size={16} color={corDoIcone} />
    </Pressable>
  );
}

// Uma categoria da lista: ícone colorido, nome e, à direita, editar e excluir.
// A categoria padrão ("Outros") mostra um cadeado com "Padrão" no lugar dos botões.
export function ItemCategoria({ item, aoEditar, aoExcluir }) {
  const padrao = isCategoriaPadrao(item.nome);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: cores.cartao,
        borderRadius: raios.cartaoItem,
        paddingHorizontal: 18,
        paddingVertical: 14,
        marginBottom: 12,
        ...sombras.leve,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 8 }}>
        <IconeCategoria nome={item.nome} tamanho={38} />
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontFamily: fontes.subtitulo, fontSize: 16, lineHeight: 24, color: cores.textoPrincipal }}
        >
          {item.nome}
        </Text>
      </View>

      {padrao ? (
        <View
          accessible
          accessibilityLabel="Categoria padrão, não pode ser alterada"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Ionicons name="lock-closed-outline" size={16} color={cores.textoSecundario} />
          <Text style={{ fontFamily: fontes.textoNegrito, fontSize: 12, lineHeight: 18, color: cores.textoSecundario }}>
            Padrão
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BotaoDeAcao
            icone="create-outline"
            corDoIcone="#FFFFFF"
            fundo={cores.primaria}
            borda={cores.primaria}
            rotulo={`Editar categoria ${item.nome}`}
            dica="Abre a janela para mudar o nome"
            aoPressionar={() => aoEditar(item)}
          />
          <BotaoDeAcao
            icone="trash-outline"
            corDoIcone="#FFFFFF"
            fundo={cores.perigo}
            borda={cores.perigo}
            rotulo={`Excluir categoria ${item.nome}`}
            dica="Pede confirmação antes de excluir"
            aoPressionar={() => aoExcluir(item)}
          />
        </View>
      )}
    </View>
  );
}
