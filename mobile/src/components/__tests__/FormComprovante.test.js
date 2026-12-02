import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { FormComprovante } from '../FormComprovante';
import { useFormComprovante } from '../../hooks/useFormComprovante';
import { mascararValor } from '../../utils/comprovante';

jest.mock('@react-native-community/datetimepicker', () => {
  const { View: Vista } = require('react-native');
  const React = require('react');
  return {
    __esModule: true,
    default: (props) => React.createElement(Vista, { testID: 'roda-de-data', ...props }),
    DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
  };
});

const CATEGORIAS = [
  { id: 'c1', nome: 'Alimentação' },
  { id: 'c2', nome: 'Transporte' },
  { id: 'c3', nome: 'Outros' },
];

const LIDO = {
  id: 'comp-1',
  estabelecimento: 'Restaurante São Jorge',
  data: '2026-11-14',
  valor: 134.9,
  categoriaId: 'c1',
  observacoes: 'Almoço de equipe',
};
const NAO_LIDO = { ...LIDO, estabelecimento: null, data: null, valor: null, observacoes: null };

// Formulário completo, com o hook de verdade, como a Revisão usa.
let ultimoEstado;
function Formulario({ comprovante, erros, desabilitado }) {
  const form = useFormComprovante(comprovante);
  const [validado, setValidado] = useState(false);
  ultimoEstado = { form, validado, setValidado };

  return (
    <FormComprovante
      valores={form.valores}
      aoMudar={form.alterar}
      erros={erros ?? form.erros}
      destacar={form.destacar}
      categorias={CATEGORIAS}
      desabilitado={desabilitado}
      dataMaxima="2026-11-15"
    />
  );
}

