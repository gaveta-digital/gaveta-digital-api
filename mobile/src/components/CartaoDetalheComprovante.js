import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { estiloDaCategoria } from '../theme/categorias';
import { fontes } from '../theme/fontes';
import { valorParaTexto } from '../utils/comprovante';
import { formatarDataPorExtenso, formatarMoeda } from '../utils/formatacao';
import { IconeCategoria } from './IconeCategoria';

// Cor dos textos de apoio: #757575 em fundo branco passa do contraste mínimo de 4,5:1
// (o cinza #9E9E9E do protótipo não passa).
const COR_APOIO = cores.textoFiltro;

function Linha({ icone, rotulo, valor, vazio, textoVazio }) {
  return (
    <View
      accessible
      accessibilityLabel={`${rotulo}: ${vazio ? textoVazio : valor}`}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}
    >
      <View
        accessible={false}
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: cores.primariaClara,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icone} size={20} color={cores.primaria} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fontes.textoNegrito, fontSize: 12, lineHeight: 18, color: COR_APOIO }}>
          {rotulo}
        </Text>
        <Text
          style={{
            fontFamily: vazio ? fontes.texto : fontes.textoMedio,
            fontSize: 16,
            lineHeight: 24,
            color: vazio ? COR_APOIO : cores.textoPrincipal,
          }}
        >
          {vazio ? textoVazio : valor}
        </Text>
      </View>
    </View>
  );
}

// Cartão do Detalhe do comprovante. O valor é o dado principal e fica em destaque no
// alto; depois vêm o estabelecimento, a categoria e os detalhes em linhas com ícone.
// Quando a IA não leu algum campo, uma dica explica que dá para completar em "Editar".
export function CartaoDetalheComprovante({ comprovante, nomeCategoria }) {
  const temValor = comprovante?.valor !== null && comprovante?.valor !== undefined;
  const dataPorExtenso = formatarDataPorExtenso(comprovante?.data);
  const estabelecimento = typeof comprovante?.estabelecimento === 'string' ? comprovante.estabelecimento.trim() : '';
  const observacoes = typeof comprovante?.observacoes === 'string' ? comprovante.observacoes.trim() : '';
  const categoria = estiloDaCategoria(nomeCategoria);
  const faltaAlgo = !temValor || !estabelecimento || !dataPorExtenso;

  return (
    <View
      style={{
        marginTop: 16,
        backgroundColor: cores.cartao,
        borderRadius: raios.cartaoGrande,
        padding: 24,
        ...sombras.item,
      }}
    >
      <View style={{ alignItems: 'center' }}>
        {nomeCategoria ? (
          <View
            accessible
            accessibilityLabel={`Categoria: ${nomeCategoria}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingLeft: 5,
              paddingRight: 14,
              paddingVertical: 5,
              borderRadius: 20,
              backgroundColor: categoria.corClara,
            }}
          >
            <IconeCategoria nome={nomeCategoria} tamanho={26} />
            <Text style={{ fontFamily: fontes.textoForte, fontSize: 14, color: categoria.cor }} numberOfLines={1}>
              {nomeCategoria}
            </Text>
          </View>
        ) : (
          <Text style={{ fontFamily: fontes.textoMedio, fontSize: 14, color: COR_APOIO }}>Sem categoria</Text>
        )}

        <View
          accessible
          accessibilityLabel={temValor ? `Valor: ${formatarMoeda(comprovante.valor)}` : 'Valor não identificado'}
          style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 18 }}
        >
          {temValor ? (
            <>
              <Text style={{ fontFamily: fontes.subtitulo, fontSize: 20, color: COR_APOIO }}>R$</Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontFamily: fontes.titulo,
                  fontSize: 40,
                  lineHeight: 48,
                  color: cores.textoPrincipal,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {valorParaTexto(comprovante.valor)}
              </Text>
            </>
          ) : (
            <Text style={{ fontFamily: fontes.textoMedio, fontSize: 16, lineHeight: 24, color: COR_APOIO }}>
              Valor não identificado
            </Text>
          )}
        </View>

        <Text
          accessibilityRole="header"
          numberOfLines={3}
          style={{
            marginTop: 6,
            textAlign: 'center',
            fontFamily: estabelecimento ? fontes.titulo : fontes.texto,
            fontSize: estabelecimento ? 20 : 16,
            lineHeight: estabelecimento ? 28 : 24,
            color: estabelecimento ? cores.textoPrincipal : COR_APOIO,
          }}
        >
          {estabelecimento || 'Estabelecimento não identificado'}
        </Text>
      </View>

      <View style={{ height: 1, backgroundColor: cores.bordaSuave, marginVertical: 22 }} />

      <View style={{ gap: 18 }}>
        <Linha
          icone="calendar-outline"
          rotulo="Data"
          valor={dataPorExtenso}
          vazio={!dataPorExtenso}
          textoVazio="Não identificada"
        />
        {observacoes ? (
          <Linha icone="document-text-outline" rotulo="Observações" valor={observacoes} />
        ) : null}
      </View>

      {faltaAlgo ? (
        <View
          accessible
          accessibilityLabel="Alguns dados não foram identificados. Toque em Editar para completar."
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 22,
            padding: 14,
            borderRadius: raios.campo,
            backgroundColor: cores.primariaClara,
          }}
        >
          <Ionicons name="information-circle-outline" size={20} color={cores.primaria} />
          <Text style={{ flex: 1, fontFamily: fontes.textoMedio, fontSize: 14, lineHeight: 21, color: cores.primaria }}>
            Alguns dados não foram identificados. Toque em Editar para completar.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
