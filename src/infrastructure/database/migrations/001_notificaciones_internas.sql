CREATE TABLE IF NOT EXISTS notificaciones_outbox (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    clave_evento VARCHAR(150) NOT NULL UNIQUE,
    tipo VARCHAR(40) NOT NULL,
    parqueadero_id INT UNSIGNED NOT NULL,
    datos JSON NOT NULL,
    estado ENUM('PENDIENTE','PROCESADO') NOT NULL DEFAULT 'PENDIENTE',
    intentos INT UNSIGNED NOT NULL DEFAULT 0,
    disponible_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    procesado_en DATETIME NULL,
    INDEX idx_outbox_pendientes (estado, disponible_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql_codigo = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clientes_mensuales' AND COLUMN_NAME = 'codigo_consulta'),
    'SELECT 1', 'ALTER TABLE clientes_mensuales ADD COLUMN codigo_consulta VARCHAR(36) NULL'
);
PREPARE stmt_codigo FROM @sql_codigo;
EXECUTE stmt_codigo;
DEALLOCATE PREPARE stmt_codigo;

UPDATE clientes_mensuales SET codigo_consulta = UUID() WHERE codigo_consulta IS NULL;
ALTER TABLE clientes_mensuales MODIFY codigo_consulta VARCHAR(36) NOT NULL DEFAULT (UUID());

SET @sql_indice = IF(
    EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clientes_mensuales' AND COLUMN_NAME = 'codigo_consulta' AND NON_UNIQUE = 0 AND SEQ_IN_INDEX = 1),
    'SELECT 1', 'ALTER TABLE clientes_mensuales ADD UNIQUE KEY uk_clientes_codigo_consulta (codigo_consulta)'
);
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

CREATE TABLE IF NOT EXISTS notificaciones_internas (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    evento_id BIGINT UNSIGNED NOT NULL,
    usuario_id INT NOT NULL,
    parqueadero_id INT UNSIGNED NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    datos JSON NOT NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    leido_en DATETIME NULL,
    UNIQUE KEY uk_notificacion_evento_usuario (evento_id, usuario_id),
    INDEX idx_notificacion_usuario (usuario_id, id),
    FOREIGN KEY (evento_id) REFERENCES notificaciones_outbox(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS configuracion_notificaciones_internas (
    parqueadero_id INT UNSIGNED PRIMARY KEY,
    dias_anticipacion TINYINT UNSIGNED NOT NULL DEFAULT 2,
    FOREIGN KEY (parqueadero_id) REFERENCES parqueaderos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
