# SISTEMA DE FONDOS ROTATORIOS - ANÁLISIS COMPLETO

---

## 1. MÓDULO DE AUTENTICACIÓN Y SEGURIDAD

### 1.1 Tabla: USUARIOS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| username | VARCHAR(50) | Nombre de usuario único |
| email | VARCHAR(100) | Correo electrónico único |
| password_hash | VARCHAR(255) | Contraseña encriptada (bcrypt) |
| rol | ENUM | 'super_admin', 'admin', 'tesorero', 'cobrador', 'miembro' |
| estado | ENUM | 'activo', 'inactivo', 'bloqueado', 'pendiente_verificacion' |
| ultimo_acceso | TIMESTAMP | Fecha y hora del último login |
| intentos_fallidos | INTEGER | Contador de intentos fallidos |
| bloqueado_hasta | TIMESTAMP | Hasta cuándo está bloqueado |
| token_recuperacion | VARCHAR(255) | Token para recuperar contraseña |
| token_expira | TIMESTAMP | Expiración del token |
| dos_factor_habilitado | BOOLEAN | Si tiene 2FA activado |
| dos_factor_secreto | VARCHAR(255) | Secreto para Google Authenticator |
| creado_por | UUID | Quién creó el usuario |
| creado_en | TIMESTAMP | Fecha de creación |
| actualizado_en | TIMESTAMP | Última actualización |

### 1.2 Tabla: SESIONES
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador de sesión |
| usuario_id | UUID | Referencia al usuario |
| token | VARCHAR(255) | JWT token |
| ip_address | VARCHAR(45) | Dirección IP |
| user_agent | TEXT | Navegador/dispositivo |
| expira_en | TIMESTAMP | Cuándo expira la sesión |
| activa | BOOLEAN | Si la sesión sigue activa |
| creada_en | TIMESTAMP | Cuándo se creó |

### 1.3 Tabla: LOG_AUDITORIA
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | BIGINT | Identificador único |
| usuario_id | UUID | Quién realizó la acción |
| accion | VARCHAR(100) | Tipo de acción (LOGIN, CREATE, UPDATE, DELETE) |
| tabla_afectada | VARCHAR(50) | Tabla modificada |
| registro_id | UUID | ID del registro afectado |
| datos_anteriores | JSON | Valores antes del cambio |
| datos_nuevos | JSON | Valores después del cambio |
| ip_address | VARCHAR(45) | Dirección IP |
| fecha_hora | TIMESTAMP | Cuándo ocurrió |

---

## 2. MÓDULO DE MIEMBROS

### 2.1 Tabla: MIEMBROS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| numero_miembro | VARCHAR(20) | Número secuencial (MIEM-001) |
| usuario_id | UUID | Referencia a usuario |
| cedula | VARCHAR(20) | Número de cédula/identidad |
| nombre | VARCHAR(100) | Nombre completo |
| apellido | VARCHAR(100) | Apellido completo |
| fecha_nacimiento | DATE | Fecha de nacimiento |
| genero | ENUM | 'M', 'F', 'Otro' |
| estado_civil | ENUM | 'soltero', 'casado', 'divorciado', 'viudo', 'union_libre' |
| telefono | VARCHAR(20) | Teléfono principal |
| telefono_secundario | VARCHAR(20) | Teléfono alternativo |
| email | VARCHAR(100) | Correo electrónico |
| direccion | TEXT | Dirección completa |
| ciudad | VARCHAR(100) | Ciudad de residencia |
| provincia | VARCHAR(100) | Provincia/Estado |
| codigo_postal | VARCHAR(10) | Código postal |
| ocupacion | VARCHAR(100) | Profesión/Ocupación |
| empresa | VARCHAR(100) | Lugar de trabajo |
| salario_mensual | DECIMAL(10,2) | Salario mensual |
| estado | ENUM | 'activo', 'inactivo', 'suspendido', 'retirado' |
| motivo_retiro | TEXT | Si se retiró, cuál fue el motivo |
| fecha_ingreso | DATE | Cuándo ingresó al fondo |
| fecha_retiro | DATE | Cuándo se retiró (si aplica) |
| foto_perfil | VARCHAR(255) | Ruta de foto |
| contacto_emergencia_nombre | VARCHAR(100) | Nombre contacto de emergencia |
| contacto_emergencia_telefono | VARCHAR(20) | Teléfono contacto de emergencia |
| contacto_emergencia_parentesco | VARCHAR(50) | Parentesco |
| observaciones | TEXT | Notas internas |
| creado_en | TIMESTAMP | Fecha de creación |
| actualizado_en | TIMESTAMP | Última actualización |

