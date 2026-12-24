/**
 * Google Apps Script para "Palabra contra Palabra" (3.ª Edición Digital — Walter Cabanillas)
 * Versión con Gift Card 100 % automática (código único de un solo uso).
 *
 * Qué hace este script:
 * 1. Recibe compras directas del libro y compras de Gift Card desde la web y las guarda en Google Sheets ("Pedidos").
 * 2. Cuando tildás "Pago confirmado" en una fila:
 *    - Si es un "Libro PDF": envía automáticamente el PDF desde Google Drive al correo del comprador.
 *    - Si es una "Gift Card": envía al comprador el correo con la Gift Card y su código único de canje
 *      (y adjunta tu imagen PNG de Gift Card desde Drive si configurás DRIVE_GIFT_CARD_PNG_ID).
 * 3. Canje 100 % automático ("Tengo una Gift Card" en la web):
 *    - Cuando el agasajado ingresa su código único y su correo en la página, este script verifica que
 *      el código exista, tenga pago confirmado y no haya sido usado todavía.
 *    - Le envía el PDF desde Google Drive automáticamente con la dedicatoria del regalo y marca el código
 *      como "Canjeado" para que nunca pueda reutilizarse.
 */

const CONFIG = {
  SHEET_NAME: 'Pedidos',
  PNG_SHEET_NAME: 'GiftCards_PNG',
  // ID del PDF de "Palabra contra Palabra" guardado en tu Google Drive:
  DRIVE_PDF_FILE_ID: '117pO79LaqvyuOde7B7FsTxWGvMdXxOGf',
  // Opcional: si subís una imagen PNG de respaldo a Google Drive, pegá aquí su ID:
  DRIVE_GIFT_CARD_PNG_ID: '[PEGAR_ID_DEL_PNG_GIFT_CARD_EN_DRIVE]',
  BOOK_FILE_NAME: 'Palabra-contra-Palabra-3ra-Edicion-Walter-Cabanillas.pdf',
  GIFT_CARD_FILE_NAME: 'Gift-Card-Palabra-contra-Palabra.png',
  SENDER_NAME: 'Walter Cabanillas',
  EMAIL_SUBJECT: 'Tu copia de «Palabra contra Palabra» (3.ª Edición Digital)',
  GIFT_EMAIL_SUBJECT: 'Tu Gift Card de «Palabra contra Palabra» lista para regalar',
  GIFT_REDEEM_SUBJECT: '¡Recibiste de regalo «Palabra contra Palabra» (PDF)!',
};

const COL = {
  FECHA: 1,
  NOMBRE: 2,
  TELEFONO: 3,
  EMAIL: 4,
  PAIS: 5,
  PAGO_CONFIRMADO: 6,
  ESTADO_ENVIO: 7,
  FECHA_ENVIO: 8,
  REFERENCIA_PAGO: 9,
  TIPO: 10,
  DESTINATARIO: 11,
  DEDICATORIA: 12,
  CODIGO_REGALO: 13,
  ESTADO_CANJE: 14,
  EMAIL_CANJE: 15,
  FECHA_CANJE: 16,
  ESTADO_PNG: 17,
  LINK_CANJE: 18,
};

