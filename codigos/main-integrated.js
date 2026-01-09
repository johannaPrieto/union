/**
 * ARCHIVO PRINCIPAL INTEGRADO - Compatible con Google Apps Script
 * Archivo: main-integrated.js
 * 
 * Este archivo unifica todas las funcionalidades del sistema de asignación de salones
 * y garantiza la compatibilidad con Google Apps Script.
 */

// ============================================
// CONFIGURACIÓN CENTRALIZADA
// ============================================

/**
 * Configuración centralizada para reglas de validación y asignación
 * @type {Object}
 */
const CONFIG = {
  // Reglas de validación configurables
  validaciones: {
    accesibilidad: {
      habilitado: true,
      pisoRequerido: 1, // Piso requerido para grupos con discapacidad
      mensaje: "ACCESIBILIDAD: El grupo {grupo} requiere un salón en primer piso"
    },
    capacidad: {
      habilitado: true,
      margenExceso: 0, // Margen de exceso permitido (0 = estricto)
      mensaje: "CAPACIDAD: El grupo excede la capacidad del salón. Alumnos: {alumnos}, Capacidad: {capacidad}"
    },
    prioridadPiso: {
      habilitado: true,
      reglas: [
        { semestres: [1, 2], pisoPreferido: 4, obligatorio: true },
        { semestres: [6, 7, 8], pisoMaximo: 2, obligatorio: true }
      ],
      mensaje: "PRIORIDAD_PISO: Los grupos de {semestre}° semestre deben asignarse al {piso} piso"
    },
    distanciaEdificios: {
      habilitado: true,
      edificioPreferido: 'F', // Preferir edificio F
      pesoDistancia: 0.1 // Peso en algoritmo de selección
    }
  },

  // Configuración de asignación
  asignacion: {
    maxReintentos: 3,
    permitirReubicacion: true,
    estrategiaFallback: 'consistente', // 'consistente' o 'flexible'
    logDetallado: true
  },

  // Configuración de edificios y pisos
  edificios: {
    F: { pisos: 4, salonesPorPiso: [4, 4, 4, 4] },
    E: { pisos: 4, salonesPorPiso: [6, 6, 6, 5] },
    D: { pisos: 4, salonesPorPiso: [6, 6, 6, 6] }
  },

  // Configuración de prioridades
  prioridades: {
    orden: ['prioritarios', 'semestre', 'tamano', 'dias'],
    semestre: { orden: 'ascendente' }, // ascendente = principiantes primero
    tamano: { orden: 'descendente' }, // descendente = más grandes primero
    gruposPrioritarios: [] // Lista de grupos prioritarios
  }
};

// ============================================
// FUNCIONES DE GESTIÓN DE CONFIGURACIÓN
// ============================================

/**
 * Función para obtener configuración con valores por defecto
 * @param {string} path - Ruta de la configuración (ej: 'validaciones.accesibilidad.habilitado')
 * @param {*} defaultValue - Valor por defecto si no se encuentra la configuración
 * @returns {*} Valor de la configuración o valor por defecto
 */
function getConfig(path, defaultValue = null) {
  try {
    const keys = path.split('.');
    let current = CONFIG;
    
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        console.debug(`Configuración no encontrada: ${path}, usando valor por defecto: ${defaultValue}`);
        return defaultValue;
      }
    }
    
    console.debug(`Configuración obtenida: ${path} = ${JSON.stringify(current)}`);
    return current;
    
  } catch (error) {
    console.error(`Error obteniendo configuración ${path}:`, error);
    return defaultValue;
  }
}

// ============================================
// VALIDADORES DE DATOS
// ============================================

/**
 * Validador de datos principal
 */
const Validador = {
  /**
   * Valida que un valor no esté vacío
   */
  noVacio(valor, campo = 'Campo') {
    if (valor === null || valor === undefined || valor === '') {
      return { valido: false, mensaje: `${campo} no puede estar vacío` };
    }
    if (typeof valor === 'string' && valor.trim() === '') {
      return { valido: false, mensaje: `${campo} no puede contener solo espacios` };
    }
    return { valido: true };
  },
  
  /**
   * Valida que sea un número válido
   */
  esNumero(valor, campo = 'Campo') {
    if (valor === null || valor === undefined) {
      return { valido: false, mensaje: `${campo} es requerido` };
    }
    const num = parseFloat(valor);
    if (isNaN(num)) {
      return { valido: false, mensaje: `${campo} debe ser un número válido` };
    }
    return { valido: true, valor: num };
  },
  
  /**
   * Valida que sea un número entero
   */
  esEntero(valor, campo = 'Campo') {
    const resultado = this.esNumero(valor, campo);
    if (!resultado.valido) return resultado;
    
    if (!Number.isInteger(resultado.valor)) {
      return { valido: false, mensaje: `${campo} debe ser un número entero` };
    }
    return { valido: true, valor: parseInt(valor, 10) };
  },
  
  /**
   * Valida rango numérico
   */
  rango(valor, min, max, campo = 'Campo') {
    const resultado = this.esNumero(valor, campo);
    if (!resultado.valido) return resultado;
    
    if (resultado.valor < min || resultado.valor > max) {
      return { 
        valido: false, 
        mensaje: `${campo} debe estar entre ${min} y ${max}` 
      };
    }
    return { valido: true, valor: resultado.valor };
  },
  
  /**
   * Valida que sea un valor de una lista
   */
  enLista(valor, lista, campo = 'Campo') {
    if (!lista.includes(valor)) {
      return { 
        valido: false, 
        mensaje: `${campo} debe ser uno de: ${lista.join(', ')}` 
      };
    }
    return { valido: true };
  }
};

// ============================================
// PROCESAMIENTO DE ARCHIVOS CSV
// ============================================

/**
 * Procesa un archivo CSV y lo convierte a array de objetos
 * @param {File} archivo - Archivo CSV a procesar
 * @returns {Promise<Object>} Resultado del procesamiento
 */
async function procesarArchivoCSV(archivo) {
  try {
    // Validar tipo de archivo
    if (!archivo.name.match(/\.(csv)$/i)) {
      throw new Error(`ARCHIVO_INVALIDO: El archivo ${archivo.name} debe ser CSV`);
    }

    // Leer contenido del archivo
    const contenido = await leerArchivo(archivo);

    // Validar estructura del CSV
    validarEstructuraCSV(contenido, archivo.name);

    // Convertir CSV a array de objetos
    return parsearCSV(contenido);
  } catch (error) {
    throw error;
  }
}

/**
 * Lee el contenido de un archivo
 * @param {File} archivo - Archivo a leer
 * @returns {Promise<string>} Contenido del archivo
 */
