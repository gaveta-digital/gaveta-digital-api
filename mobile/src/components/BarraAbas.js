import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme';
import { fontes } from '../theme/fontes';

// Barra de abas de baixo, como no Figma (BottomNav): fundo branco com linha fina
// em cima, ícone de 22 px com rótulo de 12 px e um traço ciano de 3 x 32 px sobre
// a aba ativa. Entra no <Tabs> pelo prop `tabBar`; ícone e título de cada aba
// vêm das `options` de cada <Tabs.Screen>.
//
// No Expo Router 58 a barra recebe { state, descriptors, emitter, navigateToTab,
// insets } e NÃO recebe `navigation` (como nas versões antigas do React Navigation).
export function BarraAbas({ state, descriptors, emitter, navigateToTab }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[estilos.barra, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {state.routes.map((rota, indice) => {
        const { options } = descriptors[rota.key];

        // Abas escondidas (href: null vira hidden) não aparecem na barra.
        if (options.hidden === true) return null;

        const focada = state.index === indice;
        const cor = focada ? cores.primaria : cores.textoSecundario;
        const rotulo = options.title ?? rota.name;

        const aoPressionar = () => {
          const evento = emitter.emit({
            type: 'tabPress',
            target: rota.key,
            canPreventDefault: true,
          });

          if (!focada && !evento.defaultPrevented) {
            navigateToTab(rota.key);
          }
        };

        const aoSegurar = () => {
          emitter.emit({ type: 'tabLongPress', target: rota.key });
        };

        return (
          <Pressable
            key={rota.key}
            onPress={aoPressionar}
            onLongPress={aoSegurar}
            accessibilityRole="tab"
            accessibilityState={{ selected: focada }}
            aria-selected={focada}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? rotulo}
            style={estilos.aba}
          >
            {focada ? <View style={estilos.indicador} /> : null}
            {options.tabBarIcon?.({ focused: focada, color: cor, size: 22 })}
            <Text
              style={[
                estilos.rotulo,
                { color: cor, fontFamily: focada ? fontes.titulo : fontes.medio },
              ]}
            >
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    backgroundColor: cores.cartao,
    borderTopWidth: 1,
    borderTopColor: '#EAEAEA',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 8,
  },
  aba: {
    flex: 1,
    minHeight: 71,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  indicador: {
    position: 'absolute',
    top: 0,
    width: 32,
    height: 3,
    backgroundColor: cores.destaque,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  rotulo: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
