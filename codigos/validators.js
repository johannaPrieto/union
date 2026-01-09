/**
 * Módulo de Validadores - Compatible con Google Apps Script
 * Archivo: validators.js
 * 
 * Funcionalidades:
 * - Validación de datos de entrada
 * - Validación de archivos CSV
 * - Validación de estructuras de horario
 * - Validación de asignaciones
 */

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
  },
  
  /**
   * Valida formato de email
   */
  email(valor, campo = 'Email') {
    if (!valor) return { valido: true }; // Opcional
    
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(valor)) {
      return { valido: false, mensaje: `${campo} no tiene un formato válido` };
    }
    return { valido: true };
  },
  
  /**
   * Valida longitud de texto
   */
  longitud(valor, min, max, campo = 'Campo') {
    if (typeof valor !== 'string') {
      return { valido: false, mensaje: `${campo} debe ser texto` };
    }
    
    if (valor.length < min || valor.length > max) {
      return { 
        valido: false, 
        mensaje: `${campo} debe tener entre ${min} y ${max} caracteres` 
      };
    }
    return { valido: true };
  },
  
  /**
   * Valida que sea un valor positivo
   */
  positivo(valor, campo = 'Campo') {
    const resultado = this.esNumero(valor, campo);
    if (!resultado.valido) return resultado;
    
    if (resultado.valor <= 0) {
      return { valido: false, mensaje: `${campo} debe ser mayor a 0` };
    }
    return { valido: true, valor: resultado.valor };
  }
};

// ============================================
// VALIDADOR DE ARCHIVOS CSV
// ============================================

/**
 * Validador de archivos CSV
 */
