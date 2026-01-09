/**
 * Configuración y Conexión de Módulos - Compatible con Google Apps Script
 * Archivo: app-modules.js
 * 
 * Funcionalidades:
 * - Carga y configuración de todos los módulos del sistema
 * - Inicialización centralizada del sistema
 * - Configuración de dependencias entre módulos
 * - Interfaz unificada para acceso a funcionalidades
 */

// Configuración global del sistema
const SYSTEM_CONFIG = {
  // Edificios y salones
  edificios: {
    'B': { pisos: 2, salonesPorPiso: [4, 4] },
    'D': { pisos: 4, salonesPorPiso: [6, 6, 6, 6] },
    'E': { pisos: 4, salonesPorPiso: [6, 6, 6, 5] },
    'F': { pisos: 4, salonesPorPiso: [4, 4, 4, 4] }
  },
  
  // Configuración de laboratorios
  laboratorios: {
    salones: ['B101', 'B102', 'B104', 'B105', 'B201', 'B202', 'B203', 'B204']
  },
  
  // Configuración de validación
  validacion: {
    capacidadMinima: 10,
    capacidadMaxima: 50,
    diasLaborales: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
    horasLaborales: {
      inicio: '08:00',
      fin: '18:00'
    }
  },
  
  // Configuración de logging
  logging: {
    nivel: 'info', // 'debug', 'info', 'warn', 'error'
    habilitado: true
  }
};

/**
 * Inicializa todos los módulos del sistema
 */
function inicializarSistema() {
  try {
    console.log('🚀 Inicializando Sistema de Asignación de Salones...');
    
    // Verificar que los módulos estén disponibles
    verificarModulosDisponibles();
    
    // Configurar logger global
    configurarLoggerGlobal();
    
    // Inicializar configuraciones
    inicializarConfiguraciones();
    
    console.log('✅ Sistema inicializado correctamente');
    return true;
    
  } catch (error) {
    console.error('❌ Error inicializando sistema:', error);
    return false;
  }
}

/**
 * Verifica que todos los módulos requeridos estén disponibles
 */
function verificarModulosDisponibles() {
  const modulosRequeridos = [
    'procesarArchivoCSV',
    'procesarHorariosCSV', 
    'SalonSelector',
    'Salon',
    'Horario',
    'Grupo',
    'Clase',
    'SistemaAsignacion',
    'AsignadorAutomatico',
    'AssignmentOptimizer',
    'mostrarNotificacion',
    'mostrarIndicadorCarga',
    'mostrarReporte',
    'mostrarSalonesEnInterfaz',
    'validarSalonParaGrupo',
    'radixSortClases',
    'getConfig',
    'setConfig',
    'cargarArchivosYAsignar',
    'actualizarVisualizacionSalones'
  ];
  
  const modulosFaltantes = [];
  
  modulosRequeridos.forEach(modulo => {
    if (typeof window[modulo] === 'undefined') {
      modulosFaltantes.push(modulo);
    }
  });
  
  if (modulosFaltantes.length > 0) {
    throw new Error(`Módulos faltantes: ${modulosFaltantes.join(', ')}`);
  }
  
  console.log('✅ Todos los módulos están disponibles');
}

/**
 * Configura el logger global del sistema
 */
function configurarLoggerGlobal() {
  if (typeof window.logger !== 'undefined') {
    // Configurar nivel de logging
    if (SYSTEM_CONFIG.logging.habilitado) {
      window.logger.info('Logger global configurado');
    }
  }
}

/**
 * Inicializa configuraciones del sistema
 */
function inicializarConfiguraciones() {
  // Configurar selector de salones
  if (typeof window.SALON_SELECTOR_CONFIG !== 'undefined') {
    // Usar configuración personalizada si está disponible
    Object.assign(window.SALON_SELECTOR_CONFIG.validaciones, SYSTEM_CONFIG.validacion);
  }
  
  console.log('✅ Configuraciones inicializadas');
}

/**
 * Interfaz unificada para procesamiento de archivos CSV
 */
const ProcesadorArchivos = {
  /**
   * Procesa un archivo CSV
   * @param {File} archivo - Archivo a procesar
   * @returns {Promise} Resultado del procesamiento
   */
  async procesar(archivo) {
    if (typeof window.procesarArchivoCSV !== 'function') {
      throw new Error('Módulo fileprocessor no disponible');
    }
    return await window.procesarArchivoCSV(archivo);
  },
  
  /**
   * Valida estructura de CSV
   * @param {string} contenido - Contenido del CSV
   * @param {string} nombre - Nombre del archivo
   */
  validar(contenido, nombre) {
    if (typeof window.validarEstructuraCSV !== 'function') {
      throw new Error('Módulo de validación no disponible');
    }
    return window.validarEstructuraCSV(contenido, nombre);
  }
};

/**
 * Interfaz unificada para procesamiento de horarios
 */
const ProcesadorHorarios = {
  /**
   * Procesa archivos de horarios
   * @param {Array} archivosCSV - Array de contenidos CSV
   * @param {Array} nombres - Array de nombres de archivos
   * @returns {Object} Datos procesados
   */
  procesar(archivosCSV, nombres) {
    if (typeof window.procesarHorariosCSV !== 'function') {
      throw new Error('Módulo procesarhorario no disponible');
    }
    return window.procesarHorariosCSV(archivosCSV, nombres);
  },
  
  /**
   * Carga archivos desde URLs
   * @param {Array} urls - Array de URLs
   * @returns {Promise} Contenidos de archivos
   */
  async cargarDesdeURLs(urls) {
    if (typeof window.cargarArchivosCSV !== 'function') {
      throw new Error('Módulo de carga no disponible');
    }
    return await window.cargarArchivosCSV(urls);
  }
};

/**
 * Interfaz unificada para selección de salones
 */
const SelectorSalones = {
  /**
   * Crea una nueva instancia del selector
   * @param {Array} salones - Salones disponibles
   * @param {Object} config - Configuración personalizada
   * @returns {Object} Instancia del selector
   */
  crear(salones, config) {
    if (typeof window.SalonSelector !== 'function') {
      throw new Error('Módulo salonSelector no disponible');
    }
    return new window.SalonSelector(salones, config);
  },
  
  /**
   * Valida un salón para un grupo
   * @param {Object} salon - Salón a validar
   * @param {Object} grupo - Grupo a asignar
   * @returns {Object} Resultado de validación
   */
  validar(salon, grupo) {
    if (typeof window.validarSalonParaGrupo !== 'function') {
      throw new Error('Módulo de validación no disponible');
    }
    return window.validarSalonParaGrupo(salon, grupo);
  }
};

/**
 * Interfaz unificada para ordenamiento
 */
const OrdenadorClases = {
  /**
   * Ordena clases usando Radix Sort
   * @param {Array} clases - Clases a ordenar
   * @param {Array} prioritarios - Grupos prioritarios
   * @returns {Array} Clases ordenadas
   */
  radixSort(clases, prioritarios = []) {
    if (typeof window.radixSortClases !== 'function') {
      throw new Error('Módulo radixSort no disponible');
    }
    return window.radixSortClases(clases, prioritarios);
  },
  
  /**
   * Ordena con criterios personalizados
   * @param {Array} clases - Clases a ordenar
   * @param {Object} opciones - Opciones de ordenamiento
   * @returns {Array} Clases ordenadas
   */
  optimizado(clases, opciones) {
    if (typeof window.ordenarClasesOptimizado !== 'function') {
      throw new Error('Módulo de ordenamiento no disponible');
    }
    return window.ordenarClasesOptimizado(clases, opciones);
  }
};

/**
 * Interfaz unificada para validación
 */
const ValidadorDatos = {
  /**
   * Valida estructura de grupo
   * @param {Object} grupo - Grupo a validar
   * @returns {Object} Resultado de validación
   */
  validarGrupo(grupo) {
    if (typeof window.validarEstructuraGrupo !== 'function') {
      throw new Error('Módulo de validación no disponible');
    }
    return window.validarEstructuraGrupo(grupo);
  },
  
  /**
   * Valida estructura de salón
   * @param {Object} salon - Salón a validar
   * @returns {Object} Resultado de validación
   */
  validarSalon(salon) {
    if (typeof window.validarEstructuraSalon !== 'function') {
      throw new Error('Módulo de validación no disponible');
    }
    return window.validarEstructuraSalon(salon);
  },
  
  /**
   * Valida formato de hora
   * @param {string} hora - Hora a validar
   * @returns {Object} Resultado de validación
   */
  validarHora(hora) {
    if (typeof window.validarFormatoHora !== 'function') {
      throw new Error('Módulo de validación no disponible');
    }
    return window.validarFormatoHora(hora);
  }
};

/**
 * Interfaz unificada para gestión de configuración
 */
