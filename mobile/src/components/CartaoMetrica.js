import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Cartao } from './Cartao';
import { cores, raios } from '../theme';
import { fontes } from '../theme/fontes';

// Cartão de métrica do Resumo do mês: ícone, rótulo (numa linha só) e valor em destaque (DM Sans Bold, a
// mesma fonte do valor na Lista e no Detalhe). O cartão é lido como uma frase só
// ("Total gasto: R$ 274,80"). Para dois cartões lado a lado, passe estilo={{ flex: 1 }}.
export function CartaoMetrica({ rotulo, valor, icone, estilo }) {
  return (
    <Cartao raio={raios.cartao} preenchimento={16} estilo={estilo}>
      <View accessible accessibilityLabel={`${rotulo}: ${valor}`}>
        {icone ? (
          <View
            accessible={false}
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              backgroundColor: cores.primariaClara,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <Ionicons name={icone} size={19} color={cores.primaria} />
          </View>
        ) : null}
        {/* O ícone fica em cima do rótulo: ao lado dele "COMPROVANTES" não cabia na linha
            (precisava de 155 e o cartão tem 143 de largura útil). */}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={{
            fontFamily: fontes.textoForte,
            fontSize: 12,
            lineHeight: 18,
            letterSpacing: 0.6,
            color: cores.textoFiltro,
          }}
        >
          {/* Maiúsculas feitas aqui, e não com textTransform: no iOS o ajuste automático de
              tamanho media o texto em minúsculas e cortava a última letra ao virar maiúscula. */}
          {String(rotulo).toUpperCase()}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{
            marginTop: 4,
            fontFamily: fontes.titulo,
            fontSize: 24,
            lineHeight: 32,
            color: cores.textoPrincipal,
            fontVariant: ['tabular-nums'],
          }}
        >
          {valor}
        </Text>
      </View>
    </Cartao>
  );
}