describe('FormComprovante', () => {
  describe('com um comprovante lido por inteiro', () => {
    beforeEach(async () => {
      await render(<Formulario comprovante={LIDO} />);
    });

    test('mostra os dados lidos: estabelecimento, data, valor, categoria e observações', async () => {
      expect(screen.getByDisplayValue('Restaurante São Jorge')).toBeTruthy();
      expect(screen.getByText('14/11/2026')).toBeTruthy();
      expect(screen.getByDisplayValue('134,90')).toBeTruthy();
      expect(screen.getByText('Alimentação')).toBeTruthy();
      expect(screen.getByDisplayValue('Almoço de equipe')).toBeTruthy();
    });

    test('os rótulos do Figma', async () => {
      ['Estabelecimento', 'Data', 'Valor (R$)', 'Categoria', 'Observações (opcional)'].forEach((rotulo) => {
        expect(screen.getByText(rotulo)).toBeTruthy();
      });
      expect(screen.getByText('R$')).toBeTruthy();
    });

    test('não destaca nenhum campo (a IA leu tudo)', async () => {
      expect(screen.queryByText(/A IA não leu/)).toBeNull();
      expect(screen.queryByText('Não identificado')).toBeNull();
    });

    test('digitar no estabelecimento atualiza o formulário', async () => {
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Padaria Central');

      expect(ultimoEstado.form.valores.estabelecimento).toBe('Padaria Central');
      expect(ultimoEstado.form.alteracoes).toEqual({ estabelecimento: 'Padaria Central' });
    });

    test('o valor passa pela máscara: só números e vírgula, 2 casas, milhar com ponto', async () => {
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), 'R$ 1.234,5678abc');

      expect(ultimoEstado.form.valores.valor).toBe('1.234,56');
      expect(screen.getByDisplayValue('1.234,56')).toBeTruthy();
    });

    test('digitar o ponto de milhar não atrapalha: 1.200 fica 1.200', async () => {
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '1.200');

      expect(screen.getByDisplayValue('1.200')).toBeTruthy();
    });

    test('o valor usa o teclado numérico com decimais, sem corte de tamanho', async () => {
      const campo = screen.getByLabelText('Valor (R$)');

      expect(campo.props.keyboardType).toBe('decimal-pad');
      expect(campo.props.maxLength).toBeUndefined();
      expect(mascararValor('9999999,99')).toBe('9.999.999,99');
    });

    test('limites de digitação: estabelecimento 150 e observações 500 caracteres', async () => {
      expect(screen.getByLabelText('Estabelecimento').props.maxLength).toBe(150);
      expect(screen.getByLabelText('Observações (opcional)').props.maxLength).toBe(500);
    });

    test('observações é um campo de várias linhas com o placeholder do Figma', async () => {
      await fireEvent.changeText(screen.getByLabelText('Observações (opcional)'), '');

      const campo = screen.getByLabelText('Observações (opcional)');
      expect(campo.props.multiline).toBe(true);
      expect(campo.props.placeholder).toBe('Adicione notas sobre este comprovante...');
    });
  });

  describe('com campos que a IA não leu', () => {
    beforeEach(async () => {
      await render(<Formulario comprovante={NAO_LIDO} />);
    });

    test('os campos ficam vazios', async () => {
      expect(screen.getByLabelText('Estabelecimento').props.value).toBe('');
      expect(screen.getByText('dd/mm/aaaa')).toBeTruthy();
      expect(screen.getByLabelText('Valor (R$)').props.value).toBe('');
    });

    test('estabelecimento, data e valor aparecem com destaque e dica', async () => {
      expect(screen.getByText('A IA não leu este campo. Complete se quiser.')).toBeTruthy();
      expect(screen.getAllByText('Não identificado')).toHaveLength(2);
    });

    test('a categoria e as observações nunca recebem destaque', async () => {
      // a categoria sempre existe (cai em "Outros") e as observações são só do usuário
      expect(screen.getByText('Alimentação')).toBeTruthy();
      expect(screen.getAllByText(/não leu|Não identificado/)).toHaveLength(3);
    });

    test('preencher um campo tira o destaque dele', async () => {
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Padaria');

      expect(screen.queryByText('A IA não leu este campo. Complete se quiser.')).toBeNull();
      expect(screen.getAllByText('Não identificado')).toHaveLength(2);

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '8,50');
      expect(screen.getAllByText('Não identificado')).toHaveLength(1);
    });
  });

  describe('categoria', () => {
    beforeEach(async () => {
      await render(<Formulario comprovante={LIDO} />);
    });

    test('tocar no campo abre a lista das categorias do usuário, com a atual marcada', async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));

      expect(screen.getByText('Escolher categoria')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Transporte' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Alimentação', selected: true })).toBeTruthy();
    });

    test('escolher outra categoria troca no formulário e fecha a lista', async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Transporte' }));

      expect(ultimoEstado.form.valores.categoriaId).toBe('c2');
      expect(ultimoEstado.form.alteracoes).toEqual({ categoriaId: 'c2' });
      expect(screen.queryByText('Escolher categoria')).toBeNull();
      expect(screen.getByRole('button', { name: 'Categoria: Transporte' })).toBeTruthy();
    });

    test('Cancelar fecha a lista sem mudar a categoria', async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('Escolher categoria')).toBeNull();
      expect(ultimoEstado.form.valores.categoriaId).toBe('c1');
    });
  });

  describe('data', () => {
    test('tocar no campo abre o seletor de data com a data atual', async () => {
      await render(<Formulario comprovante={LIDO} />);

      await fireEvent.press(screen.getByRole('button', { name: 'Data: 14/11/2026' }));

      expect(screen.getByText('Escolher data')).toBeTruthy();
      expect(screen.getByTestId('roda-de-data').props.value.getDate()).toBe(14);
    });

    test('o seletor não passa da data máxima (hoje)', async () => {
      await render(<Formulario comprovante={LIDO} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Data: 14/11/2026' }));

      const limite = screen.getByTestId('roda-de-data').props.maximumDate;
      expect([limite.getFullYear(), limite.getMonth() + 1, limite.getDate()]).toEqual([2026, 11, 15]);
    });

    test('escolher uma data muda o formulário e o texto do campo', async () => {
      await render(<Formulario comprovante={LIDO} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Data: 14/11/2026' }));

      await fireEvent(screen.getByTestId('roda-de-data'), 'valueChange', {}, new Date(2026, 10, 3, 12));
      await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

      expect(ultimoEstado.form.valores.data).toBe('2026-11-03');
      expect(ultimoEstado.form.alteracoes).toEqual({ data: '2026-11-03' });
      expect(screen.getByText('03/11/2026')).toBeTruthy();
      expect(screen.queryByText('Escolher data')).toBeNull();
    });

    test('"Limpar data" esvazia o campo (a API aceita data null)', async () => {
      await render(<Formulario comprovante={LIDO} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Data: 14/11/2026' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Limpar data' }));

      expect(ultimoEstado.form.valores.data).toBe('');
      expect(ultimoEstado.form.alteracoes).toEqual({ data: null });
      expect(screen.getByText('dd/mm/aaaa')).toBeTruthy();
    });

    test('data que a IA não leu: preencher pelo seletor tira o destaque', async () => {
      await render(<Formulario comprovante={NAO_LIDO} />);
      expect(screen.getAllByText('Não identificado')).toHaveLength(2);

      await fireEvent.press(screen.getByRole('button', { name: 'Data: não informado' }));
      await fireEvent(screen.getByTestId('roda-de-data'), 'valueChange', {}, new Date(2026, 10, 3, 12));
      await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

      expect(screen.getAllByText('Não identificado')).toHaveLength(1);
    });
  });

  describe('erros', () => {
    test('cada erro aparece embaixo do campo dele', async () => {
      await render(
        <Formulario
          comprovante={LIDO}
          erros={{
            estabelecimento: 'Estabelecimento deve ter no máximo 150 caracteres.',
            data: 'A data não pode ser futura.',
            valor: 'O valor deve ser maior que zero.',
            categoriaId: 'Escolha uma categoria.',
            observacoes: 'Observações devem ter no máximo 500 caracteres.',
          }}
        />
      );

      [
        'Estabelecimento deve ter no máximo 150 caracteres.',
        'A data não pode ser futura.',
        'O valor deve ser maior que zero.',
        'Escolha uma categoria.',
        'Observações devem ter no máximo 500 caracteres.',
      ].forEach((mensagem) => expect(screen.getByText(mensagem)).toBeTruthy());
    });

    test('sem categoria escolhida, mostra o placeholder', async () => {
      await render(<Formulario comprovante={{ ...LIDO, categoriaId: 'inexistente' }} />);

      expect(screen.getByText('Escolha uma categoria')).toBeTruthy();
    });
  });

  describe('desabilitado (enquanto envia)', () => {
    test('os campos não aceitam edição e os seletores não abrem', async () => {
      await render(<Formulario comprovante={LIDO} desabilitado />);

      expect(screen.getByLabelText('Estabelecimento').props.editable).toBe(false);
      expect(screen.getByLabelText('Valor (R$)').props.editable).toBe(false);
      expect(screen.getByLabelText('Observações (opcional)').props.editable).toBe(false);

      await fireEvent.press(screen.getByRole('button', { name: 'Data: 14/11/2026' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));

      expect(screen.queryByText('Escolher data')).toBeNull();
      expect(screen.queryByText('Escolher categoria')).toBeNull();
    });
  });

  test('o seletor de categoria lista as categorias dentro do modal, não na tela', async () => {
    await render(<Formulario comprovante={LIDO} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));

    const modal = screen.getByText('Escolher categoria').parent.parent;
    expect(within(modal).getByText('Transporte')).toBeTruthy();
  });
});