function configurarPlanilla() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }

  const headers = [
    'Fecha pedido',
    'Nombre y apellido',
    'Teléfono / WhatsApp',
    'Correo electrónico',
    'País',
    'Pago confirmado',
    'Estado envío',
    'Fecha envío',
    'Referencia de pago',
    'Tipo',
    'Para (agasajado)',
    'Dedicatoria',
    'Código Gift Card',
    'Estado canje',
    'Correo quien canjeó',
    'Fecha canje',
    'Estado PNG',
    'Link canje',
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(rawBody);

    // 1. Canje 100 % automático de Gift Card desde la web
    if (data && data.action === 'canjear_giftcard') {
      return respuestaJson(
        canjearGiftCard(String(data.codigoRegalo || ''), String(data.emailDestinatario || ''))
      );
    }

    // 1b. Emisión privada de Gift Card de cortesía (protegida con clave de autor en Script Properties)
    if (data && data.action === 'crear_cortesia') {
      return respuestaJson(crearGiftCardCortesia(data));
    }

    // 2. Webhook opcional de Mercado Pago
    if (data && (data.type === 'payment' || data.topic === 'payment') && data.data && data.data.id) {
      procesarWebhookMercadoPago(String(data.data.id));
      return respuestaJson({ ok: true, source: 'mercadopago_webhook' });
    }

    // 3. Registro de compra (Libro PDF o Gift Card)
    const nombre = String(data.nombre || '').trim();
    const telefono = String(data.telefono || '').trim();
    const email = String(data.email || '').trim().toLowerCase();
    const pais = data.pais === 'INT' ? 'INT' : 'AR';
    const esRegalo = String(data.tipo || '').trim().toLowerCase() === 'regalo';
    const destinatario = esRegalo ? String(data.destinatario || '').trim() : '';
    const dedicatoria = esRegalo ? String(data.dedicatoria || '').trim() : '';
    const codigoRegalo = esRegalo
      ? String(data.codigoRegalo || generarCodigoRegalo()).trim().toUpperCase()
      : '';

    if (!nombre || !email) {
      return respuestaJson({ ok: false, error: 'Faltan datos obligatorios.' });
    }

    const linkCanje = esRegalo ? String(data.linkCanje || '').trim() : '';

    let estadoPng = '';
    if (esRegalo) {
      if (data.pngBase64) {
        estadoPng = guardarPngGiftCardEnPlanilla(String(data.pngBase64), codigoRegalo);
      } else {
        estadoPng = 'Sin PNG recibido';
      }
    }

    const sheet = obtenerHojaPedidos();
    const nextRow = sheet.getLastRow() + 1;

    sheet.getRange(nextRow, 1, 1, 18).setValues([
      [
        new Date(),
        nombre,
        telefono,
        email,
        pais,
        false,
        'Pendiente de pago',
        '',
        '',
        esRegalo ? 'Gift Card' : 'Libro PDF',
        destinatario,
        dedicatoria,
        codigoRegalo,
        esRegalo ? 'Disponible' : '',
        '',
        '',
        estadoPng,
        linkCanje,
      ],
    ]);
    sheet.getRange(nextRow, COL.PAGO_CONFIRMADO).insertCheckboxes();

    return respuestaJson({ ok: true, row: nextRow, codigoRegalo: codigoRegalo, estadoPng: estadoPng });
  } catch (err) {
    return respuestaJson({ ok: false, error: String(err) });
  }
}

function alConfirmarPagoEnPlanilla(e) {
  if (!e || !e.range) return;

  const sheet = e.range.getSheet();
  if (sheet.getName() !== CONFIG.SHEET_NAME) return;

  const row = e.range.getRow();
  const col = e.range.getColumn();
  if (row <= 1 || col !== COL.PAGO_CONFIRMADO) return;

  const pagoConfirmado = e.range.getValue() === true || String(e.value || '').toUpperCase() === 'TRUE';
  if (!pagoConfirmado) return;

  enviarEntregaParaFila(sheet, row, 'Confirmado manualmente');
}

