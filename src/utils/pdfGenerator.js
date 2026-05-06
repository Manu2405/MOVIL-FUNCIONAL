import { Share } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

export const generateInvoiceHTML = (orderData, user, cartItems, cartTotal, paymentMethod) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Factura Ecoment Belleza</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Helvetica Neue', Arial, sans-serif;
          margin: 0;
          padding: 20px;
          background: #f5f5f5;
        }
        .invoice {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          border-radius: 16px;
          padding: 30px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        .header {
          background: linear-gradient(135deg, #e91e63, #9c27b0);
          color: white;
          padding: 30px 20px;
          border-radius: 12px;
          margin-bottom: 24px;
          text-align: center;
        }
        .title { font-size: 28px; font-weight: bold; margin-bottom: 8px; letter-spacing: 1px; }
        .subtitle { font-size: 14px; opacity: 0.9; }
        .order-info {
          background: #f8f9fa;
          padding: 20px;
          border-radius: 12px;
          margin-bottom: 24px;
          border-left: 4px solid #e91e63;
        }
        .order-info p { margin: 8px 0; font-size: 14px; color: #333; }
        .order-info strong { color: #e91e63; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 24px;
        }
        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e9ecef;
        }
        th {
          background: #f8f9fa;
          font-weight: 600;
          color: #495057;
        }
        .total {
          text-align: right;
          margin-top: 20px;
          padding-top: 20px;
          border-top: 2px solid #e9ecef;
        }
        .total p { margin: 8px 0; font-size: 16px; }
        .total strong { font-size: 22px; color: #e91e63; }
        .footer {
          text-align: center;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #e9ecef;
          color: #adb5bd;
          font-size: 12px;
        }
        .payment-badge {
          display: inline-block;
          background: #e91e63;
          color: white;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          margin-top: 8px;
        }
      </style>
    </head>
    <body>
      <div class="invoice">
        <div class="header">
          <div class="title">🎀 Ecoment Belleza</div>
          <div class="subtitle">COMPROBANTE DE PAGO ELECTRÓNICO</div>
        </div>
        
        <div class="order-info">
          <p><strong>📄 N° Orden:</strong> #${orderData?.idVenta || Date.now()}</p>
          <p><strong>📅 Fecha:</strong> ${new Date().toLocaleDateString('es-BO')}</p>
          <p><strong>👤 Cliente:</strong> ${user?.nombre || 'Cliente'}</p>
          <p><strong>📧 Email:</strong> ${user?.email || 'No registrado'}</p>
          <p><strong>💳 Método de Pago:</strong> ${paymentMethod}</p>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Precio Unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${cartItems.map(item => `
              <tr>
                <td>${item.nombreProducto}</td>
                <td>${item.cantidad}</td>
                <td>Bs ${(item.precioUnitario || 0).toFixed(2)}</td>
                <td>Bs ${(item.subtotal || (item.cantidad * (item.precioUnitario || 0))).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="total">
          <p><strong>Subtotal:</strong> Bs ${cartTotal.toFixed(2)}</p>
          <p><strong>Envío:</strong> <span style="color: #4caf50;">Gratis</span></p>
          <p style="margin-top: 12px; padding-top: 12px; border-top: 2px solid #e9ecef;">
            <strong>TOTAL:</strong> <strong style="font-size: 24px;">Bs ${cartTotal.toFixed(2)}</strong>
          </p>
        </div>
        
        <div class="footer">
          <p>✨ Gracias por tu compra — ¡Te esperamos pronto! ✨</p>
          <p>Ecoment Belleza - Productos de calidad para tu cuidado personal</p>
          <p style="margin-top: 8px;">📞 Contacto: +591 12345678 | 📧 ventas@ecoment.com</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

export const generateInvoicePDF = async (orderData, user, cartItems, cartTotal, paymentMethod) => {
  try {
    const html = generateInvoiceHTML(orderData, user, cartItems, cartTotal, paymentMethod);
    
    // Generar PDF
    const { uri } = await Print.printToFileAsync({ html });
    
    // Verificar si se puede compartir
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir factura',
        UTI: 'com.adobe.pdf',
      });
    } else {
      // Si no se puede compartir, mostrar la ubicación del archivo
      console.log('PDF guardado en:', uri);
      alert(`Factura guardada en: ${uri}`);
    }
    
    return uri;
  } catch (error) {
    console.error('Error generando PDF:', error);
    throw error;
  }
};

export default { generateInvoiceHTML, generateInvoicePDF };