### 2.2 Tabla: DOCUMENTOS_MIEMBROS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| miembro_id | UUID | Referencia al miembro |
| tipo_documento | ENUM | 'cedula', 'pasaporte', 'probante_domicilio', 'constancia_trabajo', 'otros' |
| nombre_archivo | VARCHAR(255) | Nombre del archivo |
| ruta_archivo | VARCHAR(500) | Ruta donde está guardado |
| mime_type | VARCHAR(50) | Tipo MIME |
| tamaño | INTEGER | Tamaño en bytes |
| subido_por | UUID | Quién lo subió |
| subido_en | TIMESTAMP | Cuándo se subió |

---

## 3. MÓDULO DE APORTES

### 3.1 Tabla: APORTES
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| miembro_id | UUID | Referencia al miembro |
| monto | DECIMAL(10,2) | Monto del aporte |
| mes_correspondiente | DATE | Mes al que corresponde (día 1 del mes) |
| fecha_pago | DATE | Fecha real del pago |
| metodo_pago | ENUM | 'efectivo', 'transferencia', 'deposito', 'tarjeta', 'otro' |
| referencia_pago | VARCHAR(100) | Número de referencia/comprobante |
| comprobante_ruta | VARCHAR(500) | Ruta del comprobante escaneado |
| estado | ENUM | 'pendiente', 'pagado', 'atrasado', 'anulado' |
| registrado_por | UUID | Quién registró el pago |
| observaciones | TEXT | Notas sobre el pago |
| creado_en | TIMESTAMP | Fecha de registro |
| anulado_en | TIMESTAMP | Si fue anulado |
| anulado_por | UUID | Quién anuló |
| motivo_anulacion | TEXT | Motivo de anulación |

### 3.2 Tabla: HISTORIAL_APORTES
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| miembro_id | UUID | Referencia al miembro |
| mes | DATE | Mes del registro |
| monto_esperado | DECIMAL(10,2) | Cuánto debía pagar |
| monto_pagado | DECIMAL(10,2) | Cuánto pagó realmente |
| saldo | DECIMAL(10,2) | Diferencia (si adeuda) |
| estado | ENUM | 'al_dia', 'deudor_parcial', 'deudor_total' |
| dias_atraso | INTEGER | Días de atraso (si aplica) |
| multa_generada | DECIMAL(10,2) | Multa por atraso |
| actualizado_en | TIMESTAMP | Última actualización |

---

## 4. MÓDULO DE PRÉSTAMOS

### 4.1 Tabla: SOLICITUDES_PRESTAMOS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| numero_solicitud | VARCHAR(20) | Número secuencial (SOL-001) |
| miembro_id | UUID | Solicitante |
| monto_solicitado | DECIMAL(10,2) | Monto que pide |
| plazo_meses | INTEGER | Plazo en meses |
| tasa_interes_mensual | DECIMAL(5,2) | Tasa de interés mensual |
| tasa_interes_anual | DECIMAL(5,2) | Tasa de interés anual |
| cuota_estimada | DECIMAL(10,2) | Cuota calculada |
| motivo_prestamo | TEXT | Para qué necesita el dinero |
| garantia_ofrecida | TEXT | Qué ofrece como garantía |
| referencias_personales | JSON | [{nombre, telefono, parentesco}] |
| estado | ENUM | 'pendiente', 'en_revision', 'aprobada', 'rechazada', 'cancelada' |
| motivo_rechazo | TEXT | Si fue rechazada, por qué |
| evaluado_por | UUID | Quién evaluó |
| evaluado_en | TIMESTAMP | Cuándo se evaluó |
| comentarios_evaluacion | TEXT | Observaciones de la evaluación |
| creado_en | TIMESTAMP | Fecha de solicitud |
| actualizado_en | TIMESTAMP | Última actualización |

