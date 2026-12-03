import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { formatarData } from '../utils/formatacao';
import {
  LIMITE_ESTABELECIMENTO,
  LIMITE_OBSERVACOES,
  mascararValor,
} from '../utils/comprovante';
import { Cartao } from './Cartao';
import { CampoSelecao } from './CampoSelecao';
import { CampoTexto } from './CampoTexto';
import { IconeCategoria } from './IconeCategoria';
import { SeletorCategoria } from './SeletorCategoria';
import { SeletorData } from './SeletorData';

const DICA_ESTABELECIMENTO = 'A IA não leu este campo. Complete se quiser.';
const DICA_CURTA = 'Não identificado';


// Campos do comprovante, como no Figma ("Revisão do Recibo" e "Editar
// Comprovante"): estabelecimento, data (seletor sem datas futuras), valor
// (digitado com vírgula), categoria (lista do usuário) e observações. Os campos
// que a IA não leu e continuam vazios ganham destaque. É controlado: o estado
// fica em useFormComprovante, e quem usa coloca os botões (Salvar, Descartar...).
//
//   valores   { estabelecimento, data, valor, categoriaId, observacoes }, em texto
//   aoMudar   (campo, valor) => void
//   erros     mensagem de erro por campo
//   destacar  { estabelecimento, data, valor }: true onde pedir para completar
//   campoParaRevelar  { campo, vez }: a cada nova `vez`, `aoRevelarBloco` recebe a posição do
//             card desse campo (para a tela rolar até um campo com erro)
export function FormComprovante({
  valores,
  aoMudar,
  erros = {},
  destacar = {},
  categorias = [],
  desabilitado = false,
  dataMaxima,
  aoFocarBloco,
  campoParaRevelar,
  aoRevelarBloco,
}) {
  const [escolhendoData, setEscolhendoData] = useState(false);
  const [escolhendoCategoria, setEscolhendoCategoria] = useState(false);

  // Posição de cada card dentro da rolagem, para a tela rolar até o campo em uso.
  const posicoes = useRef({ raiz: 0, bloco1: { y: 0, altura: 0 }, bloco2: { y: 0, altura: 0 } }).current;
  const focar = (bloco) => aoFocarBloco?.({ y: posicoes.raiz + posicoes[bloco].y, altura: posicoes[bloco].altura });
  const medir = (bloco) => (evento) => {
    const { y, height } = evento.nativeEvent.layout;
    posicoes[bloco] = { y, altura: height };
  };

  useEffect(() => {
    if (!campoParaRevelar) return;
    const bloco = campoParaRevelar.campo === 'observacoes' ? 'bloco2' : 'bloco1';
    aoRevelarBloco?.({ y: posicoes.raiz + posicoes[bloco].y, altura: posicoes[bloco].altura });
    // Só quando a tela pede de novo (nova `vez`); os demais valores são lidos na hora.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campoParaRevelar?.vez]);

  const categoriaEscolhida = categorias.find((categoria) => categoria.id === valores.categoriaId);

  return (
    <View style={{ gap: 16 }} onLayout={(evento) => { posicoes.raiz = evento.nativeEvent.layout.y; }}>
      <Cartao testID="bloco-dados" raio={20} preenchimento={24} sombra="item" onLayout={medir('bloco1')}>
        <CampoTexto
          label="Estabelecimento"
          iconeEsquerda="storefront-outline"
          value={valores.estabelecimento}
          onChangeText={(texto) => aoMudar('estabelecimento', texto)}
          onFocus={() => focar('bloco1')}
          erro={erros.estabelecimento}
          destaque={destacar.estabelecimento}
          dica={destacar.estabelecimento ? DICA_ESTABELECIMENTO : undefined}
          maxLength={LIMITE_ESTABELECIMENTO}
          autoCapitalize="words"
          returnKeyType="next"
          editable={!desabilitado}
        />

        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ flex: 167 }}>
            <CampoSelecao
              label="Data"
              valor={formatarData(valores.data)}
              placeholder="dd/mm/aaaa"
              icone="calendar-outline"
              erro={erros.data}
              destaque={destacar.data}
              dica={destacar.data ? DICA_CURTA : undefined}
              dicaDeAcessibilidade="Abre o seletor de data"
              desabilitado={desabilitado}
              onPress={() => setEscolhendoData(true)}
            />
          </View>
          <View style={{ flex: 123 }}>
            <CampoTexto
              label="Valor (R$)"
              prefixo="R$"
              value={valores.valor}
              onChangeText={(texto) => aoMudar('valor', mascararValor(texto))}
              onFocus={() => focar('bloco1')}
              erro={erros.valor}
              destaque={destacar.valor}
              dica={destacar.valor ? DICA_CURTA : undefined}
              placeholder="0,00"
              keyboardType="decimal-pad"
              editable={!desabilitado}
            />
          </View>
        </View>

        <CampoSelecao
          label="Categoria"
          valor={categoriaEscolhida?.nome}
          placeholder="Escolha uma categoria"
          icone="chevron-down"
          esquerda={
            categoriaEscolhida ? (
              <IconeCategoria nome={categoriaEscolhida.nome} tamanho={26} />
            ) : (
              <Ionicons name="pricetag-outline" size={18} color={cores.primaria} />
            )
          }
          erro={erros.categoriaId}
          dicaDeAcessibilidade="Abre a lista das suas categorias"
          desabilitado={desabilitado}
          estiloContainer={{ marginBottom: 0 }}
          onPress={() => setEscolhendoCategoria(true)}
        />
      </Cartao>

      <Cartao testID="bloco-observacoes" raio={20} preenchimento={24} sombra="item" onLayout={medir('bloco2')}>
        <CampoTexto
          label="Observações (opcional)"
          value={valores.observacoes}
          onChangeText={(texto) => aoMudar('observacoes', texto)}
          onFocus={() => focar('bloco2')}
          erro={erros.observacoes}
          placeholder="Adicione notas sobre este comprovante..."
          maxLength={LIMITE_OBSERVACOES}
          multilinha
          editable={!desabilitado}
          estiloContainer={{ marginBottom: 0 }}
        />
      </Cartao>

      <SeletorData
        visivel={escolhendoData}
        valor={valores.data}
        maxima={dataMaxima}
        aoEscolher={(data) => aoMudar('data', data)}
        aoLimpar={() => aoMudar('data', '')}
        aoFechar={() => setEscolhendoData(false)}
      />

      <SeletorCategoria
        visivel={escolhendoCategoria}
        categorias={categorias}
        selecionadaId={valores.categoriaId}
        aoEscolher={(id) => {
          aoMudar('categoriaId', id);
          setEscolhendoCategoria(false);
        }}
        aoFechar={() => setEscolhendoCategoria(false)}
      />
    </View>
  );
}