function canjearGiftCard(rawCodigo, rawEmail) {
  const codigo = String(rawCodigo || '').trim().toUpperCase().replace(/\s+/g, '');
  const emailDestinatario = String(rawEmail || '').trim().toLowerCase();

  if (!codigo || !emailDestinatario) {
    return {
      ok: false,
      error: 'Ingresá tanto tu código de Gift Card como tu correo electrónico.',
    };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = obtenerHojaPedidos();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return { ok: false, error: 'No encontramos una Gift Card con ese código.' };
    }

    const rows = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      const rowCodigo = String(rows[i][COL.CODIGO_REGALO - 1] || '')
        .trim()
        .toUpperCase();
      if (rowCodigo !== codigo) continue;

      const sheetRow = i + 2;
      const pagoConfirmado = rows[i][COL.PAGO_CONFIRMADO - 1] === true;
      const estadoCanje = String(rows[i][COL.ESTADO_CANJE - 1] || '').trim();

      if (!pagoConfirmado) {
        return {
          ok: false,
          error:
            'El pago de esta Gift Card todavía se está acreditando. Intentá nuevamente en unos minutos.',
        };
      }

      if (estadoCanje === 'Canjeado') {
        return {
          ok: false,
          error: 'Este código ya fue canjeado anteriormente y solo puede utilizarse una vez.',
        };
      }

      const remitente = String(rows[i][COL.NOMBRE - 1] || '').trim() || 'Alguien que te aprecia';
      const destinatario = String(rows[i][COL.DESTINATARIO - 1] || '').trim() || 'amigo';
      const dedicatoria = String(rows[i][COL.DEDICATORIA - 1] || '').trim();

      const pdfFile = DriveApp.getFileById(CONFIG.DRIVE_PDF_FILE_ID);
      const pdfBlob = pdfFile.getAs(MimeType.PDF).setName(CONFIG.BOOK_FILE_NAME);

      const primerNombre = destinatario.split(/\s+/)[0] || 'amigo';
      const cuerpoTexto = [
        'Hola ' + primerNombre + ',',
        '',
        remitente + ' te regaló una copia de «Palabra contra Palabra» (3.ª Edición Digital).',
        dedicatoria ? 'Dedicatoria: «' + dedicatoria + '»' : '',
        '',
        'Adjunto a este correo encontrarás el libro completo en PDF formato A4 (100 mensajes + espacio Mis notas), listo para leer en pantalla o imprimir en blanco y negro.',
        '',
        'Deseo de corazón que estas páginas te acompañen con calma, claridad y aliento.',
        '',
        'Un abrazo,',
        'Walter Cabanillas',
        'Córdoba, Argentina',
      ]
        .filter(Boolean)
        .join('\n');

      const cuerpoHtml =
        '<div style="font-family: Montserrat, Arial, sans-serif; color: #2B2B2B; line-height: 1.7; max-width: 560px;">' +
        '<p>Hola <strong>' + escaparHtml(primerNombre) + '</strong>,</p>' +
        '<p><strong>' + escaparHtml(remitente) + '</strong> te regaló una copia de <strong>Palabra contra Palabra</strong> (3.ª Edición Digital).</p>' +
        (dedicatoria
          ? '<p style="background: #FAF8F4; border: 1px solid #DFDBD1; border-radius: 6px; padding: 14px 18px; font-style: italic; color: #3F3D3A;">«' +
            escaparHtml(dedicatoria) +
            '»</p>'
          : '') +
        '<p>Adjunto a este correo encontrarás el libro completo en PDF formato A4 (100 mensajes + espacio <em>Mis notas</em>), listo para leer en pantalla o imprimir en blanco y negro.</p>' +
        '<p>Deseo de corazón que estas páginas te acompañen con calma, claridad y aliento.</p>' +
        '<p style="margin-top: 24px;">Un abrazo,<br /><strong>Walter Cabanillas</strong><br /><span style="color: #5C5A56; font-size: 13px;">Córdoba, Argentina</span></p>' +
        '</div>';

      MailApp.sendEmail({
        to: emailDestinatario,
        name: CONFIG.SENDER_NAME,
        subject: CONFIG.GIFT_REDEEM_SUBJECT,
        body: cuerpoTexto,
        htmlBody: cuerpoHtml,
        attachments: [pdfBlob],
      });

      sheet.getRange(sheetRow, COL.ESTADO_CANJE).setValue('Canjeado');
      sheet.getRange(sheetRow, COL.EMAIL_CANJE).setValue(emailDestinatario);
      sheet.getRange(sheetRow, COL.FECHA_CANJE).setValue(new Date());

      return {
        ok: true,
        remitente: remitente,
        message:
          '¡Listo! Ya enviamos tu copia de «Palabra contra Palabra» en PDF a ' +
          emailDestinatario +
          '.',
      };
    }

    return {
      ok: false,
      error: 'No encontramos una Gift Card con ese código. Revisá que esté bien escrito.',
    };
  } finally {
    lock.releaseLock();
  }
}