describe('FormComprovante e a rolagem do teclado', () => {
  const layout = (y, height) => ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } });

  async function montar() {
    const aoFocarBloco = jest.fn();
    await render(
      <FormComprovante
        valores={{ estabelecimento: 'A', data: '', valor: '', categoriaId: 'c1', observacoes: '' }}
        aoMudar={() => {}}
        categorias={CATEGORIAS}
        aoFocarBloco={aoFocarBloco}
      />
    );
    return aoFocarBloco;
  }

  test('focar o estabelecimento, o valor e as observações avisa a tela, com a posição do bloco', async () => {
    const aoFocarBloco = await montar();

    await fireEvent(screen.getByLabelText('Estabelecimento'), 'focus');
    await fireEvent(screen.getByLabelText('Valor (R$)'), 'focus');
    await fireEvent(screen.getByLabelText('Observações (opcional)'), 'focus');

    expect(aoFocarBloco).toHaveBeenCalledTimes(3);
    aoFocarBloco.mock.calls.forEach(([bloco]) => {
      expect(bloco).toEqual({ y: expect.any(Number), altura: expect.any(Number) });
    });
  });

  test('sem o callback, focar um campo não quebra', async () => {
    await render(
      <FormComprovante
        valores={{ estabelecimento: 'A', data: '', valor: '', categoriaId: 'c1', observacoes: '' }}
        aoMudar={() => {}}
        categorias={CATEGORIAS}
      />
    );

    await fireEvent(screen.getByLabelText('Estabelecimento'), 'focus');

    expect(screen.getByLabelText('Estabelecimento')).toBeTruthy();
  });

  test('o bloco informado usa a posição medida pelo layout (raiz + card)', async () => {
    const aoFocarBloco = jest.fn();
    await render(
      <FormComprovante
        valores={{ estabelecimento: 'A', data: '', valor: '', categoriaId: 'c1', observacoes: '' }}
        aoMudar={() => {}}
        categorias={CATEGORIAS}
        aoFocarBloco={aoFocarBloco}
      />
    );
    const campo = screen.getByLabelText('Observações (opcional)');
    // sobe pela árvore até quem tem onLayout (o card) e depois até a raiz do formulário
    let no = campo;
    const comLayout = [];
    while (no) {
      if (no.props && typeof no.props.onLayout === 'function') comLayout.push(no);
      no = no.parent;
    }
    expect(comLayout.length).toBeGreaterThanOrEqual(2);
    await fireEvent(comLayout.at(-1), 'layout', layout(200, 480)); // raiz do formulário
    await fireEvent(comLayout[0], 'layout', layout(316, 140)); // card das observações

    await fireEvent(campo, 'focus');

    expect(aoFocarBloco).toHaveBeenCalledWith({ y: 516, altura: 140 });
  });
});