const ValidadorCSV = {
  /**
   * Valida la estructura básica de un CSV
   */
  validarEstructura(contenido, columnasRequeridas = []) {
    const errores = [];
    
    // Verificar que haya contenido
    if (!contenido || typeof contenido !== 'string') {
      errores.push('El archivo está vacío o no tiene contenido válido');
      return { valido: false, errores };
    }
    
    // Dividir en líneas
    const lineas = contenido.trim().split(/\r?\n/);
    
    if (lineas.length < 2) {
      errores.push('El archivo debe tener al menos una cabecera y una fila de datos');
      return { valido: false, errores };
    }
    
    // Validar cabecera
    const cabecera = this._parsearLineaCSV(lineas[0]);
    
    if (columnasRequeridas.length > 0) {
      const columnasFaltantes = columnasRequeridas.filter(
        col => !cabecera.some(c => c.toLowerCase().trim() === col.toLowerCase())
      );
      
      if (columnasFaltantes.length > 0) {
        errores.push(`Faltan columnas requeridas: ${columnasFaltantes.join(', ')}`);
      }
    }
    
    // Validar que todas las filas tengan el mismo número de columnas
    const numColumnas = cabecera.length;
    for (let i = 1; i < lineas.length; i++) {
      const fila = this._parsearLineaCSV(lineas[i]);
      if (fila.length !== numColumnas) {
        errores.push(`Línea ${i + 1}: Número de columnas inconsistente (esperado: ${numColumnas}, encontrado: ${fila.length})`);
      }
    }
    
    return {
      valido: errores.length === 0,
      errores,
      cabecera,
      totalLineas: lineas.length,
      columnas: numColumnas
    };
  },
  
  /**
   * Valida un archivo de horario
   */
  validarArchivoHorario(contenido) {
    const columnasRequeridas = [
      'clave', 'materia', 'grupo', 'carrera', 'edificio',
      'salon', 'dia', 'hora_inicio', 'hora_fin', 'profesor'
    ];
    
    const resultado = this.validarEstructura(contenido, columnasRequeridas);
    
    if (!resultado.valido) {
      return resultado;
    }
    
    // Validar datos específicos
    const errores = [];
    const lineas = contenido.trim().split(/\r?\n/);
    const datos = lineas.slice(1).map(linea => {
      const valores = this._parsearLineaCSV(linea);
      const cabecera = this._parsearLineaCSV(lineas[0]);
      const fila = {};
      cabecera.forEach((col, idx) => {
        fila[col.toLowerCase()] = valores[idx];
      });
      return fila;
    });
    
    // Validar horas
    const horasValidas = datos.every(d => {
      const inicio = this._parsearHora(d.hora_inicio);
      const fin = this._parsearHora(d.hora_fin);
      return inicio !== null && fin !== null && inicio < fin;
    });
    
    if (!horasValidas) {
      errores.push('Alguna clase tiene horas inválidas (inicio >= fin)');
    }
    
    return {
      valido: errores.length === 0,
      errores: [...resultado.errores, ...errores],
      datos,
      cabecera: resultado.cabecera
    };
  },
  
  /**
   * Parsea una línea CSV manejando comillas
   */
  _parsearLineaCSV(linea) {
    const resultado = [];
    let actual = '';
    let enComillas = false;
    
    for (let i = 0; i < linea.length; i++) {
      const char = linea[i];
      
      if (char === '"') {
        if (enComillas && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else {
          enComillas = !enComillas;
        }
      } else if (char === ',' && !enComillas) {
        resultado.push(actual.trim());
        actual = '';
      } else {
        actual += char;
      }
    }
    
    resultado.push(actual.trim());
    return resultado;
  },
  
  /**
   * Parsea una hora en formato HH:MM
   */
  _parsearHora(horaStr) {
    if (!horaStr) return null;
    
    const partes = horaStr.toString().split(':');
    if (partes.length !== 2) return null;
    
    const horas = parseInt(partes[0], 10);
    const minutos = parseInt(partes[1], 10);
    
    if (isNaN(horas) || isNaN(minutos)) return null;
    if (horas < 0 || horas > 23 || minutos < 0 || minutos > 59) return null;
    
    return horas * 60 + minutos;
  }
};

// ============================================
// VALIDADOR DE ESTRUCTURAS DE HORARIO
// ============================================

/**
 * Validador de estructuras de horario
 */
const ValidadorHorario = {
  /**
   * Valida un objeto Horario
   */
  validarHorario(horario) {
    const errores = [];
    
    if (!horario.dias || !Array.isArray(horario.dias)) {
      errores.push('El horario debe tener una propiedad "dias" como array');
    }
    
    if (!horario.horaInicio) {
      errores.push('El horario debe tener "horaInicio" definido');
    }
    
    if (!horario.horaFin) {
      errores.push('El horario debe tener "horaFin" definido');
    }
    
    if (horario.horaInicio && horario.horaFin) {
      const inicio = ValidadorCSV._parsearHora(horario.horaInicio);
      const fin = ValidadorCSV._parsearHora(horario.horaFin);
      
      if (inicio >= fin) {
        errores.push('horaInicio debe ser menor que horaFin');
      }
    }
    
    return {
      valido: errores.length === 0,
      errores
    };
  },
  
  /**
   * Valida una asignación de salón
   */
  validarAsignacion(asignacion) {
    const errores = [];
    
    if (!asignacion.clase) {
      errores.push('La asignación debe tener una clase');
    }
    
    if (!asignacion.salon) {
      errores.push('La asignación debe tener un salón');
    }
    
    if (!asignacion.horario) {
      errores.push('La asignación debe tener un horario');
    }
    
    // Verificar conflicto
    if (asignacion.clase && asignacion.salon) {
      // Aquí se verificaría el conflicto de horario
    }
    
    return {
      valido: errores.length === 0,
      errores
    };
  }
};

// ============================================
// VALIDADOR DE GRUPOS Y CLASES
// ============================================

/**
 * Validador de grupos y clases
 */
const ValidadorAcademico = {
  /**
   * Valida la estructura de un grupo
   */
  validarGrupo(grupo) {
    const errores = [];
    
    if (!grupo.id) {
      errores.push('El grupo debe tener un ID');
    }
    
    if (!grupo.nombre && !grupo.codigo) {
      errores.push('El grupo debe tener un nombre o código');
    }
    
    if (grupo.alumnos !== undefined && !Array.isArray(grupo.alumnos)) {
      errores.push('Los alumnos del grupo deben ser un array');
    }
    
    return {
      valido: errores.length === 0,
      errores
    };
  },
  
  /**
   * Valida la estructura de una clase
   */
  validarClase(clase) {
    const errores = [];
    
    if (!clase.id) {
      errores.push('La clase debe tener un ID');
    }
    
    if (!clase.materia) {
      errores.push('La clase debe tener una materia');
    }
    
    if (!clase.grupo) {
      errores.push('La clase debe tener un grupo');
    }
    
    return {
      valido: errores.length === 0,
      errores
    };
  }
};

// ============================================
// EXPORTACIÓN GLOBAL
// ============================================

if (typeof window !== 'undefined') {
  window.Validador = Validador;
  window.ValidadorCSV = ValidadorCSV;
  window.ValidadorHorario = ValidadorHorario;
  window.ValidadorAcademico = ValidadorAcademico;
}

if (typeof globalThis !== 'undefined') {
  globalThis.Validador = Validador;
  globalThis.ValidadorCSV = ValidadorCSV;
  globalThis.ValidadorHorario = ValidadorHorario;
  globalThis.ValidadorAcademico = ValidadorAcademico;
}

// Log de inicialización
if (typeof logger !== 'undefined') {
  logger.info('Módulo de validadores inicializado - Compatible con Apps Script');
}