function leerArchivo(archivo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('ERROR_LECTURA: No se pudo leer el archivo'));
    reader.readAsText(archivo);
  });
}

/**
 * Valida la estructura del CSV
 * @param {string} contenido - Contenido del CSV
 * @param {string} fileName - Nombre del archivo
 * @throws {Error} Si la estructura es inválida
 */
function validarEstructuraCSV(contenido, fileName) {
  const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
  if (lineas.length < 2) {
    throw new Error(`CSV_INVALIDO: El archivo "${fileName}" debe contener al menos una fila de datos`);
  }

  const encabezados = lineas[0].split(',').map(h => h.trim());
  const encabezadosRequeridos = [
    'id_unico', 'codigo_asignatura', 'nombre_asignatura', 'maestro',
    'edificio', 'salon', 'capacidad', 'grupo', 'dia_semana',
    'hora_inicio', 'hora_fin', 'duracion_min', 'modalidad', 'tipo'
  ];

  for (const encabezado of encabezadosRequeridos) {
    if (!encabezados.includes(encabezado)) {
      throw new Error(`CSV_INVALIDO: Falta el encabezado requerido "${encabezado}" en el archivo "${fileName}"`);
    }
  }

  // Validar formato de cada fila
  for (let i = 1; i < lineas.length; i++) {
    const fila = lineas[i].split(',').map(c => c.trim());
    if (fila.length !== encabezados.length) {
      throw new Error(`CSV_INVALIDO: La fila ${i} del archivo "${fileName}" tiene un número incorrecto de columnas`);
    }

    // Validar formato de id_unico (número)
    if (!fila[0].match(/^\d+$/)) {
      throw new Error(`CSV_INVALIDO: Formato de id_unico inválido en fila ${i} del archivo "${fileName}"`);
    }

    // Validar formato de capacidad (número)
    if (!fila[6].match(/^\d+$/)) {
      throw new Error(`CSV_INVALIDO: Formato de capacidad inválido en fila ${i} del archivo "${fileName}"`);
    }

    // Validar formato de grupo (número de 3 dígitos o "VIR")
    if (!fila[7].match(/^\d{3}$/) && fila[7] !== 'VIR' && !fila[7].match(/^\d{1}$/)) {
      throw new Error(`CSV_INVALIDO: Formato de grupo inválido en fila ${i} del archivo "${fileName}"`);
    }

    // Validar formato de hora (HH:MM)
    if (!fila[9].match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/) ||
        !fila[10].match(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)) {
      throw new Error(`CSV_INVALIDO: Formato de hora inválido en fila ${i} del archivo "${fileName}"`);
    }

    // Validar modalidad (Presencial o Virtual)
    if (!['Presencial', 'Virtual'].includes(fila[12])) {
      throw new Error(`CSV_INVALIDO: Modalidad inválida en fila ${i} del archivo "${fileName}"`);
    }
  }
}

/**
 * Parsea el contenido CSV a array de objetos
 * @param {string} contenido - Contenido del CSV
 * @returns {Array} Array de objetos con los datos
 */
function parsearCSV(contenido) {
  const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
  const encabezados = lineas[0].split(',').map(h => h.trim());
  const datos = [];
  
  for (let i = 1; i < lineas.length; i++) {
    const valores = lineas[i].split(',').map(v => v.trim());
    const fila = {};
    
    encabezados.forEach((encabezado, index) => {
      fila[encabezado] = valores[index];
    });
    
    datos.push(fila);
  }
  
  return datos;
}

// ============================================
// SISTEMA DE NOTIFICACIONES
// ============================================

/**
 * Contenedor de notificaciones global
 */
