import { fireEvent, render, screen } from '@testing-library/react-native';
import { CampoBusca } from '../CampoBusca';
import { CartaoComprovante } from '../CartaoComprovante';
import { CartaoResumoMes } from '../CartaoResumoMes';
import { ChipFiltro } from '../ChipFiltro';
import { ListaVazia } from '../ListaVazia';

const estilo = (elemento) => [].concat(elemento.props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

describe('ChipFiltro', () => {
  test('selecionado: azul-marinho com texto branco; não selecionado: cinza claro', async () => {
    const { rerender } = await render(<ChipFiltro titulo="Todos" selecionado onPress={() => {}} />);
    expect(estilo(screen.getByRole('button', { name: 'Todos' })).backgroundColor).toBe('#1A237E');
    expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(true);

    await rerender(<ChipFiltro titulo="Todos" selecionado={false} onPress={() => {}} />);
    expect(estilo(screen.getByRole('button', { name: 'Todos' })).backgroundColor).toBe('#F0F0F0');
    expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(false);
  });

  test('responde ao toque, tem a dica e altura de toque de 40', async () => {
    const aoTocar = jest.fn();
    await render(<ChipFiltro titulo="Transporte" selecionado={false} onPress={aoTocar} dica="Mostra só esta categoria" />);

    const chip = screen.getByRole('button', { name: 'Transporte' });
    await fireEvent.press(chip);

    expect(aoTocar).toHaveBeenCalledTimes(1);
    expect(chip.props.accessibilityHint).toBe('Mostra só esta categoria');
    expect(estilo(chip).minHeight).toBe(40);
  });
});

describe('CampoBusca', () => {
  test('tem nome acessível, placeholder do Figma e repassa o que se digita', async () => {
    const aoMudar = jest.fn();
    await render(<CampoBusca valor="" aoMudar={aoMudar} maxLength={100} />);

    const campo = screen.getByLabelText('Buscar comprovantes');
    expect(campo.props.placeholder).toBe('Buscar comprovantes...');
    expect(campo.props.maxLength).toBe(100);
    expect(campo.props.returnKeyType).toBe('search');

    await fireEvent.changeText(campo, 'padaria');
    expect(aoMudar).toHaveBeenCalledWith('padaria');
  });

  test('o botão de limpar só aparece com texto e limpa a busca', async () => {
    const aoMudar = jest.fn();
    const { rerender } = await render(<CampoBusca valor="" aoMudar={aoMudar} />);
    expect(screen.queryByRole('button', { name: 'Limpar busca' })).toBeNull();

    await rerender(<CampoBusca valor="padaria" aoMudar={aoMudar} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca' }));

    expect(aoMudar).toHaveBeenCalledWith('');
  });
});

describe('CartaoResumoMes', () => {
  const resumo = { mes: '2026-11', total: 274.8, quantidade: 4, porCategoria: [] };

  test('mostra total, quantidade, o mês e o atalho, e abre o resumo ao tocar', async () => {
    const aoAbrir = jest.fn();
    await render(<CartaoResumoMes resumo={resumo} aoAbrir={aoAbrir} />);

    expect(screen.getByText('Total do mês')).toBeTruthy();
    expect(screen.getByText('R$ 274,80')).toBeTruthy();
    expect(screen.getByText('Comprovantes')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('Resumo de Novembro 2026')).toBeTruthy();
    expect(screen.getByText('Ver por categoria')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button'));
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  test('o cartão é mais escuro que o cabeçalho azul (e não um azul claro desbotado)', async () => {
    await render(<CartaoResumoMes resumo={resumo} aoAbrir={() => {}} />);

    const cartao = screen.getByRole('button');
    // preto a 10% sobre o azul-marinho #1A237E dá #172071: um pouco mais escuro que o cabeçalho
    expect(cartao).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.10)', borderRadius: 20 });
  });

  test('o leitor de tela lê o resumo numa frase, no singular e no plural', async () => {
    const { rerender } = await render(<CartaoResumoMes resumo={resumo} aoAbrir={() => {}} />);
    expect(screen.getByLabelText('Resumo de Novembro 2026: total R$ 274,80, 4 comprovantes')).toBeTruthy();

    await rerender(<CartaoResumoMes resumo={{ ...resumo, quantidade: 1, total: 10 }} aoAbrir={() => {}} />);
    expect(screen.getByLabelText('Resumo de Novembro 2026: total R$ 10,00, 1 comprovante')).toBeTruthy();
  });

  test('sem gastos: total zero e nenhum comprovante', async () => {
    await render(<CartaoResumoMes resumo={{ mes: '2026-12', total: 0, quantidade: 0, porCategoria: [] }} aoAbrir={() => {}} />);

    expect(screen.getByText('R$ 0,00')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
  });

  test('carregando: indicador no lugar dos números', async () => {
    await render(<CartaoResumoMes carregando aoAbrir={() => {}} />);

    expect(screen.getByLabelText('Carregando o resumo do mês')).toBeTruthy();
    expect(screen.queryByText('Total do mês')).toBeNull();
  });

  test('erro: mostra a mensagem e "Tentar de novo"', async () => {
    const aoTentar = jest.fn();
    await render(<CartaoResumoMes erro="Sem conexão com o servidor." aoTentarDeNovo={aoTentar} aoAbrir={() => {}} />);

    expect(screen.getByText('Sem conexão com o servidor.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(aoTentar).toHaveBeenCalledTimes(1);
  });
});

describe('CartaoComprovante', () => {
  const item = { id: 'a1', estabelecimento: 'Restaurante São Jorge', data: '2026-11-15', valor: 134.9, categoriaId: 'c1' };

  test('mostra nome, data, categoria e valor', async () => {
    await render(<CartaoComprovante item={item} nomeCategoria="Alimentação" aoAbrir={() => {}} />);

    expect(screen.getByText('Restaurante São Jorge')).toBeTruthy();
    expect(screen.getByText('15 Nov 2026')).toBeTruthy();
    expect(screen.getByText('Alimentação')).toBeTruthy();
    expect(screen.getByText('R$ 134,90')).toBeTruthy();
  });

  test('é um botão lido numa frase só e abre o comprovante ao tocar', async () => {
    const aoAbrir = jest.fn();
    await render(<CartaoComprovante item={item} nomeCategoria="Alimentação" aoAbrir={aoAbrir} />);

    const cartao = screen.getByRole('button', {
      name: 'Restaurante São Jorge, R$ 134,90, 15 de novembro de 2026, categoria Alimentação',
    });
    expect(cartao.props.accessibilityHint).toBe('Abre os detalhes do comprovante');
    expect(estilo(cartao).minHeight).toBeGreaterThanOrEqual(72);

    await fireEvent.press(cartao);
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  test('a etiqueta da categoria usa a cor dela', async () => {
    await render(<CartaoComprovante item={item} nomeCategoria="Alimentação" aoAbrir={() => {}} />);

    expect(estilo(screen.getByText('Alimentação')).color).toBe('#2E7D32');
    expect(estilo(screen.getByText('Alimentação').parent).backgroundColor).toBe('#E8F5E9');
  });

  test('dados que faltam aparecem como "Sem nome", "Sem data" e "Sem valor", em cinza', async () => {
    await render(
      <CartaoComprovante item={{ id: 'a2', estabelecimento: null, data: null, valor: null }} nomeCategoria="Outros" aoAbrir={() => {}} />
    );

    ['Sem nome', 'Sem data', 'Sem valor'].forEach((texto) => {
      expect(screen.getByText(texto)).toBeTruthy();
      expect(estilo(screen.getByText(texto)).color).toBe('#757575');
    });
    expect(screen.queryByText(/identificad/i)).toBeNull();
  });

  test('categoria desconhecida: etiqueta cinza "Sem categoria"', async () => {
    await render(<CartaoComprovante item={item} nomeCategoria={undefined} aoAbrir={() => {}} />);

    expect(estilo(screen.getByText('Sem categoria').parent).backgroundColor).toBe('#F0F0F0');
  });

  test('nome longo pode ocupar até 2 linhas e depois é cortado com reticências (não empurra o valor)', async () => {
    await render(<CartaoComprovante item={{ ...item, estabelecimento: 'A'.repeat(150) }} nomeCategoria="Alimentação" aoAbrir={() => {}} />);

    expect(screen.getByText('A'.repeat(150)).props.numberOfLines).toBe(2);
  });
});

describe('ListaVazia', () => {
  test('sem filtro: explica o que fazer e oferece "Adicionar comprovante"', async () => {
    const aoAdicionar = jest.fn();
    await render(<ListaVazia filtrando={false} aoAdicionar={aoAdicionar} aoLimparFiltros={() => {}} />);

    expect(screen.getByRole('header', { name: 'Você ainda não tem comprovantes' })).toBeTruthy();
    expect(screen.getByText('Fotografe um recibo e a IA preenche os dados para você.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar comprovante' }));
    expect(aoAdicionar).toHaveBeenCalledTimes(1);
  });

  test('com busca ou filtro: diz que nada foi encontrado e oferece "Limpar filtros"', async () => {
    const aoLimpar = jest.fn();
    await render(<ListaVazia filtrando aoAdicionar={() => {}} aoLimparFiltros={aoLimpar} />);

    expect(screen.getByRole('header', { name: 'Nenhum comprovante encontrado' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Adicionar comprovante' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(aoLimpar).toHaveBeenCalledTimes(1);
  });
});
