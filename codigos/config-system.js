/**
 * CONFIGURACIÓN CENTRALIZADA DEL SISTEMA
 * Adaptado para Google Apps Script - Compatible con entorno navegador y Apps Script
 * 
 * Este módulo proporciona configuración centralizada para reglas de validación
 * y asignación de salones, con funciones de visualización en la interfaz.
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
    D: { pisos: 4, salonesPorPiso: [6, 6, 6, 6] },
    B: { pisos: 2, salonesPorPiso: [4, 4] }
  },

  // Configuración de prioridades
  prioridades: {
    orden: ['prioritarios', 'semestre', 'tamano', 'dias'],
    semestre: { orden: 'ascendente' }, // ascendente = principiantes primero
    tamano: { orden: 'descendente' } // descendente = más grandes primero
  },

  // Configuración específica para laboratorio
  laboratorio: {
    edificioPreferido: 'B',
    horario: {
      inicio: '07:00',
      fin: '22:00',
      dias: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
    },
    mantenerMismoSalon: true, // Las materias de laboratorio deben mantenerse en un solo salón durante toda la semana
    obligatorioAsignar: true // Todas las materias con carácter obligatorio de laboratorio deben quedar asignadas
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
        if (typeof logger !== 'undefined') {
          logger.debug(`Configuración no encontrada: ${path}, usando valor por defecto: ${defaultValue}`);
        }
        return defaultValue;
      }
    }
    
    if (typeof logger !== 'undefined') {
      logger.debug(`Configuración obtenida: ${path} = ${JSON.stringify(current)}`);
    }
    return current;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error(`Error obteniendo configuración ${path}:`, error);
    }
    return defaultValue;
  }
}

/**
 * Función para actualizar configuración en runtime
 * @param {string} path - Ruta de la configuración a actualizar
 * @param {*} value - Nuevo valor para la configuración
 * @returns {boolean} True si se actualizó correctamente, false en caso contrario
 */
function setConfig(path, value) {
  try {
    const keys = path.split('.');
    let current = CONFIG;
    
    // Navegar hasta el penúltimo nivel
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!(key in current) || typeof current[key] !== 'object') {
        current[key] = {};
        if (typeof logger !== 'undefined') {
          logger.debug(`Creando nueva sección de configuración: ${key}`);
        }
      }
      current = current[key];
    }
    
    // Establecer el valor final
    const lastKey = keys[keys.length - 1];
    current[lastKey] = value;
    
    if (typeof logger !== 'undefined') {
      logger.info(`Configuración actualizada: ${path} = ${JSON.stringify(value)}`);
    }
    return true;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error(`Error actualizando configuración ${path}:`, error);
    }
    return false;
  }
}

/**
 * Función para validar que una configuración existe y es válida
 * @param {string} path - Ruta de la configuración a validar
 * @returns {boolean} True si la configuración existe y es válida
 */
function validarConfiguracion(path) {
  try {
    const value = getConfig(path);
    const existe = value !== null && value !== undefined;
    
    if (!existe && typeof logger !== 'undefined') {
      logger.warn(`Configuración inválida o inexistente: ${path}`);
      return false;
    }
    
    if (typeof logger !== 'undefined') {
      logger.debug(`Configuración válida: ${path} = ${JSON.stringify(value)}`);
    }
    return true;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error(`Error validando configuración ${path}:`, error);
    }
    return false;
  }
}

/**
 * Función para obtener todas las configuraciones de una sección
 * @param {string} seccion - Sección de configuración (ej: 'validaciones')
 * @returns {Object} Objeto con todas las configuraciones de la sección
 */
function obtenerSeccionConfiguracion(seccion) {
  try {
    const seccionConfig = getConfig(seccion, {});
    
    if (typeof seccionConfig !== 'object' || seccionConfig === null) {
      if (typeof logger !== 'undefined') {
        logger.warn(`La sección ${seccion} no es un objeto válido`);
      }
      return {};
    }
    
    if (typeof logger !== 'undefined') {
      logger.debug(`Sección de configuración obtenida: ${seccion}`);
    }
    return { ...seccionConfig }; // Retornar copia para evitar modificaciones externas
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error(`Error obteniendo sección ${seccion}:`, error);
    }
    return {};
  }
}