const Notificaciones = {
  contenedor: null,
  pila: [],
  maxPila: 3,
  
  /**
   * Inicializa el sistema de notificaciones
   */
  init() {
    // Crear contenedor si no existe
    if (!document.getElementById('notificaciones-container')) {
      const container = document.createElement('div');
      container.id = 'notificaciones-container';
      container.className = 'notificaciones-container';
      document.body.appendChild(container);
    }
    this.contenedor = document.getElementById('notificaciones-container');
  },
  
  /**
   * Muestra una notificación toast
   * @param {string} mensaje - Mensaje a mostrar
   * @param {string} tipo - Tipo: 'info', 'success', 'warning', 'error'
   * @param {number} duracion - Duración en milisegundos (0 = sin auto-cierre)
   */
  toast(mensaje, tipo = 'info', duracion = 4000) {
    const notificacion = {
      id: Date.now(),
      mensaje,
      tipo,
      duracion,
      timestamp: new Date()
    };
    
    this.pila.push(notificacion);
    if (this.pila.length > this.maxPila) {
      this.pila.shift();
    }
    
    this.renderizarToast(notificacion);
    
    if (duracion > 0) {
      setTimeout(() => {
        this.eliminarToast(notificacion.id);
      }, duracion);
    }
    
    return notificacion.id;
  },
  
  /**
   * Renderiza un toast individual
   */
  renderizarToast(notificacion) {
    if (!this.contenedor) {
      this.init();
    }
    
    const toast = document.createElement('div');
    toast.className = `notificacion-toast notificacion-${notificacion.tipo}`;
    toast.id = `notificacion-${notificacion.id}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    
    const iconos = {
      success: '✓',
      error: '✗',
      warning: '⚠',
      info: 'ℹ'
    };
    
    toast.innerHTML = `
      <span class="notificacion-icono">${iconos[notificacion.tipo] || iconos.info}</span>
      <span class="notificacion-mensaje">${notificacion.mensaje}</span>
      <button class="notificacion-cerrar" onclick="Notificaciones.eliminarToast(${notificacion.id})">×</button>
    `;
    
    this.contenedor.appendChild(toast);
    
    // Animación de entrada
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });
  },
  
  /**
   * Elimina una notificación
   */
  eliminarToast(id) {
    const toast = document.getElementById(`notificacion-${id}`);
    if (toast) {
      toast.classList.remove('visible');
      toast.classList.add('saliendo');
      
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
        this.pila = this.pila.filter(n => n.id !== id);
      }, 300);
    }
  },
  
  /**
   * Muestra progreso de una operación
   * @param {string} operacion - Nombre de la operación
   * @param {number} progreso - Porcentaje de progreso (0-100)
   * @param {string} detalle - Detalle adicional
   */
  mostrarProgreso(operacion, progreso, detalle = '') {
    let barra = document.getElementById('barra-progreso-global');
    
    if (!barra) {
      barra = document.createElement('div');
      barra.id = 'barra-progreso-global';
      barra.className = 'barra-progreso-global';
      barra.innerHTML = `
        <div class="progreso-contenedor">
          <div class="progreso-texto">
            <span id="progreso-operacion">Iniciando...</span>
            <span id="progreso-porcentaje">0%</span>
          </div>
          <div class="progreso-barra">
            <div id="progreso-fill" class="progreso-fill"></div>
          </div>
          <div id="progreso-detalle" class="progreso-detalle"></div>
        </div>
      `;
      document.body.appendChild(barra);
    }
    
    const fill = document.getElementById('progreso-fill');
    const texto = document.getElementById('progreso-operacion');
    const porcentaje = document.getElementById('progreso-porcentaje');
    const detalleEl = document.getElementById('progreso-detalle');
    
    if (fill) fill.style.width = `${Math.min(100, Math.max(0, progreso))}%`;
    if (texto) texto.textContent = operacion;
    if (porcentaje) porcentaje.textContent = `${Math.round(progreso)}%`;
    if (detalleEl) detalleEl.textContent = detalle;
    
    if (progreso >= 100) {
      setTimeout(() => {
        if (barra.parentNode) {
          barra.classList.add('completado');
          setTimeout(() => {
            if (barra.parentNode) {
              barra.parentNode.removeChild(barra);
            }
          }, 500);
        }
      }, 500);
    }
  },
  
  /**
   * Notificación de éxito
   */
  success(mensaje, duracion) {
    return this.toast(mensaje, 'success', duracion);
  },
  
  /**
   * Notificación de error
   */
  error(mensaje, duracion = 6000) {
    return this.toast(mensaje, 'error', duracion);
  },
  
  /**
   * Notificación de advertencia
   */
  warning(mensaje, duracion) {
    return this.toast(mensaje, 'warning', duracion);
  },
  
  /**
   * Notificación informativa
   */
  info(mensaje, duracion) {
    return this.toast(mensaje, 'info', duracion);
  }
};

// ============================================
// CLASES PRINCIPALES
// ============================================

/**
 * Clase Salon - Representa un salón con sus características
 */
class Salon {
  constructor(edificio, piso, nombre, capacidad, tipo = 'normal') {
    this.edificio = edificio;
    this.piso = piso;
    this.nombre = nombre;
    this.capacidad = capacidad;
    this.tipo = tipo;
    this.asignacionesBloques = [];
    this.disponible = true;
  }
  
  agregarAsignacion(horario) {
    this.asignacionesBloques.push(horario);
    this.disponible = false;
  }
  
  tieneConflicto(nuevoHorario) {
    return this.asignacionesBloques.some(horario => {
      return horario.dia === nuevoHorario.dia && 
             horario.horaInicio < nuevoHorario.horaFin &&
             horario.horaFin > nuevoHorario.horaInicio;
    });
  }
  
  getDisponibilidad() {
    return this.disponible ? 'Disponible' : 'Ocupado';
  }
}

/**
 * Clase Horario - Representa un horario de clase
 */
class Horario {
  constructor(dia, horaInicio, horaFin) {
    this.dia = dia;
    this.horaInicio = horaInicio;
    this.horaFin = horaFin;
  }
  
  getDuracion() {
    const [h1, m1] = this.horaInicio.split(':').map(Number);
    const [h2, m2] = this.horaFin.split(':').map(Number);
    return (h2 * 60 + m2) - (h1 * 60 + m1);
  }
}

/**
 * Clase Grupo - Representa un grupo de estudiantes
 */
class Grupo {
  constructor(id, nombre, semestre, cantidadAlumnos, tieneDiscapacidad = false) {
    this.id = id;
    this.nombre = nombre;
    this.semestre = semestre;
    this.cantidadAlumnos = cantidadAlumnos;
    this.tieneDiscapacidad = tieneDiscapacidad;
  }
}

/**
 * Clase Clase - Representa una clase académica
 */
class Clase {
  constructor(id, materia, grupo, horario, modalidad = 'Presencial') {
    this.id = id;
    this.materia = materia;
    this.grupo = grupo;
    this.horario = horario;
    this.modalidad = modalidad;
    this.salonAsignado = null;
  }
  
  asignarSalon(salon) {
    this.salonAsignado = salon;
    salon.agregarAsignacion(this.horario);
  }
}

// ============================================
// SELECTOR DE SALONES
// ============================================

/**
 * Selector inteligente de salones con múltiples criterios de optimización
 */
class SalonSelector {
  constructor(salones) {
    this.salones = salones;
    this.config = CONFIG.validaciones;
  }
  
  /**
   * Selecciona el mejor salón para un grupo de candidatos válidos
   * @param {Array} salonesCandidatos - Salones que pasan validaciones básicas
   * @param {Grupo} grupo - Grupo a asignar
   * @returns {Salon} Mejor salón seleccionado
   */
  seleccionarMejorSalon(salonesCandidatos, grupo) {
    if (salonesCandidatos.length === 0) return null;
    if (salonesCandidatos.length === 1) return salonesCandidatos[0];
    
    // Aplicar criterios de selección en orden de prioridad
    let candidatos = [...salonesCandidatos];
    
    // 1. Capacidad óptima
    candidatos = this.ordenarPorCapacidad(candidatos, grupo);
    
    // 2. Accesibilidad
    candidatos = this.ordenarPorAccesibilidad(candidatos, grupo);
    
    // 3. Distancia entre edificios
    candidatos = this.ordenarPorDistanciaEdificios(candidatos, grupo);
    
    // 4. Piso preferido
    candidatos = this.ordenarPorPisoPreferido(candidatos, grupo);
    
    // 5. Carga actual (menos ocupado)
    candidatos = this.ordenarPorCargaActual(candidatos);
    
    return candidatos[0];
  }
  
  /**
   * Ordena por ajuste de capacidad (mejor ajuste primero)
   */
  ordenarPorCapacidad(candidatos, grupo) {
    return candidatos.sort((a, b) => {
      const ajusteA = Math.abs(a.capacidad - grupo.cantidadAlumnos);
      const ajusteB = Math.abs(b.capacidad - grupo.cantidadAlumnos);
      return ajusteA - ajusteB;
    });
  }
  
  /**
   * Prioriza salones accesibles si el grupo lo requiere
   */
  ordenarPorAccesibilidad(candidatos, grupo) {
    if (!this.config.accesibilidad.habilitado || !grupo.tieneDiscapacidad) {
      return candidatos;
    }
    
    return candidatos.sort((a, b) => {
      const aAccesible = a.piso === this.config.accesibilidad.pisoRequerido ? 1 : 0;
      const bAccesible = b.piso === this.config.accesibilidad.pisoRequerido ? 1 : 0;
      return bAccesible - aAccesible; // Accesibles primero
    });
  }
  
  /**
   * Ordena por preferencia de edificio (minimizar distancia)
   */
  ordenarPorDistanciaEdificios(candidatos, grupo) {
    if (!this.config.distanciaEdificios.habilitado) {
      return candidatos;
    }
    
    const edificioPreferido = this.config.distanciaEdificios.edificioPreferido;
    return candidatos.sort((a, b) => {
      const aPreferido = a.edificio === edificioPreferido ? 1 : 0;
      const bPreferido = b.edificio === edificioPreferido ? 1 : 0;
      return bPreferido - aPreferido;
    });
  }
  
  /**
   * Ordena por piso preferido según semestre
   */
  ordenarPorPisoPreferido(candidatos, grupo) {
    if (!this.config.prioridadPiso.habilitado) {
      return candidatos;
    }
    
    const regla = this.config.prioridadPiso.reglas.find(r => r.semestres.includes(grupo.semestre));
    if (!regla) return candidatos;
    
    return candidatos.sort((a, b) => {
      let scoreA = 0, scoreB = 0;
      
      if (regla.pisoPreferido) {
        scoreA += a.piso === regla.pisoPreferido ? 10 : 0;
        scoreB += b.piso === regla.pisoPreferido ? 10 : 0;
      }
      
      if (regla.pisoMaximo) {
        scoreA += a.piso <= regla.pisoMaximo ? 5 : 0;
        scoreB += b.piso <= regla.pisoMaximo ? 5 : 0;
      }
      
      return scoreB - scoreA;
    });
  }
  
  /**
   * Ordena por carga actual (menos asignaciones primero)
   */
  ordenarPorCargaActual(candidatos) {
    return candidatos.sort((a, b) => {
      const cargaA = a.asignacionesBloques ? a.asignacionesBloques.length : 0;
      const cargaB = b.asignacionesBloques ? b.asignacionesBloques.length : 0;
      return cargaA - cargaB; // Menos carga primero
    });
  }
};

// ============================================
// SISTEMA DE ASIGNACIÓN PRINCIPAL
// ============================================

/**
 * Sistema principal de asignación de salones
 */
class SistemaAsignacion {
  constructor() {
    this.salones = [];
    this.clases = [];
    this.grupos = [];
    this.asignaciones = [];
    this.selector = null;
    this.inicializado = false;
  }
  
  /**
   * Inicializa el sistema con los salones disponibles
   */
  inicializar() {
    // Crear salones basados en la configuración
    const edificiosConfig = getConfig('edificios', {});
    
    Object.entries(edificiosConfig).forEach(([edificio, config]) => {
      for (let piso = 1; piso <= config.pisos; piso++) {
        const salonesPorPiso = config.salonesPorPiso[piso - 1] || 0;
        
        for (let i = 1; i <= salonesPorPiso; i++) {
          const nombre = `${edificio}${piso}${i < 10 ? '0' : ''}${i}`;
          const salon = new Salon(edificio, piso, nombre, 40); // Capacidad por defecto
          this.salones.push(salon);
        }
      }
    });
    
    this.selector = new SalonSelector(this.salones);
    this.inicializado = true;
    
    console.log(`Sistema inicializado con ${this.salones.length} salones`);
  }
  
  /**
   * Procesa datos de archivos CSV y crea clases
   */
  async procesarDatosCSV(archivos) {
    if (!this.inicializado) {
      this.inicializar();
    }
    
    const resultados = [];
    
    for (const archivo of archivos) {
      try {
        const datos = await procesarArchivoCSV(archivo);
        resultados.push(...datos);
        
        // Crear clases a partir de los datos
        datos.forEach(dato => {
          const grupo = new Grupo(
            dato.grupo,
            `${dato.codigo_asignatura} - ${dato.grupo}`,
            dato.grupo === 'VIR' ? 1 : parseInt(dato.grupo.substring(0, 1)), // Extraer semestre
            parseInt(dato.capacidad)
          );
          
          const horario = new Horario(
            dato.dia_semana,
            dato.hora_inicio,
            dato.hora_fin
          );
          
          const clase = new Clase(
            dato.id_unico,
            dato.nombre_asignatura,
            grupo,
            horario,
            dato.modalidad
          );
          
          this.clases.push(clase);
        });
        
        console.log(`Procesado ${datos.length} registros de ${archivo.name}`);
        
      } catch (error) {
        console.error(`Error procesando ${archivo.name}:`, error);
        Notificaciones.error(`Error procesando ${archivo.name}: ${error.message}`);
      }
    }
    
    return resultados;
  }
  
  /**
   * Asigna salones a todas las clases
   */
  async asignarSalones() {
   if (!this.inicializado) {
     throw new Error('Sistema no inicializado. Llame a inicializar() primero.');
   }

   const resultados = [];
   const errores = [];

   // Primero asignar grupos prioritarios
   const gruposPrioritarios = CONFIG.prioridades.gruposPrioritarios || [];
   const clasesPrioritarias = this.clases.filter(clase =>
     gruposPrioritarios.includes(clase.grupo.nombre)
   );

   // Asignar clases prioritarias primero
   for (const clase of clasesPrioritarias) {
     try {
       // Buscar salones disponibles en el primer piso para este horario
       const salonesDisponibles = this.salones.filter(salon => {
         return salon.piso === 1 && !salon.tieneConflicto(clase.horario);
       });

       if (salonesDisponibles.length === 0) {
         throw new Error(`No hay salones disponibles en el primer piso para ${clase.materia} (${clase.grupo.nombre})`);
       }

       // Seleccionar el mejor salón en el primer piso
       const mejorSalon = this.selector.seleccionarMejorSalon(
         salonesDisponibles,
         clase.grupo
       );

       if (!mejorSalon) {
         throw new Error(`No se pudo seleccionar salón en el primer piso para ${clase.materia}`);
       }

       // Asignar el salón
       clase.asignarSalon(mejorSalon);

       resultados.push({
         clase: clase.id,
         materia: clase.materia,
         grupo: clase.grupo.nombre,
         salon: mejorSalon.nombre,
         edificio: mejorSalon.edificio,
         piso: mejorSalon.piso,
         horario: `${clase.horario.horaInicio} - ${clase.horario.horaFin}`,
         dia: clase.horario.dia,
         estado: 'asignado',
         prioritario: true
       });

       console.log(`Asignado ${mejorSalon.nombre} a ${clase.materia} (${clase.grupo.nombre}) - PRIORITARIO`);

     } catch (error) {
       console.error(`Error asignando salón prioritario a ${clase.materia}:`, error);
       errores.push({
         clase: clase.id,
         materia: clase.materia,
         grupo: clase.grupo.nombre,
         error: error.message,
         estado: 'error',
         prioritario: true
       });
     }
   }

   // Luego asignar el resto de las clases
   const clasesNoPrioritarias = this.clases.filter(clase =>
     !gruposPrioritarios.includes(clase.grupo.nombre)
   );

   for (const clase of clasesNoPrioritarias) {
     try {
       // Buscar salones disponibles para este horario
       const salonesDisponibles = this.salones.filter(salon => {
         return !salon.tieneConflicto(clase.horario);
       });

       if (salonesDisponibles.length === 0) {
         throw new Error(`No hay salones disponibles para ${clase.materia} (${clase.grupo.nombre})`);
       }

       // Seleccionar el mejor salón
       const mejorSalon = this.selector.seleccionarMejorSalon(
         salonesDisponibles,
         clase.grupo
       );

       if (!mejorSalon) {
         throw new Error(`No se pudo seleccionar salón para ${clase.materia}`);
       }

       // Asignar el salón
       clase.asignarSalon(mejorSalon);

       resultados.push({
         clase: clase.id,
         materia: clase.materia,
         grupo: clase.grupo.nombre,
         salon: mejorSalon.nombre,
         edificio: mejorSalon.edificio,
         piso: mejorSalon.piso,
         horario: `${clase.horario.horaInicio} - ${clase.horario.horaFin}`,
         dia: clase.horario.dia,
         estado: 'asignado',
         prioritario: false
       });

       console.log(`Asignado ${mejorSalon.nombre} a ${clase.materia} (${clase.grupo.nombre})`);

     } catch (error) {
       console.error(`Error asignando salón a ${clase.materia}:`, error);
       errores.push({
         clase: clase.id,
         materia: clase.materia,
         grupo: clase.grupo.nombre,
         error: error.message,
         estado: 'error',
         prioritario: false
       });
     }
   }

   return {
     asignaciones: resultados,
     errores: errores,
     estadisticas: {
       totalClases: this.clases.length,
       asignadas: resultados.length,
       conErrores: errores.length,
       porcentajeExito: (resultados.length / this.clases.length * 100).toFixed(2),
       prioritariasAsignadas: resultados.filter(r => r.prioritario).length,
       noPrioritariasAsignadas: resultados.filter(r => !r.prioritario).length
     }
   };
 }
  
  /**
   * Genera un reporte de asignaciones
   */
  generarReporte() {
    const reporte = {
      salones: this.salones.map(salon => ({
        nombre: salon.nombre,
        edificio: salon.edificio,
        piso: salon.piso,
        capacidad: salon.capacidad,
        asignaciones: salon.asignacionesBloques.length,
        disponible: salon.disponible
      })),
      clases: this.clases.map(clase => ({
        id: clase.id,
        materia: clase.materia,
        grupo: clase.grupo.nombre,
        salon: clase.salonAsignado ? clase.salonAsignado.nombre : 'Sin asignar',
        horario: `${clase.horario.horaInicio} - ${clase.horario.horaFin}`,
        dia: clase.horario.dia
      })),
      estadisticas: {
        totalSalones: this.salones.length,
        salonesOcupados: this.salones.filter(s => !s.disponible).length,
        totalClases: this.clases.length,
        clasesAsignadas: this.clases.filter(c => c.salonAsignado).length
      }
    };
    
    return reporte;
  }
};

// ============================================
// FUNCIONES DE INTEGRACIÓN CON LA INTERFAZ
// ============================================

/**
 * Función principal para cargar archivos y asignar salones
 */
async function cargarArchivosYAsignar() {
  try {
    // Mostrar indicador de carga
    Notificaciones.mostrarProgreso('Procesando archivos', 0, 'Iniciando...');
    
    // Obtener archivos seleccionados
    const inputArchivos = document.getElementById('input-archivos');
    const archivos = inputArchivos.files;
    
    if (archivos.length === 0) {
      Notificaciones.error('Por favor seleccione al menos un archivo CSV');
      return;
    }
    
    if (archivos.length !== 5) {
      Notificaciones.error('Debe seleccionar exactamente 5 archivos CSV (uno por carrera)');
      return;
    }
    
    // Crear sistema de asignación
    const sistema = new SistemaAsignacion();
    
    // Procesar archivos
    Notificaciones.mostrarProgreso('Procesando archivos', 20, 'Leyendo archivos CSV...');
    const datos = await sistema.procesarDatosCSV(archivos);
    
    // Asignar salones
    Notificaciones.mostrarProgreso('Asignando salones', 50, 'Buscando salones disponibles...');
    const resultados = await sistema.asignarSalones();
    
    // Mostrar resultados
    Notificaciones.mostrarProgreso('Finalizando', 90, 'Generando reporte...');
    
    // Mostrar salones en la interfaz
    mostrarSalonesEnInterfaz(sistema.salones);
    
    // Mostrar estadísticas
    mostrarEstadisticas(resultados.estadisticas);
    
    // Mostrar asignaciones
    mostrarAsignaciones(resultados.asignaciones);
    
    // Mostrar errores si los hay
    if (resultados.errores.length > 0) {
      mostrarErrores(resultados.errores);
    }
    
    // Completar progreso
    Notificaciones.mostrarProgreso('Completado', 100, 'Proceso finalizado');
    Notificaciones.success(`Proceso completado: ${resultados.estadisticas.asignadas} asignaciones exitosas`);
    
  } catch (error) {
    console.error('Error en el proceso principal:', error);
    Notificaciones.error(`Error en el proceso: ${error.message}`);
    Notificaciones.ocultarProgreso();
  }
}

/**
 * Muestra los salones en la interfaz
 */
function mostrarSalonesEnInterfaz(salones) {
  const contenedor = document.getElementById('contenedor-salones');
  if (!contenedor) return;

  // Agrupar por edificio
  const edificios = {};
  salones.forEach(salon => {
    if (!edificios[salon.edificio]) {
      edificios[salon.edificio] = [];
    }
    edificios[salon.edificio].push(salon);
  });

  // Generar HTML
  let html = '<div class="edificios-grid">';

  Object.entries(edificios).forEach(([edificio, salonesEdificio]) => {
    html += `
      <div class="edificio-card">
        <h3>Edificio ${edificio}</h3>
        <div class="salones-grid">
    `;

    salonesEdificio.forEach(salon => {
      const estado = salon.disponible ? 'disponible' : 'ocupado';
      const esPrioritario = salon.piso === 1 ? 'prioritario' : '';
      html += `
        <div class="salon-card ${estado} ${esPrioritario}" onclick="mostrarDetalleSalon('${salon.nombre}')">
          <div class="salon-nombre">${salon.nombre}</div>
          <div class="salon-info">
            <span class="salon-piso">Piso ${salon.piso}</span>
            <span class="salon-capacidad">Cap: ${salon.capacidad}</span>
          </div>
          <div class="salon-estado">${salon.getDisponibilidad()}</div>
        </div>
      `;
    });

    html += '</div></div>';
  });

  html += '</div>';
  contenedor.innerHTML = html;

  // Agregar estilos si no existen
  agregarEstilosSalones();
}

/**
 * Muestra estadísticas de asignación
 */
function mostrarEstadisticas(estadisticas) {
  const contenedor = document.getElementById('estadisticas-container');
  if (!contenedor) return;

  let html = '<div class="estadisticas-grid">';
  html += `
    <div class="estadistica-card">
      <div class="estadistica-valor">${estadisticas.totalClases}</div>
      <div class="estadistica-etiqueta">Total Clases</div>
    </div>
    <div class="estadistica-card">
      <div class="estadistica-valor">${estadisticas.asignadas}</div>
      <div class="estadistica-etiqueta">Asignadas</div>
    </div>
    <div class="estadistica-card">
      <div class="estadistica-valor">${estadisticas.conErrores}</div>
      <div class="estadistica-etiqueta">Con Errores</div>
    </div>
    <div class="estadistica-card">
      <div class="estadistica-valor">${estadisticas.porcentajeExito}%</div>
      <div class="estadistica-etiqueta">Éxito</div>
    </div>
  `;

  // Agregar estadísticas de grupos prioritarios si existen
  if (estadisticas.prioritariasAsignadas !== undefined) {
    html += `
      <div class="estadistica-card">
        <div class="estadistica-valor">${estadisticas.prioritariasAsignadas}</div>
        <div class="estadistica-etiqueta">Prioritarias</div>
      </div>
      <div class="estadistica-card">
        <div class="estadistica-valor">${estadisticas.noPrioritariasAsignadas}</div>
        <div class="estadistica-etiqueta">No Prioritarias</div>
      </div>
    `;
  }

  html += '</div>';
  contenedor.innerHTML = html;
}

/**
 * Muestra las asignaciones realizadas
 */
function mostrarAsignaciones(asignaciones) {
  const contenedor = document.getElementById('asignaciones-container');
  if (!contenedor) return;

  let html = '<table class="asignaciones-table"><thead><tr>';
  html += '<th>Grupo</th><th>Materia</th><th>Salón</th><th>Edificio</th><th>Piso</th><th>Horario</th><th>Día</th><th>Prioridad</th>';
  html += '</tr></thead><tbody>';

  asignaciones.forEach(asignacion => {
    const prioridad = asignacion.prioritario ? '⭐ Prioritario' : 'Normal';
    html += `
      <tr>
        <td>${asignacion.grupo}</td>
        <td>${asignacion.materia}</td>
        <td>${asignacion.salon}</td>
        <td>${asignacion.edificio}</td>
        <td>${asignacion.piso}</td>
        <td>${asignacion.horario}</td>
        <td>${asignacion.dia}</td>
        <td>${prioridad}</td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  contenedor.innerHTML = html;
}

/**
 * Muestra errores de asignación
 */
function mostrarErrores(errores) {
  const contenedor = document.getElementById('errores-container');
  if (!contenedor) return;
  
  let html = '<div class="errores-alerta">Se encontraron errores en la asignación:</div>';
  html += '<ul class="errores-lista">';
  
  errores.forEach(error => {
    html += `<li>${error.materia} (${error.grupo}): ${error.error}</li>`;
  });
  
  html += '</ul>';
  contenedor.innerHTML = html;
}

/**
 * Muestra detalle de un salón
 */
function mostrarDetalleSalon(nombreSalon) {
  // Implementación para mostrar detalles del salón
  console.log('Mostrar detalles de:', nombreSalon);
}

/**
 * Agrega estilos CSS para los salones
 */
function agregarEstilosSalones() {
  if (document.getElementById('estilos-salones')) return;
  
  const estilos = document.createElement('style');
  estilos.id = 'estilos-salones';
  estilos.textContent = `
    .edificios-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    
    .edificio-card {
      background: white;
      border-radius: 12px;
      padding: 15px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      border: 1px solid #e0e0e0;
    }
    
    .edificio-card h3 {
      color: #1976d2;
      margin-top: 0;
      font-size: 18px;
      border-bottom: 2px solid #e0e0e0;
      padding-bottom: 10px;
    }
    
    .salones-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 10px;
      margin-top: 15px;
    }
    
    .salon-card {
      background: white;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 10px;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 12px;
    }
    
    .salon-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
    
    .salon-card.disponible {
      border-color: #4CAF50;
      background: #E8F5E9;
    }

    .salon-card.ocupado {
      border-color: #FF9800;
      background: #FFF3E0;
    }

    .salon-card.prioritario {
      border-color: #FFD700;
      background: rgba(255, 215, 0, 0.1);
      box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
      position: relative;
    }

    .salon-card.prioritario::after {
      content: '⭐';
      position: absolute;
      top: 5px;
      right: 5px;
      font-size: 12px;
      color: #FFD700;
      background: rgba(0, 0, 0, 0.5);
      border-radius: 50%;
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .salon-nombre {
      font-weight: bold;
      color: #333;
      margin-bottom: 5px;
      font-size: 14px;
    }
    
    .salon-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 5px;
      color: #666;
    }
    
    .salon-estado {
      font-size: 10px;
      text-align: center;
      padding: 3px;
      border-radius: 4px;
      background: #f5f5f5;
    }
    
    .estadisticas-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin: 20px 0;
    }
    
    .estadistica-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 15px;
      border-radius: 8px;
      text-align: center;
    }
    
    .estadistica-valor {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 5px;
    }
    
    .estadistica-etiqueta {
      font-size: 12px;
      opacity: 0.9;
    }
    
    .asignaciones-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    
    .asignaciones-table th,
    .asignaciones-table td {
      padding: 10px;
      border: 1px solid #e0e0e0;
      text-align: left;
      font-size: 12px;
    }
    
    .asignaciones-table th {
      background: #f8f9fa;
      font-weight: 600;
      color: #333;
    }
    
    .asignaciones-table tr:hover {
      background: #f5f5f5;
    }
    
    .errores-alerta {
      background: #FFEBEE;
      color: #C62828;
      padding: 12px;
      border-radius: 8px;
      margin: 20px 0;
      font-weight: 500;
    }
    
    .errores-lista {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    
    .errores-lista li {
      background: white;
      padding: 10px;
      margin: 5px 0;
      border-left: 4px solid #EF5350;
      border-radius: 4px;
      color: #666;
    }
  `;
  
  document.head.appendChild(estilos);
}

// ============================================
// FUNCIONES PARA SELECCIÓN DE GRUPOS PRIORITARIOS
// ============================================

/**
 * Abre el modal para seleccionar grupos prioritarios
 */
function abrirModalGruposPrioritarios() {
  const modal = document.getElementById('modal-grupo-prioritario');
  if (modal) {
    modal.style.display = 'block';
    cargarListaGrupos();
    cargarGruposGuardados();
  }
}

/**
 * Cierra el modal de grupos prioritarios
 */
function cerrarModalGruposPrioritarios() {
  const modal = document.getElementById('modal-grupo-prioritario');
  if (modal) {
    modal.style.display = 'none';
  }
}

/**
 * Carga la lista de grupos disponibles
 */
function cargarListaGrupos() {
  // Obtener grupos únicos de las clases cargadas
  const grupos = obtenerGruposUnicos();
  
  const container = document.getElementById('grupos-prioritarios-container');
  if (!container) return;
  
  container.innerHTML = '';
  
  grupos.forEach(grupo => {
    const grupoElement = document.createElement('div');
    grupoElement.className = 'grupo-item';
    grupoElement.textContent = grupo;
    grupoElement.onclick = () => toggleSeleccionGrupo(grupo);
    container.appendChild(grupoElement);
  });
}

/**
 * Obtiene grupos únicos de las clases cargadas
 */
function obtenerGruposUnicos() {
  // Si hay clases cargadas, obtener grupos de ellas
  if (window.sistemaAsignacion && window.sistemaAsignacion.clases) {
    const gruposSet = new Set();
    window.sistemaAsignacion.clases.forEach(clase => {
      gruposSet.add(clase.grupo.nombre);
    });
    return Array.from(gruposSet);
  }
  
  // Si no hay clases cargadas, usar lista predeterminada
  return [
    '231', '232', '233', '234',
    '241', '242', '243', '244', '245',
    '251', '252', '253', '255',
    '261', '262', '263', '264',
    '271', '272', '273', '274',
    '281', '282', '283',
    '431', '432', '433', '434', '435',
    '441', '442', '443', '444',
    '451', '452', '453', '454', '455',
    '461', '462', '463',
    '472', '473', '474',
    '481', '482',
    '531', '532', '533', '534', '535', '536',
    '541', '542', '543', '544', '545',
    '551', '552', '553', '554', '555',
    '561', '562', '563', '564', '565',
    '571', '572', '573', '574', '575', '576',
    '581', '582', '583', '584',
    '601', '602', '603', '604', '605', '606', '607', '608', '609', '610',
    '611', '612', '613', '614', '615', '616', '617', '618', '619', '620',
    '621', '622', '623', '624', '625', '626', '627', '628', '629', '630',
    '632', '633', '634', '635', '636',
    '931', '932',
    '941',
    '951', '952',
    '961', '962',
    '971', '972',
    '981', '982',
    'VIR'
  ];
}

/**
 * Alterna la selección de un grupo
 */
function toggleSeleccionGrupo(grupo) {
  const elementos = document.querySelectorAll('.grupo-item');
  elementos.forEach(element => {
    if (element.textContent === grupo) {
      element.classList.toggle('selected');
    }
  });
}

/**
 * Carga los grupos guardados en el modal
 */
function cargarGruposGuardados() {
  const gruposGuardados = JSON.parse(localStorage.getItem('gruposPrioritarios')) || [];
  const container = document.getElementById('grupos-guardados-list');
  
  if (!container) return;
  
  container.innerHTML = '';
  
  if (gruposGuardados.length > 0) {
    const section = document.getElementById('grupos-guardados-section');
    if (section) {
      section.style.display = 'block';
    }
    
    gruposGuardados.forEach(grupo => {
      const grupoElement = document.createElement('div');
      grupoElement.className = 'grupo-guardado';
      grupoElement.innerHTML = `
        ${grupo}
        <span class="remove-btn" onclick="removerGrupoGuardado('${grupo}')">×</span>
      `;
      container.appendChild(grupoElement);
    });
    
    // Marcar grupos seleccionados
    const grupoItems = document.querySelectorAll('.grupo-item');
    grupoItems.forEach(item => {
      if (gruposGuardados.includes(item.textContent)) {
        item.classList.add('selected');
      }
    });
  }
}

/**
 * Remueve un grupo de la lista de guardados
 */
function removerGrupoGuardado(grupo) {
  const gruposGuardados = JSON.parse(localStorage.getItem('gruposPrioritarios')) || [];
  const nuevosGrupos = gruposGuardados.filter(g => g !== grupo);
  localStorage.setItem('gruposPrioritarios', JSON.stringify(nuevosGrupos));
  cargarGruposGuardados();
}

/**
 * Guarda los grupos seleccionados como prioritarios
 */
function guardarGruposPrioritarios() {
  const grupoItems = document.querySelectorAll('.grupo-item.selected');
  const gruposSeleccionados = Array.from(grupoItems).map(item => item.textContent);
  
  // Guardar en localStorage
  localStorage.setItem('gruposPrioritarios', JSON.stringify(gruposSeleccionados));
  
  // Actualizar configuración
  CONFIG.prioridades.gruposPrioritarios = gruposSeleccionados;
  
  // Mostrar notificación
  Notificaciones.success(`Grupos prioritarios guardados: ${gruposSeleccionados.length} grupos`);
  
  // Cerrar modal
  cerrarModalGruposPrioritarios();
  
  // Si hay un sistema de asignación cargado, reasignar con los nuevos grupos prioritarios
  if (window.sistemaAsignacion) {
    reasignarConGruposPrioritarios(gruposSeleccionados);
  }
}

/**
 * Reasigna salones con los nuevos grupos prioritarios
 */
async function reasignarConGruposPrioritarios(gruposPrioritarios) {
  try {
    Notificaciones.mostrarProgreso('Reasignando salones', 0, 'Aplicando grupos prioritarios...');
    
    // Actualizar grupos prioritarios en la configuración
    CONFIG.prioridades.gruposPrioritarios = gruposPrioritarios;
    
    // Crear nuevo sistema de asignación
    const sistema = new SistemaAsignacion();
    
    // Procesar datos nuevamente (si hay datos)
    if (window.sistemaAsignacion && window.sistemaAsignacion.clases.length > 0) {
      // Copiar clases del sistema anterior
      sistema.clases = window.sistemaAsignacion.clases.map(clase => {
        return new Clase(
          clase.id,
          clase.materia,
          clase.grupo,
          clase.horario,
          clase.modalidad
        );
      });
      
      // Asignar salones con los nuevos grupos prioritarios
      const resultados = await sistema.asignarSalones();
      
      // Mostrar resultados
      mostrarSalonesEnInterfaz(sistema.salones);
      mostrarAsignaciones(resultados.asignaciones);
      
      Notificaciones.mostrarProgreso('Reasignación completada', 100, 'Proceso finalizado');
      Notificaciones.success('Salones reasignados con grupos prioritarios actualizados');
      
      // Actualizar referencia global
      window.sistemaAsignacion = sistema;
    }
    
  } catch (error) {
    console.error('Error en reasignación:', error);
    Notificaciones.error(`Error en reasignación: ${error.message}`);
  }
}

/**
 * Filtra grupos según el término de búsqueda
 */
function filtrarGrupos() {
  const searchTerm = document.getElementById('buscador-grupos').value.toLowerCase();
  const grupoItems = document.querySelectorAll('.grupo-item');
  
  grupoItems.forEach(item => {
    const grupoText = item.textContent.toLowerCase();
    if (grupoText.includes(searchTerm)) {
      item.style.display = 'block';
    } else {
      item.style.display = 'none';
    }
  });
}

// ============================================
// FUNCIONES PARA MANEJO DE ARCHIVOS
// ============================================

/**
 * Configura el área de arrastre de archivos
 */
function configurarAreaArrastre() {
  const dropArea = document.getElementById('file-drop-area');
  const fileInput = document.getElementById('input-archivos');
  
  if (!dropArea || !fileInput) return;
  
  // Prevenir comportamientos por defecto
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, preventDefaults, false);
  });
  
  // Resaltar área de arrastre
  ['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, highlight, false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, unhighlight, false);
  });
  
  // Manejar archivos soltados
  dropArea.addEventListener('drop', handleDrop, false);
  
  // Manejar clic en área de arrastre
  dropArea.addEventListener('click', () => fileInput.click());
  
  // Manejar cambio en input de archivos
  fileInput.addEventListener('change', handleFiles);
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

