import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { execFile } from 'child_process';
import { existsSync } from 'fs';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { promisify } from 'util';
import { PDFDocument } from 'pdf-lib';

const ejecutar = promisify(execFile);
export const FORMULARIO_DISENO = 'SIGAF-FORMULARIO-HTML-1';

@Injectable()
export class FormularioHtmlPdfService {
  private navegador(): string {
    const candidatos = [
      process.env.CHROME_PATH,
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ];
    const ruta = candidatos.find((c): c is string =>
      Boolean(c && existsSync(c)),
    );
    if (!ruta) {
      throw new ServiceUnavailableException(
        'Configure CHROME_PATH con la ruta de Chrome, Chromium o Edge para imprimir el formulario.',
      );
    }
    return ruta;
  }

  async convertir(html: string): Promise<Buffer> {
    const navegador = this.navegador();
    const carpeta = await mkdtemp(join(tmpdir(), 'sigaf-formulario-'));
    try {
      const entrada = join(carpeta, 'formulario.html');
      const salida = join(carpeta, 'formulario.pdf');
      await writeFile(entrada, html, 'utf8');
      await ejecutar(
        navegador,
        [
          '--headless',
          '--disable-gpu',
          '--no-first-run',
          '--no-default-browser-check',
          `--user-data-dir=${join(carpeta, 'perfil')}`,
          '--no-pdf-header-footer',
          `--print-to-pdf=${salida}`,
          pathToFileURL(entrada).href,
        ],
        { timeout: 60000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
      );
      const pdf = await PDFDocument.load(await readFile(salida));
      pdf.setSubject(FORMULARIO_DISENO);
      return Buffer.from(await pdf.save());
    } finally {
      await rm(carpeta, {
        recursive: true,
        force: true,
        maxRetries: 3,
        retryDelay: 200,
      });
    }
  }
}