const GestorConfiguracion = {
  /**
   * Obtiene configuración por ruta
   * @param {string} path - Ruta de la configuración
   * @param {*} defaultValue - Valor por defecto
   * @returns {*} Valor de la configuración
   */
  obtener(path, defaultValue = null) {
    if (typeof window.getConfig !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.getConfig(path, defaultValue);
  },
  
  /**
   * Establece configuración por ruta
   * @param {string} path - Ruta de la configuración
   * @param {*} value - Nuevo valor
   * @returns {boolean} True si se actualizó correctamente
   */
  establecer(path, value) {
    if (typeof window.setConfig !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.setConfig(path, value);
  },
  
  /**
   * Valida que una configuración exista
   * @param {string} path - Ruta de la configuración
   * @returns {boolean} True si la configuración es válida
   */
  validar(path) {
    if (typeof window.validarConfiguracion !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.validarConfiguracion(path);
  },
  
  /**
   * Obtiene una sección completa de configuración
   * @param {string} seccion - Sección a obtener
   * @returns {Object} Configuración de la sección
   */
  obtenerSeccion(seccion) {
    if (typeof window.obtenerSeccionConfiguracion !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.obtenerSeccionConfiguracion(seccion);
  },
  
  /**
   * Resetea una sección a valores por defecto
   * @param {string} seccion - Sección a resetear
   * @returns {boolean} True si se reseteó correctamente
   */
  resetear(seccion) {
    if (typeof window.resetearConfiguracion !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.resetearConfiguracion(seccion);
  },
  
  /**
   * Exporta toda la configuración actual
   * @returns {Object} Configuración completa
   */
  exportar() {
    if (typeof window.exportarConfiguracion !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.exportarConfiguracion();
  },
  
  /**
   * Importa configuración desde objeto
   * @param {Object} nuevaConfig - Nueva configuración
   * @param {boolean} sobrescribir - Si debe sobrescribir
   * @returns {boolean} True si se importó correctamente
   */
  importar(nuevaConfig, sobrescribir = false) {
    if (typeof window.importarConfiguracion !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.importarConfiguracion(nuevaConfig, sobrescribir);
  },
  
  /**
   * Valida configuración de accesibilidad
   * @returns {Object} Resultado de validación
   */
  validarAccesibilidad() {
    if (typeof window.validarConfiguracionAccesibilidad !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.validarConfiguracionAccesibilidad();
  },
  
  /**
   * Valida configuración de capacidad
   * @returns {Object} Resultado de validación
   */
  validarCapacidad() {
    if (typeof window.validarConfiguracionCapacidad !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.validarConfiguracionCapacidad();
  },
  
  /**
   * Valida configuración de edificios
   * @returns {Object} Resultado de validación
   */
  validarEdificios() {
    if (typeof window.validarConfiguracionEdificios !== 'function') {
      throw new Error('Módulo de configuración no disponible');
    }
    return window.validarConfiguracionEdificios();
  }
};

/**
 * Interfaz unificada para gestión de salones individuales
 */
const GestorSalones = {
  /**
   * Crear nuevo salón
   * @param {string} id - ID del salón
   * @param {string} edificio - Edificio
   * @param {number} piso - Piso
   * @param {number} capacidad - Capacidad
   * @param {boolean} accesible - Si es accesible
   * @returns {Object} Instancia del salón
   */
  crear(id, edificio, piso, capacidad, accesible = false) {
    if (typeof window.Salon !== 'function') {
      throw new Error('Clase Salon no disponible');
    }
    return new window.Salon(id, edificio, piso, capacidad, accesible);
  },
  
  /**
   * Crear salón con función de utilidad
   * @param {string} id - ID del salón
   * @param {string} edificio - Edificio
   * @param {number} piso - Piso
   * @param {number} capacidad - Capacidad
   * @param {boolean} accesible - Si es accesible
   * @returns {Object} Instancia del salón
   */
  crearSalon(id, edificio, piso, capacidad, accesible = false) {
    if (typeof window.crearSalon !== 'function') {
      throw new Error('Función crearSalon no disponible');
    }
    return window.crearSalon(id, edificio, piso, capacidad, accesible);
  },
  
  /**
   * Validar instancia de salón
   * @param {Object} salon - Salón a validar
   * @returns {Object} Resultado de validación
   */
  validar(salon) {
    if (typeof window.validarSalon !== 'function') {
      throw new Error('Función validarSalon no disponible');
    }
    return window.validarSalon(salon);
  },
  
  /**
   * Crear múltiples salones desde configuración
   * @param {Array} configuraciones - Array de configuraciones de salones
   * @returns {Array} Array de salones creados
   */
  crearMultiple(configuraciones) {
    if (!Array.isArray(configuraciones)) {
      throw new Error('Configuraciones debe ser un array');
    }
    
    const salones = [];
    const errores = [];
    
    configuraciones.forEach((config, index) => {
      try {
        const salon = this.crear(
          config.id,
          config.edificio,
          config.piso,
          config.capacidad,
          config.accesible || false
        );
        salones.push(salon);
      } catch (error) {
        errores.push(`Error en configuración ${index + 1}: ${error.message}`);
      }
    });
    
    return {
      salones: salones,
      errores: errores,
      exitosos: salones.length,
      fallidos: errores.length
    };
  },
  
  /**
   * Obtener salones por edificio
   * @param {Array} salones - Array de salones
   * @param {string} edificio - Edificio a filtrar
   * @returns {Array} Salones del edificio
   */
  filtrarPorEdificio(salones, edificio) {
    if (!Array.isArray(salones)) {
      throw new Error('Salones debe ser un array');
    }
    
    return salones.filter(salon => 
      salon && salon.edificio === edificio
    );
  },
  
  /**
   * Obtener salones accesibles
   * @param {Array} salones - Array de salones
   * @returns {Array} Salones accesibles
   */
  obtenerAccesibles(salones) {
    if (!Array.isArray(salones)) {
      throw new Error('Salones debe ser un array');
    }
    
    return salones.filter(salon => 
      salon && salon.accesible === true
    );
  },
  
  /**
   * Obtener salones por capacidad mínima
   * @param {Array} salones - Array de salones
   * @param {number} capacidadMinima - Capacidad mínima requerida
   * @returns {Array} Salones que cumplen el criterio
   */
  filtrarPorCapacidad(salones, capacidadMinima) {
    if (!Array.isArray(salones)) {
      throw new Error('Salones debe ser un array');
    }
    
    if (typeof capacidadMinima !== 'number' || capacidadMinima <= 0) {
      throw new Error('Capacidad mínima debe ser un número mayor a 0');
    }
    
    return salones.filter(salon => 
      salon && salon.capacidad >= capacidadMinima
    );
  },
  
  /**
   * Obtener estadísticas generales de salones
   * @param {Array} salones - Array de salones
   * @returns {Object} Estadísticas generales
   */
  obtenerEstadisticas(salones) {
    if (!Array.isArray(salones)) {
      throw new Error('Salones debe ser un array');
    }
    
    const estadisticas = {
      total: salones.length,
      porEdificio: {},
      porPiso: {},
      accesibles: 0,
      capacidadTotal: 0,
      capacidadPromedio: 0
    };
    
    salones.forEach(salon => {
      if (!salon) return;
      
      // Por edificio
      estadisticas.porEdificio[salon.edificio] = (estadisticas.porEdificio[salon.edificio] || 0) + 1;
      
      // Por piso
      estadisticas.porPiso[salon.piso] = (estadisticas.porPiso[salon.piso] || 0) + 1;
      
      // Accesibles
      if (salon.accesible) {
        estadisticas.accesibles++;
      }
      
      // Capacidad
      estadisticas.capacidadTotal += salon.capacidad || 0;
    });
    
    // Capacidad promedio
    estadisticas.capacidadPromedio = salones.length > 0 
      ? Math.round(estadisticas.capacidadTotal / salones.length)
      : 0;
    
    return estadisticas;
  }
};

/**
 * Interfaz unificada para gestión de horarios
 */
const GestorHorarios = {
  /**
   * Crear nuevo horario
   * @param {string} horaInicio - Hora de inicio en formato "HH:MM"
   * @param {string} horaFin - Hora de fin en formato "HH:MM"
   * @returns {Object} Instancia del horario
   */
  crear(horaInicio, horaFin) {
    if (typeof window.Horario !== 'function') {
      throw new Error('Clase Horario no disponible');
    }
    return new window.Horario(horaInicio, horaFin);
  },
  
  /**
   * Crear horario con función de utilidad
   * @param {string} horaInicio - Hora de inicio
   * @param {string} horaFin - Hora de fin
   * @returns {Object} Instancia del horario
   */
  crearHorario(horaInicio, horaFin) {
    if (typeof window.crearHorario !== 'function') {
      throw new Error('Función crearHorario no disponible');
    }
    return window.crearHorario(horaInicio, horaFin);
  },
  
  /**
   * Validar instancia de horario
   * @param {Object} horario - Horario a validar
   * @returns {Object} Resultado de validación
   */
  validar(horario) {
    if (typeof window.validarHorario !== 'function') {
      throw new Error('Función validarHorario no disponible');
    }
    return window.validarHorario(horario);
  },
  
  /**
   * Crear horario desde minutos
   * @param {number} inicioMinutos - Minutos de inicio
   * @param {number} finMinutos - Minutos de fin
   * @returns {Object} Horario creado
   */
  crearDesdeMinutos(inicioMinutos, finMinutos) {
    if (typeof window.Horario !== 'function' || typeof window.Horario.crearDesdeMinutos !== 'function') {
      throw new Error('Método crearDesdeMinutos no disponible');
    }
    return window.Horario.crearDesdeMinutos(inicioMinutos, finMinutos);
  },
  
  /**
   * Ordenar array de horarios
   * @param {Array} horarios - Array de horarios
   * @returns {Array} Horarios ordenados
   */
  ordenar(horarios) {
    if (typeof window.Horario !== 'function' || typeof window.Horario.ordenar !== 'function') {
      throw new Error('Método ordenar no disponible');
    }
    return window.Horario.ordenar(horarios);
  },
  
  /**
   * Encontrar conflictos en array de horarios
   * @param {Array} horarios - Array de horarios
   * @returns {Array} Conflictos encontrados
   */
  encontrarConflictos(horarios) {
    if (typeof window.Horario !== 'function' || typeof window.Horario.encontrarConflictos !== 'function') {
      throw new Error('Método encontrarConflictos no disponible');
    }
    return window.Horario.encontrarConflictos(horarios);
  },
  
  /**
   * Crear múltiples horarios desde configuraciones
   * @param {Array} configuraciones - Array de configuraciones {inicio, fin}
   * @returns {Object} Resultado con horarios creados y errores
   */
  crearMultiple(configuraciones) {
    if (!Array.isArray(configuraciones)) {
      throw new Error('Configuraciones debe ser un array');
    }
    
    const horarios = [];
    const errores = [];
    
    configuraciones.forEach((config, index) => {
      try {
        if (!config.inicio || !config.fin) {
          throw new Error(`Configuración ${index + 1}: inicio y fin son requeridos`);
        }
        
        const horario = this.crear(config.inicio, config.fin);
        horarios.push(horario);
      } catch (error) {
        errores.push(`Error en configuración ${index + 1}: ${error.message}`);
      }
    });
    
    return {
      horarios: horarios,
      errores: errores,
      exitosos: horarios.length,
      fallidos: errores.length
    };
  },
  
  /**
   * Filtrar horarios por duración mínima
   * @param {Array} horarios - Array de horarios
   * @param {number} duracionMinima - Duración mínima en minutos
   * @returns {Array} Horarios que cumplen el criterio
   */
  filtrarPorDuracion(horarios, duracionMinima) {
    if (!Array.isArray(horarios)) {
      throw new Error('Horarios debe ser un array');
    }
    
    if (typeof duracionMinima !== 'number' || duracionMinima <= 0) {
      throw new Error('Duración mínima debe ser un número mayor a 0');
    }
    
    return horarios.filter(horario => {
      const duracion = horario.duracionMinutos || horario.calcularDuracion();
      return duracion >= duracionMinima;
    });
  },
  
  /**
   * Filtrar horarios que se superponen con un horario dado
   * @param {Array} horarios - Array de horarios
   * @param {Object} horarioReferencia - Horario de referencia
   * @returns {Array} Horarios que se superponen
   */
  filtrarSuperpuestos(horarios, horarioReferencia) {
    if (!Array.isArray(horarios)) {
      throw new Error('Horarios debe ser un array');
    }
    
    if (!horarioReferencia || !horarioReferencia.seSuperpone) {
      throw new Error('Horario de referencia inválido');
    }
    
    return horarios.filter(horario => horario.seSuperpone(horarioReferencia));
  },
  
  /**
   * Obtener estadísticas de horarios
   * @param {Array} horarios - Array de horarios
   * @returns {Object} Estadísticas generales
   */
  obtenerEstadisticas(horarios) {
    if (!Array.isArray(horarios)) {
      throw new Error('Horarios debe ser un array');
    }
    
    const estadisticas = {
      total: horarios.length,
      duracionTotal: 0,
      duracionPromedio: 0,
      duracionMinima: Infinity,
      duracionMaxima: 0,
      conflictos: 0,
      conflictosDetalle: []
    };
    
    if (horarios.length === 0) {
      return estadisticas;
    }
    
    // Calcular estadísticas básicas
    horarios.forEach(horario => {
      const duracion = horario.duracionMinutos || horario.calcularDuracion();
      
      estadisticas.duracionTotal += duracion;
      estadisticas.duracionMinima = Math.min(estadisticas.duracionMinima, duracion);
      estadisticas.duracionMaxima = Math.max(estadisticas.duracionMaxima, duracion);
    });
    
    estadisticas.duracionPromedio = Math.round(estadisticas.duracionTotal / horarios.length);
    
    // Encontrar conflictos
    const conflictos = this.encontrarConflictos(horarios);
    estadisticas.conflictos = conflictos.length;
    estadisticas.conflictosDetalle = conflictos;
    
    return estadisticas;
  }
};

/**
 * Interfaz unificada para optimización post-asignación
 */
const OptimizadorAsignacion = {
  /**
   * Crear nueva instancia del optimizador
   * @param {Object} sistema - Sistema de asignación
   * @returns {Object} Nueva instancia del optimizador
   */
  crear(sistema) {
    if (typeof window.AssignmentOptimizer !== 'function') {
      throw new Error('Clase AssignmentOptimizer no disponible');
    }
    return new window.AssignmentOptimizer(sistema);
  },
  
  /**
   * Crear optimizador con función de utilidad
   * @param {Object} sistema - Sistema de asignación
   * @returns {Object} Nueva instancia del optimizador
   */
  crearOptimizador(sistema) {
    if (typeof window.crearAssignmentOptimizer !== 'function') {
      throw new Error('Función crearAssignmentOptimizer no disponible');
    }
    return window.crearAssignmentOptimizer(sistema);
  },
  
  /**
   * Validar instancia del optimizador
   * @param {Object} optimizador - Optimizador a validar
   * @returns {Object} Resultado de validación
   */
  validar(optimizador) {
    if (typeof window.validarAssignmentOptimizer !== 'function') {
      throw new Error('Función validarAssignmentOptimizer no disponible');
    }
    return window.validarAssignmentOptimizer(optimizador);
  },
  
  /**
   * Ejecutar optimización completa
   * @param {Object} sistema - Sistema de asignación
   * @returns {Object} Resultado de la optimización
   */
  ejecutar(sistema) {
    if (typeof window.ejecutarOptimizacionCompleta !== 'function') {
      throw new Error('Función ejecutarOptimizacionCompleta no disponible');
    }
    return window.ejecutarOptimizacionCompleta(sistema);
  },
  
  /**
   * Optimizar asignaciones
   * @param {Object} optimizador - Optimizador
   * @returns {number} Número de mejoras realizadas
   */
  optimizar(optimizador) {
    if (!optimizador || typeof optimizador.optimize !== 'function') {
      throw new Error('Optimizador inválido o sin método optimize');
    }
    return optimizador.optimize();
  },
  
  /**
   * Reasignar grupos sin salón
   * @param {Object} optimizador - Optimizador
   * @returns {number} Número de grupos reasignados
   */
  reasignarGrupos(optimizador) {
    if (!optimizador || typeof optimizador.reasignarGruposSinSalon !== 'function') {
      throw new Error('Optimizador inválido o sin método reasignarGruposSinSalon');
    }
    return optimizador.reasignarGruposSinSalon();
  },
  
  /**
   * Optimizar capacidad
   * @param {Object} optimizador - Optimizador
   * @returns {number} Número de grupos optimizados
   */
  optimizarCapacidad(optimizador) {
    if (!optimizador || typeof optimizador.optimizarCapacidad !== 'function') {
      throw new Error('Optimizador inválido o sin método optimizarCapacidad');
    }
    return optimizador.optimizarCapacidad();
  },
  
  /**
   * Consolidar asignaciones
   * @param {Object} optimizador - Optimizador
   * @returns {number} Número de asignaciones consolidadas
   */
  consolidar(optimizador) {
    if (!optimizador || typeof optimizador.consolidarAsignaciones !== 'function') {
      throw new Error('Optimizador inválido o sin método consolidarAsignaciones');
    }
    return optimizador.consolidarAsignaciones();
  },
  
  /**
   * Encontrar slot disponible para grupo
   * @param {Object} optimizador - Optimizador
   * @param {Object} grupo - Grupo a evaluar
   * @returns {Object} Salón disponible
   */
  encontrarSlot(optimizador, grupo) {
    if (!optimizador || typeof optimizador.encontrarSlotDisponibleParaGrupo !== 'function') {
      throw new Error('Optimizador inválido o sin método encontrarSlotDisponibleParaGrupo');
    }
    return optimizador.encontrarSlotDisponibleParaGrupo(grupo);
  },
  
  /**
   * Encontrar mejor ajuste de capacidad
   * @param {Object} optimizador - Optimizador
   * @param {Object} grupo - Grupo a evaluar
   * @param {Object} salonActual - Salón actual
   * @returns {Object} Salón con mejor ajuste
   */
  encontrarMejorAjuste(optimizador, grupo, salonActual) {
    if (!optimizador || typeof optimizador.encontrarSalonMejorAjuste !== 'function') {
      throw new Error('Optimizador inválido o sin método encontrarSalonMejorAjuste');
    }
    return optimizador.encontrarSalonMejorAjuste(grupo, salonActual);
  },
  
  /**
   * Asignar grupo a salón
   * @param {Object} optimizador - Optimizador
   * @param {Object} grupo - Grupo a asignar
   * @param {Object} salon - Salón de destino
   */
  asignarGrupo(optimizador, grupo, salon) {
    if (!optimizador || typeof optimizador.asignarGrupoASalon !== 'function') {
      throw new Error('Optimizador inválido o sin método asignarGrupoASalon');
    }
    return optimizador.asignarGrupoASalon(grupo, salon);
  },
  
  /**
   * Intercambiar asignaciones entre salones
   * @param {Object} optimizador - Optimizador
   * @param {Object} salon1 - Primer salón
   * @param {Object} salon2 - Segundo salón
   */
  intercambiarAsignaciones(optimizador, salon1, salon2) {
    if (!optimizador || typeof optimizador.intercambiarAsignaciones !== 'function') {
      throw new Error('Optimizador inválido o sin método intercambiarAsignaciones');
    }
    return optimizador.intercambiarAsignaciones(salon1, salon2);
  },
  
  /**
   * Obtener estadísticas del optimizador
   * @param {Object} optimizador - Optimizador
   * @returns {Object} Estadísticas del optimizador
   */
  obtenerEstadisticas(optimizador) {
    if (!optimizador || typeof optimizador.obtenerEstadisticas !== 'function') {
      throw new Error('Optimizador inválido o sin método obtenerEstadisticas');
    }
    return optimizador.obtenerEstadisticas();
  }
};

/**
 * Interfaz unificada para reportes y visualización
 */
const GestorReportes = {
  /**
   * Mostrar reporte completo
   * @param {Object} reporte - Datos del reporte
   * @returns {boolean} True si se mostró correctamente
   */
  mostrar(reporte) {
    if (typeof window.mostrarReporte !== 'function') {
      throw new Error('Función mostrarReporte no disponible');
    }
    return window.mostrarReporte(reporte);
  },
  
  /**
   * Limpiar reporte actual
   * @returns {boolean} True si se limpió correctamente
   */
  limpiar() {
    if (typeof window.limpiarReporte !== 'function') {
      throw new Error('Función limpiarReporte no disponible');
    }
    return window.limpiarReporte();
  },
  
  /**
   * Obtener estado actual del reporte
   * @returns {Object} Estado del reporte
   */
  obtenerEstado() {
    if (typeof window.obtenerEstadoReporte !== 'function') {
      throw new Error('Función obtenerEstadoReporte no disponible');
    }
    return window.obtenerEstadoReporte();
  },
  
  /**
   * Configurar estilos de reportes
   * @returns {boolean} True si se configuraron correctamente
   */
  configurarEstilos() {
    if (typeof window.configurarEstilosReportes !== 'function') {
      throw new Error('Función configurarEstilosReportes no disponible');
    }
    return window.configurarEstilosReportes();
  },
  
  /**
   * Inicializar módulo de reportes
   * @returns {boolean} True si se inicializó correctamente
   */
  inicializar() {
    if (typeof window.inicializarReportes !== 'function') {
      throw new Error('Función inicializarReportes no disponible');
    }
    return window.inicializarReportes();
  },
  
  /**
   * Validar módulo de reportes
   * @returns {Object} Resultado de la validación
   */
  validar() {
    if (typeof window.validarModuloReportes !== 'function') {
      throw new Error('Función validarModuloReportes no disponible');
    }
    return window.validarModuloReportes();
  },
  
  /**
   * Mostrar reporte con datos del sistema
   * @param {Object} sistema - Sistema de asignación
   * @param {Map} gruposDivididos - Información de grupos divididos
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarReporteSistema(sistema, gruposDivididos = null) {
    try {
      if (!sistema || typeof sistema.generarReporte !== 'function') {
        throw new Error('Sistema inválido o sin método generarReporte');
      }
      
      const reporte = sistema.generarReporte(gruposDivididos);
      return this.mostrar(reporte);
      
    } catch (error) {
      console.error('Error mostrando reporte del sistema:', error);
      return false;
    }
  },
  
  /**
   * Mostrar reporte rápido con estadísticas básicas
   * @param {Object} sistema - Sistema de asignación
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarEstadisticasRapidas(sistema) {
    try {
      if (!sistema || typeof sistema.obtenerEstadisticas !== 'function') {
        throw new Error('Sistema inválido o sin método obtenerEstadisticas');
      }
      
      const estadisticas = sistema.obtenerEstadisticas();
      
      const reporte = {
        resumen: {
          totalClases: estadisticas.clases?.total || 0,
          asignadas: sistema.asignaciones?.length || 0,
          errores: sistema.errores?.length || 0,
          clasesPresenciales: estadisticas.clases?.presenciales || 0,
          clasesVirtuales: estadisticas.clases?.virtuales || 0,
          clasesLaboratorio: estadisticas.clases?.laboratorio || 0
        },
        detalleAsignacionesBloques: [],
        detalleLaboratorio: [],
        detalleVirtuales: [],
        detalleErrores: sistema.errores?.map(e => ({
          clase: e.clase?.nombreAsignatura || 'Desconocida',
          grupo: e.clase?.grupoId || 'Desconocido',
          error: e.mensaje
        })) || [],
        detalleGruposDivididos: []
      };
      
      return this.mostrar(reporte);
      
    } catch (error) {
      console.error('Error mostrando estadísticas rápidas:', error);
      return false;
    }
  }
};

/**
 * Interfaz unificada para notificaciones y carga
 */
const GestorNotificaciones = {
  /**
   * Mostrar notificación general
   * @param {string} mensaje - Mensaje a mostrar
   * @param {string} tipo - Tipo de notificación
   * @param {number} duracion - Duración en milisegundos
   * @returns {boolean} True si se mostró correctamente
   */
  mostrar(mensaje, tipo = 'info', duracion = 5000) {
    if (typeof window.mostrarNotificacion !== 'function') {
      throw new Error('Función mostrarNotificacion no disponible');
    }
    return window.mostrarNotificacion(mensaje, tipo, duracion);
  },
  
  /**
   * Mostrar notificación de éxito
   * @param {string} mensaje - Mensaje de éxito
   * @param {number} duracion - Duración en milisegundos
   * @returns {boolean} True si se mostró correctamente
   */
  exito(mensaje, duracion = 5000) {
    if (typeof window.mostrarNotificacionExito !== 'function') {
      throw new Error('Función mostrarNotificacionExito no disponible');
    }
    return window.mostrarNotificacionExito(mensaje, duracion);
  },
  
  /**
   * Mostrar notificación de error
   * @param {string} mensaje - Mensaje de error
   * @param {number} duracion - Duración en milisegundos
   * @returns {boolean} True si se mostró correctamente
   */
  error(mensaje, duracion = 8000) {
    if (typeof window.mostrarNotificacionError !== 'function') {
      throw new Error('Función mostrarNotificacionError no disponible');
    }
    return window.mostrarNotificacionError(mensaje, duracion);
  },
  
  /**
   * Mostrar notificación de advertencia
   * @param {string} mensaje - Mensaje de advertencia
   * @param {number} duracion - Duración en milisegundos
   * @returns {boolean} True si se mostró correctamente
   */
  advertencia(mensaje, duracion = 6000) {
    if (typeof window.mostrarNotificacionAdvertencia !== 'function') {
      throw new Error('Función mostrarNotificacionAdvertencia no disponible');
    }
    return window.mostrarNotificacionAdvertencia(mensaje, duracion);
  },
  
  /**
   * Mostrar notificación de información
   * @param {string} mensaje - Mensaje informativo
   * @param {number} duracion - Duración en milisegundos
   * @returns {boolean} True si se mostró correctamente
   */
  info(mensaje, duracion = 4000) {
    if (typeof window.mostrarNotificacionInfo !== 'function') {
      throw new Error('Función mostrarNotificacionInfo no disponible');
    }
    return window.mostrarNotificacionInfo(mensaje, duracion);
  },
  
  /**
   * Mostrar u ocultar indicador de carga
   * @param {boolean} mostrar - Si mostrar el indicador
   * @param {string} mensaje - Mensaje opcional
   * @returns {boolean} True si se ejecutó correctamente
   */
  indicadorCarga(mostrar, mensaje = 'Cargando...') {
    if (typeof window.mostrarIndicadorCarga !== 'function') {
      throw new Error('Función mostrarIndicadorCarga no disponible');
    }
    return window.mostrarIndicadorCarga(mostrar, mensaje);
  },
  
  /**
   * Limpiar todas las notificaciones
   * @returns {boolean} True si se limpiaron correctamente
   */
  limpiar() {
    if (typeof window.limpiarNotificaciones !== 'function') {
      throw new Error('Función limpiarNotificaciones no disponible');
    }
    return window.limpiarNotificaciones();
  },
  
  /**
   * Obtener estado actual de notificaciones
   * @returns {Object} Estado de las notificaciones
   */
  obtenerEstado() {
    if (typeof window.obtenerEstadoNotificaciones !== 'function') {
      throw new Error('Función obtenerEstadoNotificaciones no disponible');
    }
    return window.obtenerEstadoNotificaciones();
  },
  
  /**
   * Configurar estilos de notificaciones
   * @returns {boolean} True si se configuraron correctamente
   */
  configurarEstilos() {
    if (typeof window.configurarEstilosNotificaciones !== 'function') {
      throw new Error('Función configurarEstilosNotificaciones no disponible');
    }
    return window.configurarEstilosNotificaciones();
  },
  
  /**
   * Inicializar módulo de notificaciones
   * @returns {boolean} True si se inicializó correctamente
   */
  inicializar() {
    if (typeof window.inicializarNotificaciones !== 'function') {
      throw new Error('Función inicializarNotificaciones no disponible');
    }
    return window.inicializarNotificaciones();
  },
  
  /**
   * Validar módulo de notificaciones
   * @returns {Object} Resultado de la validación
   */
  validar() {
    if (typeof window.validarModuloNotificaciones !== 'function') {
      throw new Error('Función validarModuloNotificaciones no disponible');
    }
    return window.validarModuloNotificaciones();
  },
  
  /**
   * Mostrar notificación de progreso
   * @param {string} mensaje - Mensaje de progreso
   * @param {number} progreso - Porcentaje de progreso (0-100)
   * @returns {boolean} True si se mostró correctamente
   */
  progreso(mensaje, progreso) {
    try {
      // Limpiar notificaciones anteriores de progreso
      const notificacionesProgreso = document.querySelectorAll('.notificacion-progreso');
      notificacionesProgreso.forEach(notif => notif.remove());
      
      // Mostrar nueva notificación de progreso
      const mensajeCompleto = `${mensaje} (${Math.round(progreso)}%)`;
      return this.mostrar(mensajeCompleto, 'info', 0); // Sin auto-eliminación
      
    } catch (error) {
      console.error('Error mostrando progreso:', error);
      return false;
    }
  },
  
  /**
   * Mostrar notificación temporal (que se actualiza)
   * @param {string} mensaje - Mensaje base
   * @param {string} sufijo - Sufijo a agregar/actualizar
   * @returns {Function} Función para actualizar la notificación
   */
  temporal(mensaje, sufijo = '') {
    try {
      const mensajeCompleto = sufijo ? `${mensaje}: ${sufijo}` : mensaje;
      const exito = this.mostrar(mensajeCompleto, 'info', 0);
      
      return (nuevoSufijo) => {
        const nuevoMensaje = nuevoSufijo ? `${mensaje}: ${nuevoSufijo}` : mensaje;
        this.limpiar();
        return this.mostrar(nuevoMensaje, 'info', 0);
      };
      
    } catch (error) {
      console.error('Error creando notificación temporal:', error);
      return () => false;
    }
  }
};

/**
 * Interfaz unificada para asignación automática de salones
 */
const AsignadorAutomaticoInterfaz = {
  /**
   * Crear nueva instancia del asignador automático
   * @param {Object} sistema - Sistema de asignación
   * @param {Array} gruposPrioritarios - Grupos prioritarios
   * @returns {Object} Nueva instancia del asignador
   */
  crear(sistema, gruposPrioritarios = []) {
    if (typeof window.AsignadorAutomatico !== 'function') {
      throw new Error('Clase AsignadorAutomatico no disponible');
    }
    return new window.AsignadorAutomatico(sistema, gruposPrioritarios);
  },
  
  /**
   * Crear asignador con función de utilidad
   * @param {Object} sistema - Sistema de asignación
   * @param {Array} gruposPrioritarios - Grupos prioritarios
   * @returns {Object} Nueva instancia del asignador
   */
  crearAsignador(sistema, gruposPrioritarios = []) {
    if (typeof window.crearAsignadorAutomatico !== 'function') {
      throw new Error('Función crearAsignadorAutomatico no disponible');
    }
    return window.crearAsignadorAutomatico(sistema, gruposPrioritarios);
  },
  
  /**
   * Validar instancia del asignador
   * @param {Object} asignador - Asignador a validar
   * @returns {Object} Resultado de validación
   */
  validar(asignador) {
    if (typeof window.validarAsignadorAutomatico !== 'function') {
      throw new Error('Función validarAsignadorAutomatico no disponible');
    }
    return window.validarAsignadorAutomatico(asignador);
  },
  
  /**
   * Ejecutar asignación automática completa
   * @param {Object} sistema - Sistema de asignación
   * @param {Array} gruposPrioritarios - Grupos prioritarios
   * @returns {Object} Resultado de la asignación
   */
  ejecutar(sistema, gruposPrioritarios = []) {
    if (typeof window.ejecutarAsignacionAutomatica !== 'function') {
      throw new Error('Función ejecutarAsignacionAutomatica no disponible');
    }
    return window.ejecutarAsignacionAutomatica(sistema, gruposPrioritarios);
  },
  
  /**
   * Asignar salones por grupo
   * @param {Object} asignador - Asignador
   * @returns {Object} Resultado de la asignación
   */
  asignarSalones(asignador) {
    if (!asignador || typeof asignador.asignarSalones !== 'function') {
      throw new Error('Asignador inválido o sin método asignarSalones');
    }
    return asignador.asignarSalones();
  },
  
  /**
   * Buscar salón para horarios específicos
   * @param {Object} asignador - Asignador
   * @param {Object} grupo - Grupo
   * @param {Array} horariosOcupados - Horarios ocupados
   * @returns {Object} Salón encontrado
   */
  buscarSalonParaHorarios(asignador, grupo, horariosOcupados) {
    if (!asignador || typeof asignador.buscarSalonDisponibleParaHorarios !== 'function') {
      throw new Error('Asignador inválido o sin método buscarSalonDisponibleParaHorarios');
    }
    return asignador.buscarSalonDisponibleParaHorarios(grupo, horariosOcupados);
  },
  
  /**
   * Verificar si grupo tiene horario temprano
   * @param {Object} asignador - Asignador
   * @param {string} grupoId - ID del grupo
   * @returns {boolean} True si tiene horario temprano
   */
  tieneHorarioTemprano(asignador, grupoId) {
    if (!asignador || typeof asignador.grupoTieneHorarioTemprano !== 'function') {
      throw new Error('Asignador inválido o sin método grupoTieneHorarioTemprano');
    }
    return asignador.grupoTieneHorarioTemprano(grupoId);
  },
  
  /**
   * Obtener grupos ordenados por prioridad
   * @param {Object} asignador - Asignador
   * @returns {Array} Grupos ordenados
   */
  obtenerGruposOrdenados(asignador) {
    if (!asignador || typeof asignador.obtenerGruposOrdenadosPorPrioridad !== 'function') {
      throw new Error('Asignador inválido o sin método obtenerGruposOrdenadosPorPrioridad');
    }
    return asignador.obtenerGruposOrdenadosPorPrioridad();
  },
  
  /**
   * Calcular horarios ocupados por grupo
   * @param {Object} asignador - Asignador
   * @param {string} grupoId - ID del grupo
   * @returns {Array} Horarios ocupados
   */
  calcularHorariosOcupados(asignador, grupoId) {
    if (!asignador || typeof asignador.calcularHorariosOcupadosPorGrupo !== 'function') {
      throw new Error('Asignador inválido o sin método calcularHorariosOcupadosPorGrupo');
    }
    return asignador.calcularHorariosOcupadosPorGrupo(grupoId);
  },
  
  /**
   * Intentar asignación dividida
   * @param {Object} asignador - Asignador
   * @param {Object} grupo - Grupo
   * @param {Array} horariosOcupados - Horarios ocupados
   * @returns {boolean} True si se logró la división
   */
  intentarDivision(asignador, grupo, horariosOcupados) {
    if (!asignador || typeof asignador.intentarAsignacionDividida !== 'function') {
      throw new Error('Asignador inválido o sin método intentarAsignacionDividida');
    }
    return asignador.intentarAsignacionDividida(grupo, horariosOcupados);
  },
  
  /**
   * Ajustar grupos de mañana a piso bajo
   * @param {Object} asignador - Asignador
   */
  ajustarGruposManana(asignador) {
    if (!asignador || typeof asignador.ajustarGruposMananaAPisoBajo !== 'function') {
      throw new Error('Asignador inválido o sin método ajustarGruposMananaAPisoBajo');
    }
    return asignador.ajustarGruposMananaAPisoBajo();
  },
  
  /**
   * Obtener salones cerca del elevador
   * @param {Object} asignador - Asignador
   * @returns {Array} Salones cerca del elevador
   */
  obtenerSalonesCercaElevador(asignador) {
    if (!asignador || typeof asignador.getSalonesCercaElevador !== 'function') {
      throw new Error('Asignador inválido o sin método getSalonesCercaElevador');
    }
    return asignador.getSalonesCercaElevador();
  },
  
  /**
   * Obtener grupos divididos
   * @param {Object} asignador - Asignador
   * @returns {Map} Mapa de grupos divididos
   */
  obtenerGruposDivididos(asignador) {
    if (!asignador || !asignador.gruposDivididos) {
      throw new Error('Asignador inválido o sin gruposDivididos');
    }
    return asignador.gruposDivididos;
  }
};

/**
 * Interfaz unificada para controlador principal del sistema
 */
const ControladorPrincipal = {
  /**
   * Cargar archivos y asignar salones automáticamente
   * @returns {Promise} Resultado del procesamiento
   */
  async cargarArchivosYAsignar() {
    if (typeof window.cargarArchivosYAsignar !== 'function') {
      throw new Error('Función cargarArchivosYAsignar no disponible');
    }
    return await window.cargarArchivosYAsignar();
  },
  
  /**
   * Actualizar visualización de salones
   * @returns {boolean} True si se actualizó correctamente
   */
  actualizarVisualizacionSalones() {
    if (typeof window.actualizarVisualizacionSalones !== 'function') {
      throw new Error('Función actualizarVisualizacionSalones no disponible');
    }
    return window.actualizarVisualizacionSalones();
  },
  
  /**
   * Buscar salones por grupo
   * @returns {void}
   */
  buscarSalonPorGrupo() {
    if (typeof window.buscarSalonPorGrupo !== 'function') {
      throw new Error('Función buscarSalonPorGrupo no disponible');
    }
    return window.buscarSalonPorGrupo();
  },
  
  /**
   * Poblar tabla de asignaciones
   * @param {Array} asignaciones - Array de asignaciones
   * @returns {boolean} True si se pobló correctamente
   */
  poblarTablaAsignacion(asignaciones) {
    if (typeof window.poblarTablaAsignacion !== 'function') {
      throw new Error('Función poblarTablaAsignacion no disponible');
    }
    return window.poblarTablaAsignacion(asignaciones);
  },
  
  /**
   * Actualizar contadores del sistema
   * @param {Object} sistema - Sistema de asignación
   * @returns {boolean} True si se actualizaron correctamente
   */
  actualizarContadores(sistema) {
    if (typeof window.actualizarContadores !== 'function') {
      throw new Error('Función actualizarContadores no disponible');
    }
    return window.actualizarContadores(sistema);
  },
  
  /**
   * Exportar reporte CSV
   * @returns {boolean} True si se exportó correctamente
   */
  exportarReporteCSV() {
    if (typeof window.exportarReporteCSV !== 'function') {
      throw new Error('Función exportarReporteCSV no disponible');
    }
    return window.exportarReporteCSV();
  },
  
  /**
   * Exportar reporte por grupos
   * @returns {boolean} True si se exportó correctamente
   */
  exportarReporteGrupos() {
    if (typeof window.exportarReporteGrupos !== 'function') {
      throw new Error('Función exportarReporteGrupos no disponible');
    }
    return window.exportarReporteGrupos();
  },
  
  /**
   * Abrir reporte por grupo en ventana emergente
   * @returns {boolean} True si se abrió correctamente
   */
  abrirReportePorGrupo() {
    if (typeof window.abrirReportePorGrupo !== 'function') {
      throw new Error('Función abrirReportePorGrupo no disponible');
    }
    return window.abrirReportePorGrupo();
  },
  
  /**
   * Alternar entre vistas (table/cards/grupos)
   * @param {string} view - Vista a mostrar
   * @returns {boolean} True si se cambió correctamente
   */
  alternarVista(view) {
    if (typeof window.alternarVista !== 'function') {
      throw new Error('Función alternarVista no disponible');
    }
    return window.alternarVista(view);
  },
  
  /**
   * Guardar grupos prioritarios
   * @param {Array} grupos - Array de grupos prioritarios
   * @returns {boolean} True si se guardó correctamente
   */
  guardarGruposPrioritarios(grupos) {
    if (typeof window.guardarGruposPrioritarios !== 'function') {
      throw new Error('Función guardarGruposPrioritarios no disponible');
    }
    return window.guardarGruposPrioritarios(grupos);
  },
  
  /**
   * Cargar grupos prioritarios
   * @returns {Array} Array de grupos prioritarios
   */
  cargarGruposPrioritarios() {
    if (typeof window.cargarGruposPrioritarios !== 'function') {
      throw new Error('Función cargarGruposPrioritarios no disponible');
    }
    return window.cargarGruposPrioritarios();
  },
  
  /**
   * Agregar grupo prioritario
   * @param {string} grupoId - ID del grupo
   * @returns {boolean} True si se agregó correctamente
   */
  agregarGrupoPrioritario(grupoId) {
    if (typeof window.agregarGrupoPrioritario !== 'function') {
      throw new Error('Función agregarGrupoPrioritario no disponible');
    }
    return window.agregarGrupoPrioritario(grupoId);
  },
  
  /**
   * Quitar grupo prioritario
   * @param {string} grupoId - ID del grupo
   * @returns {boolean} True si se quitó correctamente
   */
  quitarGrupoPrioritario(grupoId) {
    if (typeof window.quitarGrupoPrioritario !== 'function') {
      throw new Error('Función quitarGrupoPrioritario no disponible');
    }
    return window.quitarGrupoPrioritario(grupoId);
  },
  
  /**
   * Mostrar modal de grupo prioritario
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarModalGrupoPrioritario() {
    if (typeof window.mostrarModalGrupoPrioritario !== 'function') {
      throw new Error('Función mostrarModalGrupoPrioritario no disponible');
    }
    return window.mostrarModalGrupoPrioritario();
  },
  
  /**
   * Actualizar visualización completa
   * @param {Object} sistema - Sistema de asignación
   * @returns {boolean} True si se actualizó correctamente
   */
  actualizarVisualizacionCompleta(sistema) {
    if (typeof window.actualizarVisualizacionCompleta !== 'function') {
      throw new Error('Función actualizarVisualizacionCompleta no disponible');
    }
    return window.actualizarVisualizacionCompleta(sistema);
  },
  
  /**
   * Procesar archivos con debug
   * @param {Object} sistema - Sistema de asignación
   * @param {FileList} archivos - Lista de archivos
   * @returns {Object} Resultado del procesamiento
   */
  async procesarArchivosConDebug(sistema, archivos) {
    if (typeof window.procesarArchivosConDebug !== 'function') {
      throw new Error('Función procesarArchivosConDebug no disponible');
    }
    return await window.procesarArchivosConDebug(sistema, archivos);
  },
  
  /**
   * Validar archivos de entrada
   * @param {FileList} archivos - Lista de archivos
   * @returns {Object} Resultado de validación
   */
  validarArchivosEntrada(archivos) {
    if (typeof window.validarArchivosEntrada !== 'function') {
      throw new Error('Función validarArchivosEntrada no disponible');
    }
    return window.validarArchivosEntrada(archivos);
  },
  
  /**
   * Inicializar controlador principal
   * @returns {boolean} True si se inicializó correctamente
   */
  inicializar() {
    if (typeof window.inicializarControladorPrincipal !== 'function') {
      throw new Error('Función inicializarControladorPrincipal no disponible');
    }
    return window.inicializarControladorPrincipal();
  },
  
  /**
   * Obtener estado actual del sistema procesado
   * @returns {Object} Sistema procesado o null
   */
  obtenerSistemaProcesado() {
    return window.sistemaProcesado || null;
  },
  
  /**
   * Obtener información de debug
   * @returns {Object} Información de debug o null
   */
  obtenerDebugInfo() {
    return window.debugInfo || null;
  }
};

/**
 * Interfaz unificada para visualización de salones
 */
const VisualizadorSalones = {
  /**
   * Mostrar salones en interfaz con formato calendario
   * @param {Array} salones - Lista de salones a mostrar
   * @param {Map} gruposDivididos - Mapa de grupos divididos (opcional)
   * @param {Map} clasesPorGrupoDia - Mapa de clases por grupo y día (opcional)
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarSalones(salones, gruposDivididos = null, clasesPorGrupoDia = null) {
    if (typeof window.mostrarSalonesEnInterfaz !== 'function') {
      throw new Error('Función mostrarSalonesEnInterfaz no disponible');
    }
    return window.mostrarSalonesEnInterfaz(salones, gruposDivididos, clasesPorGrupoDia);
  },
  
  /**
   * Agrupar salones por edificio
   * @param {Array} salones - Lista de salones
   * @returns {Object} Salones agrupados por edificio
   */
  agruparPorEdificio(salones) {
    if (typeof window.agruparSalonesPorEdificio !== 'function') {
      throw new Error('Función agruparSalonesPorEdificio no disponible');
    }
    return window.agruparSalonesPorEdificio(salones);
  },
  
  /**
   * Limpiar visualización de salones
   * @returns {boolean} True si se limpió correctamente
   */
  limpiar() {
    if (typeof window.limpiarVisualizacionSalones !== 'function') {
      throw new Error('Función limpiarVisualizacionSalones no disponible');
    }
    return window.limpiarVisualizacionSalones();
  },
  
  /**
   * Mostrar mensaje de acomodo inicial
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarMensajeAcomodo() {
    if (typeof window.mostrarMensajeAcomodamiento !== 'function') {
      throw new Error('Función mostrarMensajeAcomodamiento no disponible');
    }
    return window.mostrarMensajeAcomodamiento();
  },
  
  /**
   * Mostrar sección de grupos divididos
   * @param {Map} gruposDivididos - Mapa de grupos divididos
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarGruposDivididos(gruposDivididos) {
    if (typeof window.mostrarSeccionGruposDivididos !== 'function') {
      throw new Error('Función mostrarSeccionGruposDivididos no disponible');
    }
    return window.mostrarSeccionGruposDivididos(gruposDivididos);
  },
  
  /**
   * Mostrar mensaje sin grupos divididos
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarMensajeSinDivididos() {
    if (typeof window.mostrarMensajeSinGruposDivididos !== 'function') {
      throw new Error('Función mostrarMensajeSinGruposDivididos no disponible');
    }
    return window.mostrarMensajeSinGruposDivididos();
  },
  
  /**
   * Configurar estilos de visualización
   * @returns {boolean} True si se configuraron correctamente
   */
  configurarEstilos() {
    if (typeof window.configurarEstilosVisualizacion !== 'function') {
      throw new Error('Función configurarEstilosVisualizacion no disponible');
    }
    return window.configurarEstilosVisualizacion();
  },
  
  /**
   * Inicializar módulo de visualización
   * @returns {boolean} True si se inicializó correctamente
   */
  inicializar() {
    if (typeof window.inicializarVisualizacionSalones !== 'function') {
      throw new Error('Función inicializarVisualizacionSalones no disponible');
    }
    return window.inicializarVisualizacionSalones();
  },
  
  /**
   * Validar módulo de visualización
   * @returns {Object} Resultado de la validación
   */
  validar() {
    if (typeof window.validarModuloVisualizacion !== 'function') {
      throw new Error('Función validarModuloVisualizacion no disponible');
    }
    return window.validarModuloVisualizacion();
  },
  
  /**
   * Convertir hora a minutos
   * @param {string} hora - Hora en formato HH:MM
   * @returns {number} Minutos desde medianoche
   */
  convertirHoraAMinutos(hora) {
    if (typeof window.convertirHoraAMinutos !== 'function') {
      throw new Error('Función convertirHoraAMinutos no disponible');
    }
    return window.convertirHoraAMinutos(hora);
  },
  
  /**
   * Convertir minutos a hora
   * @param {number} minutos - Minutos desde medianoche
   * @returns {string} Hora en formato HH:MM
   */
  convertirMinutosAHora(minutos) {
    if (typeof window.convertirMinutosAHora !== 'function') {
      throw new Error('Función convertirMinutosAHora no disponible');
    }
    return window.convertirMinutosAHora(minutos);
  },
  
  /**
   * Mostrar visualización completa de salones con sistema
   * @param {Object} sistema - Sistema de asignación
   * @param {Map} gruposDivididos - Información de grupos divididos
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarSistemaCompleto(sistema, gruposDivididos = null) {
    try {
      if (!sistema || !sistema.salones) {
        throw new Error('Sistema inválido o sin salones');
      }
      
      const salones = sistema.salones;
      const clasesPorGrupoDia = sistema.clasesPorGrupoDia || null;
      
      return this.mostrarSalones(salones, gruposDivididos, clasesPorGrupoDia);
      
    } catch (error) {
      console.error('Error mostrando sistema completo:', error);
      return false;
    }
  },
  
  /**
   * Mostrar solo salones de un edificio específico
   * @param {Object} sistema - Sistema de asignación
   * @param {string} edificio - Edificio a filtrar
   * @returns {boolean} True si se mostró correctamente
   */
  mostrarEdificioEspecifico(sistema, edificio) {
    try {
      if (!sistema || !sistema.salones) {
        throw new Error('Sistema inválido o sin salones');
      }
      
      const salonesEdificio = sistema.salones.filter(salon => salon.edificio === edificio);
      const clasesPorGrupoDia = sistema.clasesPorGrupoDia || null;
      
      return this.mostrarSalones(salonesEdificio, null, clasesPorGrupoDia);
      
    } catch (error) {
      console.error('Error mostrando edificio específico:', error);
      return false;
    }
  },
  
  /**
   * Mostrar resumen de visualización
   * @param {Array} salones - Lista de salones
   * @returns {Object} Resumen de la visualización
   */
  obtenerResumen(salones) {
    try {
      if (!Array.isArray(salones)) {
        throw new Error('Salones debe ser un array');
      }
      
      const salonesPorEdificio = this.agruparPorEdificio(salones);
      const totalSalones = salones.length;
      const edificios = Object.keys(salonesPorEdificio);
      
      let salonesOcupados = 0;
      let salonesLibres = 0;
      let capacidadTotal = 0;
      
      salones.forEach(salon => {
        if (salon.asignacionesBloques && salon.asignacionesBloques.length > 0) {
          salonesOcupados++;
        } else {
          salonesLibres++;
        }
        capacidadTotal += salon.capacidad || 0;
      });
      
      return {
        totalSalones: totalSalones,
        salonesOcupados: salonesOcupados,
        salonesLibres: salonesLibres,
        edificios: edificios,
        salonesPorEdificio: salonesPorEdificio,
        capacidadTotal: capacidadTotal,
        capacidadPromedio: totalSalones > 0 ? Math.round(capacidadTotal / totalSalones) : 0
      };
      
    } catch (error) {
      console.error('Error obteniendo resumen:', error);
      return {
        totalSalones: 0,
        salonesOcupados: 0,
        salonesLibres: 0,
        edificios: [],
        salonesPorEdificio: {},
        capacidadTotal: 0,
        capacidadPromedio: 0
      };
    }
  }
};

/**
 * Interfaz unificada para gestión del sistema principal
 */
const GestorSistema = {
  /**
   * Crear nueva instancia del sistema de asignación
   * @returns {Object} Nueva instancia del sistema
   */
  crear() {
    if (typeof window.SistemaAsignacion !== 'function') {
      throw new Error('Clase SistemaAsignacion no disponible');
    }
    return new window.SistemaAsignacion();
  },
  
  /**
   * Crear sistema con función de utilidad
   * @returns {Object} Nueva instancia del sistema
   */
  crearSistema() {
    if (typeof window.crearSistemaAsignacion !== 'function') {
      throw new Error('Función crearSistemaAsignacion no disponible');
    }
    return window.crearSistemaAsignacion();
  },
  
  /**
   * Validar instancia del sistema
   * @param {Object} sistema - Sistema a validar
   * @returns {Object} Resultado de validación
   */
  validar(sistema) {
    if (typeof window.validarSistemaAsignacion !== 'function') {
      throw new Error('Función validarSistemaAsignacion no disponible');
    }
    return window.validarSistemaAsignacion(sistema);
  },
  
  /**
   * Inicializar salones del sistema
   * @param {Object} sistema - Sistema
   * @returns {boolean} True si se inicializó correctamente
   */
  inicializarSalones(sistema) {
    if (!sistema || typeof sistema.inicializarSalones !== 'function') {
      throw new Error('Sistema inválido o sin método inicializarSalones');
    }
    return sistema.inicializarSalones();
  },
  
  /**
   * Procesar múltiples archivos CSV
   * @param {Object} sistema - Sistema
   * @param {Array} archivos - Archivos a procesar
   * @returns {Object} Resultado del procesamiento
   */
  procesarArchivos(sistema, archivos) {
    if (!sistema || typeof sistema.procesarMultiplesArchivos !== 'function') {
      throw new Error('Sistema inválido o sin método procesarMultiplesArchivos');
    }
    return sistema.procesarMultiplesArchivos(archivos);
  },
  
  /**
   * Ordenar clases con prioridades
   * @param {Object} sistema - Sistema
   * @param {Array} gruposPrioritarios - Grupos prioritarios
   * @returns {Array} Clases ordenadas
   */
  ordenarClases(sistema, gruposPrioritarios = []) {
    if (!sistema || typeof sistema.ordenarClasesConPrioridades !== 'function') {
      throw new Error('Sistema inválido o sin método ordenarClasesConPrioridades');
    }
    return sistema.ordenarClasesConPrioridades(gruposPrioritarios);
  },
  
  /**
   * Generar reporte completo
   * @param {Object} sistema - Sistema
   * @param {Map} gruposDivididos - Información de grupos divididos
   * @returns {Object} Reporte detallado
   */
  generarReporte(sistema, gruposDivididos = null) {
    if (!sistema || typeof sistema.generarReporte !== 'function') {
      throw new Error('Sistema inválido o sin método generarReporte');
    }
    return sistema.generarReporte(gruposDivididos);
  },
  
  /**
   * Buscar salón disponible
   * @param {Object} sistema - Sistema
   * @param {Object} grupo - Grupo
   * @param {Object} horario - Horario
   * @returns {Object} Salón disponible o null
   */
  buscarSalon(sistema, grupo, horario) {
    if (!sistema || typeof sistema.buscarSalonDisponible !== 'function') {
      throw new Error('Sistema inválido o sin método buscarSalonDisponible');
    }
    return sistema.buscarSalonDisponible(grupo, horario);
  },
  
  /**
   * Generar datos para exportación CSV
   * @param {Object} sistema - Sistema
   * @returns {Array} Datos para exportación
   */
  generarDatosExportacion(sistema) {
    if (!sistema || typeof sistema.generarDatosExportacion !== 'function') {
      throw new Error('Sistema inválido o sin método generarDatosExportacion');
    }
    return sistema.generarDatosExportacion();
  },
  
  /**
   * Convertir datos a CSV
   * @param {Object} sistema - Sistema
   * @param {Array} datos - Datos a convertir
   * @returns {string} Contenido CSV
   */
  convertirACSV(sistema, datos) {
    if (!sistema || typeof sistema.convertirA_CSV !== 'function') {
      throw new Error('Sistema inválido o sin método convertirA_CSV');
    }
    return sistema.convertirA_CSV(datos);
  },
  
  /**
   * Descargar CSV
   * @param {Object} sistema - Sistema
   * @returns {Object} Resultado de la descarga
   */
  descargarCSV(sistema) {
    if (!sistema || typeof sistema.descargarCSV !== 'function') {
      throw new Error('Sistema inválido o sin método descargarCSV');
    }
    return sistema.descargarCSV();
  },
  
  /**
   * Obtener estadísticas del sistema
   * @param {Object} sistema - Sistema
   * @returns {Object} Estadísticas generales
   */
  obtenerEstadisticas(sistema) {
    if (!sistema || typeof sistema.obtenerEstadisticas !== 'function') {
      throw new Error('Sistema inválido o sin método obtenerEstadisticas');
    }
    return sistema.obtenerEstadisticas();
  },
  
  /**
   * Reservar salón para grupo
   * @param {Object} sistema - Sistema
   * @param {Object} salon - Salón
   * @param {Object} grupo - Grupo
   */
  reservarSalon(sistema, salon, grupo) {
    if (!sistema || typeof sistema.reservarSalonParaGrupo !== 'function') {
      throw new Error('Sistema inválido o sin método reservarSalonParaGrupo');
    }
    return sistema.reservarSalonParaGrupo(salon, grupo);
  },
  
  /**
   * Liberar salón para grupo
   * @param {Object} sistema - Sistema
   * @param {Object} salon - Salón
   * @param {string} grupoId - ID del grupo
   */
  liberarSalon(sistema, salon, grupoId) {
    if (!sistema || typeof sistema.liberarSalonParaGrupo !== 'function') {
      throw new Error('Sistema inválido o sin método liberarSalonParaGrupo');
    }
    return sistema.liberarSalonParaGrupo(salon, grupoId);
  },
  
  /**
   * Limpiar sistema
   * @param {Object} sistema - Sistema
   */
  limpiar(sistema) {
    if (!sistema || typeof sistema.limpiar !== 'function') {
      throw new Error('Sistema inválido o sin método limpiar');
    }
    return sistema.limpiar();
  }
};

/**
 * Interfaz unificada para gestión de clases
 */
const GestorClases = {
  /**
   * Crear nueva clase
   * @param {Object} datos - Datos de la clase
   * @returns {Object} Instancia de la clase
   */
  crear(datos) {
    if (typeof window.Clase !== 'function') {
      throw new Error('Clase Clase no disponible');
    }
    return new window.Clase(datos);
  },
  
  /**
   * Crear clase con función de utilidad
   * @param {Object} datos - Datos de la clase
   * @returns {Object} Instancia de la clase
   */
  crearClase(datos) {
    if (typeof window.crearClase !== 'function') {
      throw new Error('Función crearClase no disponible');
    }
    return window.crearClase(datos);
  },
  
  /**
   * Validar instancia de clase
   * @param {Object} clase - Clase a validar
   * @returns {Object} Resultado de validación
   */
  validar(clase) {
    if (typeof window.validarClase !== 'function') {
      throw new Error('Función validarClase no disponible');
    }
    return window.validarClase(clase);
  },
  
  /**
   * Filtrar clases por carrera
   * @param {Array} clases - Array de clases
   * @param {number} carrera - Código de carrera
   * @returns {Array} Clases filtradas
   */
  filtrarPorCarrera(clases, carrera) {
    if (typeof window.filtrarClasesPorCarrera !== 'function') {
      throw new Error('Función filtrarClasesPorCarrera no disponible');
    }
    return window.filtrarClasesPorCarrera(clases, carrera);
  },
  
  /**
   * Filtrar clases por semestre
   * @param {Array} clases - Array de clases
   * @param {number} semestre - Semestre
   * @returns {Array} Clases filtradas
   */
  filtrarPorSemestre(clases, semestre) {
    if (typeof window.filtrarClasesPorSemestre !== 'function') {
      throw new Error('Función filtrarClasesPorSemestre no disponible');
    }
    return window.filtrarClasesPorSemestre(clases, semestre);
  },
  
  /**
   * Obtener clases que requieren accesibilidad
   * @param {Array} clases - Array de clases
   * @returns {Array} Clases que requieren accesibilidad
   */
  obtenerQueRequierenAccesibilidad(clases) {
    if (typeof window.obtenerClasesQueRequierenAccesibilidad !== 'function') {
      throw new Error('Función obtenerClasesQueRequierenAccesibilidad no disponible');
    }
    return window.obtenerClasesQueRequierenAccesibilidad(clases);
  },
  
  /**
   * Obtener estadísticas de clases
   * @param {Array} clases - Array de clases
   * @returns {Object} Estadísticas generales
   */
  obtenerEstadisticas(clases) {
    if (typeof window.obtenerEstadisticasClases !== 'function') {
      throw new Error('Función obtenerEstadisticasClases no disponible');
    }
    return window.obtenerEstadisticasClases(clases);
  },
  
  /**
   * Verificar compatibilidad con salón
   * @param {Object} clase - Clase
   * @param {Object} salon - Salón a verificar
   * @returns {Object} Resultado de compatibilidad
   */
  verificarCompatibilidad(clase, salon) {
    if (!clase || typeof clase.esCompatibleConSalon !== 'function') {
      throw new Error('Clase inválida o sin método esCompatibleConSalon');
    }
    return clase.esCompatibleConSalon(salon);
  },
  
  /**
   * Asignar salón a clase
   * @param {Object} clase - Clase
   * @param {Object} salon - Salón a asignar
   * @returns {boolean} True si se asignó correctamente
   */
  asignarSalon(clase, salon) {
    if (!clase || typeof clase.asignarSalon !== 'function') {
      throw new Error('Clase inválida o sin método asignarSalon');
    }
    return clase.asignarSalon(salon);
  },
  
  /**
   * Liberar asignación de clase
   * @param {Object} clase - Clase
   * @returns {boolean} True si se liberó correctamente
   */
  liberarAsignacion(clase) {
    if (!clase || typeof clase.liberarAsignacion !== 'function') {
      throw new Error('Clase inválida o sin método liberarAsignacion');
    }
    return clase.liberarAsignacion();
  },
  
  /**
   * Verificar estado de asignaciones de la clase
   * @param {Object} clase - Clase
   * @returns {Object} Estado de asignaciones
   */
  verificarEstado(clase) {
    if (!clase || typeof clase.getEstadoAsignacion !== 'function') {
      throw new Error('Clase inválida o sin método getEstadoAsignacion');
    }
    return clase.getEstadoAsignacion();
  },
  
  /**
   * Calcular prioridad de asignación
   * @param {Object} clase - Clase
   * @returns {number} Prioridad calculada
   */
  calcularPrioridad(clase) {
    if (!clase || typeof clase.calcularPrioridad !== 'function') {
      throw new Error('Clase inválida o sin método calcularPrioridad');
    }
    return clase.calcularPrioridad();
  },
  
  /**
   * Verificar conflicto de horario
   * @param {Object} clase1 - Primera clase
   * @param {Object} clase2 - Segunda clase
   * @returns {boolean} True si hay conflicto
   */
  verificarConflictoHorario(clase1, clase2) {
    if (!clase1 || !clase1.tieneConflictoHorario) {
      throw new Error('Primera clase inválida o sin método tieneConflictoHorario');
    }
    return clase1.tieneConflictoHorario(clase2);
  },
  
  /**
   * Obtener resumen de la clase
   * @param {Object} clase - Clase
   * @returns {Object} Resumen de la clase
   */
  obtenerResumen(clase) {
    if (!clase || typeof clase.getResumen !== 'function') {
      throw new Error('Clase inválida o sin método getResumen');
    }
    return clase.getResumen();
  },
  
  /**
   * Exportar clase a formato serializable
   * @param {Object} clase - Clase
   * @returns {Object} Datos exportables
   */
  exportar(clase) {
    if (!clase || typeof clase.toExportable !== 'function') {
      throw new Error('Clase inválida o sin método toExportable');
    }
    return clase.toExportable();
  }
};

/**
 * Interfaz unificada para gestión de grupos
 */
const GestorGrupos = {
  /**
   * Crear nuevo grupo
   * @param {string} id - ID del grupo
   * @param {number} carrera - Código de carrera
   * @param {number} semestre - Semestre
   * @param {number} numero - Número del grupo
   * @param {number} cantidadAlumnos - Cantidad de alumnos
   * @param {boolean} tieneDiscapacidad - Si tiene discapacidad
   * @returns {Object} Instancia del grupo
   */
  crear(id, carrera, semestre, numero, cantidadAlumnos, tieneDiscapacidad = false) {
    if (typeof window.Grupo !== 'function') {
      throw new Error('Clase Grupo no disponible');
    }
    return new window.Grupo(id, carrera, semestre, numero, cantidadAlumnos, tieneDiscapacidad);
  },
  
  /**
   * Crear grupo con función de utilidad
   * @param {string} id - ID del grupo
   * @param {number} carrera - Código de carrera
   * @param {number} semestre - Semestre
   * @param {number} numero - Número del grupo
   * @param {number} cantidadAlumnos - Cantidad de alumnos
   * @param {boolean} tieneDiscapacidad - Si tiene discapacidad
   * @returns {Object} Instancia del grupo
   */
  crearGrupo(id, carrera, semestre, numero, cantidadAlumnos, tieneDiscapacidad = false) {
    if (typeof window.crearGrupo !== 'function') {
      throw new Error('Función crearGrupo no disponible');
    }
    return window.crearGrupo(id, carrera, semestre, numero, cantidadAlumnos, tieneDiscapacidad);
  },
  
  /**
   * Validar instancia de grupo
   * @param {Object} grupo - Grupo a validar
   * @returns {Object} Resultado de validación
   */
  validar(grupo) {
    if (typeof window.validarGrupo !== 'function') {
      throw new Error('Función validarGrupo no disponible');
    }
    return window.validarGrupo(grupo);
  },
  
  /**
   * Crear grupo desde configuración
   * @param {Object} config - Configuración del grupo
   * @returns {Object} Grupo creado
   */
  crearDesdeConfig(config) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.crearDesdeConfig !== 'function') {
      throw new Error('Método crearDesdeConfig no disponible');
    }
    return window.Grupo.crearDesdeConfig(config);
  },
  
  /**
   * Crear múltiples grupos desde configuraciones
   * @param {Array} configuraciones - Array de configuraciones
   * @returns {Object} Resultado con grupos creados y errores
   */
  crearMultiple(configuraciones) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.crearMultiple !== 'function') {
      throw new Error('Método crearMultiple no disponible');
    }
    return window.Grupo.crearMultiple(configuraciones);
  },
  
  /**
   * Filtrar grupos por carrera
   * @param {Array} grupos - Array de grupos
   * @param {number} carrera - Código de carrera
   * @returns {Array} Grupos filtrados
   */
  filtrarPorCarrera(grupos, carrera) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.filtrarPorCarrera !== 'function') {
      throw new Error('Método filtrarPorCarrera no disponible');
    }
    return window.Grupo.filtrarPorCarrera(grupos, carrera);
  },
  
  /**
   * Filtrar grupos por semestre
   * @param {Array} grupos - Array de grupos
   * @param {number} semestre - Semestre
   * @returns {Array} Grupos filtrados
   */
  filtrarPorSemestre(grupos, semestre) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.filtrarPorSemestre !== 'function') {
      throw new Error('Método filtrarPorSemestre no disponible');
    }
    return window.Grupo.filtrarPorSemestre(grupos, semestre);
  },
  
  /**
   * Obtener grupos con necesidades de accesibilidad
   * @param {Array} grupos - Array de grupos
   * @returns {Array} Grupos con discapacidad
   */
  obtenerConDiscapacidad(grupos) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.obtenerConDiscapacidad !== 'function') {
      throw new Error('Método obtenerConDiscapacidad no disponible');
    }
    return window.Grupo.obtenerConDiscapacidad(grupos);
  },
  
  /**
   * Obtener estadísticas generales de grupos
   * @param {Array} grupos - Array de grupos
   * @returns {Object} Estadísticas generales
   */
  obtenerEstadisticas(grupos) {
    if (typeof window.Grupo !== 'function' || typeof window.Grupo.obtenerEstadisticas !== 'function') {
      throw new Error('Método obtenerEstadisticas no disponible');
    }
    return window.Grupo.obtenerEstadisticas(grupos);
  },
  
  /**
   * Asignar salón a grupo
   * @param {Object} grupo - Grupo
   * @param {Object} salon - Salón
   * @param {string} dia - Día
   * @param {Object} horario - Horario
   * @returns {boolean} True si se asignó correctamente
   */
  asignarSalon(grupo, salon, dia, horario) {
    if (!grupo || typeof grupo.asignarSalon !== 'function') {
      throw new Error('Grupo inválido o sin método asignarSalon');
    }
    return grupo.asignarSalon(salon, dia, horario);
  },
  
  /**
   * Asignar horario a grupo
   * @param {Object} grupo - Grupo
   * @param {Object} horario - Horario
   * @returns {boolean} True si se asignó correctamente
   */
  asignarHorario(grupo, horario) {
    if (!grupo || typeof grupo.asignarHorario !== 'function') {
      throw new Error('Grupo inválido o sin método asignarHorario');
    }
    return grupo.asignarHorario(horario);
  },
  
  /**
   * Liberar asignación de grupo
   * @param {Object} grupo - Grupo
   * @param {string} tipo - Tipo de asignación a liberar
   * @returns {Object} Resultado de la liberación
   */
  liberarAsignacion(grupo, tipo = 'todas') {
    if (!grupo || typeof grupo.liberarAsignacion !== 'function') {
      throw new Error('Grupo inválido o sin método liberarAsignacion');
    }
    return grupo.liberarAsignacion(tipo);
  },
  
  /**
   * Verificar estado de asignaciones del grupo
   * @param {Object} grupo - Grupo
   * @returns {Object} Estado de asignaciones
   */
  verificarEstado(grupo) {
    if (!grupo || typeof grupo.verificarEstadoAsignaciones !== 'function') {
      throw new Error('Grupo inválido o sin método verificarEstadoAsignaciones');
    }
    return grupo.verificarEstadoAsignaciones();
  }
};

// Exponer interfaces unificadas globalmente
window.SYSTEM_CONFIG = SYSTEM_CONFIG;
window.AppModules = {
  ProcesadorArchivos,
  ProcesadorHorarios,
  SelectorSalones,
  OrdenadorClases,
  ValidadorDatos,
  GestorConfiguracion,
  GestorSalones,
  GestorHorarios,
  GestorGrupos,
  GestorClases,
  GestorSistema,
  AsignadorAutomaticoInterfaz,
  GestorNotificaciones,
  GestorReportes,
  OptimizadorAsignacion,
  VisualizadorSalones,
  ControladorPrincipal,
  inicializarSistema
};

// Auto-inicializar cuando el script se carga
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializarSistema);
  } else {
    // Documento ya cargado
    setTimeout(inicializarSistema, 100);
  }
} else {
  // Entorno no-DOM (Apps Script)
  try {
    inicializarSistema();
  } catch (error) {
    console.warn('No se pudo auto-inicializar el sistema:', error.message);
  }
}