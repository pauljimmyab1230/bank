const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'pauljimmyAB1230',
  database: process.env.DB_NAME || 'mydb',
};

const HASH_CACHE = {};
async function hash(pw) {
  if (!HASH_CACHE[pw]) HASH_CACHE[pw] = await bcrypt.hash(pw, 10);
  return HASH_CACHE[pw];
}

async function run() {
  const conn = await mysql.createConnection(DB_CONFIG);
  console.log('Conectado a la base de datos.\n');

  try {
    await conn.beginTransaction();

    // ============================================================
    // CLEANUP - Clear all transactional data
    // ============================================================
    console.log('Limpiando datos existentes...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE Asistencia');
    await conn.query('TRUNCATE TABLE Acta');
    await conn.query('TRUNCATE TABLE Reunion');
    await conn.query('TRUNCATE TABLE MovimientoCaja');
    await conn.query('TRUNCATE TABLE Gasto');
    await conn.query('TRUNCATE TABLE Pagos');
    await conn.query('TRUNCATE TABLE Cuotas');
    await conn.query('TRUNCATE TABLE Prestamo');
    await conn.query('TRUNCATE TABLE Aporte');
    await conn.query('TRUNCATE TABLE Socio');
    await conn.query('TRUNCATE TABLE Configuracion');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // ============================================================
    // 1. CONFIGURACION
    // ============================================================
    console.log('1. Insertando configuracion...');
    await conn.query(`DELETE FROM Configuracion`);
    await conn.query(`
      INSERT INTO Configuracion (Nombre_banquito, RUC, Direccion, Telefono, Correo, Logo, Moneda, Tasa_interes_default, Aporte_minimo)
      VALUES ('Fondos Rotatorios "La Confianza"', '20512345679', 'Av. Principal 123, Chiclayo', '074123456', 'contacto@laconfianza.org', '', 'S/', 12.00, 50.00)
    `);

    // ============================================================
    // 2. USUARIOS (4 adicionales al admin)
    // ============================================================
    console.log('2. Insertando usuarios...');
    const adminHash = await hash('Admin123!');
    const userHash = await hash('User123!');

    await conn.query(`DELETE FROM Usuario WHERE username != 'admin'`);
    await conn.query(`UPDATE Usuario SET password = ?, Nombres = 'Admin', Apellido_paterno = 'Sistema', Apellido_materno = '', Rol = 'ADMINISTRADOR', Estado = 'A', correo = 'admin@laconfianza.org', telefono = '999888777' WHERE username = 'admin'`, [adminHash]);

    const usuarios = [
      ['Carlos', 'Mendoza', 'Rios', 'carlos', userHash, 'carlos@laconfianza.org', '988777666', 'PRESIDENTE', 'A'],
      ['Ana', 'Torres', 'Vargas', 'ana', userHash, 'ana@laconfianza.org', '977666555', 'TESORERO', 'A'],
      ['Luis', 'Garza', 'Flores', 'luis', userHash, 'luis@laconfianza.org', '966555444', 'SECRETARIO', 'A'],
      ['Maria', 'Ramos', 'Diaz', 'maria', userHash, 'maria@laconfianza.org', '955444333', 'TESORERO', 'A'],
    ];
    for (const u of usuarios) {
      await conn.query(
        `INSERT INTO Usuario (Nombres, Apellido_paterno, Apellido_materno, username, password, correo, telefono, Rol, Estado, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'A', NOW())`, u
      );
    }

    // ============================================================
    // 3. SOCIOS (12 socios con diferentes estados y perfil)
    // ============================================================
    console.log('3. Insertando socios...');
    await conn.query(`DELETE FROM Socio`);

    const socios = [
      ['SOC-0001', '10203040', 'Pedro', 'Alvarez', 'Cruz',     'M', '1985-03-15', '911222333', 'Av. Los Olivos 456', '2024-01-10', 'A', 'C'],
      ['SOC-0002', '10203041', 'Rosa', 'Gutierrez', 'Lopez',   'F', '1990-07-22', '922333444', 'Jr. San Martin 789',  '2024-01-10', 'A', 'S'],
      ['SOC-0003', '10203042', 'Miguel', 'Vasquez', 'Ramos',   'M', '1982-11-05', '933444555', 'Calle Lima 321',      '2024-02-15', 'A', 'C'],
      ['SOC-0004', '10203043', 'Carmen', 'Reyes', 'Mora',      'F', '1988-01-30', '944555666', 'Av. Ejercito 654',    '2024-03-01', 'A', 'V'],
      ['SOC-0005', '10203044', 'Juan', 'Paredes', 'Soto',      'M', '1975-09-12', '955666777', 'Calle Real 987',      '2024-03-01', 'A', 'C'],
      ['SOC-0006', '10203045', 'Lucia', 'Flores', 'Castillo',  'F', '1993-04-18', '966777888', 'Urb. El Parque 147',  '2024-04-10', 'A', 'S'],
      ['SOC-0007', '10203046', 'Roberto', 'Chavez', 'Huamani', 'M', '1980-06-25', '977888999', 'Av. Balta 258',       '2024-05-20', 'A', 'C'],
      ['SOC-0008', '10203047', 'Elena', 'Diaz', 'Ponce',       'F', '1995-12-08', '988999000', 'Jr. Prospero 369',    '2024-06-15', 'A', 'V'],
      ['SOC-0009', '10203048', 'Fernando', 'Luna', 'Cabrera',  'M', '1987-08-03', '911000111', 'Calle Amazonas 741',  '2024-07-01', 'A', 'C'],
      ['SOC-0010', '10203049', 'Sandra', 'Morales', 'Silva',   'F', '1991-02-14', '922111222', 'Av. La Cultura 852',  '2024-08-10', 'I', 'S'],  // INACTIVA
      ['SOC-0011', '10203050', 'Jorge', 'Rojas', 'Vega',       'M', '1978-10-20', '933222333', 'Calle Union 963',     '2024-09-01', 'R', 'C'],  // RETIRADO
      ['SOC-0012', '10203051', 'Patricia', 'Soto', 'Mendez',   'F', '1994-05-27', '944333444', 'Urb. San Isidro 159', '2025-01-15', 'S', 'V'],  // SUSPENDIDA
    ];
    for (const s of socios) {
      await conn.query(
        `INSERT INTO Socio (Codigo, Dni, Nombres, Apellido_paterno, Apellido_materno, Genero, Fecha_nacimiento, Telefono, Direccion, Fecha_ingreso, Estado, Estado_Civil)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, s
      );
    }

    // ============================================================
    // 4. APORTES (varios meses, varios socios activos)
    // ============================================================
    console.log('4. Insertando aportes y movimientos de caja...');
    let saldoCaja = 0;
    const movimientos = [];

    const aportesData = [
      // Enero 2026
      [1, '2026-01', 50, 'SOC-0001'],
      [2, '2026-01', 50, 'SOC-0002'],
      [3, '2026-01', 50, 'SOC-0003'],
      [4, '2026-01', 50, 'SOC-0004'],
      [5, '2026-01', 50, 'SOC-0005'],
      // Febrero 2026
      [1, '2026-02', 55, 'SOC-0001'],
      [2, '2026-02', 55, 'SOC-0002'],
      [3, '2026-02', 55, 'SOC-0003'],
      [4, '2026-02', 55, 'SOC-0004'],
      [5, '2026-02', 55, 'SOC-0005'],
      [6, '2026-02', 45, 'SOC-0006'],
      // Marzo 2026
      [1, '2026-03', 50, 'SOC-0001'],
      [3, '2026-03', 50, 'SOC-0003'],
      [4, '2026-03', 50, 'SOC-0004'],
      [5, '2026-03', 50, 'SOC-0005'],
      [6, '2026-03', 50, 'SOC-0006'],
      // Abril 2026
      [1, '2026-04', 40, 'SOC-0001'],
      [3, '2026-04', 40, 'SOC-0003'],
      [7, '2026-04', 40, 'SOC-0007'],
      // Mayo 2026
      [1, '2026-05', 60, 'SOC-0001'],
      [2, '2026-05', 60, 'SOC-0002'],
      [3, '2026-05', 60, 'SOC-0003'],
      [4, '2026-05', 60, 'SOC-0004'],
      [5, '2026-05', 60, 'SOC-0005'],
      [6, '2026-05', 60, 'SOC-0006'],
      [7, '2026-05', 60, 'SOC-0007'],
      [8, '2026-05', 60, 'SOC-0008'],
      [9, '2026-05', 60, 'SOC-0009'],
      // Junio 2026
      [1, '2026-06', 50, 'SOC-0001'],
      [2, '2026-06', 50, 'SOC-0002'],
      [3, '2026-06', 50, 'SOC-0003'],
      [4, '2026-06', 50, 'SOC-0004'],
      [5, '2026-06', 50, 'SOC-0005'],
      [6, '2026-06', 50, 'SOC-0006'],
      [7, '2026-06', 50, 'SOC-0007'],
      [8, '2026-06', 50, 'SOC-0008'],
      [9, '2026-06', 50, 'SOC-0009'],
      // Julio 2026 (parcial - algunos aun no pagan)
      [1, '2026-07', 65, 'SOC-0001'],
      [2, '2026-07', 65, 'SOC-0002'],
      [3, '2026-07', 65, 'SOC-0003'],
      [4, '2026-07', 65, 'SOC-0004'],
      [5, '2026-07', 65, 'SOC-0005'],
      [7, '2026-07', 65, 'SOC-0007'],
      [9, '2026-07', 65, 'SOC-0009'],
    ];

    let aporteId = 1;
    for (const [socioIdx, periodo, monto, codigo] of aportesData) {
      const fechaPago = `${periodo}-05`;
      const metodoPago = ['EFECTIVO', 'YAPE', 'TRANSFERENCIA'][aporteId % 3];
      await conn.query(
        `INSERT INTO Aporte (idAporte, Fecha_pago, periodo, Metodo_pago, Monto, Socio_idSocio, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [aporteId, fechaPago, periodo, metodoPago, monto, socioIdx]
      );
      saldoCaja += monto;
      await conn.query(
        `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Usuario_idUsuario)
         VALUES (?, 'INGRESO', 'APORTE', ?, ?, ?, 1)`,
        [fechaPago, `Aporte #${aporteId} - Periodo ${periodo}`, monto, saldoCaja]
      );
      aporteId++;
    }

    // ============================================================
    // 5. PRESTAMOS (5 en diferentes estados)
    // ============================================================
    console.log('5. Insertando prestamos...');

    // Prestamo 1: DESEMBOLSADO con pagos parciales (cuotas en diferentes estados)
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, fecha_aprobacion, fecha_desembolso, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000001', '2026-02-01 10:00:00', '2026-02-03 09:00:00', '2026-02-05 14:00:00', 2000.00, 12.00, 6, 1333.33, 'Capital de trabajo', 'DESEMBOLSADO', 1, 1)
    `);
    saldoCaja -= 2000;
    await conn.query(
      `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Usuario_idUsuario)
       VALUES ('2026-02-05', 'EGRESO', 'PRESTAMO', 'Desembolso PRE-000001 - Pedro Alvarez', 2000, ?, 1)`,
      [saldoCaja]
    );

    // Cuotas Prestamo 1: 3 pagadas, 1 parcial, 2 pendientes
    const cuotasP1 = [
      [1, '2026-03-05', 333.33, 20.00, 353.33, 'PAGADA'],
      [2, '2026-04-05', 333.33, 16.67, 350.00, 'PAGADA'],
      [3, '2026-05-05', 333.33, 13.33, 346.66, 'PAGADA'],
      [4, '2026-06-05', 333.33, 10.00, 343.33, 'PARCIAL'],
      [5, '2026-07-05', 333.33, 6.67, 340.00, 'PENDIENTE'],
      [6, '2026-08-05', 333.33, 3.33, 336.66, 'PENDIENTE'],
    ];
    for (const [num, fec, cap, int, tot, est] of cuotasP1) {
      await conn.query(
        `INSERT INTO Cuotas (Numero_cuota, Fecha_Vencimiento, Capital, Interes, Total, Saldo_pendiente, Estado, Prestamo_idPrestamo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [num, fec, cap, int, tot, tot, est]
      );
    }

    // Pagos para cuotas 1-3 (completas) y 4 (parcial)
    const pagosP1 = [
      [1, '2026-03-04', 353.33, 'EFECTIVO', 'REC-001', 1],
      [2, '2026-04-03', 350.00, 'YAPE', 'REC-002', 2],
      [3, '2026-05-06', 346.66, 'TRANSFERENCIA', 'OP-78945', 3],
      [4, '2026-06-04', 150.00, 'EFECTIVO', 'REC-003', 4],  // parcial
    ];
    for (const [cuotaId, fec, monto, metodo, op, _] of pagosP1) {
      await conn.query(
        `INSERT INTO Pagos (numero_recibo, Fecha_pago, Monto, Metodo_pago, numero_operacion, Estado, Cuotas_idCuotas, Cuotas_Prestamo_idPrestamo, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, 'REGISTRADO', ?, 1, 1)`,
        [op, fec, monto, metodo, op === 'OP-78945' ? '78945' : null, cuotaId]
      );
      saldoCaja += monto;
      await conn.query(
        `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Usuario_idUsuario)
         VALUES (?, 'INGRESO', 'PAGO', ?, ?, ?, 1)`,
        [fec, `Pago cuota #${cuotaId} - PRE-000001`, monto, saldoCaja]
      );
    }

    // Prestamo 2: DESEMBOLSADO, sin pagos, cuotas en mora
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, fecha_aprobacion, fecha_desembolso, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000002', '2026-03-10 11:00:00', '2026-03-12 10:00:00', '2026-03-15 16:00:00', 3000.00, 15.00, 6, 3000.00, 'Emergencia medica', 'DESEMBOLSADO', 3, 1)
    `);
    saldoCaja -= 3000;
    await conn.query(
      `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Usuario_idUsuario)
       VALUES ('2026-03-15', 'EGRESO', 'PRESTAMO', 'Desembolso PRE-000002 - Miguel Vasquez', 3000, ?, 1)`,
      [saldoCaja]
    );

    // Cuotas Prestamo 2: vencidas (sin pagos, fecha pasada)
    const cuotasP2 = [
      [1, '2026-04-15', 500.00, 37.50, 537.50, 'PENDIENTE'],
      [2, '2026-05-15', 500.00, 33.33, 533.33, 'PENDIENTE'],
      [3, '2026-06-15', 500.00, 29.17, 529.17, 'PENDIENTE'],
      [4, '2026-07-15', 500.00, 25.00, 525.00, 'PENDIENTE'],
      [5, '2026-08-15', 500.00, 20.83, 520.83, 'PENDIENTE'],
      [6, '2026-09-15', 500.00, 16.67, 516.67, 'PENDIENTE'],
    ];
    for (const [num, fec, cap, int, tot, est] of cuotasP2) {
      await conn.query(
        `INSERT INTO Cuotas (Numero_cuota, Fecha_Vencimiento, Capital, Interes, Total, Saldo_pendiente, Estado, Prestamo_idPrestamo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 2)`,
        [num, fec, cap, int, tot, tot, est]
      );
    }

    // Prestamo 3: APROBADO (esperando desembolso)
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, fecha_aprobacion, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000003', '2026-06-20 09:00:00', '2026-06-22 14:00:00', 1500.00, 10.00, 4, 1500.00, 'Estudios', 'APROBADO', 4, 1)
    `);
    // Cuotas Prestamo 3 (aprobado, cuotas creadas automaticamente por el modelo pero INSERT directa)
    const cuotasP3 = [
      [1, '2026-07-22', 375.00, 12.50, 387.50, 'PENDIENTE'],
      [2, '2026-08-22', 375.00, 8.85, 383.85, 'PENDIENTE'],
      [3, '2026-09-22', 375.00, 5.21, 380.21, 'PENDIENTE'],
      [4, '2026-10-22', 375.00, 1.56, 376.56, 'PENDIENTE'],
    ];
    for (const [num, fec, cap, int, tot, est] of cuotasP3) {
      await conn.query(
        `INSERT INTO Cuotas (Numero_cuota, Fecha_Vencimiento, Capital, Interes, Total, Saldo_pendiente, Estado, Prestamo_idPrestamo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 3)`,
        [num, fec, cap, int, tot, tot, est]
      );
    }

    // Prestamo 4: SOLICITADO (nuevo, pendiente de aprobacion)
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000004', '2026-07-10 08:30:00', 1000.00, 12.00, 3, 1000.00, 'Compra de equipo', 'SOLICITADO', 5, 1)
    `);

    // Prestamo 5: CANCELADO (fue desembolsado y luego cancelado)
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, fecha_aprobacion, fecha_desembolso, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000005', '2025-11-01 10:00:00', '2025-11-03 09:00:00', '2025-11-05 14:00:00', 800.00, 12.00, 3, 0.00, 'Prestamo cancelado', 'CANCELADO', 7, 1)
    `);
    // Cuotas Prestamo 5 (cancelado - todas pagadas)
    const cuotasP5 = [
      [1, '2025-12-05', 266.67, 8.00, 274.67, 'PAGADA'],
      [2, '2026-01-05', 266.67, 5.33, 272.00, 'PAGADA'],
      [3, '2026-02-05', 266.66, 2.67, 269.33, 'PAGADA'],
    ];
    for (const [num, fec, cap, int, tot, est] of cuotasP5) {
      await conn.query(
        `INSERT INTO Cuotas (Numero_cuota, Fecha_Vencimiento, Capital, Interes, Total, Saldo_pendiente, Estado, Prestamo_idPrestamo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 5)`,
        [num, fec, cap, int, tot, tot, est]
      );
    }

    // Prestamo 6: RECHAZADO
    await conn.query(`
      INSERT INTO Prestamo (Numero, fecha_solicitud, Monto, tasa_interes, numero_cuotas, saldo_pendiente, motivo, Estado, Socio_idSocio, Usuario_idUsuario)
      VALUES ('PRE-000006', '2026-05-15 11:00:00', 5000.00, 18.00, 12, 5000.00, 'Inversion en negocio', 'RECHAZADO', 9, 1)
    `);

    // ============================================================
    // 6. GASTOS
    // ============================================================
    console.log('6. Insertando gastos...');
    const gastos = [
      ['CMP-001', '2026-01-15 10:00:00', 'Papel y articulos de oficina', 'Compra mensual de suministros', 85.50, 'EFECTIVO'],
      ['CMP-002', '2026-02-10 14:00:00', 'Servicio de internet', 'Pago mensual internet oficina', 120.00, 'TRANSFERENCIA'],
      ['CMP-003', '2026-03-20 09:00:00', 'Alquiler de sala de reuniones', 'Alquiler para reunion trimestral', 200.00, 'EFECTIVO'],
      ['CMP-004', '2026-04-05 11:00:00', 'Mantenimiento de equipo', 'Reparacion de impresora', 150.00, 'YAPE'],
      ['CMP-005', '2026-05-18 16:00:00', 'Servicio de limpieza', 'Limpieza mensual de oficina', 100.00, 'EFECTIVO'],
      ['CMP-006', '2026-06-12 10:00:00', 'Imprevistos varios', 'Reparacion de cerradura', 75.00, 'EFECTIVO'],
    ];
    for (const [comp, fecha, concepto, desc, monto, metodo] of gastos) {
      const [result] = await conn.query(
        `INSERT INTO Gasto (Numero_comprobante, fecha_gasto, Concepto, Descripcion, Monto, Metodo_pago, estado, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, 'REGISTRADO', 1)`,
        [comp, fecha, concepto, desc, monto, metodo]
      );
      saldoCaja -= monto;
      await conn.query(
        `INSERT INTO MovimientoCaja (fecha_movimiento, tipo, Origen, concepto, monto, SaldoCaja, Usuario_idUsuario, Gasto_idGasto)
         VALUES (?, 'EGRESO', 'GASTO', ?, ?, ?, 1, ?)`,
        [fecha.split(' ')[0], `${concepto} - ${desc}`, monto, saldoCaja, result.insertId]
      );
    }

    // ============================================================
    // 7. REUNIONES
    // ============================================================
    console.log('7. Insertando reuniones...');
    const reuniones = [
      ['REU-000001', '2026-01-20', '2026-01-20 18:00:00', '2026-01-20 20:00:00', 'Local Comunal', 'ORDINARIA', 'Reunion Enero 2026', 'Revision de aportes del mes anterior', ' PROGRAMADA'],
      ['REU-000002', '2026-02-17', '2026-02-17 18:00:00', '2026-02-17 19:30:00', 'Local Comunal', 'ORDINARIA', 'Reunion Febrero 2026', 'Aprobacion de nuevo prestamo', 'PROGRAMADA'],
      ['REU-000003', '2026-03-15', '2026-03-15 17:00:00', '2026-03-15 19:00:00', 'Sala de Conferencias', 'EXTRAORDINARIA', 'Reunion Extraordinaria Marzo', 'Decision sobre prestamo urgente', 'PROGRAMADA'],
      ['REU-000004', '2026-04-21', '2026-04-21 18:00:00', '2026-04-21 20:30:00', 'Local Comunal', 'ORDINARIA', 'Reunion Abril 2026', 'Informe trimestral y nuevos projetos', 'PROGRAMADA'],
      ['REU-000005', '2026-07-21', '2026-07-21 18:00:00', '2026-07-21 20:00:00', 'Local Comunal', 'ORDINARIA', 'Reunion Julio 2026', 'Revision semestral', 'PROGRAMADA'],
    ];
    for (const r of reuniones) {
      await conn.query(
        `INSERT INTO Reunion (Numero, Fecha, hora_inicio, hora_fin, Lugar, Tipo, titulo, Agendas, Estado, Usuario_idUsuario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRIM(?), 1)`, r
      );
    }

    // ============================================================
    // 8. ASISTENCIA
    // ============================================================
    console.log('8. Insertando asistencia...');
    // Reunion 1: socios 1,2,3,4,5 asistieron
    for (let s = 1; s <= 5; s++) {
      await conn.query(
        `INSERT INTO Asistencia (hora_registro, Estado, Reunion_idReunion, Socio_idSocio)
         VALUES ('2026-01-20 18:05:00', 'P', ?, ?)`,
        [1, s]
      );
    }
    // Reunion 2: socios 1,3,5,6,7 asistieron, socio 2 justificada
    const asistR2 = [[1,'P'],[2,'J'],[3,'P'],[5,'P'],[6,'P'],[7,'P']];
    for (const [s, est] of asistR2) {
      await conn.query(
        `INSERT INTO Asistencia (hora_registro, Estado, Reunion_idReunion, Socio_idSocio)
         VALUES (?, ?, 2, ?)`,
        [`2026-02-17 18:${String(5+s*2).padStart(2,'0')}:00`, est, s]
      );
    }
    // Reunion 3: solo 3 socios (baja asistencia)
    for (const s of [1, 4, 7]) {
      await conn.query(
        `INSERT INTO Asistencia (hora_registro, Estado, Reunion_idReunion, Socio_idSocio)
         VALUES ('2026-03-15 17:10:00', 'P', 3, ?)`, [s]
      );
    }

    // ============================================================
    // 9. ACTAS
    // ============================================================
    console.log('9. Insertando actas...');
    await conn.query(`
      INSERT INTO Acta (Numero, fecha_emision, Titulo, Contenido, Estado, Reunion_idReunion)
      VALUES ('ACT-000001', '2026-01-20', 'Acta de Reunion Enero 2026',
        'Se reunió el grupo de fondos rotatorios en el Local Comunal a las 18:00 horas. Se aprobaron los aportes del mes anterior. Se revisó el estado de los prestamos activos. Se acordó aumentar el aporte minimo a S/ 50 para el próximo periodo.',
        'APROBADA', 1)
    `);
    await conn.query(`
      INSERT INTO Acta (Numero, fecha_emision, Titulo, Contenido, Estado, Reunion_idReunion)
      VALUES ('ACT-000002', '2026-02-17', 'Acta de Reunion Febrero 2026',
        'Se aprobaron 3 nuevos préstamos pendientes. Se revisó el cobro de aportes. Se aprobó el presupuesto para gastos de oficina del próximo trimestre. Se acordó realizar una reunión extraordinaria en marzo.',
        'APROBADA', 2)
    `);
    await conn.query(`
      INSERT INTO Acta (Numero, fecha_emision, Titulo, Contenido, Estado, Reunion_idReunion)
      VALUES ('ACT-000003', '2026-04-21', 'Acta de Reunion Abril 2026',
        'Se presentó el informe trimestral. Los aportes han crecido un 15%. Se aprobaron nuevos proyectos de inversión. Se designó un comité para evaluar nuevos socios.',
        'PENDIENTE', 4)
    `);

    await conn.commit();
    console.log('\n✅ ¡Seed completado exitosamente!\n');

    // Resumen
    const [[{ nSocios }]] = await conn.query('SELECT COUNT(*) as nSocios FROM Socio');
    const [[{ nAportes }]] = await conn.query('SELECT COUNT(*) as nAportes FROM Aporte');
    const [[{ nPrestamos }]] = await conn.query('SELECT COUNT(*) as nPrestamos FROM Prestamo');
    const [[{ nCuotas }]] = await conn.query('SELECT COUNT(*) as nCuotas FROM Cuotas');
    const [[{ nPagos }]] = await conn.query('SELECT COUNT(*) as nPagos FROM Pagos WHERE Estado = "REGISTRADO"');
    const [[{ nGastos }]] = await conn.query('SELECT COUNT(*) as nGastos FROM Gasto');
    const [[{ nMovs }]] = await conn.query('SELECT COUNT(*) as nMovs FROM MovimientoCaja');
    const [[{ nReuniones }]] = await conn.query('SELECT COUNT(*) as nReuniones FROM Reunion');
    const [[{ nActas }]] = await conn.query('SELECT COUNT(*) as nActas FROM Acta');
    const [[{ nUsuarios }]] = await conn.query('SELECT COUNT(*) as nUsuarios FROM Usuario');

    console.log('Resumen de datos insertados:');
    console.log(`  Socios:       ${nSocios} (9 activos, 1 inactivo, 1 retirado, 1 suspendido)`);
    console.log(`  Usuarios:     ${nUsuarios} (1 admin, 1 presidente, 2 tesoreros, 1 secretario)`);
    console.log(`  Aportes:      ${nAportes} (Ene-Jul 2026, varios socios)`);
    console.log(`  Prestamos:    ${nPrestamos} (1 DESEMBOLSADO+pagos, 1 DESEMBOLSADO+mora, 1 APROBADO, 1 SOLICITADO, 1 CANCELADO, 1 RECHAZADO)`);
    console.log(`  Cuotas:       ${nCuotas} (pagadas, parciales, pendientes, vencidas)`);
    console.log(`  Pagos:        ${nPagos} (parciales y completos)`);
    console.log(`  Gastos:       ${nGastos} (6 gastos varios)`);
    console.log(`  Movimientos:  ${nMovs} (ingresos y egresos con saldo)`);
    console.log(`  Reuniones:    ${nReuniones} (4 ordinarias, 1 extraordinaria)`);
    console.log(`  Actas:        ${nActas} (2 aprobadas, 1 pendiente)`);
    console.log(`\nCredenciales:`);
    console.log(`  admin / Admin123!  (ADMINISTRADOR)`);
    console.log(`  carlos / User123!  (PRESIDENTE)`);
    console.log(`  ana / User123!     (TESORERO)`);
    console.log(`  luis / User123!    (SECRETARIO)`);
    console.log(`  maria / User123!   (TESORERO)`);

  } catch (err) {
    await conn.rollback();
    console.error('Error en seed:', err);
    throw err;
  } finally {
    await conn.end();
  }
}

run().catch(process.exit);