function highlight() {
  const dropArea = document.getElementById('file-drop-area');
  if (dropArea) {
    dropArea.classList.add('highlight');
  }
}

function unhighlight() {
  const dropArea = document.getElementById('file-drop-area');
  if (dropArea) {
    dropArea.classList.remove('highlight');
  }
}

function handleDrop(e) {
  const dt = e.dataTransfer;
  const files = dt.files;
  handleFiles({ target: { files } });
}

function handleFiles(e) {
  const files = e.target.files;
  const fileList = document.getElementById('file-list');
  
  if (!fileList) return;
  
  fileList.innerHTML = '';
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.innerHTML = `
      <i class="fas fa-file-csv"></i>
      <span>${file.name}</span>
      <span class="remove-file" onclick="removerArchivo(${i})">×</span>
    `;
    fileList.appendChild(fileItem);
  }
}

function removerArchivo(index) {
  const fileInput = document.getElementById('input-archivos');
  if (fileInput && fileInput.files.length > index) {
    const newFiles = Array.from(fileInput.files);
    newFiles.splice(index, 1);
    
    // Crear nuevo objeto FileList (simulado)
    const dataTransfer = new DataTransfer();
    newFiles.forEach(file => dataTransfer.items.add(file));
    fileInput.files = dataTransfer.files;
    
    // Actualizar lista de archivos
    handleFiles({ target: { files: fileInput.files } });
  }
}

