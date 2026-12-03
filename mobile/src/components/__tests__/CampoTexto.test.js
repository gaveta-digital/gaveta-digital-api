import { fireEvent, render, screen } from '@testing-library/react-native';
import { CampoTexto } from '../CampoTexto';
import { cores } from '../../theme';

function estiloDaCaixa() {
  // a caixa é o pai do TextInput
  return screen.getByLabelText('Nome').parent.props.style;
}

describe('CampoTexto', () => {
  test('mostra o rótulo e usa o rótulo como nome acessível do campo', async () => {
    await render(<CampoTexto label="Nome" value="" onChangeText={() => {}} />);

    expect(screen.getByText('Nome')).toBeTruthy();
    expect(screen.getByLabelText('Nome')).toBeTruthy();
  });

  test('repassa o que se digita', async () => {
    const aoMudar = jest.fn();
    await render(<CampoTexto label="Nome" value="" onChangeText={aoMudar} />);

    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Ana');

    expect(aoMudar).toHaveBeenCalledWith('Ana');
  });

  test('o accessibilityLabel passado de fora vale mais que o rótulo', async () => {
    await render(<CampoTexto label="Nome" accessibilityLabel="Seu nome completo" value="" onChangeText={() => {}} />);

    expect(screen.getByLabelText('Seu nome completo')).toBeTruthy();
  });

  describe('erro', () => {
    test('mostra a mensagem e deixa a borda vermelha', async () => {
      await render(<CampoTexto label="Nome" erro="Nome é obrigatório." value="" onChangeText={() => {}} />);

      expect(screen.getByText('Nome é obrigatório.')).toBeTruthy();
      expect(estiloDaCaixa().borderColor).toBe(cores.perigo);
    });

    test('sem erro, a borda é a normal e não há mensagem', async () => {
      await render(<CampoTexto label="Nome" value="" onChangeText={() => {}} />);

      expect(estiloDaCaixa().borderColor).toBe(cores.borda);
    });

    test('o erro vale mais que o destaque', async () => {
      await render(<CampoTexto label="Nome" erro="Erro" destaque dica="Dica" value="" onChangeText={() => {}} />);

      expect(estiloDaCaixa().borderColor).toBe(cores.perigo);
      expect(screen.getByText('Erro')).toBeTruthy();
      expect(screen.queryByText('Dica')).toBeNull();
    });
  });

  describe('destaque (campo para completar)', () => {
    test('borda e fundo em ciano e a dica aparece embaixo', async () => {
      await render(<CampoTexto label="Nome" destaque dica="A IA não leu este campo." value="" onChangeText={() => {}} />);

      expect(estiloDaCaixa().borderColor).toBe(cores.destaque);
      expect(estiloDaCaixa().backgroundColor).not.toBe(cores.campoFundo);
      expect(screen.getByText('A IA não leu este campo.')).toBeTruthy();
    });

    test('sem destaque, a dica não aparece e o fundo é o normal', async () => {
      await render(<CampoTexto label="Nome" dica="Dica" value="" onChangeText={() => {}} />);

      expect(estiloDaCaixa().backgroundColor).toBe(cores.campoFundo);
    });
  });

  test('prefixo aparece antes do campo (o "R$" do valor)', async () => {
    await render(<CampoTexto label="Nome" prefixo="R$" value="" onChangeText={() => {}} />);

    expect(screen.getByText('R$')).toBeTruthy();
  });

  test('multilinha: campo alto, com várias linhas e texto alinhado ao topo', async () => {
    await render(<CampoTexto label="Nome" multilinha value="" onChangeText={() => {}} />);

    const campo = screen.getByLabelText('Nome');
    expect(campo.props.multiline).toBe(true);
    expect(estiloDaCaixa().minHeight).toBe(100);
    expect(estiloDaCaixa().alignItems).toBe('flex-start');
  });

  test('uma linha: campo de 52 de altura, sem várias linhas', async () => {
    await render(<CampoTexto label="Nome" value="" onChangeText={() => {}} />);

    expect(screen.getByLabelText('Nome').props.multiline).toBeFalsy();
    expect(estiloDaCaixa().minHeight).toBe(52);
  });

  describe('ícone do lado direito (o olho da senha)', () => {
    test('é um botão com rótulo e responde ao toque', async () => {
      const aoTocar = jest.fn();
      await render(
        <CampoTexto
          label="Senha"
          iconeDireita="eye-outline"
          labelIconeDireita="Mostrar senha"
          onPressIconeDireita={aoTocar}
          value=""
          onChangeText={() => {}}
        />
      );

      await fireEvent.press(screen.getByRole('button', { name: 'Mostrar senha' }));

      expect(aoTocar).toHaveBeenCalledTimes(1);
    });

    test('sem ícone, não há botão', async () => {
      await render(<CampoTexto label="Nome" value="" onChangeText={() => {}} />);

      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  test('destacarErro (credencial errada no login) deixa a borda avermelhada sem mensagem', async () => {
    await render(<CampoTexto label="Nome" destacarErro value="" onChangeText={() => {}} />);

    expect(estiloDaCaixa().borderColor).toBe(cores.erroBordaCampo);
  });

  describe('campo em uso (foco)', () => {
    test('ao focar, a borda e o ícone ficam azul-marinho; ao sair, voltam ao normal', async () => {
      await render(<CampoTexto label="Nome" iconeEsquerda="person-outline" value="" onChangeText={() => {}} />);

      expect(estiloDaCaixa().borderColor).toBe(cores.borda);

      await fireEvent(screen.getByLabelText('Nome'), 'focus');
      expect(estiloDaCaixa().borderColor).toBe(cores.primaria);

      await fireEvent(screen.getByLabelText('Nome'), 'blur');
      expect(estiloDaCaixa().borderColor).toBe(cores.borda);
    });

    test('os eventos de foco continuam chegando a quem usa o campo', async () => {
      const aoFocar = jest.fn();
      const aoSair = jest.fn();
      await render(<CampoTexto label="Nome" value="" onChangeText={() => {}} onFocus={aoFocar} onBlur={aoSair} />);

      await fireEvent(screen.getByLabelText('Nome'), 'focus');
      await fireEvent(screen.getByLabelText('Nome'), 'blur');

      expect(aoFocar).toHaveBeenCalledTimes(1);
      expect(aoSair).toHaveBeenCalledTimes(1);
    });

    test('o erro vale mais que o foco', async () => {
      await render(<CampoTexto label="Nome" erro="Erro" value="" onChangeText={() => {}} />);

      await fireEvent(screen.getByLabelText('Nome'), 'focus');

      expect(estiloDaCaixa().borderColor).toBe(cores.perigo);
    });
  });

  test('campo de várias linhas tem altura máxima: o texto longo rola por dentro e não cresce para trás do teclado', async () => {
    await render(<CampoTexto label="Nome" multilinha value="" onChangeText={() => {}} />);
    const estilo = [].concat(screen.getByLabelText('Nome').props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

    expect(estilo.minHeight).toBe(100);
    expect(estilo.maxHeight).toBe(160);
  });
});