### 4.2 Tabla: PRESTAMOS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| numero_prestamo | VARCHAR(20) | Número secuencial (PRE-001) |
| solicitud_id | UUID | Referencia a la solicitud |
| miembro_id | UUID | Destinatario del préstamo |
| monto_original | DECIMAL(10,2) | Monto desembolsado |
| monto_garantia | DECIMAL(10,2) | Monto de garantía descontado |
| monto_neto_recibido | DECIMAL(10,2) | Monto real recibido |
| tasa_interes_mensual | DECIMAL(5,2) | Tasa mensual |
| plazo_meses | INTEGER | Plazo total |
| cuota_mensual | DECIMAL(10,2) | Cuota a pagar mensualmente |
| capital_mensual | DECIMAL(10,2) | Porción de capital en cuota |
| interes_mensual | DECIMAL(10,2) | Porción de interés en cuota |
| total_a_pagar | DECIMAL(10,2) | Total a pagar (capital + intereses) |
| total_pagado | DECIMAL(10,2) | Lo que lleva pagado |
| saldo_pendiente | DECIMAL(10,2) | Lo que falta por pagar |
| estado | ENUM | 'activo', 'pagado', 'vencido', 'en_mora', 'cancelado' |
| fecha_desembolso | DATE | Cuándo se entregó el dinero |
| fecha_primera_cuota | DATE | Cuándo empieza a pagar |
| fecha_ultima_cuota | DATE | Cuándo termina de pagar |
| garantia_tipo | ENUM | 'ahorro', 'fiador', 'prendario', 'hipotecario' |
| garantia_detalle | TEXT | Descripción de la garantía |
| asegurado | BOOLEAN | Si tiene seguro de desempleo |
| monto_seguro | DECIMAL(10,2) | Costo del seguro |
| creado_por | UUID | Quién creó el préstamo |
| creado_en | TIMESTAMP | Fecha de creación |
| actualizado_en | TIMESTAMP | Última actualización |

### 4.3 Tabla: CUOTAS_PRESTAMO
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| prestamo_id | UUID | Referencia al préstamo |
| numero_cuota | INTEGER | Número de cuota (1, 2, 3...) |
| capital_cuota | DECIMAL(10,2) | Porción de capital |
| interes_cuota | DECIMAL(10,2) | Porción de interés |
| monto_cuota | DECIMAL(10,2) | Total de la cuota |
| monto_pagado | DECIMAL(10,2) | Cuánto se pagó de esta cuota |
| fecha_vencimiento | DATE | Cuándo vence |
| fecha_pago | DATE | Cuándo se pagó |
| estado | ENUM | 'pendiente', 'pagado_parcial', 'pagado_total', 'vencido', 'mora' |
| dias_mora | INTEGER | Días en mora |
| multa | DECIMAL(10,2) | Multa generada |
| pagado_por | UUID | Quién registró el pago |
| creado_en | TIMESTAMP | Fecha de creación |
| actualizado_en | TIMESTAMP | Última actualización |

---

## 5. MÓDULO DE PAGOS DE PRÉSTAMOS

### 5.1 Tabla: PAGOS_PRESTAMOS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| prestamo_id | UUID | Referencia al préstamo |
| cuota_id | UUID | Cuota que se está pagando |
| miembro_id | UUID | Quién paga |
| monto_pagado | DECIMAL(10,2) | Monto del pago |
| monto_capital | DECIMAL(10,2) | Porción a capital |
| monto_interes | DECIMAL(10,2) | Porción a intereses |
| monto_multa | DECIMAL(10,2) | Pago de multa |
| metodo_pago | ENUM | 'efectivo', 'transferencia', 'deposito', 'descuento_nomina' |
| referencia | VARCHAR(100) | Número de referencia |
| comprobante_ruta | VARCHAR(500) | Ruta del comprobante |
| fecha_pago | DATE | Fecha del pago |
| registrado_por | UUID | Quién registró |
| observaciones | TEXT | Notas |
| estado | ENUM | 'confirmado', 'pendiente_verificacion', 'rechazado' |
| creado_en | TIMESTAMP | Fecha de registro |

---

## 6. MÓDULO DE FONDO COMÚN