// ============================================
// INICIALIZACIÓN DEL SISTEMA
// ============================================

// Inicializar notificaciones
Notificaciones.init();

// Cargar grupos prioritarios desde localStorage
function cargarGruposPrioritariosDesdeStorage() {
  const gruposGuardados = JSON.parse(localStorage.getItem('gruposPrioritarios')) || [];
  CONFIG.prioridades.gruposPrioritarios = gruposGuardados;
  console.log('Grupos prioritarios cargados:', gruposGuardados);
}

// Llamar a la función al inicializar
cargarGruposPrioritariosDesdeStorage();

// Configurar área de arrastre cuando se cargue la interfaz
document.addEventListener('DOMContentLoaded', function() {
  configurarAreaArrastre();
  
  // Configurar botón de procesar archivos
  const btnProcesar = document.getElementById('btn-procesar');
  if (btnProcesar) {
    btnProcesar.addEventListener('click', cargarArchivosYAsignar);
  }
  
  // Configurar botón de grupos prioritarios
  const btnGruposPrioritarios = document.getElementById('btn-grupos-prioritarios');
  if (btnGruposPrioritarios) {
    btnGruposPrioritarios.addEventListener('click', abrirModalGruposPrioritarios);
  }
  
  // Configurar botón de guardar grupos prioritarios
  const btnConfirmarPrioridad = document.getElementById('btn-confirmar-prioridad');
  if (btnConfirmarPrioridad) {
    btnConfirmarPrioridad.addEventListener('click', guardarGruposPrioritarios);
  }
  
  // Configurar botón de cancelar grupos prioritarios
  const btnCancelarPrioridad = document.getElementById('btn-cancelar-prioridad');
  if (btnCancelarPrioridad) {
    btnCancelarPrioridad.addEventListener('click', cerrarModalGruposPrioritarios);
  }
  
  // Configurar buscador de grupos
  const buscadorGrupos = document.getElementById('buscador-grupos');
  if (buscadorGrupos) {
    buscadorGrupos.addEventListener('input', filtrarGrupos);
  }
  
  // Configurar modal close
  const modalClose = document.querySelector('#modal-grupo-prioritario .modal-close');
  if (modalClose) {
    modalClose.addEventListener('click', cerrarModalGruposPrioritarios);
  }
});

