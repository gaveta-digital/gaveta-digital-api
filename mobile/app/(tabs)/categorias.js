import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { CabecalhoTela } from '../../src/components/CabecalhoTela';
import { Carregando } from '../../src/components/Carregando';
import { ErroConexao } from '../../src/components/ErroConexao';
import { EstadoVazio } from '../../src/components/EstadoVazio';
import { IconeCategoria } from '../../src/components/IconeCategoria';
import { Mensagem } from '../../src/components/Mensagem';
import { ModalAviso } from '../../src/components/ModalAviso';
import { ModalCategoria } from '../../src/components/ModalCategoria';
import { ModalConfirmacao } from '../../src/components/ModalConfirmacao';
import { categoriaService } from '../../src/services/categoriaService';
import { cores, espacamentos, raios, sombras } from '../../src/theme';
import { normalizarNomeCategoria } from '../../src/theme/categorias';
import { fontes } from '../../src/theme/fontes';
import { mesmoNomeDeCategoria } from '../../src/utils/categorias';
import { exclusaoBloqueadaPorComprovantes, mensagemDeErro } from '../../src/utils/erros';
import { validarCategoria } from '../../src/utils/validacoes';

export function isCategoriaPadrao(nome) {
  return normalizarNomeCategoria(nome) === 'outros';
}

