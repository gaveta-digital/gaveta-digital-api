// Fixa o fuso dos testes em UTC+14, longe de UTC e do Brasil (UTC-3): qualquer
// código que misture data local com UTC erra o dia e o teste pega, em vez de
// depender do fuso da máquina de quem roda. Roda uma vez, antes dos testes.
module.exports = async () => {
  process.env.TZ = 'Pacific/Kiritimati';
};