### 6.1 Tabla: FONDO
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| nombre | VARCHAR(100) | Nombre del fondo |
| saldo_total | DECIMAL(12,2) | Saldo actual |
| total_aportes | DECIMAL(12,2) | Total de aportes recibidos |
| total_prestamos_desembolsados | DECIMAL(12,2) | Total de préstamos otorgados |
| total_intereses_cobrados | DECIMAL(12,2) | Total de intereses recaudados |
| total_multas_cobradas | DECIMAL(12,2) | Total de multas |
| fondo_reserva | DECIMAL(12,2) | Monto en reserva |
| porcentaje_reserva | DECIMAL(5,2) | % que va a reserva |
| estado | ENUM | 'activo', 'suspendido', 'liquidado' |
| creado_en | TIMESTAMP | Fecha de creación |
| actualizado_en | TIMESTAMP | Última actualización |

### 6.2 Tabla: MOVIMIENTOS_FONDO
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| tipo_movimiento | ENUM | 'aporte', 'prestamo_desembolso', 'pago_prestamo', 'interes', 'multa', 'gasto', 'transferencia', 'ajuste', 'dividendos' |
| monto | DECIMAL(10,2) | Monto del movimiento |
| concepto | VARCHAR(200) | Descripción del movimiento |
| saldo_anterior | DECIMAL(12,2) | Saldo antes |
| saldo_posterior | DECIMAL(12,2) | Saldo después |
| miembro_id | UUID | Miembro involucrado (si aplica) |
| referencia_tipo | VARCHAR(50) | Tipo de referencia |
| referencia_id | UUID | ID del registro relacionado |
| registrado_por | UUID | Quién registró |
| registrado_en | TIMESTAMP | Cuándo se registró |
| observaciones | TEXT | Notas |

---

## 7. MÓDULO DE DISTRIBUCIÓN DE UTILIDADES

### 7.1 Tabla: PERIODOS_DISTRIBUCION
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| año | INTEGER | Año de distribución |
| mes | INTEGER | Mes de distribución (si es mensual) |
| total_aportes_periodo | DECIMAL(12,2) | Aportes del período |
| total_intereses_periodo | DECIMAL(12,2) | Intereses generados |
| total_multas_periodo | DECIMAL(12,2) | Multas cobradas |
| fondo_reserva | DECIMAL(12,2) | Reserva del período |
| utilidad_neta | DECIMAL(12,2) | Utilidad a distribuir |
| estado | ENUM | 'calculando', 'aprobado', 'distribuido' |
| aprobado_por | UUID | Quién aprobó |
| aprobado_en | TIMESTAMP | Cuándo se aprobó |
| creado_en | TIMESTAMP | Fecha de creación |

### 7.2 Tabla: DISTRIBUCIONES_MIEMBROS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| periodo_id | UUID | Período de distribución |
| miembro_id | UUID | Miembro beneficiario |
| porcentaje_distribucion | DECIMAL(5,2) | % que le corresponde |
| monto_distribucion | DECIMAL(10,2) | Monto a recibir |
| estado | ENUM | 'pendiente', 'aprobado', 'pagado' |
| fecha_pago | DATE | Cuándo se pagó |
| metodo_pago | ENUM | 'abono_aporte', 'transferencia', 'efectivo' |
| creado_en | TIMESTAMP | Fecha de cálculo |

---

## 8. MÓDULO DE COMUNICACIONES

### 8.1 Tabla: NOTIFICACIONES
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| usuario_id | UUID | Destinatario |
| titulo | VARCHAR(200) | Título de la notificación |
| mensaje | TEXT | Contenido |
| tipo | ENUM | 'info', 'alerta', 'exito', 'error', 'recordatorio' |
| leida | BOOLEAN | Si fue leída |
| leida_en | TIMESTAMP | Cuándo se leyó |
| enlace | VARCHAR(500) | Link a acción relacionada |
| enviada_email | BOOLEAN | Si se envió por email |
| enviada_sms | BOOLEAN | Si se envió por SMS |
| creado_en | TIMESTAMP | Fecha de creación |

### 8.2 Tabla: MENSAJES
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| remitente_id | UUID | Quién envía |
| destinatario_id | UUID | Quién recibe |
| asunto | VARCHAR(200) | Asunto del mensaje |
| mensaje | TEXT | Contenido |
| leido | BOOLEAN | Si fue leído |
| leido_en | TIMESTAMP | Cuándo se leyó |
| eliminado | BOOLEAN | Papelera |
| creado_en | TIMESTAMP | Fecha de envío |

