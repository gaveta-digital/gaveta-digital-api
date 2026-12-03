import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { formatarMesAno } from '../utils/mes';
import { Botao } from './Botao';
import { Cartao } from './Cartao';

// Mês sem comprovantes. No mês atual convida a fotografar o primeiro e oferece o botão; num
// mês passado só informa, porque não dá para adicionar um comprovante a um mês que acabou.
export function ResumoSemGastos({ mes, noMesAtual, aoAdicionar }) {
  return (
    <Cartao preenchimento={0} estilo={{ marginTop: 20, paddingHorizontal: 24, paddingVertical: 40, alignItems: 'center' }}>
      <View
        accessible={false}
        style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: cores.primariaClara, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="wallet-outline" size={36} color={cores.primaria} />
      </View>
      <Text
        accessibilityRole="header"
        style={{ marginTop: 18, textAlign: 'center', fontFamily: fontes.titulo, fontSize: 18, lineHeight: 26, color: cores.textoPrincipal }}
      >
        Nenhum gasto neste mês
      </Text>
      <Text style={{ marginTop: 6, textAlign: 'center', fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoFiltro }}>
        {noMesAtual
          ? 'Fotografe um comprovante e o resumo do mês aparece aqui.'
          : `Não há comprovantes registrados em ${formatarMesAno(mes)}.`}
      </Text>
      {noMesAtual ? (
        <View style={{ width: '100%', marginTop: 12 }}>
          <Botao titulo="Adicionar comprovante" variante="sucesso" icone="camera-outline" onPress={aoAdicionar} />
        </View>
      ) : null}
    </Cartao>
  );
}
