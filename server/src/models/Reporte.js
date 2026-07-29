const { pool } = require('../config/database');

class Reporte {
  static async resumenAportes(mes) {
    let socioWhere = "WHERE s.Estado = 'A'";
    const socioParams = [];

    const [socios] = await pool.query(
      `SELECT s.idSocio, s.Codigo, s.Nombres, s.Apellido_paterno, s.Apellido_materno, s.Telefono
       FROM Socio s ${socioWhere} ORDER BY s.Codigo`,
      socioParams
    );

    const params = mes ? [mes] : [];
    const [aportes] = await pool.query(
      `SELECT a.Socio_idSocio, a.Monto, a.periodo, a.Fecha_pago
       FROM Aporte a
       ${mes ? 'WHERE a.periodo = ?' : ''}`,
      params
    );

    const aportesPorSocio = {};
    aportes.forEach(a => {
      if (!aportesPorSocio[a.Socio_idSocio]) aportesPorSocio[a.Socio_idSocio] = [];
      aportesPorSocio[a.Socio_idSocio].push(a);
    });

    const [config] = await pool.query("SELECT Aporte_minimo FROM Configuracion WHERE idConfiguracion = 1");
    const aporteMinimo = parseFloat(config[0]?.Aporte_minimo || 50);

    const resultado = socios.map(s => {
      const aportesSocio = aportesPorSocio[s.idSocio] || [];
      const totalPagado = aportesSocio.reduce((sum, a) => sum + parseFloat(a.Monto), 0);

      return {
        idSocio: s.idSocio,
        Codigo: s.Codigo,
        Nombres: s.Nombres,
        Apellido_paterno: s.Apellido_paterno,
        total_pagado: totalPagado,
        estado: aportesSocio.length > 0 ? 'al_dia' : 'pendiente'
      };
    });

    const totalEsperado = socios.length * aporteMinimo;
    const totalRecaudado = resultado.reduce((sum, r) => sum + r.total_pagado, 0);
    const morosos = resultado.filter(r => r.estado === 'pendiente');

    return {
      mes_consulta: mes || 'Todos',
      aporte_minimo: aporteMinimo,
      total_miembros: socios.length,
      total_recaudado: totalRecaudado,
      total_esperado: totalEsperado,
      porcentaje_cobro: totalEsperado > 0 ? Math.round((totalRecaudado / totalEsperado) * 100) : 0,
      miembros_morosos: morosos.length,
      detalle: resultado
    };
  }

  static async estadoCuenta(socio_id) {
    const [socioRows] = await pool.query(
      `SELECT s.* FROM Socio s WHERE s.idSocio = ?`, [socio_id]
    );
    if (!socioRows[0]) return null;
    const socio = socioRows[0];

    const [aportes] = await pool.query(
      `SELECT * FROM Aporte WHERE Socio_idSocio = ? ORDER BY periodo DESC`, [socio_id]
    );

    const [prestamos] = await pool.query(
      `SELECT * FROM Prestamo WHERE Socio_idSocio = ? ORDER BY fecha_solicitud DESC`, [socio_id]
    );

    const [pagos] = await pool.query(
      `SELECT pg.*
       FROM Pagos pg
       JOIN Cuotas c ON pg.Cuotas_idCuotas = c.idCuotas
       JOIN Prestamo p ON pg.Cuotas_Prestamo_idPrestamo = p.idPrestamo
       WHERE p.Socio_idSocio = ?
       ORDER BY pg.Fecha_pago DESC`, [socio_id]
    );

    const totalAportes = aportes.reduce((sum, a) => sum + parseFloat(a.Monto), 0);

    const prestamosActivos = prestamos.filter(p => ['DESEMBOLSADO', 'APROBADO'].includes(p.Estado));
    const saldoPendientePrestamos = prestamosActivos.reduce((sum, p) => sum + parseFloat(p.saldo_pendiente), 0);

    const totalPagadoPrestamos = pagos.reduce((sum, p) => sum + parseFloat(p.Monto), 0);

    return {
      socio,
      resumen: {
        total_aportes: totalAportes,
        total_prestamos_recibidos: prestamos.reduce((sum, p) => sum + parseFloat(p.Monto), 0),
        prestamos_activos: prestamosActivos.length,
        saldo_pendiente_prestamos: saldoPendientePrestamos,
        total_pagado_prestamos: totalPagadoPrestamos,
        saldo_disponible: totalAportes - saldoPendientePrestamos
      },
      aportes,
      prestamos,
      pagos
    };
  }

