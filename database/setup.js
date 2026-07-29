const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', 'server', '.env') });

const setupDatabase = async () => {
  console.log('=== Configuración de Base de Datos ===\n');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  try {
    console.log('✓ Conectado a MySQL');

    await connection.query('CREATE DATABASE IF NOT EXISTS mydb');
    console.log('✓ Base de datos "mydb" creada');

    await connection.query('USE mydb');

    const schemaPath = path.join(__dirname, 'schema_new.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    const statements = schema.split(';').filter(s => s.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        await connection.query(statement);
      }
    }
    
    console.log('✓ Tablas creadas correctamente');

    const adminPasswordHash = '$2a$10$Y8eEs5TdUGDcMrL9TyhMM.cn.QRskUmLqT67Wu2kUNADessclZOGu';
    const [existing] = await connection.query('SELECT idUsuario FROM Usuario WHERE username = ?', ['admin']);
    if (existing.length === 0) {
      await connection.query(
        `INSERT INTO Usuario (Nombres, Apellido_paterno, Apellido_materno, username, password, correo, telefono, Rol, Estado, created_at)
         VALUES ('Admin', 'Sistema', '', 'admin', ?, 'admin@correo.com', '000000000', 'ADMINISTRADOR', 'A', NOW())`,
        [adminPasswordHash]
      );
      console.log('✓ Usuario admin creado');
    } else {
      console.log('✓ Usuario admin ya existe, saltando...');
    }

    console.log('\n=== Configuración completada ===');
    console.log('Credenciales por defecto:');
    console.log('  Usuario: admin');
    console.log('  Contraseña: admin123');
    console.log('\nAhora puedes iniciar el servidor con: npm run dev');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
};

setupDatabase();
