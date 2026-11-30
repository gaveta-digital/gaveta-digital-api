import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { BotaoModal } from './BotaoModal';
import { IconeCategoria } from './IconeCategoria';
import { ModalBase } from './ModalBase';

// Lista das categorias do usuário num modal, para escolher a do comprovante. A
// escolhida aparece com o check; tocar em uma categoria escolhe e fecha.
export function SeletorCategoria({ visivel, categorias = [], selecionadaId, aoEscolher, aoFechar }) {
  return (
    <ModalBase visivel={visivel} aoFechar={aoFechar}>
      <Text style={estilos.titulo} accessibilityRole="header">
        Escolher categoria
      </Text>

      {categorias.length === 0 ? (
        <Text style={estilos.vazio}>Você ainda não tem categorias.</Text>
      ) : (
        <ScrollView style={estilos.lista} keyboardShouldPersistTaps="handled">
          {categorias.map((categoria) => {
            const selecionada = categoria.id === selecionadaId;

            return (
              <Pressable
                key={categoria.id}
                onPress={() => aoEscolher(categoria.id)}
                accessibilityRole="button"
                accessibilityLabel={categoria.nome}
                accessibilityState={{ selected: selecionada }}
                style={({ pressed }) => [
                  estilos.linha,
                  selecionada && estilos.linhaSelecionada,
                  pressed && estilos.linhaPressionada,
                ]}
              >
                <IconeCategoria nome={categoria.nome} tamanho={32} />
                <Text style={[estilos.nome, selecionada && estilos.nomeSelecionado]} numberOfLines={1}>
                  {categoria.nome}
                </Text>
                {selecionada ? <Ionicons name="checkmark" size={20} color={cores.primaria} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={estilos.botoes}>
        <BotaoModal titulo="Cancelar" onPress={aoFechar} />
      </View>
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 20,
    lineHeight: 30,
    color: cores.primaria,
    marginBottom: 14,
  },
  vazio: {
    fontFamily: fontes.texto,
    fontSize: 14,
    lineHeight: 21,
    color: cores.textoFiltro,
    marginBottom: 18,
  },
  lista: {
    maxHeight: 320,
    marginBottom: 16,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  linhaSelecionada: {
    backgroundColor: cores.primariaClara,
  },
  linhaPressionada: {
    opacity: 0.8,
  },
  nome: {
    flex: 1,
    fontFamily: fontes.subtitulo,
    fontSize: 15,
    color: cores.textoPrincipal,
  },
  nomeSelecionado: {
    fontFamily: fontes.titulo,
    color: cores.primaria,
  },
  botoes: {
    flexDirection: 'row',
  },
});
