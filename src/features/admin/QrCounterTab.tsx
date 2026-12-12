import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { BrandMark } from '../../shared/BrandMark';
import { DownloadIcon, PrinterIcon } from '../../shared/icons/ChurrosIcons';
import type { PublicProgramConfig } from '../../shared/types';

interface QrCounterTabProps {
  config: PublicProgramConfig;
}

export function QrCounterTab({ config }: QrCounterTabProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  useEffect(() => {
    QRCode.toDataURL(config.qrPublicUrl, {
      width: 720,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: config.surfaceDarkColor, light: '#FFFFFF' }
    })
      .then(setQrDataUrl)
      .catch(() => {});

    QRCode.toString(config.qrPublicUrl, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: config.surfaceDarkColor, light: '#FFFFFF' }
    })
      .then(setQrSvg)
      .catch(() => {});
  }, [config.qrPublicUrl, config.surfaceDarkColor]);

  async function handleDownloadPosterPng() {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 2240;
    const ctx = canvas.getContext('2d');
    if (!ctx || !qrDataUrl) return;

    ctx.fillStyle = config.surfaceDarkColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FAF6F2';
    ctx.beginPath();
    ctx.roundRect(80, 80, 1440, 2080, 64);
    ctx.fill();

    ctx.fillStyle = config.primaryColor;
    ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.subtitle, 800, 210);

    ctx.fillStyle = '#1F140E';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.fillText(config.brandName, 800, 315);

    ctx.fillStyle = '#4A3528';
    ctx.font = '44px Arial, sans-serif';
    ctx.fillText(`Junte ${config.pointsRequired} pontos e ganhe:`, 800, 420);

    ctx.fillStyle = config.primaryColor;
    ctx.font = 'bold 56px Arial, sans-serif';
    ctx.fillText(config.rewardTitle, 800, 500);

    const img = new Image();
    img.src = qrDataUrl;
    await new Promise((res) => {
      img.onload = res;
    });
    ctx.drawImage(img, 360, 600, 880, 880);

    ctx.fillStyle = '#1F140E';
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.fillText(config.qrStepsText, 800, 1620);

    ctx.fillStyle = '#5E473A';
    ctx.font = '34px Arial, sans-serif';
    ctx.fillText(config.qrPosterFooter, 800, 1740);

    ctx.fillStyle = '#5E473A';
    ctx.font = '32px Arial, sans-serif';
    ctx.fillText(config.qrPublicUrl, 800, 2040);

    const link = document.createElement('a');
    link.download = 'placa-balcao-churros-fidelidade.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function handleDownloadSvg() {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode-churros-fidelidade.svg';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="no-print min-w-0 rounded-3xl bg-white p-5 border border-[#24160E]/10 space-y-4 sm:p-6 lg:col-span-5">
        <h2 className="text-lg font-bold text-[#1F140E]">Placa QR Code do Balcão</h2>
        <p className="text-sm leading-relaxed text-[#5E473A]">
          Este QR Code aponta sempre para o endereço oficial abaixo. Você pode mudar logo, cores,
          pontos, prêmios ou a foto de fundo no painel sem precisar reimprimir a placa.
        </p>
        <div className="rounded-xl bg-[#FAF6F2] p-3 text-xs font-mono text-[#1F140E] border border-[#24160E]/10 break-all">
          {config.qrPublicUrl}
        </div>
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => window.print()}
            style={{ backgroundColor: config.surfaceDarkColor }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <PrinterIcon size={18} />
            <span>Imprimir placa (A5 ou A4)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPosterPng}
            style={{ backgroundColor: config.primaryColor }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            <DownloadIcon size={18} />
            <span>Baixar placa em alta resolução (PNG)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#24160E]/20 px-5 text-xs font-semibold text-[#1F140E] hover:bg-[#FAF6F2] cursor-pointer"
          >
            <span>Baixar QR Code vetorial (SVG)</span>
          </button>
        </div>
      </div>

      <div className="print-only-poster flex min-w-0 justify-center lg:col-span-7">
        <div
          style={{ backgroundColor: config.surfaceDarkColor }}
          className="w-full max-w-md rounded-[36px] p-5 shadow-2xl"
        >
          <div className="rounded-[26px] bg-[#FAF6F2] p-6 text-center text-[#1F140E]">
            <div
              style={{ backgroundColor: config.surfaceDarkColor }}
              className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-[#E8A85A] overflow-hidden"
            >
              <BrandMark config={config} size={24} />
            </div>
            <p style={{ color: config.primaryColor }} className="text-sm font-semibold">
              {config.subtitle}
            </p>
            <h3 className="mt-1 text-2xl font-bold">{config.brandName}</h3>
            <p className="mt-2 text-sm text-[#4A3528]">
              Junte <strong>{config.pointsRequired} pontos</strong> e ganhe{' '}
              <strong style={{ color: config.primaryColor }}>{config.rewardTitle}</strong>
            </p>
            <div className="mx-auto my-5 w-full max-w-[240px] rounded-2xl bg-white p-3 border border-[#24160E]/10">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="QR Code Fidelidade"
                  width={240}
                  height={240}
                  className="h-auto w-full"
                />
              )}
            </div>
            <p className="text-xs font-semibold text-[#1F140E]">{config.qrStepsText}</p>
            <p className="mt-1.5 text-[11px] text-[#5E473A]">{config.qrPosterFooter}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
