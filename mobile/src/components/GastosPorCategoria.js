import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios } from '../theme';
import { estiloDaCategoria } from '../theme/categorias';
import { fontes } from '../theme/fontes';
import { formatarMoeda } from '../utils/formatacao';
import { calcularPercentuais } from '../utils/resumoCalculos';
import { Cartao } from './Cartao';
import { IconeCategoria } from './IconeCategoria';
import { RoscaDeCategorias } from './RoscaDeCategorias';

function LinhaDaCategoria({ categoria, calculo, ultima }) {
  const { cor, corClara } = estiloDaCategoria(categoria.nome);
  const total = formatarMoeda(categoria.total);
  const porcentagem = calculo.menorQueUm ? '<1%' : `${calculo.percentual}%`;

  return (
    <View
      accessible
      accessibilityLabel={`${categoria.nome}: ${total}, ${calculo.menorQueUm ? 'menos de 1%' : porcentagem} do total`}
      style={{ paddingTop: 14, paddingBottom: ultima ? 4 : 0, minHeight: 48 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconeCategoria nome={categoria.nome} tamanho={36} />
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontFamily: fontes.subtitulo, fontSize: 15, lineHeight: 22, color: cores.textoPrincipal }}
        >
          {categoria.nome}
        </Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={{
              fontFamily: fontes.titulo,
              fontSize: 15,
              lineHeight: 22,
              color: cores.textoPrincipal,
              fontVariant: ['tabular-nums'],
            }}
          >
            {total}
          </Text>
        </View>
        <View style={{ minWidth: 48, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: raios.chip, backgroundColor: corClara }}>
          <Text style={{ fontFamily: fontes.textoForte, fontSize: 12, lineHeight: 18, color: cor }}>{porcentagem}</Text>
        </View>
      </View>
    </View>
  );
}

// Cartão "Gastos por categoria": uma rosca com a distribuição (uma olhada e já se vê para onde
// foi o dinheiro) e, embaixo, uma linha por categoria com o ícone, o valor e a porcentagem na
// cor dela. As porcentagens somam 100.
export function GastosPorCategoria({ categorias: todasAsCategorias, total }) {
  // Categoria sem gasto (todos os comprovantes dela sem valor) ficaria como "R$ 0,00, 0%" e
  // uma barra vazia: só atrapalha. Ela sai do gráfico e é citada numa linha embaixo.
  const categorias = todasAsCategorias.filter((categoria) => categoria.total > 0);
  const semGasto = todasAsCategorias.filter((categoria) => !(categoria.total > 0));
  const calculos = calcularPercentuais(categorias, total);

  // Categoria que mais pesou, para o miolo da rosca (a primeira, se houver empate).
  const indiceDoMaior = categorias.reduce((melhor, categoria, indice) => (categoria.total > categorias[melhor].total ? indice : melhor), 0);
  const maior = categorias.length > 0
    ? {
        nome: categorias[indiceDoMaior].nome,
        porcentagem: calculos[indiceDoMaior].menorQueUm ? '<1%' : `${calculos[indiceDoMaior].percentual}%`,
      }
    : null;

  return (
    <Cartao estilo={{ marginTop: 20 }} preenchimento={20}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          accessible={false}
          style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: cores.primariaClara, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="pie-chart-outline" size={19} color={cores.primaria} />
        </View>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: fontes.titulo, fontSize: 17, lineHeight: 25, color: cores.textoPrincipal }}
        >
          Gastos por categoria
        </Text>
      </View>

      {categorias.length > 0 ? (
        <RoscaDeCategorias categorias={categorias} maior={maior} />
      ) : null}

      {categorias.map((categoria, indice) => (
        <LinhaDaCategoria
          key={categoria.categoriaId}
          categoria={categoria}
          calculo={calculos[indice]}
          ultima={indice === categorias.length - 1}
        />
      ))}

      {categorias.length === 0 ? (
        <Text style={{ marginTop: 16, fontFamily: fontes.texto, fontSize: 14, lineHeight: 21, color: cores.textoFiltro }}>
          Os comprovantes deste mês não têm valor informado.
        </Text>
      ) : null}

      {semGasto.length > 0 ? (
        <Text style={{ marginTop: 16, fontFamily: fontes.texto, fontSize: 13, lineHeight: 19.5, color: cores.textoFiltro }}>
          {`Sem valor informado: ${semGasto.map((categoria) => categoria.nome).join(', ')}.`}
        </Text>
      ) : null}
    </Cartao>
  );
}