/**
 * Función para resetear una sección de configuración a valores por defecto
 * @param {string} seccion - Sección a resetear
 * @returns {boolean} True si se reseteó correctamente
 */
function resetearConfiguracion(seccion) {
  try {
    const configOriginal = CONFIG[seccion];
    
    if (!configOriginal) {
      if (typeof logger !== 'undefined') {
        logger.warn(`La sección ${seccion} no existe en la configuración base`);
      }
      return false;
    }
    
    // Crear una copia profunda del valor original
    const valorReset = JSON.parse(JSON.stringify(configOriginal));
    const resultado = setConfig(seccion, valorReset);
    
    if (resultado && typeof logger !== 'undefined') {
      logger.info(`Configuración reseteada: ${seccion}`);
    }
    
    return resultado;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error(`Error reseteando configuración ${seccion}:`, error);
    }
    return false;
  }
}

/**
 * Función para exportar configuración actual (útil para debugging)
 * @returns {Object} Copia completa de la configuración actual
 */
function exportarConfiguracion() {
  try {
    const configExport = JSON.parse(JSON.stringify(CONFIG));
    if (typeof logger !== 'undefined') {
      logger.info('Configuración exportada para debugging');
    }
    return configExport;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error('Error exportando configuración:', error);
    }
    return {};
  }
}

/**
 * Función para importar configuración (útil para restaurar desde backup)
 * @param {Object} nuevaConfig - Objeto con la nueva configuración
 * @param {boolean} sobrescribir - Si debe sobrescribir configuraciones existentes
 * @returns {boolean} True si se importó correctamente
 */
function importarConfiguracion(nuevaConfig, sobrescribir = false) {
  try {
    if (!nuevaConfig || typeof nuevaConfig !== 'object') {
      if (typeof logger !== 'undefined') {
        logger.error('Configuración inválida para importar');
      }
      return false;
    }
    
    if (sobrescribir) {
      // Sobrescribir configuración completa
      Object.keys(CONFIG).forEach(key => {
        delete CONFIG[key];
      });
      Object.assign(CONFIG, nuevaConfig);
      if (typeof logger !== 'undefined') {
        logger.info('Configuración completa sobrescrita');
      }
    } else {
      // Merge parcial (solo agregar/actualizar, no eliminar)
      Object.keys(nuevaConfig).forEach(key => {
        if (CONFIG[key] && typeof CONFIG[key] === 'object' && typeof nuevaConfig[key] === 'object') {
          Object.assign(CONFIG[key], nuevaConfig[key]);
        } else {
          CONFIG[key] = nuevaConfig[key];
        }
      });
      if (typeof logger !== 'undefined') {
        logger.info('Configuración actualizada parcialmente');
      }
    }
    
    return true;
    
  } catch (error) {
    if (typeof logger !== 'undefined') {
      logger.error('Error importando configuración:', error);
    }
    return false;
  }
}

// ============================================
// FUNCIONES DE VALIDACIÓN ESPECÍFICAS
// ============================================

/**
 * Valida configuración de accesibilidad
 * @returns {Object} Resultado de la validación
 */
function validarConfiguracionAccesibilidad() {
  const config = getConfig('validaciones.accesibilidad');
  const validacion = {
    valido: true,
    errores: [],
    advertencias: []
  };
  
  if (!config) {
    validacion.valido = false;
    validacion.errores.push('Configuración de accesibilidad no encontrada');
    return validacion;
  }
  
  if (typeof config.habilitado !== 'boolean') {
    validacion.errores.push('El campo "habilitado" debe ser boolean');
  }
  
  if (typeof config.pisoRequerido !== 'number' || config.pisoRequerido < 1) {
    validacion.errores.push('El campo "pisoRequerido" debe ser un número mayor a 0');
  }
  
  if (typeof config.mensaje !== 'string' || config.mensaje.trim() === '') {
    validacion.advertencias.push('El campo "mensaje" debería ser una cadena no vacía');
  }
  
  return validacion;
}