### 8.3 Tabla: PLANTILLAS_EMAIL
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| nombre | VARCHAR(100) | Nombre de la plantilla |
| asunto | VARCHAR(200) | Asunto del email |
| cuerpo_html | TEXT | Cuerpo del email con placeholders |
| variables_disponibles | JSON | Lista de variables |
| activa | BOOLEAN | Si está habilitada |
| creado_en | TIMESTAMP | Fecha de creación |

---

## 9. MÓDULO DE REPORTES

### 9.1 Tabla: REPORTES_GENERADOS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| tipo_reporte | ENUM | 'estado_cuenta', 'constancia_aportes', 'extracto_prestamo', 'morosidad', 'flujo_caja', 'general' |
| generado_por | UUID | Quién lo generó |
| parametros | JSON | Filtros utilizados |
| ruta_archivo | VARCHAR(500) | Ruta del PDF/Excel |
| formato | ENUM | 'pdf', 'excel', 'csv' |
| creado_en | TIMESTAMP | Cuándo se generó |

---

## 10. MÓDULO DE ASAMBLEAS

### 10.1 Tabla: ASAMBLEAS
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| tipo | ENUM | 'ordinaria', 'extraordinaria' |
| titulo | VARCHAR(200) | Título de la asamblea |
| descripcion | TEXT | Descripción |
| fecha_programada | TIMESTAMP | Cuándo será |
| lugar | VARCHAR(200) | Dónde se realizará |
| estado | ENUM | 'convocada', 'en_curso', 'finalizada', 'cancelada' |
| convocada_por | UUID | Quién convocó |
| acta_ruta | VARCHAR(500) | Ruta del acta |
| creado_en | TIMESTAMP | Fecha de creación |

### 10.2 Tabla: ASISTENCIA_ASAMBLEA
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| asamblea_id | UUID | Referencia a asamblea |
| miembro_id | UUID | Miembro |
| asistio | BOOLEAN | Si asistió |
| representante_id | UUID | Si envió representante |
| observaciones | TEXT | Notas |

### 10.3 Tabla: PROPUESTAS_ASAMBLEA
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| asamblea_id | UUID | Referencia a asamblea |
| propuesto_por | UUID | Quién propuso |
| titulo | VARCHAR(200) | Título de la propuesta |
| descripcion | TEXT | Detalle |
| estado | ENUM | 'pendiente', 'aprobada', 'rechazada' |
| votos_favor | INTEGER | Votos a favor |
| votos_contra | INTEGER | Votos en contra |
| abstenciones | INTEGER | Abstenciones |

---

## 11. MÓDULO DE CONFIGURACIÓN

### 11.1 Tabla: CONFIGURACION_SISTEMA
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| clave | VARCHAR(100) | Nombre de la configuración |
| valor | TEXT | Valor |
| tipo | ENUM | 'texto', 'numero', 'boolean', 'json' |
| descripcion | VARCHAR(200) | Descripción |
| modificado_por | UUID | Quién cambió |
| modificado_en | TIMESTAMP | Cuándo se cambió |

### 11.2 Configuraciones Predefinidas:
```
- aporte_monto_minimo: Monto mínimo de aporte
- aporte_dia_limite: Día máximo de pago (ej: 15)
- multa_atraso: Monto de multa por día de atraso
- tasa_interes_minima: Tasa mínima de interés
- tasa_interes_maxima: Tasa máxima de interés
- plazo_maximo_prestamo: Máximo meses para pagar
- porcentaje_fondo_reserva: % que va a reserva
- porcentaje_distribucion: % de utilidad por aporte
- maximo_prestamo_porcentaje: % máximo sobre aportes
- dias_gracia: Días de gracia antes de mora
- notificar_dias_antes: Días antes de vencimiento para avisar
```

---

## 12. RELACIONES ENTRE TABLAS

