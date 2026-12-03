import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { dateParaTexto, hojeEmFortaleza, textoParaDate } from '../utils/comprovante';
import { BotaoModal } from './BotaoModal';
import { ModalBase } from './ModalBase';

// Seletor de data que não deixa escolher dia futuro (`maxima`, por padrão hoje em
// Fortaleza, como a API). `valor` e as datas devolvidas são "YYYY-MM-DD".
//
// - Android: abre o calendário do sistema, com o botão "Limpar" quando já há data.
// - iOS: abre um modal do app com a roda de data, "Cancelar", "Confirmar" e, quando
//   já há data, "Limpar data".
export function SeletorData({ visivel, valor = '', maxima, aoEscolher, aoLimpar, aoFechar }) {
  const limite = maxima || hojeEmFortaleza();
  const dataMaxima = textoParaDate(limite);
  const dataInicial = textoParaDate(valor) || dataMaxima;
  const [escolhida, setEscolhida] = useState(dataInicial);

  // Cada vez que abre, volta para a data atual do campo.
  useEffect(() => {
    if (visivel) setEscolhida(dataInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel]);

  useEffect(() => {
    if (!visivel || Platform.OS !== 'android') return;

    DateTimePickerAndroid.open({
      value: dataInicial,
      mode: 'date',
      maximumDate: dataMaxima,
      neutralButton: valor ? { label: 'Limpar' } : undefined,
      onValueChange: (_evento, data) => {
        aoEscolher(dateParaTexto(data));
        aoFechar();
      },
      onNeutralButtonPress: () => {
        aoLimpar();
        aoFechar();
      },
      onDismiss: aoFechar,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel]);

  if (Platform.OS === 'android') return null;

  return (
    <ModalBase visivel={visivel} aoFechar={aoFechar}>
      <Text style={estilos.titulo} accessibilityRole="header">
        Escolher data
      </Text>

      <DateTimePicker
        value={escolhida}
        mode="date"
        display="spinner"
        locale="pt-BR"
        maximumDate={dataMaxima}
        themeVariant="light"
        onValueChange={(_evento, data) => setEscolhida(data)}
        style={estilos.roda}
      />

      <View style={estilos.botoes}>
        <BotaoModal titulo="Cancelar" onPress={aoFechar} />
        <BotaoModal
          titulo="Confirmar"
          variante="sucesso"
          onPress={() => {
            aoEscolher(dateParaTexto(escolhida));
            aoFechar();
          }}
        />
      </View>

      {valor ? (
        <Pressable
          onPress={() => {
            aoLimpar();
            aoFechar();
          }}
          accessibilityRole="button"
          accessibilityLabel="Limpar data"
          hitSlop={8}
          style={estilos.limpar}
        >
          <Text style={estilos.textoLimpar}>Limpar data</Text>
        </Pressable>
      ) : null}
    </ModalBase>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 20,
    lineHeight: 30,
    color: cores.primaria,
    marginBottom: 6,
  },
  roda: {
    alignSelf: 'center',
    width: '100%',
    height: 180,
    marginBottom: 12,
  },
  botoes: {
    flexDirection: 'row',
    gap: 12,
  },
  limpar: {
    alignSelf: 'center',
    marginTop: 14,
    paddingVertical: 6,
  },
  textoLimpar: {
    fontFamily: fontes.titulo,
    fontSize: 14,
    color: cores.perigo,
  },
});