/**
 * Valida configuración de capacidad
 * @returns {Object} Resultado de la validación
 */
function validarConfiguracionCapacidad() {
  const config = getConfig('validaciones.capacidad');
  const validacion = {
    valido: true,
    errores: [],
    advertencias: []
  };
  
  if (!config) {
    validacion.valido = false;
    validacion.errores.push('Configuración de capacidad no encontrada');
    return validacion;
  }
  
  if (typeof config.margenExceso !== 'number' || config.margenExceso < 0) {
    validacion.errores.push('El campo "margenExceso" debe ser un número mayor o igual a 0');
  }
  
  return validacion;
}

/**
 * Valida configuración de edificios
 * @returns {Object} Resultado de la validación
 */
function validarConfiguracionEdificios() {
  const config = getConfig('edificios');
  const validacion = {
    valido: true,
    errores: [],
    advertencias: []
  };
  
  if (!config || typeof config !== 'object') {
    validacion.valido = false;
    validacion.errores.push('Configuración de edificios no encontrada o inválida');
    return validacion;
  }
  
  Object.keys(config).forEach(edificio => {
    const edificioConfig = config[edificio];
    
    if (!edificioConfig.pisos || typeof edificioConfig.pisos !== 'number') {
      validacion.errores.push(`Edificio ${edificio}: campo "pisos" inválido`);
    }
    
    if (!edificioConfig.salonesPorPiso || !Array.isArray(edificioConfig.salonesPorPiso)) {
      validacion.errores.push(`Edificio ${edificio}: campo "salonesPorPiso" debe ser un array`);
    }
  });
  
  return validacion;
}

// ============================================
// EXPORTACIÓN GLOBAL PARA COMPATIBILIDAD
// ============================================

// Hacer CONFIG y funciones disponibles globalmente
if (typeof globalThis !== 'undefined') {
  globalThis.CONFIG = CONFIG;
  globalThis.getConfig = getConfig;
  globalThis.setConfig = setConfig;
  globalThis.validarConfiguracion = validarConfiguracion;
  globalThis.obtenerSeccionConfiguracion = obtenerSeccionConfiguracion;
  globalThis.resetearConfiguracion = resetearConfiguracion;
  globalThis.exportarConfiguracion = exportarConfiguracion;
  globalThis.importarConfiguracion = importarConfiguracion;
  globalThis.validarConfiguracionAccesibilidad = validarConfiguracionAccesibilidad;
  globalThis.validarConfiguracionCapacidad = validarConfiguracionCapacidad;
  globalThis.validarConfiguracionEdificios = validarConfiguracionEdificios;
  globalThis.generarInterfazConfiguracion = generarInterfazConfiguracion;
  globalThis.mostrarPanelConfiguracion = mostrarPanelConfiguracion;
  globalThis.cerrarPanelConfiguracion = cerrarPanelConfiguracion;
  globalThis.resetearConfiguracionCompleta = resetearConfiguracionCompleta;
  globalThis.exportarConfiguracionActual = exportarConfiguracionActual;
}

// Compatibilidad con window (navegador)
if (typeof window !== 'undefined') {
  window.CONFIG = CONFIG;
  window.getConfig = getConfig;
  window.setConfig = setConfig;
  window.validarConfiguracion = validarConfiguracion;
  window.obtenerSeccionConfiguracion = obtenerSeccionConfiguracion;
  window.resetearConfiguracion = resetearConfiguracion;
  window.exportarConfiguracion = exportarConfiguracion;
  window.importarConfiguracion = importarConfiguracion;
  window.validarConfiguracionAccesibilidad = validarConfiguracionAccesibilidad;
  window.validarConfiguracionCapacidad = validarConfiguracionCapacidad;
  window.validarConfiguracionEdificios = validarConfiguracionEdificios;
  window.generarInterfazConfiguracion = generarInterfazConfiguracion;
  window.mostrarPanelConfiguracion = mostrarPanelConfiguracion;
  window.cerrarPanelConfiguracion = cerrarPanelConfiguracion;
  window.resetearConfiguracionCompleta = resetearConfiguracionCompleta;
  window.exportarConfiguracionActual = exportarConfiguracionActual;
}

