// ==============================================================================
// Ubicación de las noticias en el globo.
// 1) Si la alerta trae lat/lng (columnas que llena Gemini en n8n), se usan.
// 2) Si no, se busca un lugar conocido en el título y el resumen.
// 3) Si tampoco, se usa el lugar típico de su tipo de evento.
// Las noticias sin lugar deducible no se dibujan en el globo (sí en la lista).
// ==============================================================================

export const TUMACO = { nombre: 'Tumaco', lat: 1.81, lng: -78.76 };

// Orden: de lo más específico a lo más general. Palabras sin tildes y en minúscula.
const LUGARES = [
  { nombre: 'Tumaco', lat: 1.81, lng: -78.76, claves: ['tumaco'] },
  { nombre: 'Buenaventura', lat: 3.88, lng: -77.03, claves: ['buenaventura'] },
  { nombre: 'Nariño', lat: 1.29, lng: -77.36, claves: ['narino', 'pasto'] },
  { nombre: 'Pacífico colombiano', lat: 3.0, lng: -77.6, claves: ['pacifico colombiano', 'litoral pacifico', 'costa pacifica'] },
  { nombre: 'Costa de Marfil', lat: 7.54, lng: -5.55, claves: ['costa de marfil', 'cote d\'ivoire', 'ivory coast', 'marfileñ', 'marfilen', 'abiyan', 'abidjan', 'san pedro'] },
  { nombre: 'Ghana', lat: 7.95, lng: -1.02, claves: ['ghana', 'cocobod', 'accra'] },
  { nombre: 'Nigeria', lat: 9.08, lng: 8.68, claves: ['nigeria'] },
  { nombre: 'Camerún', lat: 7.37, lng: 12.35, claves: ['camerun', 'cameroon'] },
  { nombre: 'Ecuador', lat: -1.83, lng: -78.18, claves: ['ecuador', 'guayaquil'] },
  { nombre: 'Perú', lat: -9.19, lng: -75.02, claves: ['peru'] },
  { nombre: 'Brasil', lat: -14.24, lng: -51.93, claves: ['brasil', 'bahia'] },
  { nombre: 'Indonesia', lat: -0.79, lng: 113.92, claves: ['indonesia'] },
  { nombre: 'Malasia', lat: 4.21, lng: 101.98, claves: ['malasia'] },
  { nombre: 'Bogotá', lat: 4.71, lng: -74.07, claves: ['bogota', 'banco de la republica', 'banrep', 'superfinanciera'] },
  { nombre: 'Colombia', lat: 4.57, lng: -74.3, claves: ['colombia', 'fedecacao'] },
  { nombre: 'Nueva York', lat: 40.71, lng: -74.01, claves: ['nueva york', 'new york', 'wall street', 'ice us'] },
  { nombre: 'Londres', lat: 51.51, lng: -0.13, claves: ['londres', 'london', 'icco'] },
  { nombre: 'Ámsterdam', lat: 52.37, lng: 4.9, claves: ['amsterdam', 'paises bajos', 'holanda'] },
  { nombre: 'Hamburgo', lat: 53.55, lng: 9.99, claves: ['hamburgo', 'alemania'] },
  { nombre: 'Suiza', lat: 46.82, lng: 8.23, claves: ['suiza', 'barry callebaut', 'nestle', 'lindt'] },
  { nombre: 'Bruselas', lat: 50.85, lng: 4.35, claves: ['union europea', 'bruselas', 'eudr', 'comision europea', 'parlamento europeo'] },
  { nombre: 'Europa', lat: 50.1, lng: 9.7, claves: ['europa', 'europea', 'europeo'] },
  { nombre: 'Estados Unidos', lat: 39.5, lng: -98.35, claves: ['estados unidos', 'ee. uu', 'eeuu', 'ee.uu', 'washington', 'aranceles de trump'] },
  { nombre: 'China', lat: 35.86, lng: 104.2, claves: ['china'] },
  { nombre: 'África occidental', lat: 7.5, lng: -3.5, claves: ['africa occidental', 'africa', 'africano', 'africana'] }
];

const POR_TIPO = {
  cosecha_africa: 'África occidental',
  precio_oficial_africa: 'Costa de Marfil',
  movimiento_bolsa: 'Nueva York',
  demanda_molienda: 'Europa',
  regulacion: 'Bruselas',
  orden_publico_vias: 'Nariño',
  tasa_cambio: 'Bogotá'
};

function normalizar(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function buscarPorNombre(nombre) {
  return LUGARES.find((l) => l.nombre === nombre) || null;
}

/** Devuelve { nombre, lat, lng, origen: 'gemini' | 'texto' | 'tipo' } o null. */
export function ubicarAlerta(alerta) {
  const lat = Number(alerta?.lat);
  const lng = Number(alerta?.lng);
  if (alerta?.lat != null && alerta?.lng != null && Number.isFinite(lat) && Number.isFinite(lng) &&
      Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    return { nombre: alerta.pais || 'Lugar de la noticia', lat, lng, origen: 'gemini' };
  }

  const texto = ` ${normalizar(`${alerta?.titulo || ''} ${alerta?.resumen || ''}`)} `;
  for (const lugar of LUGARES) {
    if (lugar.claves.some((clave) => texto.includes(normalizar(clave)))) {
      return { nombre: lugar.nombre, lat: lugar.lat, lng: lugar.lng, origen: 'texto' };
    }
  }

  const porTipo = buscarPorNombre(POR_TIPO[alerta?.tipo_evento]);
  return porTipo ? { nombre: porTipo.nombre, lat: porTipo.lat, lng: porTipo.lng, origen: 'tipo' } : null;
}

/** Distancia angular aproximada en grados entre dos puntos. */
export function distanciaGrados(a, b) {
  const rad = Math.PI / 180;
  const cos = Math.sin(a.lat * rad) * Math.sin(b.lat * rad) +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((a.lng - b.lng) * rad);
  return Math.acos(Math.max(-1, Math.min(1, cos))) / rad;
}