function procesarWebhookMercadoPago(paymentId) {
  const token = PropertiesService.getScriptProperties().getProperty('MERCADO_PAGO_ACCESS_TOKEN');
  if (!token) return;

  const response = UrlFetchApp.fetch('https://api.mercadopago.com/v1/payments/' + encodeURIComponent(paymentId), {
    method: 'get',
    headers: {
      Authorization: 'Bearer ' + token,
    },
    muteHttpExceptions: true,
  });

  if (response.getResponseCode() !== 200) return;

  const payment = JSON.parse(response.getContentText());
  if (payment.status !== 'approved') return;

  const payerEmail = payment.payer && payment.payer.email
    ? String(payment.payer.email).trim().toLowerCase()
    : '';
  if (!payerEmail) return;

  const sheet = obtenerHojaPedidos();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const values = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    const rowEmail = String(values[i][COL.EMAIL - 1] || '').trim().toLowerCase();
    const estado = String(values[i][COL.ESTADO_ENVIO - 1] || '');
    if (rowEmail === payerEmail && estado !== 'PDF enviado' && estado !== 'Gift Card enviada') {
      const sheetRow = i + 2;
      sheet.getRange(sheetRow, COL.PAGO_CONFIRMADO).setValue(true);
      enviarEntregaParaFila(sheet, sheetRow, 'MP #' + paymentId);
      return;
    }
  }
}

function enviarEntregaParaFila(sheet, row, referenciaPago) {
  const estadoActual = String(sheet.getRange(row, COL.ESTADO_ENVIO).getValue() || '');
  if (estadoActual === 'PDF enviado' || estadoActual === 'Gift Card enviada') return;

  const tipo = String(sheet.getRange(row, COL.TIPO).getValue() || '').trim().toLowerCase();
  if (tipo === 'gift card' || tipo === 'regalo') {
    enviarGiftCardParaFila(sheet, row, referenciaPago);
    return;
  }

  enviarLibroParaFila(sheet, row, referenciaPago);
}

function enviarLibroParaFila(sheet, row, referenciaPago) {
  const nombre = String(sheet.getRange(row, COL.NOMBRE).getValue() || '').trim();
  const email = String(sheet.getRange(row, COL.EMAIL).getValue() || '').trim();
  if (!email) return;

  const pdfFile = DriveApp.getFileById(CONFIG.DRIVE_PDF_FILE_ID);
  const pdfBlob = pdfFile.getAs(MimeType.PDF).setName(CONFIG.BOOK_FILE_NAME);

  const primerNombre = nombre.split(/\s+/)[0] || 'amigo';
  const cuerpoTexto = [
    'Hola ' + primerNombre + ',',
    '',
    '¡Muchas gracias por adquirir «Palabra contra Palabra» (3.ª Edición Digital)!',
    '',
    'Adjunto a este correo encontrarás tu copia completa del libro en formato PDF A4, lista para leer en pantalla o imprimir en blanco y negro, con los 100 mensajes y el espacio «Mis notas» al final de cada lectura.',
    '',
    'Deseo de corazón que estas páginas te acompañen con calma, claridad y aliento en cada día.',
    '',
    'Un abrazo,',
    'Walter Cabanillas',
    'Córdoba, Argentina',
  ].join('\n');

  const cuerpoHtml =
    '<div style="font-family: Montserrat, Arial, sans-serif; color: #2B2B2B; line-height: 1.7; max-width: 560px;">' +
    '<p>Hola <strong>' + escaparHtml(primerNombre) + '</strong>,</p>' +
    '<p>¡Muchas gracias por adquirir <strong>Palabra contra Palabra</strong> (3.ª Edición Digital)!</p>' +
    '<p>Adjunto a este correo encontrarás tu copia completa del libro en formato PDF A4, lista para leer en pantalla o imprimir en blanco y negro, con los 100 mensajes y el espacio <em>Mis notas</em> al final de cada lectura.</p>' +
    '<p>Deseo de corazón que estas páginas te acompañen con calma, claridad y aliento en cada día.</p>' +
    '<p style="margin-top: 24px;">Un abrazo,<br /><strong>Walter Cabanillas</strong><br /><span style="color: #5C5A56; font-size: 13px;">Córdoba, Argentina</span></p>' +
    '</div>';

  MailApp.sendEmail({
    to: email,
    name: CONFIG.SENDER_NAME,
    subject: CONFIG.EMAIL_SUBJECT,
    body: cuerpoTexto,
    htmlBody: cuerpoHtml,
    attachments: [pdfBlob],
  });

  sheet.getRange(row, COL.ESTADO_ENVIO).setValue('PDF enviado');
  sheet.getRange(row, COL.FECHA_ENVIO).setValue(new Date());
  if (referenciaPago) {
    sheet.getRange(row, COL.REFERENCIA_PAGO).setValue(referenciaPago);
  }
}