// ============================================
// VISUALIZACIÓN DE CONFIGURACIÓN
// ============================================

/**
 * Genera la interfaz HTML para mostrar la configuración actual
 * @returns {string} HTML de la interfaz de configuración
 */
function generarInterfazConfiguracion() {
  const validaciones = getConfig('validaciones', {});
  const asignacion = getConfig('asignacion', {});
  const edificios = getConfig('edificios', {});
  const prioridades = getConfig('prioridades', {});
  const laboratorio = getConfig('laboratorio', {});

  let html = `
    <div class="config-panel" id="panel-configuracion">
      <div class="config-header">
        <h2><i class="fas fa-cogs"></i> Configuración del Sistema</h2>
        <button class="config-close" onclick="cerrarPanelConfiguracion()">&times;</button>
      </div>
      
      <div class="config-content">
        <!-- Sección de Validaciones -->
        <div class="config-section">
          <h3><i class="fas fa-check-circle"></i> Reglas de Validación</h3>
          
          <div class="config-item">
            <div class="config-item-header">
              <span class="config-label">Accesibilidad</span>
              <span class="config-status ${validaciones.accesibilidad?.habilitado ? 'enabled' : 'disabled'}">
                ${validaciones.accesibilidad?.habilitado ? 'Habilitado' : 'Deshabilitado'}
              </span>
            </div>
            <div class="config-details">
              <p><strong>Piso requerido:</strong> ${validaciones.accesibilidad?.pisoRequerido || 1}</p>
              <p class="config-message">${validaciones.accesibilidad?.mensaje || 'Sin mensaje configurado'}</p>
            </div>
          </div>
          
          <div class="config-item">
            <div class="config-item-header">
              <span class="config-label">Capacidad</span>
              <span class="config-status ${validaciones.capacidad?.habilitado ? 'enabled' : 'disabled'}">
                ${validaciones.capacidad?.habilitado ? 'Habilitado' : 'Deshabilitado'}
              </span>
            </div>
            <div class="config-details">
              <p><strong>Margen de exceso:</strong> ${validaciones.capacidad?.margenExceso || 0}</p>
              <p class="config-message">${validaciones.capacidad?.mensaje || 'Sin mensaje configurado'}</p>
            </div>
          </div>
          
          <div class="config-item">
            <div class="config-item-header">
              <span class="config-label">Prioridad de Piso</span>
              <span class="config-status ${validaciones.prioridadPiso?.habilitado ? 'enabled' : 'disabled'}">
                ${validaciones.prioridadPiso?.habilitado ? 'Habilitado' : 'Deshabilitado'}
              </span>
            </div>
            <div class="config-details">
              ${(validaciones.prioridadPiso?.reglas || []).map((regla, index) => `
                <p><strong>Regla ${index + 1}:</strong> Semestres ${regla.semestres.join(', ')} → Piso ${regla.pisoPreferido || 'Max: ' + regla.pisoMaximo}</p>
              `).join('')}
            </div>
          </div>
          
          <div class="config-item">
            <div class="config-item-header">
              <span class="config-label">Distancia Edificios</span>
              <span class="config-status ${validaciones.distanciaEdificios?.habilitado ? 'enabled' : 'disabled'}">
                ${validaciones.distanciaEdificios?.habilitado ? 'Habilitado' : 'Deshabilitado'}
              </span>
            </div>
            <div class="config-details">
              <p><strong>Edificio preferido:</strong> ${validaciones.distanciaEdificios?.edificioPreferido || 'F'}</p>
              <p><strong>Peso distancia:</strong> ${validaciones.distanciaEdificios?.pesoDistancia || 0.1}</p>
            </div>
          </div>
        </div>
        
        <!-- Sección de Asignación -->
        <div class="config-section">
          <h3><i class="fas fa-random"></i> Configuración de Asignación</h3>
          
          <div class="config-grid">
            <div class="config-item-small">
              <span class="config-label">Max Reintentos</span>
              <span class="config-value">${asignacion.maxReintentos || 3}</span>
            </div>
            <div class="config-item-small">
              <span class="config-label">Permitir Reubicación</span>
              <span class="config-value">${asignacion.permitirReubicacion ? 'Sí' : 'No'}</span>
            </div>
            <div class="config-item-small">
              <span class="config-label">Estrategia Fallback</span>
              <span class="config-value">${asignacion.estrategiaFallback || 'consistente'}</span>
            </div>
            <div class="config-item-small">
              <span class="config-label">Log Detallado</span>
              <span class="config-value">${asignacion.logDetallado ? 'Sí' : 'No'}</span>
            </div>
          </div>
        </div>
        
        <!-- Sección de Edificios -->
        <div class="config-section">
          <h3><i class="fas fa-building"></i> Configuración de Edificios</h3>
          
          <div class="buildings-grid">
            ${Object.entries(edificios).map(([edificio, config]) => `
              <div class="building-card">
                <h4>Edificio ${edificio}</h4>
                <p><strong>Pisos:</strong> ${config.pisos}</p>
                <p><strong>Salones por piso:</strong> ${config.salonesPorPiso.join(', ')}</p>
                <p><strong>Total salones:</strong> ${config.salonesPorPiso.reduce((a, b) => a + b, 0)}</p>
              </div>
            `).join('')}
          </div>
        </div>
        
        <!-- Sección de Laboratorio -->
        <div class="config-section">
          <h3><i class="fas fa-flask"></i> Configuración de Laboratorio</h3>

          <div class="config-item">
            <div class="config-item-header">
              <span class="config-label">Edificio Preferido</span>
              <span class="config-status enabled">
                ${laboratorio.edificioPreferido || 'B'}
              </span>
            </div>
            <div class="config-details">
              <p><strong>Mantener mismo salón:</strong> ${laboratorio.mantenerMismoSalon ? 'Sí' : 'No'}</p>
              <p><strong>Asignación obligatoria:</strong> ${laboratorio.obligatorioAsignar ? 'Sí' : 'No'}</p>
            </div>
          </div>

          <div class="config-item">
            <span class="config-label">Horario Permitido</span>
            <div class="config-details">
              <p><strong>Días:</strong> ${laboratorio.horario?.dias?.join(', ') || 'Lunes-Viernes'}</p>
              <p><strong>Rango:</strong> ${laboratorio.horario?.inicio || '07:00'} - ${laboratorio.horario?.fin || '22:00'}</p>
            </div>
          </div>
        </div>

        <!-- Sección de Prioridades -->
        <div class="config-section">
          <h3><i class="fas fa-sort-amount-down"></i> Prioridades de Asignación</h3>

          <div class="config-item">
            <span class="config-label">Orden de prioridades</span>
            <div class="priority-list">
              ${(prioridades.orden || []).map((item, index) => `
                <span class="priority-item">${index + 1}. ${item}</span>
              `).join('')}
            </div>
          </div>

          <div class="config-grid">
            <div class="config-item-small">
              <span class="config-label">Orden Semestre</span>
              <span class="config-value">${prioridades.semestre?.orden || 'ascendente'}</span>
            </div>
            <div class="config-item-small">
              <span class="config-label">Orden Tamaño</span>
              <span class="config-value">${prioridades.tamano?.orden || 'descendente'}</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="config-footer">
        <button class="btn btn-secondary" onclick="resetearConfiguracionCompleta()">
          <i class="fas fa-undo"></i> Restaurar Defaults
        </button>
        <button class="btn btn-primary" onclick="exportarConfiguracionActual()">
          <i class="fas fa-download"></i> Exportar Config
        </button>
      </div>
    </div>
  `;

  return html;
}

