import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { CartaoMetrica } from '../CartaoMetrica';
import { GastosPorCategoria } from '../GastosPorCategoria';
import { ResumoSemGastos } from '../ResumoSemGastos';
import { SeletorDeMes } from '../SeletorDeMes';

beforeEach(() => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
});

describe('CartaoMetrica', () => {
  test('é lido como uma frase só (com o rótulo como foi escrito), e o rótulo aparece em maiúsculas', async () => {
    await render(<CartaoMetrica rotulo="Total gasto" valor="R$ 274,80" icone="wallet-outline" />);

    expect(screen.getByLabelText('Total gasto: R$ 274,80')).toBeTruthy();
    expect(screen.getByText('TOTAL GASTO')).toBeTruthy();
  });

  test('as maiúsculas vêm do texto, não de textTransform (que cortava a última letra no iOS)', async () => {
    await render(<CartaoMetrica rotulo="Comprovantes" valor="4" />);

    expect(screen.getByText('COMPROVANTES').props.style.textTransform).toBeUndefined();
  });

  test('o valor usa a mesma fonte do valor na Lista e no Detalhe (DM Sans), não a monoespaçada', async () => {
    await render(<CartaoMetrica rotulo="Total gasto" valor="R$ 1,00" />);

    expect(screen.getByText('R$ 1,00').props.style.fontFamily).not.toMatch(/Mono/i);
  });

  test('valor grande diminui a letra em vez de quebrar a linha', async () => {
    await render(<CartaoMetrica rotulo="Total gasto" valor="R$ 9.999.999,99" />);

    const valor = screen.getByText('R$ 9.999.999,99');
    expect(valor.props.numberOfLines).toBe(1);
    expect(valor.props.adjustsFontSizeToFit).toBe(true);
    expect(valor.props.minimumFontScale).toBe(0.6);
  });

  test('o rótulo fica numa linha só (o ícone vai em cima, não ao lado), para "COMPROVANTES" não ser cortado', async () => {
    await render(<CartaoMetrica rotulo="Comprovantes" valor="4" icone="receipt-outline" />);

    const rotulo = screen.getByText('COMPROVANTES');
    expect(rotulo.props.numberOfLines).toBe(1);
    expect(rotulo.props.adjustsFontSizeToFit).toBe(true);
  });
});

describe('SeletorDeMes', () => {
  const props = { mes: '2026-11', onAnterior: jest.fn(), onPosterior: jest.fn(), onMesAtual: jest.fn() };

  test('as setas chamam os callbacks', async () => {
    await render(<SeletorDeMes {...props} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));

    expect(props.onAnterior).toHaveBeenCalledTimes(1);
    expect(props.onPosterior).toHaveBeenCalledTimes(1);
  });

  test('seta desabilitada não responde e se anuncia como desabilitada', async () => {
    const onPosterior = jest.fn();
    await render(<SeletorDeMes {...props} posteriorDesabilitado onPosterior={onPosterior} />);

    const seta = screen.getByRole('button', { name: 'Próximo mês' });
    await fireEvent.press(seta);

    expect(seta.props.accessibilityState.disabled).toBe(true);
    expect(onPosterior).not.toHaveBeenCalled();
  });

  test('as setas têm 44 de área de toque', async () => {
    await render(<SeletorDeMes {...props} />);

    expect(screen.getByRole('button', { name: 'Mês anterior' }).props.style).toMatchObject({ width: 44, height: 44 });
  });

  test('o mês é anunciado ao leitor de tela quando muda', async () => {
    await render(<SeletorDeMes {...props} />);

    expect(screen.getByText('Novembro 2026').props.accessibilityLiveRegion).toBe('polite');
  });

  test('o atalho do mês atual só aparece fora do mês atual', async () => {
    const { rerender } = await render(<SeletorDeMes {...props} foraDoMesAtual={false} />);
    expect(screen.queryByRole('button', { name: 'Voltar para o mês atual' })).toBeNull();

    await rerender(<SeletorDeMes {...props} foraDoMesAtual />);
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar para o mês atual' }));

    expect(props.onMesAtual).toHaveBeenCalledTimes(1);
  });
});

describe('GastosPorCategoria', () => {
  test('categoria sem gasto (total 0) sai do gráfico e é citada numa linha embaixo', async () => {
    await render(
      <GastosPorCategoria
        total={100}
        categorias={[
          { categoriaId: 'a', nome: 'Material', total: 100, quantidade: 1 },
          { categoriaId: 'b', nome: 'Outros', total: 0, quantidade: 0 },
        ]}
      />
    );

    expect(screen.queryByLabelText(/Outros: R\$ 0,00/)).toBeNull();
    expect(screen.getByLabelText('Material: R$ 100,00, 100% do total')).toBeTruthy();
    expect(screen.getAllByTestId('fatia-da-categoria', { includeHiddenElements: true })).toHaveLength(1);
    expect(screen.getByText('Sem valor informado: Outros.')).toBeTruthy();
  });

  test('sem nenhuma categoria com gasto, explica em vez de mostrar um cartão vazio', async () => {
    await render(<GastosPorCategoria total={0} categorias={[{ categoriaId: 'b', nome: 'Outros', total: 0, quantidade: 2 }]} />);

    expect(screen.getByText('Os comprovantes deste mês não têm valor informado.')).toBeTruthy();
    expect(screen.getByText('Sem valor informado: Outros.')).toBeTruthy();
  });

  test('sem categorias zeradas, a linha "Sem valor informado" não aparece', async () => {
    await render(<GastosPorCategoria total={10} categorias={[{ categoriaId: 'a', nome: 'Material', total: 10, quantidade: 1 }]} />);

    expect(screen.queryByText(/Sem valor informado/)).toBeNull();
  });

  test('nome de categoria muito longo não empurra o valor para fora (uma linha só)', async () => {
    const nome = 'Material de escritório e papelaria em geral';
    await render(<GastosPorCategoria total={10} categorias={[{ categoriaId: 'a', nome, total: 10, quantidade: 1 }]} />);

    expect(screen.getByText(nome).props.numberOfLines).toBe(1);
  });
});

describe('ResumoSemGastos', () => {
  test('o botão só existe no mês atual', async () => {
    const aoAdicionar = jest.fn();
    const { rerender } = await render(<ResumoSemGastos mes="2026-12" noMesAtual aoAdicionar={aoAdicionar} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar comprovante' }));
    expect(aoAdicionar).toHaveBeenCalledTimes(1);

    await rerender(<ResumoSemGastos mes="2026-10" noMesAtual={false} aoAdicionar={aoAdicionar} />);
    expect(screen.queryByRole('button', { name: 'Adicionar comprovante' })).toBeNull();
  });
});
