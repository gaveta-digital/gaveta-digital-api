import { Text, View } from 'react-native';
import { cores, espacamentos, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';
import { formatarData, formatarMoeda } from '../utils/formatacao';

function formatarDataDetalhe(valor) {
  const dataNumerica = formatarData(valor);
  if (!dataNumerica) return 'Não identificada';

  const [dia, mes, ano] = dataNumerica.split('/');
  const data = new Date(Number(ano), Number(mes) - 1, Number(dia), 12);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(data);
}

export function CartaoDetalheComprovante({ comprovante, nomeCategoria }) {
  const valorFormatado = comprovante?.valor !== null && comprovante?.valor !== undefined
    ? formatarMoeda(comprovante.valor)
    : 'Não identificado';

  const dataFormatada = formatarDataDetalhe(comprovante?.data);

  return (
    <View
      style={{
        flex: 1,
        marginTop: espacamentos.md,
        backgroundColor: cores.cartao,
        borderRadius: raios.cartao,
        paddingHorizontal: espacamentos.xl,
        paddingVertical: espacamentos.xl,
        ...sombras.leve,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: espacamentos.sm,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontFamily: fontes.textoMedio,
            fontSize: 10,
            color: cores.textoSecundario,
            textTransform: 'uppercase',
          }}
        >
          Estabelecimento
        </Text>
        <Text
          style={{
            fontFamily: fontes.numero,
            fontSize: 18,
            color: cores.primaria,
          }}
          numberOfLines={1}
        >
          {valorFormatado}
        </Text>
      </View>

      <Text
        style={{
          marginTop: espacamentos.xs,
          fontFamily: fontes.titulo,
          fontSize: 17,
          lineHeight: 23,
          color: cores.textoPrincipal,
        }}
        numberOfLines={2}
      >
        {comprovante.estabelecimento || 'Não identificado'}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          marginTop: espacamentos.lg,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: fontes.textoMedio,
              fontSize: 10,
              color: cores.textoSecundario,
              textTransform: 'uppercase',
            }}
          >
            Data
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontFamily: fontes.texto,
              fontSize: 13,
              color: cores.textoPrincipal,
            }}
          >
            {dataFormatada}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: fontes.textoMedio,
              fontSize: 10,
              color: cores.textoSecundario,
              textTransform: 'uppercase',
            }}
          >
            Categoria
          </Text>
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
              style={{
                fontFamily: fontes.textoNegrito,
                fontSize: 11,
                color: cores.primaria,
              }}
              numberOfLines={1}
            >
              {nomeCategoria || 'Sem categoria'}
            </Text>
          </View>
        </View>
      </View>

      {comprovante.observacoes ? (
        <View
          style={{
            marginTop: espacamentos.lg,
            paddingTop: espacamentos.lg,
            borderTopWidth: 1,
            borderTopColor: cores.bordaSuave,
          }}
        >
          <Text
            style={{
              fontFamily: fontes.textoMedio,
              fontSize: 10,
              color: cores.textoSecundario,
              textTransform: 'uppercase',
            }}
          >
            Observações
          </Text>
          <Text
            style={{
              marginTop: espacamentos.xs,
              fontFamily: fontes.texto,
              fontSize: 13,
              lineHeight: 19,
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
