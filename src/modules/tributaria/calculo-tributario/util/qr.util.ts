import QRCode from 'qrcode';

export async function generarQrBuffer(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: 'png',
    errorCorrectionLevel: 'H',
    width: 300,
    margin: 2,
  });
}