/**
 * Muestra el panel de configuración en la interfaz
 */
function mostrarPanelConfiguracion() {
  try {
    // Verificar si ya existe el panel
    let panelExistente = document.getElementById('panel-configuracion');
    if (panelExistente) {
      panelExistente.remove();
    }

    // Crear overlay
    const overlay = document.createElement('div');
    overlay.id = 'config-overlay';
    overlay.className = 'config-overlay';
    overlay.onclick = cerrarPanelConfiguracion;

    // Generar y agregar el panel
    const panelHTML = generarInterfazConfiguracion();
    overlay.innerHTML = panelHTML;
    document.body.appendChild(overlay);

    // Mostrar con animación
    setTimeout(() => {
      overlay.classList.add('show');
    }, 10);

    // Agregar estilos si no existen
    agregarEstilosConfiguracion();

    if (typeof logger !== 'undefined') {
      logger.info('Panel de configuración mostrado');
    }

  } catch (error) {
    console.error('Error mostrando panel de configuración:', error);
    if (typeof logger !== 'undefined') {
      logger.error('Error mostrando panel de configuración:', error);
    }
  }
}

/**
 * Cierra el panel de configuración
 */
function cerrarPanelConfiguracion() {
  const overlay = document.getElementById('config-overlay');
  if (overlay) {
    overlay.classList.remove('show');
    setTimeout(() => {
      overlay.remove();
    }, 300);
  }
}

