// ==============================================================================
// Ayuda de los campos que llena la cooperativa.
// Un solo texto por campo: lo usan los íconos ⓘ junto a cada campo y, más
// adelante, el módulo de Ayuda y el manual de usuario.
// ==============================================================================

export const AYUDA_CAMPOS = {
  // Parámetros de compra
  trm_cop: {
    etiqueta: 'TRM (COP por USD)',
    texto: 'Pesos por dólar con los que se calcula el precio por kilo. No cambia sola: copia la TRM oficial o escribe la que defina la cooperativa.',
    ejemplo: '4000'
  },
  margen_pct: {
    etiqueta: 'Margen (%)',
    texto: 'Descuento que la cooperativa aplica al precio de referencia para cubrir su operación y su utilidad.',
    ejemplo: '20'
  },
  caja_disponible_cop: {
    etiqueta: 'Caja disponible (COP)',
    texto: 'Dinero disponible hoy para comprar cacao, en pesos y sin puntos. Cada cambio queda en el historial de caja.',
    ejemplo: '250000000'
  },
  colchon_pct: {
    etiqueta: 'Colchón de seguridad (%)',
    texto: 'Reserva que se suma al capital total para absorber movimientos del precio.',
    ejemplo: '10'
  },

  // Umbrales del recomendador
  ventana_percentil_dias: {
    etiqueta: 'Ventana de percentiles (días)',
    texto: 'Días hacia atrás con los que se calculan el P25 y el P75 del precio. Bajo el P25 el precio es bajo; sobre el P75, alto.',
    ejemplo: '90'
  },
  dias_variacion: {
    etiqueta: 'Días hábiles para la variación',
    texto: 'Sesiones de bolsa con las que se mide el movimiento reciente del precio.',
    ejemplo: '5'
  },
  umbral_variacion_pct: {
    etiqueta: 'Alerta de variación (%)',
    texto: 'Si la bolsa se mueve más que este porcentaje en esos días, aparece la alerta de movimiento.',
    ejemplo: '5'
  },
  cobertura_ajustada_pct: {
    etiqueta: 'Cobertura mínima (%)',
    texto: 'Por debajo de este porcentaje (caja ÷ capital) la caja está en déficit.',
    ejemplo: '100'
  },
  cobertura_holgada_pct: {
    etiqueta: 'Cobertura holgada desde (%)',
    texto: 'Desde este porcentaje la caja está holgada. Entre la mínima y este valor, está ajustada.',
    ejemplo: '120'
  },

  // Calidades
  nombre: {
    etiqueta: 'Calidad',
    texto: 'Nombre con el que la cooperativa identifica la calidad.',
    ejemplo: 'Calidad A'
  },
  diferencial_usd_t: {
    etiqueta: 'Diferencial (USD/t)',
    texto: 'Dólares por tonelada que la calidad gana (positivo) o pierde (negativo) frente a la bolsa de Nueva York.',
    ejemplo: '300'
  },
  volumen_kg: {
    etiqueta: 'Volumen (kg)',
    texto: 'Kilos de esta calidad que se planea comprar. Es el volumen que usa el cálculo de capital.',
    ejemplo: '6000'
  },
  acopio_pct: {
    etiqueta: 'Acopio (%)',
    texto: 'Costo de recoger, secar y transportar el grano, como porcentaje del precio de compra.',
    ejemplo: '5'
  },
  costo_produccion_cop_kg: {
    etiqueta: 'Costo de producción (COP/kg)',
    texto: 'Lo que le cuesta al productor un kilo. Si el precio de compra queda por debajo, se activa la alerta de precio de equilibrio. Es opcional.',
    ejemplo: '15000'
  }
};

export function textoAyuda(campo) {
  const ayuda = AYUDA_CAMPOS[campo];
  if (!ayuda) return '';
  return ayuda.ejemplo ? `${ayuda.texto} Ejemplo: ${ayuda.ejemplo}.` : ayuda.texto;
}
