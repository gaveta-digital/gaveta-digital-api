import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { cores } from '../theme';
import { estiloDaCategoria } from '../theme/categorias';
import { fontes } from '../theme/fontes';
import { calcularFatias } from '../utils/resumoCalculos';

const TAMANHO = 184;
const ESPESSURA = 24;
const RAIO = (TAMANHO - ESPESSURA) / 2;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;

// Rosca com a distribuição dos gastos por categoria, uma fatia na cor de cada uma. No
// miolo fica a categoria que mais pesou (porcentagem e nome). É só visual: a informação
// completa está nas linhas embaixo, que o leitor de tela lê uma a uma.
export function RoscaDeCategorias({ categorias, maior }) {
  const fatias = calcularFatias(categorias, CIRCUNFERENCIA);

  return (
    <View
      testID="rosca-das-categorias"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ alignSelf: 'center', width: TAMANHO, height: TAMANHO, marginTop: 20, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={TAMANHO} height={TAMANHO}>
        <Circle cx={TAMANHO / 2} cy={TAMANHO / 2} r={RAIO} stroke={cores.trilha} strokeWidth={ESPESSURA} fill="none" />
        {categorias.map((categoria, indice) => (
          fatias[indice].comprimento > 0 ? (
            <Circle
              key={categoria.categoriaId}
              testID="fatia-da-categoria"
              cx={TAMANHO / 2}
              cy={TAMANHO / 2}
              r={RAIO}
              stroke={estiloDaCategoria(categoria.nome).cor}
              strokeWidth={ESPESSURA}
              fill="none"
              strokeDasharray={`${fatias[indice].comprimento} ${CIRCUNFERENCIA - fatias[indice].comprimento}`}
              strokeDashoffset={-fatias[indice].deslocamento}
              rotation={-90}
              origin={`${TAMANHO / 2}, ${TAMANHO / 2}`}
            />
          ) : null
        ))}
      </Svg>

      {maior ? (
        <View style={{ position: 'absolute', width: 110, alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: fontes.titulo,
              fontSize: 28,
              lineHeight: 34,
              color: cores.textoPrincipal,
              fontVariant: ['tabular-nums'],
            }}
          >
            {maior.porcentagem}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{ fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.textoFiltro }}
          >
            {maior.nome}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