/**
 * Agrega estilos CSS para el panel de configuración
 */
function agregarEstilosConfiguracion() {
  if (document.getElementById('estilos-configuracion')) {
    return;
  }

  const estilos = document.createElement('style');
  estilos.id = 'estilos-configuracion';
  estilos.textContent = `
    /* Panel de configuración */
    .config-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
      opacity: 0;
      visibility: hidden;
      transition: all 0.3s ease;
    }
    
    .config-overlay.show {
      opacity: 1;
      visibility: visible;
    }
    
    .config-panel {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 800px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      transform: scale(0.9);
      transition: transform 0.3s ease;
    }
    
    .config-overlay.show .config-panel {
      transform: scale(1);
    }
    
    .config-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
      border-radius: 12px 12px 0 0;
    }
    
    .config-header h2 {
      margin: 0;
      color: #333;
      font-size: 20px;
    }
    
    .config-close {
      background: none;
      border: none;
      font-size: 28px;
      cursor: pointer;
      color: #666;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background 0.2s;
    }
    
    .config-close:hover {
      background: #e0e0e0;
      color: #333;
    }
    
    .config-content {
      padding: 20px;
    }
    
    .config-section {
      margin-bottom: 24px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    
    .config-section h3 {
      margin: 0 0 16px 0;
      color: #333;
      font-size: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .config-item {
      background: white;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 12px;
      border: 1px solid #e0e0e0;
    }
    
    .config-item-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    
    .config-label {
      font-weight: 600;
      color: #333;
    }
    
    .config-status {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    
    .config-status.enabled {
      background: #e8f5e9;
      color: #2e7d32;
    }
    
    .config-status.disabled {
      background: #ffebee;
      color: #c62828;
    }
    
    .config-details p {
      margin: 4px 0;
      font-size: 13px;
      color: #666;
    }
    
    .config-message {
      font-style: italic;
      color: #888 !important;
      font-size: 12px !important;
    }
    
    .config-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
    }
    
    .config-item-small {
      background: white;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid #e0e0e0;
      text-align: center;
    }
    
    .config-item-small .config-label {
      display: block;
      font-size: 12px;
      color: #666;
      margin-bottom: 4px;
    }
    
    .config-item-small .config-value {
      font-size: 16px;
      font-weight: 600;
      color: #333;
    }
    
    .buildings-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
    }
    
    .building-card {
      background: white;
      padding: 16px;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
    }
    
    .building-card h4 {
      margin: 0 0 12px 0;
      color: #1976d2;
      font-size: 16px;
    }
    
    .building-card p {
      margin: 4px 0;
      font-size: 13px;
      color: #666;
    }
    
    .priority-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }
    
    .priority-item {
      background: #e3f2fd;
      color: #1976d2;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .config-footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding: 16px 20px;
      border-top: 1px solid #e0e0e0;
      background: #f8f9fa;
      border-radius: 0 0 12px 12px;
    }
    
    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s;
    }
    
    .btn-primary {
      background: #2196f3;
      color: white;
    }
    
    .btn-primary:hover {
      background: #1976d2;
    }
    
    .btn-secondary {
      background: #f5f5f5;
      color: #333;
    }
    
    .btn-secondary:hover {
      background: #e0e0e0;
    }
  `;

  document.head.appendChild(estilos);
}