```
USUARIOS (1) ──── (1) MIEMBROS
    │                    │
    │                    ├── (1) ──── (N) APORTES
    │                    │
    │                    ├── (1) ──── (N) SOLICITUDES_PRESTAMOS
    │                    │
    │                    ├── (1) ──── (N) PRESTAMOS
    │                    │                │
    │                    │                └── (1) ──── (N) CUOTAS_PRESTAMOS
    │                    │                              │
    │                    │                              └── (1) ──── (N) PAGOS_PRESTAMOS
    │                    │
    │                    └── (1) ──── (N) DISTRIBUCIONES_MIEMBROS
    │
    └── (1) ──── (N) LOG_AUDITORIA
                   (1) ──── (N) SESIONES
                   (1) ──── (N) NOTIFICACIONES
                   (1) ──── (N) MENSAJES

FONDO (1) ──── (N) MOVIMIENTOS_FONDO

PERIODOS_DISTRIBUCION (1) ──── (N) DISTRIBUCIONES_MIEMBROS

ASAMBLEAS (1) ──── (N) ASISTENCIA_ASAMBLEA
           (1) ──── (N) PROPUESTAS_ASAMBLEA
```

---

## 13. FLUJOS PRINCIPALES DEL SISTEMA

### 13.1 Flujo de Registro de Miembro
```
1. Admin crea usuario → USUARIOS
2. Se asigna rol 'miembro' → USUARIOS
3. Se crea registro en MIEMBROS
4. Se envía email de bienvenida
5. Miembro completa su perfil
6. Miembro sube documentos
7. Admin verifica y activa
```

### 13.2 Flujo de Aportes
```
1. Miembro realiza pago
2. Tesorero registra en APORTES
3. Se actualiza HISTORIAL_APORTES
4. Se registra en MOVIMIENTOS_FONDO
5. Se actualiza saldo en FONDO
6. Se envía confirmación al miembro
7. Si es atrasado, se genera multa
```

### 13.3 Flujo de Préstamo
```
1. Miembro solicita → SOLICITUDES_PRESTAMOS
2. Sistema calcula cuota estimada
3. Cobrador evalúa → Actualiza estado
4. Comité revisa y aprueba/rechaza
5. Si aprueba → Se crea PRESTAMOS
6. Se generan CUOTAS_PRESTAMOS
7. Se desembolsa dinero
8. Se registra en MOVIMIENTOS_FONDO
9. Se notifica al miembro
```

### 13.4 Flujo de Pago de Cuota
```
1. Miembro paga cuota
2. Tesorero registra en PAGOS_PRESTAMOS
3. Se actualiza CUOTAS_PRESTAMOS
4. Se actualiza saldo en PRESTAMOS
5. Se registra en MOVIMIENTOS_FONDO
6. Se actualiza saldo en FONDO
7. Si quedan cuotas → Siguiente cuota
8. Si termina → Estado = 'pagado'
9. Se envía comprobante al miembro
```

### 13.5 Flujo de Distribución de Utilidades
```
1. Al finalizar período
2. Sistema calcula utilidad neta
3. Se crea PERIODOS_DISTRIBUCION
4. Se calcula por cada miembro
5. Se crea DISTRIBUCIONES_MIEMBROS
6. Directiva aprueba
7. Se pagan dividendos
8. Se actualizan saldos
```

---

## 14. ROLES Y PERMISOS

### 14.1 Super Admin
- Acceso total al sistema
- Gestión de configuración
- Gestión de todos los usuarios
- Reportes globales

### 14.2 Admin
- Gestión de miembros
- Aprobación de préstamos
- Gestión de asambleas
- Reportes

### 14.3 Tesorero
- Registro de aportes
- Registro de pagos
- Consulta de movimientos
- Generación de reportes

### 14.4 Cobrador
- Consulta de morosos
- Registro de cobros
- Actualización de estados

### 14.5 Miembro
- Consultar sus datos
- Ver aportes realizados
- Solicitar préstamos
- Ver cuotas pendientes
- Recibir notificaciones

---

## 15. MÉTRICAS DEL DASHBOARD

```
- Total de miembros activos
- Miembros al día vs morosos
- Saldo total del fondo
- Aportes del mes actual
- Préstamos activos
- Capital en préstamo
- Tasa de morosidad (%)
- Próximos vencimientos (7 días)
- Ingresos del mes (aportes + intereses + multas)
- Gastos del mes
- Flujo de caja neto
```

---

**Documento generado para planificación del Sistema de Fondos Rotatorios**
**Fecha: Enero 2025**
