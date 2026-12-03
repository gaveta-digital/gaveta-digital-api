import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';
import { requisitosDaSenha } from '../utils/validacoes';

// Lista de requisitos da senha que vai sendo marcada enquanto se digita. Cada item tem ícone
// e texto (não depende só da cor) e fala "atendido" ou "pendente" para leitor de tela.
export function RequisitosDaSenha({ senha, estilo }) {
  const requisitos = requisitosDaSenha(senha);

  return (
    <View accessible={false} style={[{ gap: 4, marginTop: -6, marginBottom: 16 }, estilo]}>
      {requisitos.map(({ id, texto, ok }) => (
        <View
          key={id}
          accessible
          accessibilityLabel={`${texto}: ${ok ? 'atendido' : 'pendente'}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Ionicons
            name={ok ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={ok ? cores.sucesso : cores.textoSecundario}
          />
          <Text
            style={{
              fontFamily: ok ? fontes.textoNegrito : fontes.texto,
              fontSize: 12.5,
              lineHeight: 18,
              color: ok ? cores.sucesso : cores.textoFiltro,
            }}
          >
            {texto}
          </Text>
        </View>
      ))}
    </View>
  );
}
