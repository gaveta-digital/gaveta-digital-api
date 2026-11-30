import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BarraAbas } from '../../src/components/BarraAbas';

// Ícones e rótulos da barra de baixo, como no Figma (Comprovantes, Categorias, Perfil).
function icone(nome) {
  return function IconeDaAba({ color }) {
    return <Ionicons name={nome} size={22} color={color} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <BarraAbas {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Comprovantes', tabBarIcon: icone('document-text-outline') }} />
      {/* A tela de Categorias tem o próprio cabeçalho azul (CabecalhoTela): sem a barra de título padrão por cima. */}
      <Tabs.Screen
        name="categorias"
        options={{ title: 'Categorias', tabBarIcon: icone('pricetag-outline'), headerShown: false }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', tabBarIcon: icone('person-outline'), headerShown: false }}
      />
    </Tabs>
  );
}
