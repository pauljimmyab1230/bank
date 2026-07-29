CREATE DATABASE IF NOT EXISTS fondos_rotatorios;
USE fondos_rotatorios;

CREATE TABLE usuarios (
    id CHAR(36) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('super_admin','admin','tesorero','cobrador','miembro') DEFAULT 'miembro',
    estado ENUM('activo','inactivo','bloqueado','pendiente') DEFAULT 'activo',
    ultimo_acceso TIMESTAMP NULL,
    intentos_fallidos INT DEFAULT 0,
    token_recuperacion VARCHAR(255) NULL,
    token_expira TIMESTAMP NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE miembros (
    id CHAR(36) PRIMARY KEY,
    numero_miembro VARCHAR(20) UNIQUE NOT NULL,
    usuario_id CHAR(36) UNIQUE,
    cedula VARCHAR(20) UNIQUE NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NULL,
    genero ENUM('M','F','Otro') NULL,
    estado_civil ENUM('soltero','casado','divorciado','viudo','union_libre') NULL,
    telefono VARCHAR(20) NULL,
    direccion TEXT NULL,
    ciudad VARCHAR(100) NULL,
    ocupacion VARCHAR(100) NULL,
    salario_mensual DECIMAL(10,2) NULL,
    estado ENUM('activo','inactivo','suspendido','retirado') DEFAULT 'activo',
    fecha_ingreso DATE DEFAULT (CURRENT_DATE),
    observaciones TEXT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE configuracion (
    id INT PRIMARY KEY AUTO_INCREMENT,
    clave VARCHAR(100) UNIQUE NOT NULL,
    valor TEXT NOT NULL,
    descripcion VARCHAR(200),
    modificado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
('aporte_minimo', '50', 'Monto minimo de aporte mensual'),
('dia_limite_pago', '15', 'Dia limite de pago sin multa'),
('multa_atraso', '5', 'Monto de multa por dia de atraso'),
('tasa_interes_min', '1', 'Tasa minima de interes mensual'),
('tasa_interes_max', '3', 'Tasa maxima de interes mensual'),
('plazo_maximo', '36', 'Plazo maximo en meses'),
('porcentaje_reserva', '10', 'Porcentaje para fondo de reserva');

INSERT INTO usuarios (id, username, email, password_hash, rol, estado) VALUES
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'admin', 'admin@fondos.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'super_admin', 'activo');

INSERT INTO miembros (id, numero_miembro, usuario_id, nombre, apellido, estado) VALUES
('b2c3d4e5-f6a7-8901-bcde-f12345678901', 'MIEM-000001', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Administrador', 'Sistema', 'activo');