function enviarGiftCardParaFila(sheet, row, referenciaPago) {
  const nombre = String(sheet.getRange(row, COL.NOMBRE).getValue() || '').trim();
  const email = String(sheet.getRange(row, COL.EMAIL).getValue() || '').trim();
  const destinatario = String(sheet.getRange(row, COL.DESTINATARIO).getValue() || '').trim() || 'tu agasajado';
  const dedicatoria = String(sheet.getRange(row, COL.DEDICATORIA).getValue() || '').trim();
  let codigoRegalo = String(sheet.getRange(row, COL.CODIGO_REGALO).getValue() || '').trim();

  if (!email) return;

  if (!codigoRegalo) {
    codigoRegalo = generarCodigoRegalo();
    sheet.getRange(row, COL.CODIGO_REGALO).setValue(codigoRegalo);
  }

  const pngRef = String(sheet.getRange(row, COL.ESTADO_PNG).getValue() || '').trim();
  const linkCanje = String(sheet.getRange(row, COL.LINK_CANJE).getValue() || '').trim();
  const linkCanjeSeguro = /^https?:\/\//i.test(linkCanje) ? linkCanje : '';
  const pngBytes = obtenerBytesPngGiftCard(codigoRegalo, pngRef);
  const safeCode = String(codigoRegalo || 'regalo').replace(/[^A-Za-z0-9-]/g, '');
  const pngFileName = 'Gift-Card-Palabra-contra-Palabra-' + safeCode + '.png';

  const primerNombre = nombre.split(/\s+/)[0] || 'amigo';
  const cuerpoTexto = [
    'Hola ' + primerNombre + ',',
    '',
    '¡Muchas gracias por regalar «Palabra contra Palabra» (3.ª Edición Digital)!',
    '',
    'Tu Gift Card para ' + destinatario + ' ya está activa y lista para entregar.',
    'Código único de canje: ' + codigoRegalo,
    dedicatoria ? 'Dedicatoria: «' + dedicatoria + '»' : '',
    linkCanjeSeguro ? 'Link directo para canjear el PDF: ' + linkCanjeSeguro : '',
    '',
    '¿Cómo funciona?',
    'Adjunta a este correo tenés tu Gift Card personalizada en imagen PNG. Reenviala por WhatsApp a ' + destinatario + ' junto con el código ' + codigoRegalo + (linkCanjeSeguro ? ' y este enlace: ' + linkCanjeSeguro : '') + '.',
    'Para recibir su libro en PDF automáticamente, solo tiene que entrar a «Tengo una Gift Card», escribir el código ' + codigoRegalo + ' junto con su correo electrónico y le llegará el PDF al instante (código válido para un solo uso).',
    '',
    'Un abrazo,',
    'Walter Cabanillas',
    'Córdoba, Argentina',
  ]
    .filter(Boolean)
    .join('\n');

  const bloqueImagenHtml = pngBytes
    ? '<p style="margin: 18px 0;"><img src="cid:giftCardPreview" alt="Tu Gift Card de Palabra contra Palabra" style="width: 100%; max-width: 560px; border-radius: 10px; border: 1px solid #DFDBD1; display: block;" /></p>'
    : '';

  const bloqueLinkHtml = linkCanjeSeguro
    ? '<div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid #E6E0D3;">' +
      '<p style="margin: 0 0 10px; font-size: 13px; color: #5C5A56;">Link directo para pedir el PDF (podés reenviarlo por WhatsApp):</p>' +
      '<p style="margin: 0 0 8px;"><a href="' + escaparHtml(linkCanjeSeguro) + '" style="display: inline-block; background: #C5521B; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 18px; border-radius: 6px;">Tengo una Gift Card — Pedir PDF</a></p>' +
      '<p style="margin: 0; font-size: 12px; word-break: break-all;"><a href="' + escaparHtml(linkCanjeSeguro) + '" style="color: #B34714;">' + escaparHtml(linkCanjeSeguro) + '</a></p>' +
      '</div>'
    : '';

  const cuerpoHtml =
    '<div style="font-family: Montserrat, Arial, sans-serif; color: #2B2B2B; line-height: 1.7; max-width: 560px;">' +
    '<p>Hola <strong>' + escaparHtml(primerNombre) + '</strong>,</p>' +
    '<p>¡Muchas gracias por regalar <strong>Palabra contra Palabra</strong> (3.ª Edición Digital)!</p>' +
    bloqueImagenHtml +
    '<div style="background: #FAF8F4; border: 1px solid #DFDBD1; border-radius: 8px; padding: 20px; margin: 20px 0;">' +
    '<p style="margin: 0 0 6px; font-size: 12px; color: #C5521B; font-weight: 600;">Gift Card · Edición Digital A4</p>' +
    '<p style="margin: 0 0 12px; font-size: 18px; font-weight: 600;">Para: ' + escaparHtml(destinatario) + '</p>' +
    (dedicatoria
      ? '<p style="margin: 0 0 14px; font-style: italic; color: #3F3D3A;">«' + escaparHtml(dedicatoria) + '»</p>'
      : '') +
    '<p style="margin: 0; font-size: 13px; color: #5C5A56;">Código único de canje: <strong style="color: #C5521B; font-size: 15px;">' + escaparHtml(codigoRegalo) + '</strong></p>' +
    bloqueLinkHtml +
    '</div>' +
    '<p><strong>¿Cómo la entregás?</strong><br />Descargá la imagen PNG adjunta (o guardala desde este correo) y reenviasela por WhatsApp a ' + escaparHtml(destinatario) + ' junto con el código <strong>' + escaparHtml(codigoRegalo) + '</strong>' + (linkCanjeSeguro ? ' y el enlace de arriba' : '') + '. Cuando ingrese su código y correo en «Tengo una Gift Card», recibirá su PDF automáticamente.</p>' +
    '<p style="margin-top: 24px;">Un abrazo,<br /><strong>Walter Cabanillas</strong><br /><span style="color: #5C5A56; font-size: 13px;">Córdoba, Argentina</span></p>' +
    '</div>';

  const mailOptions = {
    to: email,
    name: CONFIG.SENDER_NAME,
    subject: CONFIG.GIFT_EMAIL_SUBJECT,
    body: cuerpoTexto,
    htmlBody: cuerpoHtml,
  };

  if (pngBytes) {
    mailOptions.attachments = [Utilities.newBlob(pngBytes, 'image/png', pngFileName)];
    mailOptions.inlineImages = {
      giftCardPreview: Utilities.newBlob(pngBytes, 'image/png', 'vista-' + pngFileName),
    };
  }

  MailApp.sendEmail(mailOptions);

  sheet.getRange(row, COL.ESTADO_ENVIO).setValue('Gift Card enviada');
  sheet.getRange(row, COL.FECHA_ENVIO).setValue(new Date());
  if (!sheet.getRange(row, COL.ESTADO_CANJE).getValue()) {
    sheet.getRange(row, COL.ESTADO_CANJE).setValue('Disponible');
  }
  if (referenciaPago) {
    sheet.getRange(row, COL.REFERENCIA_PAGO).setValue(referenciaPago);
  }
}