/**
 * Resetea toda la configuración a valores por defecto
 */
function resetearConfiguracionCompleta() {
  try {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: '¿Restaurar configuración por defecto?',
        text: 'Se perderán todos los cambios realizados',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#4CAF50',
        cancelButtonColor: '#f44336',
        confirmButtonText: 'Sí, restaurar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          const secciones = ['validaciones', 'asignacion', 'edificios', 'prioridades'];
          secciones.forEach(seccion => {
            resetearConfiguracion(seccion);
          });
          
          mostrarPanelConfiguracion();
          
          if (typeof mostrarNotificacion !== 'undefined') {
            mostrarNotificacion('Configuración restaurada a valores por defecto', 'exito');
          }
          
          if (typeof logger !== 'undefined') {
            logger.info('Configuración reseteada a defaults');
          }
        }
      });
    } else {
      // Si no hay Swal, preguntar con confirm
      if (confirm('¿Restaurar configuración por defecto? Se perderán todos los cambios realizados.')) {
        const secciones = ['validaciones', 'asignacion', 'edificios', 'prioridades'];
        secciones.forEach(seccion => {
          resetearConfiguracion(seccion);
        });
        
        mostrarPanelConfiguracion();
        console.log('Configuración restaurada a valores por defecto');
      }
    }
  } catch (error) {
    console.error('Error reseteando configuración:', error);
  }
}

/**
 * Exporta la configuración actual a un archivo JSON
 */
function exportarConfiguracionActual() {
  try {
    const configExport = exportarConfiguracion();
    const json = JSON.stringify(configExport, null, 2);
    
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `configuracion_sistema_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    if (typeof mostrarNotificacion !== 'undefined') {
      mostrarNotificacion('Configuración exportada exitosamente', 'exito');
    }
    
    if (typeof logger !== 'undefined') {
      logger.info('Configuración exportada');
    }
  } catch (error) {
    console.error('Error exportando configuración:', error);
    if (typeof mostrarNotificacion !== 'undefined') {
      mostrarNotificacion(`Error exportando: ${error.message}`, 'error');
    }
  }
}

// ============================================
// INICIALIZACIÓN Y LOGGING
// ============================================

// Log de inicialización del sistema de configuración
if (typeof logger !== 'undefined') {
  logger.info('Sistema de configuración centralizada inicializado - Compatible con Apps Script');
  logger.debug('Configuración disponible:', JSON.stringify(CONFIG, null, 2));
}

// Verificar configuraciones críticas al cargar
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function() {
    try {
      const configsCriticas = [
        'validaciones.accesibilidad',
        'validaciones.capacidad', 
        'edificios',
        'asignacion'
      ];
      
      configsCriticas.forEach(configPath => {
        if (!validarConfiguracion(configPath)) {
          if (typeof logger !== 'undefined') {
            logger.warn(`Configuración crítica no válida: ${configPath}`);
          }
        }
      });
      
      if (typeof logger !== 'undefined') {
        logger.info('Verificación de configuraciones críticas completada');
      }
      
    } catch (error) {
      if (typeof logger !== 'undefined') {
        logger.error('Error verificando configuraciones críticas:', error);
      }
    }
  });
}