  static async prestamosConSaldo() {
    const [prestamos] = await pool.query(
      `SELECT p.*, s.Nombres, s.Apellido_paterno, s.Apellido_materno, s.Telefono,
              DATEDIFF(CURDATE(), p.fecha_desembolso) as dias_desde_desembolso
       FROM Prestamo p
       JOIN Socio s ON p.Socio_idSocio = s.idSocio
       WHERE p.Estado IN ('DESEMBOLSADO', 'APROBADO')
       ORDER BY p.saldo_pendiente DESC`
    );

    const totalSaldo = prestamos.reduce((sum, p) => sum + parseFloat(p.saldo_pendiente), 0);
    const totalDesembolsado = prestamos.reduce((sum, p) => sum + parseFloat(p.Monto), 0);

    return {
      total_prestamos_activos: prestamos.length,
      total_saldo_pendiente: totalSaldo,
      total_desembolsado: totalDesembolsado,
      prestamos
    };
  }

  static async resumenFinanciero() {
    const [totalAportes] = await pool.query(
      "SELECT COUNT(*) as total, SUM(Monto) as suma FROM Aporte"
    );
    const [totalPrestamos] = await pool.query(
      "SELECT COUNT(*) as total, SUM(Monto) as suma FROM Prestamo WHERE Estado != 'RECHAZADO'"
    );
    const [prestamosActivos] = await pool.query(
      "SELECT COUNT(*) as total, SUM(saldo_pendiente) as saldo FROM Prestamo WHERE Estado = 'DESEMBOLSADO'"
    );
    const [totalPagos] = await pool.query(
      "SELECT COUNT(*) as total, SUM(Monto) as suma FROM Pagos"
    );
    const [totalSocios] = await pool.query(
      "SELECT COUNT(*) as total FROM Socio WHERE Estado = 'A'"
    );

    const [movimientos] = await pool.query(
      `SELECT fecha_movimiento, tipo, concepto, monto
       FROM MovimientoCaja
       ORDER BY fecha_movimiento DESC
       LIMIT 10`
    );

    const [config] = await pool.query("SELECT * FROM Configuracion WHERE idConfiguracion = 1");
    const configData = config[0] || {};
    const porcentajeReserva = parseFloat(configData.Porcentaje_reserva || 10);

    const aportes = parseFloat(totalAportes[0].suma || 0);
    const prestamos = parseFloat(totalPrestamos[0].suma || 0);
    const pagos = parseFloat(totalPagos[0].suma || 0);
    const saldoPendiente = parseFloat(prestamosActivos[0]?.saldo || 0);
    const reserva = aportes * (porcentajeReserva / 100);

    return {
      total_miembros: totalSocios[0].total,
      aportes: {
        total_recibido: aportes,
        total_registrados: totalAportes[0].total
      },
      prestamos: {
        total_desembolsado: prestamos,
        saldo_pendiente: saldoPendiente,
        total_registrados: totalPrestamos[0].total,
        activos: prestamosActivos[0]?.total || 0
      },
      pagos: {
        total_recibido: pagos,
        total_pagos: totalPagos[0].total
      },
      fondo: {
        disponible: aportes - saldoPendiente,
        reserva_estimada: reserva,
        patrimonio: aportes - saldoPendiente - reserva
      },
      movimientos: movimientos,
      configuracion: { porcentaje_reserva: porcentajeReserva, ...configData }
    };
  }
}

module.exports = Reporte;