function guardarPngGiftCardEnPlanilla(pngBase64, codigoRegalo) {
  try {
    const cleanBase64 = String(pngBase64 || '')
      .replace(/^data:image\/png;base64,/, '')
      .trim();
    if (!cleanBase64) return 'Sin PNG recibido';

    const CHUNK_SIZE = 40000;
    const chunks = [];
    for (let i = 0; i < cleanBase64.length; i += CHUNK_SIZE) {
      chunks.push('B64:' + cleanBase64.substring(i, i + CHUNK_SIZE));
    }

    const imgSheet = obtenerHojaPngGiftCards();
    const rowData = [String(codigoRegalo || '').trim().toUpperCase(), new Date()].concat(chunks);

    const neededCols = rowData.length;
    if (imgSheet.getMaxColumns() < neededCols) {
      imgSheet.insertColumnsAfter(imgSheet.getMaxColumns(), neededCols - imgSheet.getMaxColumns());
    }

    const nextRow = imgSheet.getLastRow() + 1;
    imgSheet.getRange(nextRow, 1, 1, neededCols).setValues([rowData]);
    return 'PNG listo';
  } catch (err) {
    Logger.log('Error al guardar PNG en planilla: ' + err);
    return 'Error PNG: ' + String(err).slice(0, 100);
  }
}

