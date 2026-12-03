import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { cores, raios, sombras } from '../theme';
import { fontes } from '../theme/fontes';

export function VisualizadorImagem({ uri, cabecalhos, visivel, aoFechar }) {
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={aoFechar}
      statusBarTranslucent
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' }}>
        <Pressable
          onPress={aoFechar}
          accessibilityRole="button"
          accessibilityLabel="Fechar imagem"
          hitSlop={12}
          style={{
            position: 'absolute',
            top: 52,
            right: 20,
            zIndex: 10,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.15)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </Pressable>
        <Image
          source={{ uri, headers: cabecalhos }}
          style={{ flex: 1 }}
          contentFit="contain"
          transition={200}
          accessibilityLabel="Imagem do comprovante em tela cheia"
        />
      </View>
    </Modal>
  );
}

export function FotoComprovante({ uri, cabecalhos, altura, aoAmpliar, raio = raios.cartao }) {
  const [falhou, setFalhou] = useState(false);

  return (
    <Pressable
      onPress={falhou ? undefined : aoAmpliar}
      disabled={falhou}
      accessibilityRole="button"
      accessibilityLabel="Ampliar foto do comprovante"
      accessibilityHint="Abre a foto em tela cheia"
      style={({ pressed }) => ({
        width: '100%',
        height: altura,
        borderRadius: raio,
        overflow: 'hidden',
        opacity: pressed && !falhou ? 0.9 : 1,
        backgroundColor: cores.borda,
        ...sombras.destaque,
      })}
    >
      {falhou ? (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
          accessibilityLabel="Foto do comprovante indisponível"
        >
          <Ionicons name="image-outline" size={32} color={cores.textoSecundario} />
          <Text
            style={{
              fontFamily: fontes.textoMedio,
              fontSize: 13,
              color: cores.textoFiltro,
            }}
          >
            Foto indisponível
          </Text>
        </View>
      ) : (
        <>
          <Image
            source={{ uri, headers: cabecalhos }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            transition={300}
            onError={() => setFalhou(true)}
            accessibilityLabel="Foto do comprovante"
          />
          {/* Dica visual de que a foto abre em tela cheia. */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 10,
              bottom: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 14,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
            }}
          >
            <Ionicons name="expand-outline" size={14} color="#FFFFFF" />
            <Text style={{ fontFamily: fontes.textoNegrito, fontSize: 12, color: '#FFFFFF' }}>Ampliar</Text>
          </View>
        </>
      )}
    </Pressable>
  );
}
