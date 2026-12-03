import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { Botao } from './Botao';

// Lista sem itens. Sem filtro, é o primeiro contato: explica o que fazer e oferece o botão
// com texto e câmera. Com busca ou filtro, diz que nada foi encontrado e oferece limpar os
// filtros.
export function ListaVazia({ filtrando, aoAdicionar, aoLimparFiltros }) {
  const icone = filtrando ? 'search-outline' : 'receipt-outline';
  const titulo = filtrando ? 'Nenhum comprovante encontrado' : 'Você ainda não tem comprovantes';
  const texto = filtrando
    ? 'Tente outro nome ou outra categoria.'
    : 'Fotografe um recibo e a IA preenche os dados para você.';

  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 32, paddingTop: 40 }}>
      <View
        accessible={false}
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: cores.primariaClara,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icone} size={40} color={cores.primaria} />
      </View>
      <Text
        accessibilityRole="header"
        style={{ marginTop: 20, textAlign: 'center', fontFamily: fontes.titulo, fontSize: 18, lineHeight: 26, color: cores.textoPrincipal }}
      >
        {titulo}
      </Text>
      <Text style={{ marginTop: 6, textAlign: 'center', fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoFiltro }}>
        {texto}
      </Text>
      <View style={{ width: '100%', marginTop: 12 }}>
        {filtrando ? (
          <Botao titulo="Limpar filtros" variante="neutro" onPress={aoLimparFiltros} />
        ) : (
          <Botao titulo="Adicionar comprovante" variante="sucesso" icone="camera-outline" onPress={aoAdicionar} />
        )}
      </View>
    </View>
  );
}