function ItemCategoria({ item, onEditar, onExcluir }) {
  const padrao = isCategoriaPadrao(item.nome);

  return (
    <View style={estilos.cartaoItem}>
      <View style={estilos.infoCategoria}>
        <IconeCategoria nome={item.nome} tamanho={38} />
        <Text style={estilos.nomeCategoria} numberOfLines={1}>
          {item.nome}
        </Text>
      </View>

      {padrao ? (
        <View
          style={estilos.tagPadrao}
          accessible
          accessibilityLabel="Categoria padrão, não pode ser alterada"
        >
          <Ionicons name="lock-closed-outline" size={16} color={cores.textoSecundario} />
          <Text style={estilos.textoPadrao}>Padrão</Text>
        </View>
      ) : (
        <View style={estilos.acoes}>
          <Pressable
            onPress={() => onEditar(item)}
            accessibilityRole="button"
            accessibilityLabel={`Editar categoria ${item.nome}`}
            hitSlop={6}
            style={({ pressed }) => [estilos.botaoAcao, estilos.botaoEditar, pressed && estilos.botaoPressionado]}
          >
            <Ionicons name="create-outline" size={18} color={cores.primaria} />
          </Pressable>

          <Pressable
            onPress={() => onExcluir(item)}
            accessibilityRole="button"
            accessibilityLabel={`Excluir categoria ${item.nome}`}
            hitSlop={6}
            style={({ pressed }) => [estilos.botaoAcao, estilos.botaoExcluir, pressed && estilos.botaoPressionado]}
          >
            <Ionicons name="trash-outline" size={18} color={cores.perigo} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  // Texto da tela de erro (vazio = sem erro). Falha ao carregar e falha ao excluir têm textos diferentes.
  const [erroConexao, setErroConexao] = useState('');
  // Aviso no topo da lista: { tipo: 'sucesso' | 'erro', texto }
  const [aviso, setAviso] = useState(null);
  const jaCarregouRef = useRef(false);

  // Modal "+ Nova categoria"
  const [modalCriarVisivel, setModalCriarVisivel] = useState(false);
  const [nomeNovaCategoria, setNomeNovaCategoria] = useState('');
  const [erroNovaCategoria, setErroNovaCategoria] = useState(null);
  const [carregandoCriar, setCarregandoCriar] = useState(false);

  // Modal "Editar categoria"
  const [categoriaParaEditar, setCategoriaParaEditar] = useState(null);
  const [nomeCategoriaEditada, setNomeCategoriaEditada] = useState('');
  const [erroEditarCategoria, setErroEditarCategoria] = useState(null);
  const [carregandoEditar, setCarregandoEditar] = useState(false);

  // Modal "Excluir categoria" (confirmação)
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState(null);
  const [carregandoExcluir, setCarregandoExcluir] = useState(false);

  // Aviso "Não é possível excluir" (a categoria ainda tem comprovantes)
  const [categoriaBloqueada, setCategoriaBloqueada] = useState(null);

  // Some sozinho: o de sucesso em 4 s; o de erro fica mais tempo, para dar para ler.
  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => setAviso(null), aviso.tipo === 'erro' ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [aviso]);

  // modo: 'inicial' (spinner no lugar da lista), 'puxar' (arrastar para atualizar)
  // ou 'silencioso' (depois de criar, editar ou excluir: a lista não some nem pisca).
  const carregarCategorias = useCallback(async (modo = 'inicial') => {
    if (modo === 'puxar') {
      setAtualizando(true);
    } else if (modo === 'inicial') {
      setCarregando(true);
    }
    setErroConexao('');

    try {
      const resposta = await categoriaService.listar();
      setCategorias(Array.isArray(resposta.data) ? resposta.data : []);
      jaCarregouRef.current = true;
    } catch {
      // Falha ao carregar, em qualquer modo, mostra a mesma tela de erro com "Tentar novamente".
      setErroConexao('Não foi possível carregar as categorias.');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  // Ao voltar para a aba, a lista é atualizada sem trocar por um spinner.
  useFocusEffect(
    useCallback(() => {
      carregarCategorias(jaCarregouRef.current ? 'silencioso' : 'inicial');
    }, [carregarCategorias])
  );

  const abrirModalCriar = () => {
    setNomeNovaCategoria('');
    setErroNovaCategoria(null);
    setModalCriarVisivel(true);
  };

  const fecharModalCriar = () => {
    if (carregandoCriar) return;
    setModalCriarVisivel(false);
    setNomeNovaCategoria('');
    setErroNovaCategoria(null);
  };

  const handleCriarCategoria = async () => {
    if (carregandoCriar) return;

    const erroValida = validarCategoria(nomeNovaCategoria);
    if (erroValida) {
      setErroNovaCategoria(erroValida);
      return;
    }

    setErroNovaCategoria(null);
    setCarregandoCriar(true);

    try {
      await categoriaService.criar({ nome: nomeNovaCategoria.trim() });
      setModalCriarVisivel(false);
      setNomeNovaCategoria('');
      setAviso({ tipo: 'sucesso', texto: 'Categoria criada com sucesso!' });
      await carregarCategorias('silencioso');
    } catch (erro) {
      setErroNovaCategoria(mensagemDeErro(erro));
    } finally {
      setCarregandoCriar(false);
    }
  };

  const abrirModalEditar = (categoria) => {
    setCategoriaParaEditar(categoria);
    setNomeCategoriaEditada(categoria.nome);
    setErroEditarCategoria(null);
  };

  const fecharModalEditar = () => {
    if (carregandoEditar) return;
    setCategoriaParaEditar(null);
    setNomeCategoriaEditada('');
    setErroEditarCategoria(null);
  };

  const handleEditarCategoria = async () => {
    if (!categoriaParaEditar || carregandoEditar) return;

    const erroValida = validarCategoria(nomeCategoriaEditada);
    if (erroValida) {
      setErroEditarCategoria(erroValida);
      return;
    }

    // Nada mudou: só fecha, sem chamar a API nem avisar de "sucesso".
    if (mesmoNomeDeCategoria(categoriaParaEditar.nome, nomeCategoriaEditada)) {
      fecharModalEditar();
      return;
    }

    setErroEditarCategoria(null);
    setCarregandoEditar(true);

    try {
      await categoriaService.atualizar(categoriaParaEditar.id, {
        nome: nomeCategoriaEditada.trim(),
      });
      setCategoriaParaEditar(null);
      setNomeCategoriaEditada('');
      setAviso({ tipo: 'sucesso', texto: 'Categoria renomeada com sucesso!' });
      await carregarCategorias('silencioso');
    } catch (erro) {
      setErroEditarCategoria(mensagemDeErro(erro));
    } finally {
      setCarregandoEditar(false);
    }
  };

  const abrirModalExcluir = (categoria) => {
    setCategoriaParaExcluir(categoria);
  };

  const fecharModalExcluir = () => {
    if (carregandoExcluir) return;
    setCategoriaParaExcluir(null);
  };

  const handleExcluirCategoria = async () => {
    if (!categoriaParaExcluir || carregandoExcluir) return;

    const categoria = categoriaParaExcluir;
    setCarregandoExcluir(true);

    try {
      await categoriaService.remover(categoria.id);
      setCategoriaParaExcluir(null);
      setAviso({ tipo: 'sucesso', texto: 'Categoria excluída com sucesso!' });
      await carregarCategorias('silencioso');
    } catch (erro) {
      setCategoriaParaExcluir(null);

      if (exclusaoBloqueadaPorComprovantes(erro)) {
        setCategoriaBloqueada(categoria);
      } else if (!erro?.response) {
        // Sem conexão: mesma tela de erro padrão, com "Tentar novamente".
        setErroConexao('Não foi possível excluir a categoria. Verifique sua conexão.');
      } else {
        // 404 ou 500: o aviso vermelho diz o que houve.
        setAviso({ tipo: 'erro', texto: mensagemDeErro(erro) });
      }
    } finally {
      setCarregandoExcluir(false);
    }
  };

  return (
    <View style={estilos.container}>
      <CabecalhoTela
        titulo="Categorias"
        subtitulo="Organize seus tipos de despesa"
        variante="simples"
        acao={
          <Pressable
            onPress={abrirModalCriar}
            accessibilityRole="button"
            accessibilityLabel="Nova categoria"
            style={({ pressed }) => [estilos.botaoNovaCategoria, pressed && estilos.botaoPressionado]}
          >
            <Text style={estilos.textoNovaCategoria}>
              + Nova{'\n'}categoria
            </Text>
          </Pressable>
        }
      />

      <View style={estilos.conteudo}>
        {aviso ? (
          <Mensagem texto={aviso.texto} tipo={aviso.tipo} estilo={estilos.mensagemToast} />
        ) : null}

        {carregando ? (
          <Carregando />
        ) : erroConexao ? (
          <ErroConexao
            mensagem={erroConexao}
            tentarNovamente={() => carregarCategorias()}
          />
        ) : (
          <FlatList
            data={categorias}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ItemCategoria
                item={item}
                onEditar={abrirModalEditar}
                onExcluir={abrirModalExcluir}
              />
            )}
            contentContainerStyle={estilos.listaConteudo}
            refreshControl={
              <RefreshControl
                refreshing={atualizando}
                onRefresh={() => carregarCategorias('puxar')}
                tintColor={cores.primaria}
                colors={[cores.primaria]}
              />
            }
            ListEmptyComponent={
              <EstadoVazio texto="Nenhuma categoria encontrada." />
            }
          />
        )}
      </View>

      <ModalCategoria
        visivel={modalCriarVisivel}
        titulo="Nova categoria"
        placeholder="Ex.: Saúde, Lazer..."
        valor={nomeNovaCategoria}
        aoMudar={(texto) => {
          setNomeNovaCategoria(texto);
          if (erroNovaCategoria) setErroNovaCategoria(null);
        }}
        erro={erroNovaCategoria}
        carregando={carregandoCriar}
        aoSalvar={handleCriarCategoria}
        aoCancelar={fecharModalCriar}
      />

      <ModalCategoria
        visivel={Boolean(categoriaParaEditar)}
        titulo="Editar categoria"
        valor={nomeCategoriaEditada}
        aoMudar={(texto) => {
          setNomeCategoriaEditada(texto);
          if (erroEditarCategoria) setErroEditarCategoria(null);
        }}
        erro={erroEditarCategoria}
        carregando={carregandoEditar}
        aoSalvar={handleEditarCategoria}
        aoCancelar={fecharModalEditar}
      />

      <ModalConfirmacao
        visivel={Boolean(categoriaParaExcluir)}
        titulo={`Excluir categoria "${categoriaParaExcluir?.nome ?? ''}"?`}
        descricao="Esta ação não poderá ser desfeita."
        carregando={carregandoExcluir}
        aoConfirmar={handleExcluirCategoria}
        aoCancelar={fecharModalExcluir}
      />

      <ModalAviso
        visivel={Boolean(categoriaBloqueada)}
        titulo="Não é possível excluir"
        descricao={`Existem comprovantes na categoria "${categoriaBloqueada?.nome ?? ''}". Troque a categoria deles ou exclua-os antes de excluí-la.`}
        aoFechar={() => setCategoriaBloqueada(null)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.fundoTela,
  },
  conteudo: {
    flex: 1,
  },
  mensagemToast: {
    marginHorizontal: espacamentos.lg,
    marginTop: espacamentos.sm,
  },
  listaConteudo: {
    paddingHorizontal: espacamentos.lg,
    paddingTop: espacamentos.lg,
    paddingBottom: espacamentos.xxl,
  },
  botaoNovaCategoria: {
    backgroundColor: cores.sucesso,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: raios.botaoIcone,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombras.leve,
  },
  textoNovaCategoria: {
    fontFamily: fontes.titulo,
    fontSize: 13,
    lineHeight: 17,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  cartaoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: cores.cartao,
    borderRadius: raios.cartaoItem,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    ...sombras.item,
  },
  infoCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  nomeCategoria: {
    fontFamily: fontes.titulo,
    fontSize: 16,
    lineHeight: 24,
    color: cores.textoPrincipal,
    flex: 1,
  },
  tagPadrao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  textoPadrao: {
    fontFamily: fontes.textoNegrito,
    fontSize: 12,
    lineHeight: 18,
    color: cores.textoSecundario,
  },
  acoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botaoAcao: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  botaoEditar: {
    backgroundColor: cores.campoFundo,
    borderColor: cores.borda,
  },
  botaoExcluir: {
    backgroundColor: cores.perigoFundo,
    borderColor: cores.perigoBorda,
  },
  botaoPressionado: {
    opacity: 0.8,
  },
});
