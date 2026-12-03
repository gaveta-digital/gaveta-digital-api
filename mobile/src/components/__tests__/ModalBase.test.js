import { Keyboard, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ModalBase } from '../ModalBase';

// O fundo escuro e o cartão não são acessíveis de propósito (quem usa leitor de tela usa os
// botões); os testes os acham pelo testID.
async function abrir(aoFechar) {
  await render(
    <ModalBase visivel aoFechar={aoFechar}>
      <Text>Conteúdo do modal</Text>
    </ModalBase>
  );
}

describe('ModalBase', () => {
  let dispensar;
  let aoFechar;

  beforeEach(() => {
    jest.restoreAllMocks();
    dispensar = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    aoFechar = jest.fn();
  });

  test('tocar no fundo escuro com o teclado fechado fecha o modal', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    await abrir(aoFechar);

    const fundo = screen.getByTestId('fundo-do-modal');
    await fireEvent.press(fundo);

    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(dispensar).not.toHaveBeenCalled();
  });

  test('tocar no fundo escuro com o teclado aberto fecha só o teclado (o que foi digitado fica)', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    await abrir(aoFechar);

    const fundo = screen.getByTestId('fundo-do-modal');
    await fireEvent.press(fundo);

    expect(dispensar).toHaveBeenCalledTimes(1);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  test('tocar no cartão só fecha o teclado, nunca o modal', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    await abrir(aoFechar);

    const cartao = screen.getByTestId('cartao-do-modal');
    await fireEvent.press(cartao);

    expect(dispensar).toHaveBeenCalledTimes(1);
    expect(aoFechar).not.toHaveBeenCalled();
  });

  test('sem aoFechar, tocar no fundo não dá erro', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    await abrir(undefined);

    const fundo = screen.getByTestId('fundo-do-modal');

    await expect(fireEvent.press(fundo)).resolves.not.toThrow();
  });
});