function obtenerHojaPngGiftCards() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let imgSheet = ss.getSheetByName(CONFIG.PNG_SHEET_NAME);
  if (!imgSheet) {
    imgSheet = ss.insertSheet(CONFIG.PNG_SHEET_NAME);
    imgSheet.getRange(1, 1, 1, 3).setValues([['Código Gift Card', 'Fecha', 'PNG (bloques)']]);
    imgSheet.hideSheet();
  }
  return imgSheet;
}

function obtenerBytesPngGiftCard(codigoRegalo, pngRef) {
  const codigo = String(codigoRegalo || '').trim().toUpperCase();

  // 1. Buscar PNG personalizado en la pestaña oculta GiftCards_PNG (sin permisos extra de Drive)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const imgSheet = ss.getSheetByName(CONFIG.PNG_SHEET_NAME);
    if (imgSheet && imgSheet.getLastRow() > 1) {
      const lastRow = imgSheet.getLastRow();
      const lastCol = imgSheet.getLastColumn();
      const rows = imgSheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
      for (let i = rows.length - 1; i >= 0; i--) {
        const rowCode = String(rows[i][0] || '').trim().toUpperCase();
        if (rowCode !== codigo) continue;
        const base64 = rows[i]
          .slice(2)
          .map(function (cell) {
            return String(cell || '').replace(/^B64:/, '');
          })
          .join('')
          .trim();
        if (base64) {
          return Utilities.base64Decode(base64);
        }
      }
    }
  } catch (err) {
    Logger.log('No se pudo leer PNG desde GiftCards_PNG: ' + err);
  }

  // 2. Respaldo opcional: si hay un ID de archivo en Drive en la celda o en CONFIG
  const fallbackId =
    pngRef && pngRef !== 'PNG listo' && pngRef.indexOf(' ') === -1
      ? pngRef
      : CONFIG.DRIVE_GIFT_CARD_PNG_ID && CONFIG.DRIVE_GIFT_CARD_PNG_ID.indexOf('[') === -1
        ? CONFIG.DRIVE_GIFT_CARD_PNG_ID
        : '';

  if (fallbackId) {
    try {
      return DriveApp.getFileById(fallbackId).getBlob().getBytes();
    } catch (err) {
      Logger.log('No se pudo leer PNG desde Drive (' + fallbackId + '): ' + err);
    }
  }

  return null;
}