// Exportar funciones globales para uso en la interfaz
if (typeof window !== 'undefined') {
  window.cargarArchivosYAsignar = cargarArchivosYAsignar;
  window.mostrarSalonesEnInterfaz = mostrarSalonesEnInterfaz;
  window.mostrarEstadisticas = mostrarEstadisticas;
  window.mostrarAsignaciones = mostrarAsignaciones;
  window.mostrarErrores = mostrarErrores;
  window.mostrarDetalleSalon = mostrarDetalleSalon;
  window.Notificaciones = Notificaciones;
  window.CONFIG = CONFIG;
  window.getConfig = getConfig;
  window.Salon = Salon;
  window.Horario = Horario;
  window.Grupo = Grupo;
  window.Clase = Clase;
  window.SalonSelector = SalonSelector;
  window.SistemaAsignacion = SistemaAsignacion;
  window.Validador = Validador;
  window.abrirModalGruposPrioritarios = abrirModalGruposPrioritarios;
  window.cerrarModalGruposPrioritarios = cerrarModalGruposPrioritarios;
  window.cargarListaGrupos = cargarListaGrupos;
  window.toggleSeleccionGrupo = toggleSeleccionGrupo;
  window.guardarGruposPrioritarios = guardarGruposPrioritarios;
  window.removerGrupoGuardado = removerGrupoGuardado;
  window.filtrarGrupos = filtrarGrupos;
  window.reasignarConGruposPrioritarios = reasignarConGruposPrioritarios;
}

console.log('🚀 Sistema de asignación de salones inicializado - Compatible con Apps Script');