import { Text, View } from 'react-native';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';
import { formatarDataCurta, formatarMoeda } from '../utils/formatacao';

const rotulo = {
  fontFamily: fontes.textoForte,
  fontSize: 11,
  lineHeight: 16.5,
  color: cores.textoSecundario,
  textTransform: 'uppercase',
};

// Cartão com os dados do comprovante, nas medidas do frame "Detalhe do comprovante"
// do Figma: estabelecimento em destaque com o valor à direita, data, chip da
// categoria e, se houver, as observações separadas por uma linha.
export function CartaoDetalheComprovante({ comprovante, nomeCategoria }) {
  const temValor = comprovante?.valor !== null && comprovante?.valor !== undefined;
  const data = formatarDataCurta(comprovante?.data);

  return (
    <View
      style={{
        flex: 1,
        marginTop: 16,
        backgroundColor: cores.cartao,
        borderRadius: raios.cartaoGrande,
        padding: 24,
        ...sombras.item,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <Text style={[rotulo, { flex: 1 }]}>Estabelecimento</Text>
        <Text
          style={{
            fontFamily: fontes.numero,
            fontSize: 20,
            lineHeight: 33,
            color: cores.primaria,
            marginTop: -11,
            marginBottom: -6,
          }}
          numberOfLines={1}
        >
          {temValor ? formatarMoeda(comprovante.valor) : 'Não identificado'}
        </Text>
      </View>

      <Text
        style={{
          marginTop: 4,
          fontFamily: fontes.titulo,
          fontSize: 21,
          lineHeight: 31.5,
          color: cores.textoPrincipal,
        }}
        numberOfLines={2}
      >
        {comprovante?.estabelecimento || 'Não identificado'}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={rotulo}>Data</Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: fontes.textoMedio,
              fontSize: 15,
              lineHeight: 22.5,
              color: cores.textoCorpo,
            }}
          >
            {data || 'Não identificada'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={rotulo}>Categoria</Text>
          <View
            style={{
              alignSelf: 'flex-start',
              marginTop: 4,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: raios.chip,
              backgroundColor: cores.primariaClara,
            }}
          >
            <Text
              style={{ fontFamily: fontes.textoForte, fontSize: 13, lineHeight: 19.5, color: cores.primaria }}
              numberOfLines={1}
            >
              {nomeCategoria || 'Sem categoria'}
            </Text>
          </View>
        </View>
      </View>

      {comprovante?.observacoes ? (
        <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: cores.bordaSuave }}>
          <Text style={rotulo}>Observações</Text>
          <Text
            style={{
              marginTop: 6,
              fontFamily: fontes.texto,
              fontSize: 14.5,
              lineHeight: 21.75,
              color: cores.textoCorpo,
            }}
          >
            {comprovante.observacoes}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