function crearGiftCardCortesia(data) {
  const claveConfigurada = String(
    PropertiesService.getScriptProperties().getProperty('CLAVE_CORTESIA') || ''
  ).trim();

  if (!claveConfigurada) {
    return {
      ok: false,
      error:
        'Todavía no configuraste tu clave de autor (CLAVE_CORTESIA) en Configuración del proyecto → Propiedades de la secuencia de comandos en Apps Script.',
    };
  }

  const cache = CacheService.getScriptCache();
  const intentosFallidos = Number(cache.get('cortesia_intentos_fallidos') || '0');
  if (intentosFallidos >= 5) {
    return {
      ok: false,
      error: 'Demasiados intentos con clave incorrecta. Esperá 10 minutos y volvé a intentar.',
    };
  }

  const claveRecibida = String((data && data.claveAutor) || '').trim();
  if (!claveRecibida || !compararClaveConstante(claveRecibida, claveConfigurada)) {
    cache.put('cortesia_intentos_fallidos', String(intentosFallidos + 1), 600);
    return {
      ok: false,
      error: 'La clave de autor no coincide. Revisala e intentá nuevamente.',
    };
  }

  cache.remove('cortesia_intentos_fallidos');

  const nombre = String((data && data.nombre) || '').trim() || CONFIG.SENDER_NAME;
  const destinatario = String((data && data.destinatario) || '').trim();
  const dedicatoria = String((data && data.dedicatoria) || '').trim();
  const email = String((data && data.email) || '').trim().toLowerCase();
  const linkCanje = String((data && data.linkCanje) || '').trim();

  if (!destinatario || destinatario.length < 2) {
    return { ok: false, error: 'Ingresá el nombre de tu amigo o agasajado.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = obtenerHojaPedidos();
    const codigoSolicitado = String((data && data.codigoRegalo) || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    const codigoRegalo = generarCodigoRegaloUnico(sheet, codigoSolicitado);

    let estadoPng = 'Cortesía sin PNG';
    if (data && data.pngBase64) {
      estadoPng = guardarPngGiftCardEnPlanilla(String(data.pngBase64), codigoRegalo);
    }

    const nextRow = sheet.getLastRow() + 1;
    sheet.getRange(nextRow, 1, 1, 18).setValues([
      [
        new Date(),
        nombre,
        '',
        email,
        'AR',
        true,
        email ? 'Pendiente de envío' : 'Cortesía lista',
        email ? '' : new Date(),
        'Cortesía autor',
        'Gift Card',
        destinatario,
        dedicatoria,
        codigoRegalo,
        'Disponible',
        '',
        '',
        estadoPng,
        linkCanje,
      ],
    ]);
    sheet.getRange(nextRow, COL.PAGO_CONFIRMADO).insertCheckboxes();
    sheet.getRange(nextRow, COL.PAGO_CONFIRMADO).setValue(true);

    let emailEnviado = false;
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      enviarGiftCardParaFila(sheet, nextRow, 'Cortesía autor');
      emailEnviado = true;
    }

    return {
      ok: true,
      row: nextRow,
      codigoRegalo: codigoRegalo,
      emailEnviado: emailEnviado,
      message:
        'Código ' +
        codigoRegalo +
        ' activado en tu planilla como Cortesía autor (válido para un solo uso).',
    };
  } finally {
    lock.releaseLock();
  }
}

function compararClaveConstante(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  const maxLen = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (let i = 0; i < maxLen; i++) {
    const codeA = i < strA.length ? strA.charCodeAt(i) : 0;
    const codeB = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

function generarCodigoRegaloUnico(sheet, preferido) {
  const existentes = {};
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const colCodes = sheet.getRange(2, COL.CODIGO_REGALO, lastRow - 1, 1).getValues();
    for (let i = 0; i < colCodes.length; i++) {
      const code = String(colCodes[i][0] || '').trim().toUpperCase();
      if (code) existentes[code] = true;
    }
  }

  if (preferido && /^PCP-[A-Z0-9]{4,8}$/.test(preferido) && !existentes[preferido]) {
    return preferido;
  }

  for (let intento = 0; intento < 30; intento++) {
    const candidato = generarCodigoRegalo();
    if (!existentes[candidato]) return candidato;
  }
  return generarCodigoRegalo();
}

function generarCodigoRegalo() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'PCP-';
  for (let i = 0; i < 4; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function obtenerHojaPedidos() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    configurarPlanilla();
    sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  }
  return sheet;
}

function escaparHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function respuestaJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
