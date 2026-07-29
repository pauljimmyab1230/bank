SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP SCHEMA IF EXISTS `mydb`;
CREATE SCHEMA IF NOT EXISTS `mydb` DEFAULT CHARACTER SET utf8;
USE `mydb`;

CREATE TABLE IF NOT EXISTS `mydb`.`Socio` (
  `idSocio` INT NOT NULL AUTO_INCREMENT,
  `Codigo` VARCHAR(20) NOT NULL,
  `Dni` VARCHAR(8) NOT NULL,
  `Nombres` VARCHAR(100) NOT NULL,
  `Apellido_paterno` VARCHAR(50) NOT NULL,
  `Apellido_materno` VARCHAR(50) NOT NULL,
  `Genero` CHAR(1) NOT NULL,
  `Fecha_nacimiento` DATE NULL,
  `Telefono` VARCHAR(9) NULL,
  `Direccion` VARCHAR(100) NULL,
  `Fecha_ingreso` DATE NOT NULL,
  `Estado` CHAR(1) NULL,
  `Estado_Civil` CHAR(1) NULL,
  PRIMARY KEY (`idSocio`))
ENGINE = InnoDB;

CREATE UNIQUE INDEX `Dni_UNIQUE` ON `mydb`.`Socio` (`Dni` ASC);
CREATE UNIQUE INDEX `Codigo_UNIQUE` ON `mydb`.`Socio` (`Codigo` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Usuario` (
  `idUsuario` INT NOT NULL AUTO_INCREMENT,
  `Nombres` VARCHAR(100) NOT NULL,
  `Apellido_paterno` VARCHAR(45) NOT NULL,
  `Apellido_materno` VARCHAR(45) NOT NULL,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `correo` VARCHAR(150) NULL,
  `telefono` VARCHAR(20) NULL,
  `Rol` VARCHAR(45) NOT NULL,
  `Estado` VARCHAR(45) NOT NULL DEFAULT 'ACTIVO',
  `ultimo_acceso` DATETIME NULL,
  `created_at` DATETIME NULL,
  PRIMARY KEY (`idUsuario`))
ENGINE = InnoDB;

CREATE UNIQUE INDEX `username_UNIQUE` ON `mydb`.`Usuario` (`username` ASC);
CREATE UNIQUE INDEX `correo_UNIQUE` ON `mydb`.`Usuario` (`correo` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Aporte` (
  `idAporte` INT NOT NULL AUTO_INCREMENT,
  `Fecha_pago` DATE NOT NULL,
  `periodo` CHAR(7) NOT NULL,
  `Metodo_pago` VARCHAR(15) NOT NULL,
  `Numero_comprobante` VARCHAR(30) NULL,
  `Monto` DECIMAL(10,2) NOT NULL,
  `Observacion` LONGTEXT NULL,
  `Socio_idSocio` INT NOT NULL,
  `Usuario_idUsuario` INT NOT NULL,
  PRIMARY KEY (`idAporte`),
  CONSTRAINT `fk_Aporte_Socio`
    FOREIGN KEY (`Socio_idSocio`)
    REFERENCES `mydb`.`Socio` (`idSocio`)
    ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_Aporte_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Aporte_Socio_idx` ON `mydb`.`Aporte` (`Socio_idSocio` ASC);
CREATE INDEX `fk_Aporte_Usuario1_idx` ON `mydb`.`Aporte` (`Usuario_idUsuario` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Prestamo` (
  `idPrestamo` INT NOT NULL AUTO_INCREMENT,
  `Numero` VARCHAR(45) NOT NULL,
  `fecha_solicitud` DATETIME NOT NULL,
  `fecha_aprobacion` DATETIME NULL,
  `fecha_desembolso` DATETIME NULL,
  `Monto` DECIMAL(10,2) NOT NULL,
  `tasa_interes` DECIMAL(10,2) NOT NULL,
  `numero_cuotas` INT NOT NULL,
  `saldo_pendiente` DECIMAL(10,2) NOT NULL,
  `motivo` VARCHAR(255) NULL,
  `Estado` VARCHAR(45) NULL DEFAULT 'SOLICITADO',
  `Observacion` LONGTEXT NULL,
  `Socio_idSocio` INT NOT NULL,
  `Usuario_idUsuario` INT NOT NULL,
  PRIMARY KEY (`idPrestamo`),
  CONSTRAINT `fk_Prestamo_Socio1`
    FOREIGN KEY (`Socio_idSocio`)
    REFERENCES `mydb`.`Socio` (`idSocio`)
    ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_Prestamo_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Prestamo_Socio1_idx` ON `mydb`.`Prestamo` (`Socio_idSocio` ASC);
CREATE INDEX `fk_Prestamo_Usuario1_idx` ON `mydb`.`Prestamo` (`Usuario_idUsuario` ASC);
CREATE UNIQUE INDEX `Numero_UNIQUE` ON `mydb`.`Prestamo` (`Numero` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Cuotas` (
  `idCuotas` INT NOT NULL AUTO_INCREMENT,
  `Numero_cuota` INT NOT NULL,
  `Fecha_Vencimiento` DATE NULL,
  `Capital` DECIMAL(10,2) NULL,
  `Interes` DECIMAL(10,2) NULL,
  `mora` DECIMAL(10,2) NULL,
  `Total` DECIMAL(10,2) NULL,
  `Saldo_pendiente` DECIMAL(10,2) NULL,
  `Dias_mora` INT NULL DEFAULT 0,
  `Estado` VARCHAR(45) NULL,
  `Prestamo_idPrestamo` INT NOT NULL,
  PRIMARY KEY (`idCuotas`),
  CONSTRAINT `fk_Cuotas_Prestamo1`
    FOREIGN KEY (`Prestamo_idPrestamo`)
    REFERENCES `mydb`.`Prestamo` (`idPrestamo`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Cuotas_Prestamo1_idx` ON `mydb`.`Cuotas` (`Prestamo_idPrestamo` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Pagos` (
  `idPagos` INT NOT NULL AUTO_INCREMENT,
  `numero_recibo` VARCHAR(20) NULL,
  `Fecha_pago` DATETIME NULL,
  `Monto` DECIMAL(10,2) NULL,
  `Metodo_pago` VARCHAR(45) NULL,
  `numero_operacion` VARCHAR(45) NULL,
  `Observacion` LONGTEXT NULL,
  `Numero_comprobante` VARCHAR(45) NULL,
  `Estado` VARCHAR(45) NULL DEFAULT 'REGISTRADO',
  `Cuotas_idCuotas` INT NOT NULL,
  `Cuotas_Prestamo_idPrestamo` INT NOT NULL,
  `Usuario_idUsuario` INT NOT NULL,
  PRIMARY KEY (`idPagos`),
  CONSTRAINT `fk_Pagos_Cuotas1`
    FOREIGN KEY (`Cuotas_idCuotas`)
    REFERENCES `mydb`.`Cuotas` (`idCuotas`)
    ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_Pagos_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Pagos_Cuotas1_idx` ON `mydb`.`Pagos` (`Cuotas_idCuotas` ASC);
CREATE INDEX `fk_Pagos_Usuario1_idx` ON `mydb`.`Pagos` (`Usuario_idUsuario` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Gasto` (
  `idGasto` INT NOT NULL AUTO_INCREMENT,
  `Numero_comprobante` VARCHAR(45) NULL,
  `fecha_gasto` DATETIME NOT NULL,
  `Concepto` VARCHAR(150) NOT NULL,
  `Descripcion` VARCHAR(255) NULL,
  `Monto` DECIMAL(10,2) NOT NULL,
  `Metodo_pago` VARCHAR(45) NOT NULL,
  `numero_operacion` VARCHAR(45) NULL,
  `estado` VARCHAR(45) NOT NULL DEFAULT 'REGISTRADO',
  `Usuario_idUsuario` INT NOT NULL,
  PRIMARY KEY (`idGasto`),
  CONSTRAINT `fk_Gasto_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Gasto_Usuario1_idx` ON `mydb`.`Gasto` (`Usuario_idUsuario` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`MovimientoCaja` (
  `idMovimientoCaja` INT NOT NULL AUTO_INCREMENT,
  `fecha_movimiento` DATETIME NOT NULL,
  `tipo` VARCHAR(45) NOT NULL,
  `Origen` VARCHAR(45) NOT NULL,
  `concepto` VARCHAR(150) NOT NULL,
  `monto` DECIMAL(10,2) NULL,
  `SaldoCaja` DECIMAL(10,2) NULL,
  `Observacion` LONGTEXT NULL,
  `Usuario_idUsuario` INT NOT NULL,
  `Gasto_idGasto` INT NULL,
  PRIMARY KEY (`idMovimientoCaja`),
  CONSTRAINT `fk_MovimientoCaja_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_MovimientoCaja_Gasto1`
    FOREIGN KEY (`Gasto_idGasto`)
    REFERENCES `mydb`.`Gasto` (`idGasto`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_MovimientoCaja_Usuario1_idx` ON `mydb`.`MovimientoCaja` (`Usuario_idUsuario` ASC);
CREATE INDEX `fk_MovimientoCaja_Gasto1_idx` ON `mydb`.`MovimientoCaja` (`Gasto_idGasto` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Reunion` (
  `idReunion` INT NOT NULL AUTO_INCREMENT,
  `Numero` VARCHAR(45) NOT NULL,
  `Fecha` VARCHAR(45) NOT NULL,
  `hora_inicio` DATETIME NOT NULL,
  `hora_fin` DATETIME NULL,
  `Lugar` VARCHAR(45) NOT NULL,
  `Tipo` VARCHAR(45) NULL,
  `titulo` VARCHAR(200) NULL,
  `Agendas` LONGTEXT NULL,
  `Descripcion` LONGTEXT NULL,
  `Estado` VARCHAR(45) NULL,
  `Usuario_idUsuario` INT NOT NULL,
  PRIMARY KEY (`idReunion`),
  CONSTRAINT `fk_Reunion_Usuario1`
    FOREIGN KEY (`Usuario_idUsuario`)
    REFERENCES `mydb`.`Usuario` (`idUsuario`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Reunion_Usuario1_idx` ON `mydb`.`Reunion` (`Usuario_idUsuario` ASC);
CREATE UNIQUE INDEX `Numero_UNIQUE` ON `mydb`.`Reunion` (`Numero` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Asistencia` (
  `idAsistencia` INT NOT NULL AUTO_INCREMENT,
  `hora_registro` DATETIME NULL,
  `Estado` CHAR(1) NOT NULL,
  `observacion` LONGTEXT NULL,
  `Reunion_idReunion` INT NOT NULL,
  `Socio_idSocio` INT NOT NULL,
  PRIMARY KEY (`idAsistencia`),
  CONSTRAINT `fk_Asistencia_Reunion1`
    FOREIGN KEY (`Reunion_idReunion`)
    REFERENCES `mydb`.`Reunion` (`idReunion`)
    ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_Asistencia_Socio1`
    FOREIGN KEY (`Socio_idSocio`)
    REFERENCES `mydb`.`Socio` (`idSocio`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Asistencia_Reunion1_idx` ON `mydb`.`Asistencia` (`Reunion_idReunion` ASC);
CREATE INDEX `fk_Asistencia_Socio1_idx` ON `mydb`.`Asistencia` (`Socio_idSocio` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Acta` (
  `idActa` INT NOT NULL AUTO_INCREMENT,
  `Numero` VARCHAR(45) NOT NULL,
  `fecha_emision` DATE NOT NULL,
  `Titulo` VARCHAR(200) NOT NULL,
  `Contenido` LONGTEXT NOT NULL,
  `Estado` VARCHAR(45) NULL,
  `Reunion_idReunion` INT NOT NULL,
  PRIMARY KEY (`idActa`),
  CONSTRAINT `fk_Acta_Reunion1`
    FOREIGN KEY (`Reunion_idReunion`)
    REFERENCES `mydb`.`Reunion` (`idReunion`)
    ON DELETE NO ACTION ON UPDATE NO ACTION)
ENGINE = InnoDB;

CREATE INDEX `fk_Acta_Reunion1_idx` ON `mydb`.`Acta` (`Reunion_idReunion` ASC);
CREATE UNIQUE INDEX `Numero_UNIQUE` ON `mydb`.`Acta` (`Numero` ASC);

CREATE TABLE IF NOT EXISTS `mydb`.`Configuracion` (
  `idConfiguracion` INT NOT NULL AUTO_INCREMENT,
  `Nombre_banquito` VARCHAR(150) NULL,
  `RUC` CHAR(11) NULL,
  `Direccion` VARCHAR(255) NULL,
  `Telefono` VARCHAR(9) NULL,
  `Correo` VARCHAR(150) NULL,
  `Logo` VARCHAR(150) NULL,
  `Moneda` CHAR(3) NULL,
  `Tasa_interes_default` DECIMAL(5,2) NULL,
  `Aporte_minimo` DECIMAL(10,2) NULL,
  PRIMARY KEY (`idConfiguracion`))
ENGINE = InnoDB;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
