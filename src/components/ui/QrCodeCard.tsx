import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeCardProps {
  payload: string;
  ticketCode: string;
  size?: number;
}

export function QrCodeCard({ payload, ticketCode, size = 184 }: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: size,
      margin: 1,
      color: {
        dark: '#173D32',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload, size]);

  return (
    <div className="inline-flex flex-col items-center bg-white p-4 rounded-xl border border-[#DDD8CB]">
      {dataUrl ? (
        <img src={dataUrl} alt={`QR Code tiket ${ticketCode}`} width={size} height={size} className="rounded" />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="flex items-center justify-center bg-[#F4F1E9] text-xs text-[#5B6B65] rounded"
        >
          Memuat QR...
        </div>
      )}
      <span className="mt-2.5 font-mono text-xs text-[#173D32] tracking-wide tabular-nums">{ticketCode}</span>
    </div>
  );
}
